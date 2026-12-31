import { protectedResourceMetadata } from "@/lib/mcp/server";
import { config } from "@/lib/env";

export const dynamic = "force-dynamic";

/** RFC 9728 protected resource metadata for the MCP endpoint. */
export async function GET() {
  return Response.json(protectedResourceMetadata(config.siteUrl), {
    headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}
