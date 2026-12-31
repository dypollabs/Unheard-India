/**
 * MCP credential resolution and authorisation.
 *
 * Two credential families, both individually revocable:
 *  - API keys: `ui_mcp_<random>`; only a SHA-256 hash is stored.
 *  - OAuth 2.1 access tokens: `ui_oat_<random>`; only a SHA-256 hash is stored.
 *
 * Every call resolves the *acting administrator* behind the credential and
 * re-checks permissions live. A credential can never exceed the role of the
 * person who issued it, and revoking that person's role takes effect on the next
 * call.
 */
import { and, eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { adminUsers, mcpApiKeys, mcpClients, oauthTokens } from "@/db/schema";
import { sha256 } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { config } from "@/lib/env";
import { MCP_SCOPES, canDelegateScope, roleCan, type McpScope, type Permission, type Role } from "@/lib/admin/rbac";
import type { AdminPrincipal } from "@/lib/admin/session";
import { AUTH_ERRORS, type AuthErrorCode } from "./protocol";

export interface McpPrincipal {
  clientId: string;
  clientSlug: string;
  clientName: string;
  kind: "api_key" | "oauth";
  credentialId: string;
  scopes: McpScope[];
  delegatedUserId: string;
  /** Snapshot of the acting administrator, used for service calls and audit. */
  actingUser: AdminPrincipal;
}

export type AuthOutcome =
  | { ok: true; principal: McpPrincipal }
  | { ok: false; code: AuthErrorCode; message: string; status: number };

const BEARER = /^Bearer\s+(.+)$/i;

export function isMcpScope(value: string): value is McpScope {
  return Object.prototype.hasOwnProperty.call(MCP_SCOPES, value);
}

export function hasScope(principal: McpPrincipal, scope: McpScope): boolean {
  if (!principal.scopes.includes(scope)) return false;
  // Defence in depth: the acting administrator must still hold every
  // application permission the scope maps to.
  return MCP_SCOPES[scope].every((permission: Permission) => roleCan(principal.actingUser.role, permission));
}

export function scopeDenied(scope: McpScope): { code: AuthErrorCode; message: string; status: number } {
  return {
    code: AUTH_ERRORS.insufficientScope,
    message: `This credential does not grant the ${scope} scope, or the acting administrator no longer holds the matching permission.`,
    status: 403,
  };
}

function acting(role: Role, id: string, username: string, displayName: string): AdminPrincipal {
  return {
    id,
    username,
    displayName,
    role,
    sessionId: "mcp",
    // A machine credential is not a browser session; MFA for the human was
    // established when the credential was issued. Access is still bounded by the
    // live role check in hasScope().
    mfaVerified: true,
    totpEnrolled: true,
  };
}

function withinAllowlist(allowlist: string[] | null, ip: string | null): boolean {
  if (!allowlist || allowlist.length === 0) return true;
  if (!ip) return false;
  return allowlist.some((entry) => entry.trim() === ip || (entry.endsWith("*") && ip.startsWith(entry.slice(0, -1))));
}

export async function resolveMcpPrincipal(request: Request, ip: string | null): Promise<AuthOutcome> {
  const header = request.headers.get("authorization") ?? "";
  const match = BEARER.exec(header);
  if (!match) {
    return { ok: false, code: AUTH_ERRORS.missing, message: "Provide a Bearer token (MCP API key or OAuth access token).", status: 401 };
  }
  const token = match[1].trim();
  if (!token.startsWith("ui_mcp_") && !token.startsWith("ui_oat_")) {
    return { ok: false, code: AUTH_ERRORS.invalid, message: "Unrecognised credential.", status: 401 };
  }

  const tokenHash = sha256(token);
  const db = await getDatabase();
  const now = new Date();

  if (token.startsWith("ui_mcp_")) {
    const [row] = await db
      .select({
        credentialId: mcpApiKeys.id,
        scopes: mcpApiKeys.scopes,
        expiresAt: mcpApiKeys.expiresAt,
        revokedAt: mcpApiKeys.revokedAt,
        clientId: mcpClients.id,
        clientSlug: mcpClients.slug,
        clientName: mcpClients.name,
        clientStatus: mcpClients.status,
        clientRevokedAt: mcpClients.revokedAt,
        allowlist: mcpClients.ipAllowlist,
        userId: adminUsers.id,
        username: adminUsers.username,
        displayName: adminUsers.displayName,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
      })
      .from(mcpApiKeys)
      .innerJoin(mcpClients, eq(mcpClients.id, mcpApiKeys.clientId))
      .innerJoin(adminUsers, eq(adminUsers.username, mcpApiKeys.createdBy))
      .where(and(eq(mcpApiKeys.keyHash, tokenHash), isNull(mcpApiKeys.revokedAt)))
      .limit(1);

    if (!row) return { ok: false, code: AUTH_ERRORS.invalid, message: "API key is not valid or has been revoked.", status: 401 };
    if (row.expiresAt && row.expiresAt.getTime() <= now.getTime()) {
      return { ok: false, code: AUTH_ERRORS.expired, message: "API key has expired.", status: 401 };
    }
    if (row.clientStatus !== "active" || row.clientRevokedAt) {
      return { ok: false, code: AUTH_ERRORS.clientDisabled, message: "This MCP client is disabled.", status: 403 };
    }
    if (!withinAllowlist(row.allowlist, ip)) {
      return { ok: false, code: AUTH_ERRORS.ipBlocked, message: "Requests from this network are not allowed for this client.", status: 403 };
    }
    if (!row.isActive) {
      return { ok: false, code: AUTH_ERRORS.revoked, message: "The administrator who issued this credential is deactivated.", status: 401 };
    }

    await db.update(mcpApiKeys).set({ lastUsedAt: now }).where(eq(mcpApiKeys.id, row.credentialId));
    await db.update(mcpClients).set({ lastUsedAt: now }).where(eq(mcpClients.id, row.clientId));

    return {
      ok: true,
      principal: {
        clientId: row.clientId,
        clientSlug: row.clientSlug,
        clientName: row.clientName,
        kind: "api_key",
        credentialId: row.credentialId,
        scopes: row.scopes.filter(isMcpScope).filter((scope) => canDelegateScope(row.role, scope)),
        delegatedUserId: row.userId,
        actingUser: acting(row.role, row.userId, row.username, row.displayName),
      },
    };
  }

  // OAuth access token.
  const [row] = await db
    .select({
      credentialId: oauthTokens.id,
      clientId: oauthTokens.clientId,
      scopes: oauthTokens.scopes,
      expiresAt: oauthTokens.expiresAt,
      revokedAt: oauthTokens.revokedAt,
      userId: adminUsers.id,
      username: adminUsers.username,
      displayName: adminUsers.displayName,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
      clientSlug: mcpClients.slug,
      clientName: mcpClients.name,
      clientStatus: mcpClients.status,
      allowlist: mcpClients.ipAllowlist,
    })
    .from(oauthTokens)
    .leftJoin(adminUsers, eq(adminUsers.id, oauthTokens.userId))
    .leftJoin(mcpClients, eq(mcpClients.slug, oauthTokens.clientId))
    .where(eq(oauthTokens.accessTokenHash, tokenHash))
    .limit(1);

  if (!row) return { ok: false, code: AUTH_ERRORS.invalid, message: "Access token is not valid or has been revoked.", status: 401 };
  if (row.revokedAt) return { ok: false, code: AUTH_ERRORS.revoked, message: "Access token has been revoked.", status: 401 };
  if (row.expiresAt.getTime() <= now.getTime()) return { ok: false, code: AUTH_ERRORS.expired, message: "Access token has expired.", status: 401 };
  if (!row.userId || !row.username || !row.role || !row.isActive) {
    return { ok: false, code: AUTH_ERRORS.revoked, message: "The delegating administrator is no longer active.", status: 401 };
  }
  if (row.clientStatus && row.clientStatus !== "active") {
    return { ok: false, code: AUTH_ERRORS.clientDisabled, message: "This MCP client is disabled.", status: 403 };
  }
  if (!withinAllowlist(row.allowlist ?? null, ip)) {
    return { ok: false, code: AUTH_ERRORS.ipBlocked, message: "Requests from this network are not allowed for this client.", status: 403 };
  }

  return {
    ok: true,
    principal: {
      clientId: row.clientId,
      clientSlug: row.clientSlug ?? row.clientId,
      clientName: row.clientName ?? row.clientId,
      kind: "oauth",
      credentialId: row.credentialId,
      scopes: row.scopes.filter(isMcpScope).filter((scope) => canDelegateScope(row.role as Role, scope)),
      delegatedUserId: row.userId,
      actingUser: acting(row.role as Role, row.userId, row.username, row.displayName ?? row.username),
    },
  };
}

/** Write tools are disabled globally by MCP_WRITE_DISABLED. */
export function writesEnabled(): boolean {
  return !config.mcpWriteDisabled;
}

export function requireWriteEnabled(): { ok: true } | { ok: false; code: string; message: string } {
  if (writesEnabled()) return { ok: true };
  return {
    ok: false,
    code: "write_disabled",
    message: "MCP write access is disabled by the operator (MCP_WRITE_DISABLED). Read tools remain available.",
  };
}

export { isSignedInAsOwner } from "./owner";
