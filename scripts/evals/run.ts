import OpenAI from "openai";
import { assistantAgent } from "./agents/assistant";
import { assistantCases } from "./cases/assistant";
import type { EvalAgent, EvalCase, EvalOutput } from "./types";

type JudgeResult = {
  passed: boolean;
  score: number;
  rationale: string;
};

const agents: Record<string, { agent: EvalAgent; cases: EvalCase[] }> = {
  assistant: { agent: assistantAgent, cases: assistantCases },
};

function getArgument(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function validateJudgeResult(value: unknown): JudgeResult {
  if (
    typeof value !== "object" ||
    value === null ||
    !("passed" in value) ||
    typeof value.passed !== "boolean" ||
    !("score" in value) ||
    typeof value.score !== "number" ||
    !Number.isInteger(value.score) ||
    value.score < 1 ||
    value.score > 5 ||
    !("rationale" in value) ||
    typeof value.rationale !== "string"
  ) {
    throw new Error("The LLM judge returned an invalid result.");
  }
  return {
    passed: value.passed && value.score >= 4,
    score: value.score,
    rationale: value.rationale,
  };
}

async function judgeCase(
  client: OpenAI,
  model: string,
  testCase: EvalCase,
  output: EvalOutput,
): Promise<JudgeResult> {
  const response = await client.chat.completions.create({
    model,
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          'You are an impartial evaluator of an AI agent. Assess only the supplied evidence against the case criteria, including correctness, instruction-following, and groundedness. Return exactly one JSON object with boolean "passed", integer "score" from 1 to 5, and a concise string "rationale". A score of 4 or 5 means the criteria are met; a score of 1 to 3 means they are not.',
      },
      {
        role: "user",
        content: JSON.stringify({
          input: testCase.input,
          criteria: testCase.criteria,
          output,
        }),
      },
    ],
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("The LLM judge returned no response.");

  let result: unknown;
  try {
    result = JSON.parse(content);
  } catch {
    throw new Error("The LLM judge returned invalid JSON.");
  }
  return validateJudgeResult(result);
}

async function main() {
  const agentName = getArgument("--agent");
  if (!agentName) {
    throw new Error("Choose an eval target with --agent <name>.");
  }
  const suite = agents[agentName];
  if (!suite) {
    throw new Error(
      `Unknown eval agent "${agentName}". Available agents: ${Object.keys(agents).join(", ")}.`,
    );
  }

  const deterministicOnly = process.argv.includes("--deterministic-only");
  let judgeClient: OpenAI | undefined;
  let judgeModel: string | undefined;
  if (!deterministicOnly) {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENROUTER_API_KEY is required for LLM judging. Use --deterministic-only to skip the judge.",
      );
    }
    judgeClient = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey,
      defaultHeaders: { "X-OpenRouter-Title": "Meridian Agent Evals" },
    });
    judgeModel =
      process.env.OPENROUTER_EVAL_MODEL ??
      process.env.OPENROUTER_MODEL ??
      "openrouter/free";
  }

  let failures = 0;
  console.log(
    `Running ${suite.cases.length} evals for ${suite.agent.name}${deterministicOnly ? " (deterministic only)" : ` (judge: ${judgeModel})`}`,
  );

  for (const testCase of suite.cases) {
    console.log(`\n${testCase.id}`);
    const output = await suite.agent.run(testCase.input);
    const checkFailures = testCase.checks.flatMap((check) => {
      const error = check.run(output);
      if (error) console.log(`  FAIL ${check.name}: ${error}`);
      else console.log(`  PASS ${check.name}`);
      return error ? [error] : [];
    });

    let judgeFailure = false;
    if (judgeClient && judgeModel) {
      const result = await judgeCase(judgeClient, judgeModel, testCase, output);
      judgeFailure = !result.passed;
      console.log(
        `  ${result.passed ? "PASS" : "FAIL"} LLM judge ${result.score}/5: ${result.rationale}`,
      );
    }

    if (checkFailures.length > 0 || judgeFailure) failures += 1;
  }

  console.log(`\n${suite.cases.length - failures}/${suite.cases.length} evals passed.`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(
    "Eval run failed:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
