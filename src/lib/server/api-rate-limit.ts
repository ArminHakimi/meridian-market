import "server-only";

import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

const WINDOW_SECONDS = 60;
const FIXED_WINDOW_SCRIPT = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end",
  "return {count, redis.call('TTL', KEYS[1])}",
].join("\n");

function getClientAddress(request: Request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const address = forwardedFor?.split(",")[0]?.trim();
  return address || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function enforceRateLimit(
  request: Request,
  group: string,
  identity: string,
  limit: number,
): Promise<NextResponse | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required for API rate limiting.",
    );
  }

  const key = createHash("sha256")
    .update(`${group}:${identity || getClientAddress(request)}`)
    .digest("hex");
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL",
      FIXED_WINDOW_SCRIPT,
      "1",
      `meridian:api-rate-limit:${key}`,
      String(WINDOW_SECONDS),
    ]),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Upstash rate-limit request failed with HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (
    !result ||
    typeof result !== "object" ||
    !("result" in result) ||
    !Array.isArray(result.result) ||
    result.result.length !== 2
  ) {
    throw new Error("Upstash returned an invalid rate-limit response.");
  }

  const [countValue, ttlValue] = result.result;
  const count = Number(countValue);
  const ttl = Number(ttlValue);
  if (!Number.isSafeInteger(count) || !Number.isSafeInteger(ttl)) {
    throw new Error("Upstash returned invalid rate-limit counters.");
  }

  if (count > limit) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(1, ttl)) },
      },
    );
  }

  return null;
}

export function getRateLimitIdentity(request: Request) {
  return getClientAddress(request);
}
