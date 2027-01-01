import { NextResponse } from 'next/server';
import { ALL_MCP_SCOPES } from '@/server/mcp/policy';

export async function GET(request: Request) {
  const baseUrl = (process.env.OAUTH_ISSUER_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin).replace(/\/+$/, '');
  return NextResponse.json({
    resource: `${baseUrl}/mcp`,
    authorization_servers: [baseUrl],
    bearer_methods_supported: ['header'],
    scopes_supported: ALL_MCP_SCOPES,
    resource_documentation: `${baseUrl}/rstmc/mcp`,
  });
}
