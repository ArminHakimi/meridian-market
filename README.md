# Meridian Market

A small, realistic e-commerce learning project: customers can browse a sample catalog, ask an AI shopping/support assistant product and policy questions, check a delivery, and build an order. Checkout is human-in-the-loop: the customer reviews the items, address, and total and explicitly confirms before the app creates the order.

## What is implemented

- Next.js storefront with category filters, product search, a shopping bag, and checkout.
- Assistant support for live product discovery, policy retrieval, and order lookup through server-side tools.
- OpenRouter chat-completions integration through the OpenAI JavaScript SDK, with server-side, allowlisted read-only tools:
  - `search_products` reads the catalog.
  - `search_store_knowledge` retrieves policy/product-guide passages.
  - `get_order_status` requires both the order number and checkout email.
- Supabase REST integration for the live catalog, vector retrieval, order lookup, and confirmed order creation.
- A Supabase migration with sample products, RAG documents/chunks, row-level security, and a stock-checked order RPC.
- A LangGraph return-request workflow that validates an order, pauses for staff approval, and resumes to record the decision using a PostgreSQL checkpointer.
- Customer email-magic-link sign-in and account-linked order history.
- No payment provider is connected; checkout is still a learning demo with no payment processing.

## Run locally

Requirements: Node.js 20.9 or later and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The storefront expects Supabase to be configured and will return clear errors if it is not.

## Connect Supabase

1. Create a Supabase project.
2. Run [`supabase/migrations/202611110001_initial_store.sql`](./supabase/migrations/202611110001_initial_store.sql), [`supabase/migrations/202611170001_return_approvals.sql`](./supabase/migrations/202611170001_return_approvals.sql), [`supabase/migrations/202611180001_customer_accounts.sql`](./supabase/migrations/202611180001_customer_accounts.sql), and [`supabase/migrations/202611180002_customer_profiles.sql`](./supabase/migrations/202611180002_customer_profiles.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set the Supabase URL, service-role key, publishable key, and `SUPABASE_STAFF_EMAILS`.
4. Set `LANGGRAPH_DATABASE_URL` to the Supabase PostgreSQL connection string. LangGraph creates its checkpoint tables in the private `langgraph_checkpoints` schema on first use, so this connection must be able to create tables.
5. In Supabase Auth, enable email sign-in and customer sign-ups, provision staff users, and add `http://localhost:3000/auth/callback` plus your production callback URL to the allowed redirect URLs.
6. Restart the development server.
7. Create an Upstash Redis database and set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in `.env.local`. These are required for API gateway rate limiting.

The service-role key is used only by server route handlers. Do not add a `NEXT_PUBLIC_` prefix, expose it to browser code, or commit `.env.local`. In production, customer accounts and staff review use the publishable key and server-verified Supabase Auth sessions. This demo still has no payment processing.

The customer account page at `/account` uses email magic links and lets customers save their name and delivery address for checkout, view orders placed with their verified email, and claim matching guest orders. Guest checkout remains available; orders placed while signed in are linked to the account. The staff review portal is at `/staff/returns`; only emails listed in `SUPABASE_STAFF_EMAILS` can review requests, and staff users must be provisioned in Supabase Auth. The publishable key is safe for browser use; never use the service-role key for sign-in. Enable customer sign-ups, configure a production email provider, and use a production callback URL before deployment.

## API gateway

The API is exposed through one Next.js App Router catch-all handler at
`/api/gateway/{existing API path}`. For example, use
`/api/gateway/products`, `/api/gateway/orders`, and
`/api/gateway/staff/orders`. The former direct `/api/*` endpoints are no longer
available. Customer and staff routes verify Supabase session claims; staff
access is additionally restricted by `SUPABASE_STAFF_EMAILS`.

The gateway uses Upstash Redis fixed-window limits per minute: 60 requests for
public catalog reads, 10 for order and return submissions, 30 for customer
account routes, 60 for staff routes, and 5 for assistant requests. Customer and
staff limits are keyed by their verified identity; public limits use the client
IP. If Upstash is missing or unavailable, the gateway returns an error rather
than silently accepting unmetered traffic.

When running `npm run dev`, the customer and staff APIs use fixed local test
identities and skip Supabase session checks; the Proxy also skips session
refresh. This bypass is limited to `NODE_ENV=development`. Production continues
to verify Supabase claims and enforce the staff allowlist. Do not expose or
deploy a development server. Upstash rate limiting remains enabled in
development.

## Connect OpenRouter

1. Create an OpenRouter account and an API key.
2. Set `OPENROUTER_API_KEY` in `.env.local`. The default `OPENROUTER_MODEL=openrouter/free` routes to an available free model that supports the request's tool-calling features; free-model availability and rate limits may vary.
3. Restart the app. The assistant will use OpenRouter and the server-side tools; if configured model calls fail, the API reports an error instead of silently switching to demo answers.

For vector RAG, set `OPENROUTER_EMBEDDING_MODEL` to an embedding model available through OpenRouter. The migration intentionally leaves embeddings empty because model dimensions vary. Run `npm run embed:chunks` to generate and store embeddings for chunks that do not have one yet; it uses the `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and `OPENROUTER_EMBEDDING_MODEL` values from `.env.local`. Run `npm run embed:chunks -- --refresh` to regenerate every chunk after changing embedding models; this makes additional embedding API calls. Keep the same embedding model for stored chunks and query embeddings. Without the embedding model configured, policy retrieval falls back to lexical matching over the Supabase chunks.

The model endpoint and tool loop run server-side. The model can search, retrieve, and read order status, but it has no order-creation tool. Only the explicit, confirmed checkout form can create an order.

## LangSmith observability

LangSmith tracing is optional and disabled by default. Create a free LangSmith
account and API key, then set `LANGSMITH_TRACING=true` and `LANGSMITH_API_KEY`
in `.env.local`. The example project destination is `LANGSMITH_PROJECT`; if
your workspace uses agents and environments, configure
`LANGSMITH_AGENT_ID` and `LANGSMITH_AGENT_ENVIRONMENT` instead, and remove
`LANGSMITH_PROJECT`. Set `LANGSMITH_ENDPOINT` too if your account uses a
non-default region. Restart the app after changing environment variables.

The assistant's overall request, tool executions, OpenRouter chat calls, and
embedding calls are traced. Emails and Meridian order numbers are redacted
before traces are sent. Conversation and retrieved store content may still be
included in traces, so do not enable tracing for data you are not allowed to
send to LangSmith. `LANGSMITH_TRACING_BACKGROUND=false` makes traced functions
wait for trace submission, which is more reliable for serverless deployments
but can add response latency. Review your LangSmith workspace's current free
plan usage and retention limits in its dashboard.

## Return approval workflow

Customers can submit a request at `/returns` with their order number, checkout email, and reason. A LangGraph workflow verifies the order details, saves a pending request, pauses at a human-review interrupt, and resumes when an authenticated staff member approves or rejects it. Workflow state is persisted in PostgreSQL so it survives server restarts.

The app's order schema does not record an actual delivery date and no payment or returns provider is connected. Staff must verify policy eligibility themselves; approving a request only records the decision and does not create a shipping label or issue a refund. The migration limits each order to one pending request at a time.

## Deploy to Vercel

Import the project folder into Git, connect the repository to Vercel, add the environment variables in the Vercel project settings, and deploy with the Node.js runtime. Apply all Supabase migrations, configure Supabase Auth redirect URLs and email delivery, and use a PostgreSQL connection string compatible with your deployment. Do not add secrets to Git. This learning version has no payment processing; add it before handling real purchases.

## Checks

```bash
npm run lint
npm run build
```

## Agent evaluations

The eval runner is adapter-based so additional agents can be added without
changing the runner. The Meridian assistant is currently the only LLM agent;
the return-approval LangGraph is a human-review workflow, not an LLM agent.

Start the app with its Supabase and OpenRouter settings, then run the assistant
evals in another terminal:

```bash
npm run dev
npm run eval -- --agent assistant
```

The default run checks tool usage, returned products and citations, and whether
the assistant asks for both order details before looking up an order. It also
uses an OpenRouter model as a judge for helpfulness, instruction-following, and
grounding. The judge model defaults to `OPENROUTER_EVAL_MODEL`, then
`OPENROUTER_MODEL`, then `openrouter/free`; judge calls use the configured
`OPENROUTER_API_KEY` and incur additional model usage. Eval prompts and
responses are sent to OpenRouter for judging.

Use `npm run eval -- --agent assistant --deterministic-only` to skip judge calls,
or set `EVAL_ASSISTANT_URL` if the app is running at a different URL. Add a new
adapter under `scripts/evals/agents/` and its cases under
`scripts/evals/cases/` to evaluate another agent.
