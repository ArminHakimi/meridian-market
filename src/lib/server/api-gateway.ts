import "server-only";

import { NextResponse } from "next/server";
import * as accountOrders from "@/lib/server/api-handlers/account-orders";
import * as accountProfile from "@/lib/server/api-handlers/account-profile";
import * as assistant from "@/lib/server/api-handlers/assistant";
import * as orders from "@/lib/server/api-handlers/orders";
import * as products from "@/lib/server/api-handlers/products";
import * as returns from "@/lib/server/api-handlers/returns";
import * as staffOrderUpdate from "@/lib/server/api-handlers/staff-order-update";
import * as staffOrders from "@/lib/server/api-handlers/staff-orders";
import * as staffReturnDecision from "@/lib/server/api-handlers/staff-return-decision";
import * as staffReturns from "@/lib/server/api-handlers/staff-returns";
import { getCustomerIdentity } from "@/lib/server/customer-auth";
import { getStaffEmail } from "@/lib/server/staff-auth";
import { enforceRateLimit, getRateLimitIdentity } from "@/lib/server/api-rate-limit";

type RouteParams = Record<string, string>;
type GatewayHandler = (
  request: Request,
  params: RouteParams,
) => Promise<Response>;
type AccessPolicy = "public" | "customer" | "staff";
type LimitGroup =
  | "public-read"
  | "order-write"
  | "return-write"
  | "assistant"
  | "customer"
  | "staff";

type GatewayEndpoint = {
  match: (segments: string[]) => RouteParams | null;
  access: AccessPolicy;
  limitGroup: LimitGroup;
  limit: number;
  methods: Partial<Record<string, GatewayHandler>>;
};

function exactPath(...expected: string[]) {
  return (segments: string[]) =>
    segments.length === expected.length &&
    segments.every((segment, index) => segment === expected[index])
      ? {}
      : null;
}

const endpoints: GatewayEndpoint[] = [
  {
    match: exactPath("products"),
    access: "public",
    limitGroup: "public-read",
    limit: 60,
    methods: { GET: () => products.GET() },
  },
  {
    match: exactPath("orders"),
    access: "public",
    limitGroup: "order-write",
    limit: 10,
    methods: { POST: (request) => orders.POST(request) },
  },
  {
    match: exactPath("assistant"),
    access: "public",
    limitGroup: "assistant",
    limit: 5,
    methods: { POST: (request) => assistant.POST(request) },
  },
  {
    match: exactPath("returns"),
    access: "public",
    limitGroup: "return-write",
    limit: 10,
    methods: { POST: (request) => returns.POST(request) },
  },
  {
    match: exactPath("account", "orders"),
    access: "customer",
    limitGroup: "customer",
    limit: 30,
    methods: { GET: () => accountOrders.GET() },
  },
  {
    match: exactPath("account", "profile"),
    access: "customer",
    limitGroup: "customer",
    limit: 30,
    methods: {
      GET: () => accountProfile.GET(),
      PUT: (request) => accountProfile.PUT(request),
    },
  },
  {
    match: exactPath("staff", "orders"),
    access: "staff",
    limitGroup: "staff",
    limit: 60,
    methods: { GET: () => staffOrders.GET() },
  },
  {
    match: (segments) =>
      segments.length === 3 &&
      segments[0] === "staff" &&
      segments[1] === "orders"
        ? { orderNumber: segments[2] }
        : null,
    access: "staff",
    limitGroup: "staff",
    limit: 60,
    methods: {
      PATCH: (request, params) =>
        staffOrderUpdate.PATCH(request, {
          params: Promise.resolve({ orderNumber: params.orderNumber }),
        }),
    },
  },
  {
    match: exactPath("staff", "returns"),
    access: "staff",
    limitGroup: "staff",
    limit: 60,
    methods: { GET: () => staffReturns.GET() },
  },
  {
    match: (segments) =>
      segments.length === 3 &&
      segments[0] === "staff" &&
      segments[1] === "returns"
        ? { id: segments[2] }
        : null,
    access: "staff",
    limitGroup: "staff",
    limit: 60,
    methods: {
      PATCH: (request, params) =>
        staffReturnDecision.PATCH(request, {
          params: Promise.resolve({ id: params.id }),
        }),
    },
  },
];

function methodNotAllowed(methods: string[]) {
  return NextResponse.json(
    { error: "Method not allowed." },
    { status: 405, headers: { Allow: methods.join(", ") } },
  );
}

export async function dispatchApiRequest(request: Request, segments: string[]) {
  const endpoint = endpoints
    .map((candidate) => ({ candidate, params: candidate.match(segments) }))
    .find((match) => match.params !== null);

  if (!endpoint || !endpoint.params) {
    return NextResponse.json({ error: "API endpoint was not found." }, { status: 404 });
  }

  const handler = endpoint.candidate.methods[request.method];
  if (!handler) {
    return methodNotAllowed(Object.keys(endpoint.candidate.methods));
  }

  let customerId: string | null = null;
  let staffEmail: string | null = null;
  if (endpoint.candidate.access === "customer") {
    customerId = (await getCustomerIdentity())?.id ?? null;
  } else if (endpoint.candidate.access === "staff") {
    staffEmail = await getStaffEmail();
  }

  const identity =
    endpoint.candidate.access === "customer"
      ? customerId ?? getRateLimitIdentity(request)
      : endpoint.candidate.access === "staff"
        ? staffEmail ?? getRateLimitIdentity(request)
        : getRateLimitIdentity(request);

  let limitResponse: NextResponse | null;
  try {
    limitResponse = await enforceRateLimit(
      request,
      endpoint.candidate.limitGroup,
      identity,
      endpoint.candidate.limit,
    );
  } catch (error) {
    console.error("API rate limiting failed.", error);
    return NextResponse.json(
      { error: "API rate limiting is temporarily unavailable." },
      { status: 503 },
    );
  }
  if (limitResponse) return limitResponse;

  if (endpoint.candidate.access === "customer" && !customerId) {
    return NextResponse.json({ error: "Sign in to access this API." }, { status: 401 });
  }
  if (endpoint.candidate.access === "staff" && !staffEmail) {
    return NextResponse.json({ error: "Staff sign-in is required." }, { status: 401 });
  }

  return handler(request, endpoint.params);
}
