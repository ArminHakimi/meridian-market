import type { Product } from "@/lib/store";

export type ChatMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string };

export type Citation = {
  title: string;
  source: string;
};

export type AssistantResult = {
  reply: string;
  products: Product[];
  citations: Citation[];
  steps: string[];
};
