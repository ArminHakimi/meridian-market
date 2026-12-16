import { dispatchApiRequest } from "@/lib/server/api-gateway";

type GatewayContext = {
  params: Promise<{ path: string[] }>;
};

async function handle(request: Request, context: GatewayContext) {
  const { path } = await context.params;
  return dispatchApiRequest(request, path);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
