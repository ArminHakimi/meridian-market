import OpenAI from "openai";

type DocumentChunk = {
  id: string;
  content: string;
  embedding: string | null;
};

const pageSize = 1000;
const refresh = process.argv.includes("--refresh");
const unexpectedArgs = process.argv.slice(2).filter((arg) => arg !== "--refresh");

if (unexpectedArgs.length > 0) {
  throw new Error(`Unknown argument: ${unexpectedArgs[0]}. Use --refresh to regenerate all embeddings.`);
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Set ${name} in .env.local.`);
  }
  return value;
}

const supabaseUrl = requireEnv("SUPABASE_URL");
const supabaseServiceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const openRouterApiKey = requireEnv("OPENROUTER_API_KEY");
const embeddingModel = requireEnv("OPENROUTER_EMBEDDING_MODEL");

const openRouterClient = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: openRouterApiKey,
});

async function requestSupabase(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const response = await fetch(
    `${supabaseUrl.replace(/\/$/, "")}/rest/v1/${path}`,
    {
      ...init,
      headers: {
        apikey: supabaseServiceRoleKey,
        Authorization: `Bearer ${supabaseServiceRoleKey}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase request failed (${response.status}): ${detail}`);
  }

  return response;
}

async function getDocumentChunks(): Promise<DocumentChunk[]> {
  const chunks: DocumentChunk[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const response = await requestSupabase(
      `document_chunks?select=id,content,embedding&order=id.asc&limit=${pageSize}&offset=${offset}`,
    );
    const page: unknown = await response.json();

    if (!Array.isArray(page)) {
      throw new Error("Supabase returned an invalid document_chunks response.");
    }

    for (const row of page) {
      if (
        !row ||
        typeof row !== "object" ||
        !("id" in row) ||
        typeof row.id !== "string" ||
        !("content" in row) ||
        typeof row.content !== "string" ||
        !("embedding" in row) ||
        (row.embedding !== null && typeof row.embedding !== "string")
      ) {
        throw new Error("Supabase returned an invalid document chunk.");
      }

      chunks.push({
        id: row.id,
        content: row.content,
        embedding: row.embedding,
      });
    }

    if (page.length < pageSize) return chunks;
  }
}

async function createEmbedding(content: string): Promise<string> {
  const response = await openRouterClient.embeddings.create({
    model: embeddingModel,
    input: content,
  });
  const embedding = response.data[0]?.embedding;

  if (!embedding?.length || !embedding.every(Number.isFinite)) {
    throw new Error("OpenRouter returned an invalid embedding.");
  }

  return `[${embedding.join(",")}]`;
}

async function storeEmbedding(
  chunk: DocumentChunk,
  embedding: string,
): Promise<void> {
  await requestSupabase(
    `document_chunks?id=eq.${encodeURIComponent(chunk.id)}`,
    {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ embedding }),
    },
  );
}

async function main(): Promise<void> {
  const chunks = await getDocumentChunks();
  const toEmbed = refresh
    ? chunks
    : chunks.filter((chunk) => chunk.embedding === null);

  if (toEmbed.length === 0) {
    console.log("No document chunks need embeddings.");
    return;
  }

  for (const [index, chunk] of toEmbed.entries()) {
    const embedding = await createEmbedding(chunk.content);
    await storeEmbedding(chunk, embedding);
    console.log(`Embedded chunk ${index + 1} of ${toEmbed.length}.`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
