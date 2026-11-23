/**
 * DEV ONLY: runs the TypeScript tools directly so scripts/check_tool_parity.mjs can
 * compare them with the Python Cloud Functions. Returns 404 in production.
 */
import { get_product, search_catalog, search_products, store_info } from "@/lib/assistant/tools";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") return new Response("Not found", { status: 404 });
  const { tool, args } = (await request.json()) as { tool: string; args: Record<string, unknown> };
  const run: Record<string, (a: never) => unknown> = { search_products, search_catalog, get_product, store_info };
  if (!run[tool]) return Response.json({ error: `unknown tool ${tool}` }, { status: 400 });
  return Response.json(run[tool](args as never));
}
