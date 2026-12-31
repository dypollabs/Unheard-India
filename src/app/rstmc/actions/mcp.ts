"use server";

import { revalidatePath } from "next/cache";
import { eq, isNull } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { mcpApiKeys, mcpClients, oauthClients, oauthTokens } from "@/db/schema";
import { requirePermission } from "@/lib/admin/session";
import { canDelegateScope, MCP_SCOPES, type McpScope } from "@/lib/admin/rbac";
import { randomToken, sha256 } from "@/lib/crypto";
import { writeAudit } from "@/lib/audit";
import { registerOAuthClient, revokeClientSessions, validateRedirectUriShape, parseScopes } from "@/lib/mcp/oauth";
import { logger, errorContext } from "@/lib/logger";
import type { ActionState } from "@/components/admin/action-form";

function selectedScopes(formData: FormData): string[] {
  return formData
    .getAll("scopes")
    .map((value) => String(value))
    .filter((value): value is McpScope => Object.prototype.hasOwnProperty.call(MCP_SCOPES, value));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

export async function createClientAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const name = String(formData.get("name") ?? "").trim();
    const provider = String(formData.get("provider") ?? "generic");
    const authType = String(formData.get("authType") ?? "api_key") === "oauth" ? "oauth" : "api_key";
    const scopes = selectedScopes(formData) as McpScope[];

    if (name.length < 3) return { error: "Give the client a descriptive name (at least 3 characters)." };
    if (!scopes.length) return { error: "Select at least one scope." };
    const refused = scopes.filter((scope) => !canDelegateScope(principal.role, scope));
    if (refused.length) {
      return { error: `Your role cannot delegate: ${refused.join(", ")}. A credential can never grant more than its issuer holds.` };
    }

    const db = await getDatabase();
    const slug = `${slugify(name)}-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6)}`;
    const [created] = await db
      .insert(mcpClients)
      .values({
        slug,
        name: name.slice(0, 120),
        provider: ["chatgpt", "claude", "grok", "generic"].includes(provider) ? provider : "generic",
        authType,
        scopes,
        status: "active",
        createdBy: principal.username,
      })
      .returning({ id: mcpClients.id });

    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "mcp.client_created",
      targetType: "mcp_client",
      targetId: created.id,
      metadata: { slug, authType, scopes },
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: `Client "${name}" registered (${slug}). Now issue an API key${authType === "oauth" ? " or register an OAuth redirect" : ""}.` };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage integrations." };
    logger.error("mcp.client_create_failed", errorContext(error));
    return { error: "The client could not be registered." };
  }
}

export async function createApiKeyAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const clientId = String(formData.get("clientId") ?? "");
    const label = String(formData.get("label") ?? "").trim() || "default";
    const expiresInDays = Number(formData.get("expiresInDays") ?? 0);
    const requested = selectedScopes(formData) as McpScope[];

    const db = await getDatabase();
    const [client] = await db.select().from(mcpClients).where(eq(mcpClients.id, clientId)).limit(1);
    if (!client) return { error: "Unknown MCP client." };
    if (client.revokedAt) return { error: "That client has been revoked; create a new one." };

    const scopes = requested.length ? requested : client.scopes.filter((scope): scope is McpScope => Object.prototype.hasOwnProperty.call(MCP_SCOPES, scope));
    const outsideClient = scopes.filter((scope) => !client.scopes.includes(scope));
    if (outsideClient.length) return { error: `These scopes are not granted to the client: ${outsideClient.join(", ")}.` };
    const refused = scopes.filter((scope) => !canDelegateScope(principal.role, scope));
    if (refused.length) return { error: `Your role cannot delegate: ${refused.join(", ")}.` };
    if (!scopes.length) return { error: "Select at least one scope for the key." };

    const secret = `ui_mcp_${randomToken(24)}`;
    const expiresAt = expiresInDays > 0 ? new Date(Date.now() + Math.min(expiresInDays, 365) * 24 * 60 * 60 * 1000) : null;

    await db.insert(mcpApiKeys).values({
      clientId: client.id,
      label: label.slice(0, 80),
      keyPrefix: secret.slice(0, 14),
      keyHash: sha256(secret),
      scopes,
      createdBy: principal.username,
      expiresAt,
    });

    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "mcp.api_key_created",
      targetType: "mcp_client",
      targetId: client.id,
      metadata: { label, scopes, expiresAt: expiresAt?.toISOString() ?? null },
    });
    revalidatePath("/rstmc/mcp");
    return {
      ok: true,
      message: `API key created for ${client.name}. Copy it now — it is shown once and only a hash is stored:\n\n${secret}`,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage integrations." };
    logger.error("mcp.api_key_create_failed", errorContext(error));
    return { error: "The API key could not be created." };
  }
}

export async function revokeApiKeyAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const keyId = String(formData.get("keyId") ?? "");
    const db = await getDatabase();
    const updated = await db
      .update(mcpApiKeys)
      .set({ revokedAt: new Date() })
      .where(eq(mcpApiKeys.id, keyId))
      .returning({ clientId: mcpApiKeys.clientId, label: mcpApiKeys.label });
    if (!updated.length) return { error: "That key no longer exists." };
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "mcp.api_key_revoked",
      targetType: "mcp_client",
      targetId: updated[0].clientId,
      metadata: { label: updated[0].label },
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: "Key revoked. Requests using it now fail immediately." };
  } catch (error) {
    logger.error("mcp.api_key_revoke_failed", errorContext(error));
    return { error: "The key could not be revoked." };
  }
}

export async function toggleClientAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const clientId = String(formData.get("clientId") ?? "");
    const enable = String(formData.get("enable") ?? "") === "true";
    const db = await getDatabase();
    await db
      .update(mcpClients)
      .set({ status: enable ? ("active" as const) : ("revoked" as const), revokedAt: enable ? null : new Date() })
      .where(eq(mcpClients.id, clientId));
    if (!enable) await revokeClientSessions(clientId);
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: enable ? "mcp.client_enabled" : "mcp.client_disabled",
      targetType: "mcp_client",
      targetId: clientId,
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: enable ? "Client re-enabled." : "Client disabled and its OAuth sessions revoked. API keys remain revoked." };
  } catch (error) {
    logger.error("mcp.client_toggle_failed", errorContext(error));
    return { error: "The client could not be updated." };
  }
}

export async function registerRedirectAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const clientName = String(formData.get("clientName") ?? "").trim();
    const uris = String(formData.get("redirectUris") ?? "")
      .split(/[\s,]+/)
      .map((value) => value.trim())
      .filter(Boolean);
    const scopes = parseScopes(selectedScopes(formData).join(" "));

    if (clientName.length < 3) return { error: "Provide a client name." };
    if (!uris.length) return { error: "Provide at least one redirect URI." };
    const bad = uris.filter((uri) => !validateRedirectUriShape(uri));
    if (bad.length) return { error: `Redirect URIs must be https (or loopback http) with no fragment: ${bad.join(", ")}` };
    const refused = scopes.filter((scope) => !canDelegateScope(principal.role, scope));
    if (refused.length) return { error: `Your role cannot delegate: ${refused.join(", ")}.` };

    const created = await registerOAuthClient({
      clientName,
      redirectUris: uris,
      scopes: scopes.length ? scopes : ["archive:read"],
    });
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "oauth.client_registered",
      targetType: "oauth_client",
      targetId: created.clientId,
      metadata: { redirectUris: uris },
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: `OAuth client "${clientName}" registered. Client ID: ${created.clientId}` };
  } catch (error) {
    logger.error("mcp.oauth_client_register_failed", errorContext(error));
    return { error: "The OAuth client could not be registered." };
  }
}

export async function revokeOAuthClientAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const clientId = String(formData.get("clientId") ?? "");
    const db = await getDatabase();
    await db.update(oauthClients).set({ revokedAt: new Date() }).where(eq(oauthClients.clientId, clientId));
    const revoked = await revokeClientSessions(clientId);
    await db.update(mcpClients).set({ status: "revoked", revokedAt: new Date() }).where(eq(mcpClients.slug, clientId));
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "oauth.client_revoked",
      targetType: "oauth_client",
      targetId: clientId,
      metadata: { tokensRevoked: revoked },
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: `OAuth client revoked and ${revoked} active token(s) invalidated.` };
  } catch (error) {
    logger.error("mcp.oauth_client_revoke_failed", errorContext(error));
    return { error: "The OAuth client could not be revoked." };
  }
}

export async function emergencyRevokeAllAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("integrations.manage");
    const confirm = String(formData.get("confirm") ?? "");
    if (confirm !== "REVOKE ALL") return { error: 'Type REVOKE ALL exactly to confirm.' };

    const db = await getDatabase();
    const clients = await db.select({ id: mcpClients.id, slug: mcpClients.slug }).from(mcpClients);
    let tokens = 0;
    for (const client of clients) tokens += await revokeClientSessions(client.slug);
    const oauth = await db.select({ clientId: oauthClients.clientId }).from(oauthClients);
    for (const client of oauth) await revokeClientSessions(client.clientId);
    await db.update(oauthTokens).set({ revokedAt: new Date() }).where(isNull(oauthTokens.revokedAt));
    await db.update(oauthClients).set({ revokedAt: new Date() });
    await db.update(mcpApiKeys).set({ revokedAt: new Date() });
    await db.update(mcpClients).set({ status: "revoked", revokedAt: new Date() });

    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "mcp.emergency_revoke_all",
      targetType: "mcp_client",
      targetId: null,
      metadata: { clients: clients.length, tokens },
    });
    revalidatePath("/rstmc/mcp");
    return { ok: true, message: `All MCP clients, API keys and OAuth tokens revoked (${clients.length} clients, ${tokens} tokens).` };
  } catch (error) {
    logger.error("mcp.emergency_revoke_failed", errorContext(error));
    return { error: "The emergency revocation did not complete. Check the audit log and retry." };
  }
}
