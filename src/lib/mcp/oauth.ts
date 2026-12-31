/**
 * OAuth 2.1 authorisation server for remote MCP clients.
 *
 * - Authorisation code + PKCE (S256 only; `plain` is rejected).
 * - Codes are single-use, 5-minute, bound to client and exact redirect URI.
 * - Access tokens live 15 minutes; refresh tokens 30 days and rotate on use.
 * - Only hashes of codes and tokens are stored; plaintext exists only in the
 *   response to the client that requested it.
 * - The consent screen is an authenticated admin page, so a token always names a
 *   human administrator and can never exceed that person's role.
 */
import { createHash } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import {
  adminUsers,
  mcpClients,
  oauthAuthorizationCodes,
  oauthClients,
  oauthTokens,
} from "@/db/schema";
import { randomToken, sha256 } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { MCP_SCOPES, canDelegateScope, type McpScope, type Role } from "@/lib/admin/rbac";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
export const AUTH_CODE_TTL_SECONDS = 5 * 60;

const ALL_SCOPES = Object.keys(MCP_SCOPES) as McpScope[];

export function isKnownScope(value: string): value is McpScope {
  return (ALL_SCOPES as string[]).includes(value);
}

export function parseScopes(raw: string | null | undefined): McpScope[] {
  if (!raw) return [];
  return [...new Set(raw.split(/[\s,]+/).filter(Boolean))].filter(isKnownScope);
}

export function base64Url(buffer: Buffer | Uint8Array): string {
  return Buffer.from(buffer).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** S256: BASE64URL(SHA256(ASCII(code_verifier))) === code_challenge. */
export function verifyPkce(codeVerifier: string, codeChallenge: string, method = "S256"): boolean {
  if (method !== "S256") return false;
  if (codeVerifier.length < 43 || codeVerifier.length > 128) return false;
  if (!/^[A-Za-z0-9\-._~]+$/.test(codeVerifier)) return false;
  const digest = base64Url(sha256Buffer(codeVerifier));
  return timingSafeEqualString(digest, codeChallenge);
}

function sha256Buffer(value: string): Uint8Array {
  return createHash("sha256").update(value).digest();
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

export interface OAuthClientRecord {
  clientId: string;
  clientName: string;
  redirectUris: string[];
  scopes: McpScope[];
  revokedAt: Date | null;
}

export async function getOAuthClient(clientId: string): Promise<OAuthClientRecord | null> {
  const db = await getDatabase();
  const [row] = await db.select().from(oauthClients).where(eq(oauthClients.clientId, clientId)).limit(1);
  if (!row) return null;
  return {
    clientId: row.clientId,
    clientName: row.clientName,
    redirectUris: row.redirectUris,
    scopes: row.scopes.filter(isKnownScope),
    revokedAt: row.revokedAt,
  };
}

/** Exact-match redirect URI validation — no prefix or wildcard matching. */
export function redirectUriAllowed(client: OAuthClientRecord, redirectUri: string): boolean {
  return client.redirectUris.includes(redirectUri);
}

export async function registerOAuthClient(input: {
  clientName: string;
  redirectUris: string[];
  scopes?: string[];
}): Promise<{ clientId: string; clientName: string; redirectUris: string[]; scopes: string[] }> {
  const db = await getDatabase();
  const clientId = `mcpc_${randomToken(16)}`;
  const scopes = parseScopes((input.scopes ?? ["archive:read"]).join(" "));

  await db.insert(oauthClients).values({
    clientId,
    clientName: input.clientName.slice(0, 120),
    redirectUris: input.redirectUris.slice(0, 10),
    scopes: scopes.length ? scopes : ["archive:read"],
    tokenEndpointAuthMethod: "none",
    isDynamic: true,
  });
  // Mirror into mcp_clients so the owner can enable, disable, restrict and audit
  // OAuth clients with the same controls as API-key clients.
  await db
    .insert(mcpClients)
    .values({
      slug: clientId,
      name: input.clientName.slice(0, 120),
      provider: "oauth",
      authType: "oauth",
      scopes: scopes.length ? scopes : ["archive:read"],
      status: "active",
      notes: "Registered through dynamic client registration.",
    })
    .onConflictDoNothing();

  return { clientId, clientName: input.clientName, redirectUris: input.redirectUris, scopes };
}

export function validateRedirectUriShape(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.hash) return false;
    if (parsed.protocol === "https:") return true;
    // Loopback redirects are allowed for native/desktop clients (RFC 8252).
    return parsed.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname);
  } catch {
    return false;
  }
}

export async function createAuthorizationCode(input: {
  clientId: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  scopes: string[];
}): Promise<string> {
  if (input.codeChallengeMethod !== "S256") throw new Error("unsupported_challenge_method");
  if (!input.codeChallenge || input.codeChallenge.length < 43) throw new Error("invalid_challenge");
  const db = await getDatabase();
  const code = `ui_code_${randomToken(24)}`;
  await db.insert(oauthAuthorizationCodes).values({
    codeHash: sha256(code),
    clientId: input.clientId,
    userId: input.userId,
    redirectUri: input.redirectUri,
    codeChallenge: input.codeChallenge,
    scopes: input.scopes,
    expiresAt: new Date(Date.now() + AUTH_CODE_TTL_SECONDS * 1000),
  });
  return code;
}

export interface TokenResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token?: string;
  scope: string;
}

export type OAuthError = { error: string; error_description: string; status: number };

async function issueTokens(input: {
  clientId: string;
  userId: string;
  scopes: string[];
  grantType: string;
  rotatedFrom?: string;
}): Promise<TokenResponse> {
  const db = await getDatabase();
  const accessToken = `ui_oat_${randomToken(32)}`;
  const refreshToken = `ui_ort_${randomToken(32)}`;
  const now = Date.now();
  await db.insert(oauthTokens).values({
    grantType: input.grantType,
    accessTokenHash: sha256(accessToken),
    refreshTokenHash: sha256(refreshToken),
    clientId: input.clientId,
    userId: input.userId,
    scopes: input.scopes,
    expiresAt: new Date(now + ACCESS_TOKEN_TTL_SECONDS * 1000),
    refreshExpiresAt: new Date(now + REFRESH_TOKEN_TTL_SECONDS * 1000),
    rotatedFrom: input.rotatedFrom ?? null,
  });
  return {
    access_token: accessToken,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_TTL_SECONDS,
    refresh_token: refreshToken,
    scope: input.scopes.join(" "),
  };
}

export async function exchangeAuthorizationCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}): Promise<TokenResponse | OAuthError> {
  const db = await getDatabase();
  const codeHash = sha256(input.code);
  const [row] = await db.select().from(oauthAuthorizationCodes).where(eq(oauthAuthorizationCodes.codeHash, codeHash)).limit(1);
  if (!row) return { error: "invalid_grant", error_description: "Authorisation code is not valid.", status: 400 };
  if (row.usedAt) return { error: "invalid_grant", error_description: "Authorisation code has already been used.", status: 400 };
  if (row.expiresAt.getTime() <= Date.now()) return { error: "invalid_grant", error_description: "Authorisation code has expired.", status: 400 };
  if (row.clientId !== input.clientId) return { error: "invalid_grant", error_description: "Code was issued to a different client.", status: 400 };
  if (row.redirectUri !== input.redirectUri) return { error: "invalid_grant", error_description: "redirect_uri does not match the authorisation request.", status: 400 };
  if (!verifyPkce(input.codeVerifier, row.codeChallenge)) {
    return { error: "invalid_grant", error_description: "PKCE verification failed.", status: 400 };
  }
  if (!row.userId) return { error: "invalid_grant", error_description: "Authorisation is no longer valid.", status: 400 };

  const client = await getOAuthClient(input.clientId);
  if (!client || client.revokedAt) return { error: "invalid_client", error_description: "Client is not registered or has been revoked.", status: 400 };

  const [user] = await db.select({ role: adminUsers.role, isActive: adminUsers.isActive }).from(adminUsers).where(eq(adminUsers.id, row.userId)).limit(1);
  if (!user?.isActive) return { error: "invalid_grant", error_description: "The authorising administrator is no longer active.", status: 400 };

  // Only scopes the administrator can actually exercise survive, even if the
  // client asked for more.
  const scopes = row.scopes.filter(isKnownScope).filter((scope) => canDelegateScope(user.role as Role, scope));

  // Single use: mark consumed before issuing.
  const consumed = await db
    .update(oauthAuthorizationCodes)
    .set({ usedAt: new Date() })
    .where(and(eq(oauthAuthorizationCodes.codeHash, codeHash), isNull(oauthAuthorizationCodes.usedAt)))
    .returning({ codeHash: oauthAuthorizationCodes.codeHash });
  if (!consumed.length) return { error: "invalid_grant", error_description: "Authorisation code has already been used.", status: 400 };

  return issueTokens({ clientId: input.clientId, userId: row.userId, scopes: scopes.length ? scopes : ["archive:read"], grantType: "authorization_code" });
}

export async function rotateRefreshToken(input: { refreshToken: string; clientId: string }): Promise<TokenResponse | OAuthError> {
  const db = await getDatabase();
  const refreshHash = sha256(input.refreshToken);
  const [row] = await db.select().from(oauthTokens).where(eq(oauthTokens.refreshTokenHash, refreshHash)).limit(1);
  if (!row) return { error: "invalid_grant", error_description: "Refresh token is not valid.", status: 400 };
  if (row.revokedAt) return { error: "invalid_grant", error_description: "Refresh token has been revoked.", status: 400 };
  if (row.clientId !== input.clientId) return { error: "invalid_grant", error_description: "Refresh token belongs to a different client.", status: 400 };
  if (!row.refreshExpiresAt || row.refreshExpiresAt.getTime() <= Date.now()) {
    return { error: "invalid_grant", error_description: "Refresh token has expired.", status: 400 };
  }
  if (!row.userId) return { error: "invalid_grant", error_description: "Delegated administrator no longer exists.", status: 400 };

  const [user] = await db.select({ role: adminUsers.role, isActive: adminUsers.isActive }).from(adminUsers).where(eq(adminUsers.id, row.userId)).limit(1);
  if (!user?.isActive) return { error: "invalid_grant", error_description: "The authorising administrator is no longer active.", status: 400 };

  // Rotation: revoke the whole prior record so the old access and refresh tokens
  // stop working immediately.
  const revoked = await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(oauthTokens.id, row.id), isNull(oauthTokens.revokedAt)))
    .returning({ id: oauthTokens.id });
  if (!revoked.length) return { error: "invalid_grant", error_description: "Refresh token has already been used.", status: 400 };

  const scopes = row.scopes.filter(isKnownScope).filter((scope) => canDelegateScope(user.role as Role, scope));
  return issueTokens({
    clientId: input.clientId,
    userId: row.userId,
    scopes: scopes.length ? scopes : ["archive:read"],
    grantType: "refresh_token",
    rotatedFrom: row.id,
  });
}

export async function revokeToken(token: string): Promise<boolean> {
  const db = await getDatabase();
  const hash = sha256(token);
  const byAccess = await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(oauthTokens.accessTokenHash, hash), isNull(oauthTokens.revokedAt)))
    .returning({ id: oauthTokens.id });
  if (byAccess.length) return true;
  const byRefresh = await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(oauthTokens.refreshTokenHash, hash), isNull(oauthTokens.revokedAt)))
    .returning({ id: oauthTokens.id });
  return byRefresh.length > 0;
}

export async function revokeClientSessions(clientId: string): Promise<number> {
  const db = await getDatabase();
  const revoked = await db
    .update(oauthTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(oauthTokens.clientId, clientId), isNull(oauthTokens.revokedAt)))
    .returning({ id: oauthTokens.id });
  return revoked.length;
}

export async function activeTokenCounts(): Promise<Map<string, number>> {
  const db = await getDatabase();
  const rows = await db
    .select({ clientId: oauthTokens.clientId, revokedAt: oauthTokens.revokedAt, expiresAt: oauthTokens.expiresAt })
    .from(oauthTokens);
  const now = Date.now();
  const map = new Map<string, number>();
  for (const row of rows) {
    if (row.revokedAt || row.expiresAt.getTime() <= now) continue;
    map.set(row.clientId, (map.get(row.clientId) ?? 0) + 1);
  }
  return map;
}

export function logOauthFailure(stage: string, detail?: Record<string, unknown>): void {
  logger.warn(`mcp.oauth.${stage}`, detail);
}
