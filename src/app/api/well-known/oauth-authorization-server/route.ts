import { authorizationServerMetadata } from "@/lib/mcp/server";
import { config } from "@/lib/env";

export const dynamic = "force-dynamic";

/** RFC 8414 authorisation-server metadata. */
export async function GET() {
  return Response.json(authorizationServerMetadata(config.siteUrl), {
    headers: { "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}
