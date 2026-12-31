import type { NextRequest } from "next/server";
import { handleMcpGet, handleMcpOptions, handleMcpPost } from "@/lib/mcp/server";
import { clientIpFromHeaders } from "@/lib/request";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Master MCP endpoint (Streamable HTTP).
 *
 * Authentication: `Authorization: Bearer <MCP API key | OAuth access token>`.
 * Unauthenticated requests receive 401 with a `WWW-Authenticate` header pointing
 * at the protected-resource metadata, which is how MCP clients discover OAuth.
 */
export async function POST(request: NextRequest) {
  const ip = clientIpFromHeaders(request.headers);
  return handleMcpPost(request, ip);
}

export async function GET() {
  return handleMcpGet();
}

export async function OPTIONS(request: NextRequest) {
  return handleMcpOptions(request);
}
