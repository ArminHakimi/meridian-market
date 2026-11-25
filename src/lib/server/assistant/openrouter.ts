import OpenAI from "openai";
import { wrapOpenAI } from "langsmith/wrappers/openai";
import { isSupabaseConfigured } from "@/lib/server/supabase";
import { langSmithClient } from "./observability";

const endpoint = "https://openrouter.ai/api/v1";

export const model = process.env.OPENROUTER_MODEL || "openrouter/free";
const apiKey = process.env.OPENROUTER_API_KEY;

export const openRouterClient = apiKey
  ? wrapOpenAI(
      new OpenAI({
        baseURL: endpoint,
        apiKey,
        defaultHeaders: { "X-OpenRouter-Title": "Meridian Market" },
      }),
      {
        client: langSmithClient,
        metadata: { provider: "openrouter", agent: "meridian-assistant" },
      },
    )
  : undefined;

export function getOpenRouterClient() {
  if (!openRouterClient) {
    throw new Error("OpenRouter API key is missing.");
  }
  return openRouterClient;
}

export function isOpenRouterConfigured() {
  if (
    process.env.OPENROUTER_EMBEDDING_MODEL &&
    (!apiKey || !isSupabaseConfigured())
  ) {
    throw new Error(
      "OpenRouter vector RAG requires OPENROUTER_API_KEY and both Supabase settings.",
    );
  }
  return Boolean(apiKey);
}

export const toolDefinitions: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search the live store catalog for products. Use this for product discovery, comparisons, and availability.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Keywords or product category." },
          max_price: { type: "number", description: "Optional maximum price in USD." },
        },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_store_knowledge",
      description:
        "Find grounded answers in store policy, shipping, warranty, and product-care documents.",
      parameters: {
        type: "object",
        properties: { query: { type: "string" } },
        required: ["query"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_order_status",
      description:
        "Look up a customer's order. Always require both the order number and the email used at checkout.",
      parameters: {
        type: "object",
        properties: {
          order_number: { type: "string" },
          email: { type: "string" },
        },
        required: ["order_number", "email"],
        additionalProperties: false,
      },
    },
  },
];
