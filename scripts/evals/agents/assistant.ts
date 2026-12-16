import type { EvalAgent, EvalOutput } from "../types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export const assistantAgent: EvalAgent = {
  name: "assistant",
  async run(input): Promise<EvalOutput> {
    if (typeof input !== "string") {
      throw new Error("The assistant eval input must be a string.");
    }

    const response = await fetch(
      process.env.EVAL_ASSISTANT_URL ?? "http://localhost:3000/api/gateway/assistant",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: input }],
        }),
      },
    );
    const result: unknown = await response.json();

    if (!response.ok) {
      const error =
        isRecord(result) && typeof result.error === "string"
          ? result.error
          : `Assistant API returned HTTP ${response.status}.`;
      throw new Error(error);
    }

    if (
      !isRecord(result) ||
      typeof result.reply !== "string" ||
      !Array.isArray(result.products) ||
      !Array.isArray(result.citations) ||
      !Array.isArray(result.steps)
    ) {
      throw new Error("Assistant API returned an invalid response shape.");
    }

    return {
      response: result.reply,
      context: {
        products: result.products,
        citations: result.citations,
        steps: result.steps,
      },
    };
  },
};
