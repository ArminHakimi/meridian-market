import type { KnowledgeChunk } from "@/lib/store";
import { isSupabaseConfigured, supabaseRequest } from "@/lib/server/supabase";
import { fetchActiveProducts } from "@/lib/server/products";
import {
  isValidEmail,
  isValidOrderNumber,
  normalizeEmail,
  normalizeOrderNumber,
} from "@/lib/server/validation";
import { getOpenRouterClient } from "./openrouter";

type DatabaseChunk = {
  title: string;
  source: string;
  content: string;
  similarity: number;
};

type DatabaseOrder = {
  order_number: string;
  status: string;
  tracking_number: string | null;
  estimated_delivery: string | null;
};

async function findProducts(query: string, maxPrice?: number) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Product search is unavailable.");
  }

  const catalog = await fetchActiveProducts();

  return catalog
    .filter((product) => product.stock > 0 && product.price <= (maxPrice ?? Infinity))
    .map((product) => ({
      product,
      score: words.reduce(
        (score, word) =>
          score +
          Number(product.name.toLowerCase().includes(word)) * 3 +
          Number(product.category.toLowerCase().includes(word)) * 2 +
          Number(product.description.toLowerCase().includes(word)),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
    .slice(0, 4)
    .map(({ product }) => product);
}

async function searchKnowledge(query: string): Promise<KnowledgeChunk[]> {
  const embeddingModel = process.env.OPENROUTER_EMBEDDING_MODEL;
  if (isSupabaseConfigured() && process.env.OPENROUTER_API_KEY && embeddingModel) {
    const embeddingResponse = await getOpenRouterClient().embeddings.create({
      model: embeddingModel,
      input: query,
    });
    const embedding = embeddingResponse.data[0]?.embedding;
    if (!embedding) throw new Error("OpenRouter returned no query embedding.");

    const matches = await supabaseRequest<DatabaseChunk[]>(
      "rpc/match_document_chunks",
      {
        method: "POST",
        body: JSON.stringify({ query_embedding: embedding, match_count: 3 }),
      },
    );
    return matches.map((match) => ({
      title: match.title,
      source: match.source,
      content: match.content,
    }));
  }

  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Knowledge search is unavailable.");
  }

  const chunks = await supabaseRequest<
    {
      content: string;
      documents: { title: string; source: string };
    }[]
  >(
    "document_chunks?select=content,documents(title,source)&order=chunk_index.asc&limit=100",
  );
  const words = query.toLowerCase().split(/\W+/).filter((word) => word.length > 2);
  return chunks
    .map((entry) => {
      const chunk = {
        title: entry.documents.title,
        source: entry.documents.source,
        content: entry.content,
      };
      return {
        chunk,
        score: words.reduce(
          (score, word) =>
            score +
            Number(chunk.title.toLowerCase().includes(word)) * 3 +
            Number(chunk.content.toLowerCase().includes(word)),
          0,
        ),
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ chunk }) => chunk);
}

async function lookupOrder(orderNumber: string, email: string) {
  if (isSupabaseConfigured()) {
    const query = new URLSearchParams({
      select: "order_number,status,tracking_number,estimated_delivery",
      order_number: `eq.${normalizeOrderNumber(orderNumber)}`,
      customer_email: `eq.${normalizeEmail(email)}`,
      limit: "1",
    });
    const [order] = await supabaseRequest<DatabaseOrder[]>(`orders?${query}`);
    return order ?? null;
  }
  return null;
}

export async function executeTool(name: string, args: Record<string, unknown>) {
  if (name === "search_products") {
    const query = typeof args.query === "string" ? args.query : "";
    const maxPrice =
      typeof args.max_price === "number" && Number.isFinite(args.max_price)
        ? args.max_price
        : undefined;
    const products = await findProducts(query, maxPrice);
    return { products, count: products.length };
  }

  if (name === "search_store_knowledge") {
    const query = typeof args.query === "string" ? args.query : "";
    const chunks = await searchKnowledge(query);
    return {
      matches: chunks,
      citations: chunks.map(({ title, source }) => ({ title, source })),
    };
  }

  if (name === "get_order_status") {
    const orderNumber =
      typeof args.order_number === "string" ? args.order_number : "";
    const email = typeof args.email === "string" ? args.email : "";
    if (!isValidOrderNumber(orderNumber) || !isValidEmail(email)) {
      return { error: "A valid order number and checkout email are required." };
    }
    const order = await lookupOrder(orderNumber, email);
    return order
      ? { order }
      : { error: "No order matches that number and checkout email." };
  }

  throw new Error(`Unsupported assistant tool: ${name}`);
}
