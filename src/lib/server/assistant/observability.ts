import "server-only";

import { Client } from "langsmith";
import { createAnonymizer } from "langsmith/anonymizer";

export const langSmithClient = new Client({
  anonymizer: createAnonymizer([
    {
      pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
      replace: "<email>",
    },
    { pattern: /\bMM-[A-F0-9]{8}\b/gi, replace: "<order-number>" },
  ]),
});
