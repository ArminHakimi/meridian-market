import type { Product } from "@/lib/store";

export type AssistantMode = "demo" | "openrouter";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  products?: Product[];
  citations?: { title: string; source: string }[];
  steps?: string[];
};
