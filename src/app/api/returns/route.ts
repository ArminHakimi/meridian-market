import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { submitReturnRequest } from "@/lib/server/returns-graph";
import { isSupabaseConfigured } from "@/lib/server/supabase";
import { readJsonBody } from "@/lib/server/http";

function isReturnRequest(value: unknown): value is {
  orderNumber: string;
  email: string;
  reason: string;
} {
  if (!value || typeof value !== "object") return false;
  const input = value as Record<string, unknown>;
  return (
    typeof input.orderNumber === "string" &&
    /^[\w-]{4,32}$/.test(input.orderNumber.trim()) &&
    typeof input.email === "string" &&
    input.email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) &&
    typeof input.reason === "string" &&
    input.reason.trim().length >= 10 &&
    input.reason.trim().length <= 1000
  );
}

export async function POST(request: Request) {
  const parsedBody = await readJsonBody(request);
  if (!parsedBody.ok) return parsedBody.response;
  const body = parsedBody.body;

  if (!isReturnRequest(body)) {
    return NextResponse.json(
      { error: "Provide a valid order number, checkout email, and return reason." },
      { status: 400 },
    );
  }

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: "Supabase must be configured to submit a return request." },
        { status: 503 },
      );
    }

    await submitReturnRequest({
      requestId: randomUUID(),
      orderNumber: body.orderNumber,
      email: body.email,
      reason: body.reason,
    });

    return NextResponse.json(
      {
        message:
          "If those details match an order, your request has been submitted for staff review. No return or refund is initiated by this request.",
      },
      { status: 202 },
    );
  } catch (error) {
    console.error("Return request submission failed.", error);
    return NextResponse.json(
      { error: "Could not submit the return request. Please try again later." },
      { status: 502 },
    );
  }
}
