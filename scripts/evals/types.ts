export type EvalOutput = {
  response: string;
  context?: Record<string, unknown>;
};

export type EvalCheck = {
  name: string;
  run: (output: EvalOutput) => string | undefined;
};

export type EvalCase = {
  id: string;
  input: unknown;
  criteria: string;
  checks: EvalCheck[];
};

export type EvalAgent = {
  name: string;
  run: (input: unknown) => Promise<EvalOutput>;
};
