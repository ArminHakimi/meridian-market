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
- No payment provider is connected. This learning version still has no real customer authentication or payment processing.

## Run locally

Requirements: Node.js 20.9 or later and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The storefront expects Supabase to be configured and will return clear errors if it is not.

## Connect Supabase

1. Create a Supabase project.
2. Run [`supabase/migrations/202611110001_initial_store.sql`](./supabase/migrations/202611110001_initial_store.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Restart the development server.

The service-role key is used only by server route handlers. Do not add a `NEXT_PUBLIC_` prefix, expose it to browser code, or commit `.env.local`. The storefront still has no customer authentication; do not deploy it with real customer data or real purchases until authentication and authorization are implemented.

## Connect OpenRouter

1. Create an OpenRouter account and an API key.
2. Set `OPENROUTER_API_KEY` in `.env.local`. The default `OPENROUTER_MODEL=openrouter/free` routes to an available free model that supports the request's tool-calling features; free-model availability and rate limits may vary.
3. Restart the app. The assistant will use OpenRouter and the server-side tools; if configured model calls fail, the API reports an error instead of silently switching to demo answers.

For vector RAG, set `OPENROUTER_EMBEDDING_MODEL` to an embedding model available through OpenRouter. The migration intentionally leaves embeddings empty because model dimensions vary. Run `npm run embed:chunks` to generate and store embeddings for chunks that do not have one yet; it uses the `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and `OPENROUTER_EMBEDDING_MODEL` values from `.env.local`. Run `npm run embed:chunks -- --refresh` to regenerate every chunk after changing embedding models; this makes additional embedding API calls. Keep the same embedding model for stored chunks and query embeddings. Without the embedding model configured, policy retrieval falls back to lexical matching over the Supabase chunks.

The model endpoint and tool loop run server-side. The model can search, retrieve, and read order status, but it has no order-creation tool. Only the explicit, confirmed checkout form can create an order.

## Deploy to Vercel

Import the project folder into Git, connect the repository to Vercel, add the same environment variables in the Vercel project settings, and deploy. Apply the Supabase migration before enabling Supabase variables. Do not add secrets to Git. In this learning version, orders have no real payment processing and there is no user authentication; add both before handling real customers.

## Checks

```bash
npm run lint
npm run build
```
