import { NextResponse } from "next/server";
import OpenAI from "openai";
import { isSupabaseConfigured } from "@/lib/server/supabase";
import { readJsonBody } from "@/lib/server/http";
import { askOpenRouter } from "@/lib/server/assistant/conversation";
import { isOpenRouterConfigured } from "@/lib/server/assistant/openrouter";
import type { ChatMessage } from "@/lib/server/assistant/types";

export async function POST(request: Request) {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;
  const body = parsedBody.body;

  if (
    !body ||
    typeof body !== "object" ||
    !Array.isArray((body as Record<string, unknown>).messages)
  ) {
    return NextResponse.json({ error: "A messages array is required." }, { status: 400 });
  }
  const inputMessages = (body as { messages: unknown[] }).messages;
  if (
    inputMessages.length === 0 ||
    inputMessages.length > 12 ||
    !inputMessages.every(
      (message) =>
        message !== null &&
        typeof message === "object" &&
        ((message as Record<string, unknown>).role === "user" ||
          (message as Record<string, unknown>).role === "assistant") &&
        typeof (message as Record<string, unknown>).content === "string" &&
        ((message as Record<string, unknown>).content as string).length <= 2000,
    )
  ) {
    return NextResponse.json({ error: "Conversation is invalid or too long." }, { status: 400 });
  }

  const messages = inputMessages as ChatMessage[];
  const latestUserMessage = [...messages].reverse().find((message) => message.role === "user");
  if (!latestUserMessage) {
    return NextResponse.json({ error: "A user message is required." }, { status: 400 });
  }

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase must be configured before the storefront can load live catalog or order data." },
        { status: 503 },
      );
    }
    if (!isOpenRouterConfigured()) {
      return NextResponse.json(
        { error: "OpenRouter must be configured to answer storefront assistant questions." },
        { status: 503 },
      );
    }

    const answer = await askOpenRouter(messages);
    return NextResponse.json(answer);
  } catch (error) {
    if (error instanceof OpenAI.APIConnectionError) {
      console.error("Could not connect to OpenRouter.", error.cause);
      return NextResponse.json(
        {
          error:
            "Could not connect to OpenRouter. Check the API key and server network access.",
        },
        { status: 502 },
      );
    }

    console.error("Assistant request failed.", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "The assistant request failed." },
      { status: 502 },
    );
  }
}
