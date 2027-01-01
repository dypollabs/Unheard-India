import { NextResponse } from 'next/server';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { hashIpForLogs, sha256Hex } from '@/lib/security';
import { buildMcpServer, type McpCallerContext } from '@/server/mcp/server';

export const runtime = 'nodejs';

async function authenticateMcpRequest(request: Request): Promise<McpCallerContext | null> {
  const db = getDb();
  if (!db) return null;

  const authHeader = request.headers.get('authorization');
  const apiKeyHeader = request.headers.get('x-mcp-api-key');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const presentedKey = apiKeyHeader?.trim() || (bearerToken?.startsWith('ui_mcp_') ? bearerToken : null);
  const ipHash = hashIpForLogs(request.headers.get('x-forwarded-for'));

  // Mode B: API-Key Authentication (SHA-256 hash lookup, revocation & expiry enforced)
  if (presentedKey) {
    const keyHash = sha256Hex(presentedKey);
    const rows = await db
      .select()
      .from(schema.mcpApiKeys)
      .where(and(eq(schema.mcpApiKeys.keyHash, keyHash), eq(schema.mcpApiKeys.status, 'active'), isNull(schema.mcpApiKeys.revokedAt)))
      .limit(1);
    const key = rows[0];
    if (!key) return null;
    if (key.expiresAt && key.expiresAt <= new Date()) return null;

    await db.update(schema.mcpApiKeys).set({ lastUsedAt: new Date() }).where(eq(schema.mcpApiKeys.id, key.id));

    return {
      actorId: key.createdBy,
      actorType: 'api_key_client',
      clientId: key.id,
      scopes: key.scopes,
      readOnly: key.readOnly,
      allowedCaseIds: key.allowedCaseIds,
      ipHash,
    };
  }

  // Mode A: OAuth 2.1 Bearer Access Token
  if (bearerToken) {
    const tokenHash = sha256Hex(bearerToken);
    const rows = await db
      .select()
      .from(schema.oauthAccessTokens)
      .where(
        and(
          eq(schema.oauthAccessTokens.tokenHash, tokenHash),
          isNull(schema.oauthAccessTokens.revokedAt),
          gt(schema.oauthAccessTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);
    const tok = rows[0];
    if (!tok) return null;

    await db.update(schema.oauthAccessTokens).set({ lastUsedAt: new Date() }).where(eq(schema.oauthAccessTokens.id, tok.id));

    return {
      actorId: tok.userId,
      actorType: 'oauth_client',
      clientId: tok.clientId,
      scopes: tok.scopes,
      readOnly: false,
      allowedCaseIds: null,
      ipHash,
    };
  }

  return null;
}

async function handleMcp(request: Request) {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin).replace(/\/+$/, '');
  const db = getDb();
  if (!db) {
    return NextResponse.json(
      {
        error: 'mcp_unconfigured',
        message: 'Master MCP requires DATABASE_URL to validate OAuth tokens and hashed API keys.',
      },
      { status: 503 },
    );
  }

  const caller = await authenticateMcpRequest(request);
  if (!caller) {
    return new NextResponse(
      JSON.stringify({ error: 'unauthorized', message: 'Valid OAuth 2.1 bearer token or MCP API key required.' }),
      {
        status: 401,
        headers: {
          'Content-Type': 'application/json',
          'WWW-Authenticate': `Bearer resource_metadata="${baseUrl}/.well-known/oauth-protected-resource"`,
        },
      },
    );
  }

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  const server = buildMcpServer(caller);
  await server.connect(transport);
  return transport.handleRequest(request);
}

export async function POST(request: Request) {
  return handleMcp(request);
}

export async function GET(request: Request) {
  return handleMcp(request);
}

export async function DELETE(request: Request) {
  return handleMcp(request);
}
