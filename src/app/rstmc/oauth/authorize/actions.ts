"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/lib/admin/session";
import { createAuthorizationCode, getOAuthClient, parseScopes, redirectUriAllowed } from "@/lib/mcp/oauth";
import { writeAudit } from "@/lib/audit";
import { logger, errorContext } from "@/lib/logger";

function appendQuery(base: string, params: Record<string, string>): string {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  return url.toString();
}

export async function approveConsentAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const clientId = String(formData.get("clientId") ?? "").slice(0, 120);
  const redirectUri = String(formData.get("redirectUri") ?? "").slice(0, 500);
  const codeChallenge = String(formData.get("codeChallenge") ?? "").slice(0, 200);
  const state = String(formData.get("state") ?? "").slice(0, 200);
  const scopes = parseScopes(String(formData.get("scope") ?? ""));

  const client = await getOAuthClient(clientId);
  if (!client || client.revokedAt || !redirectUriAllowed(client, redirectUri) || !codeChallenge) {
    logger.warn("mcp.oauth.consent_rejected", { clientId, reason: "invalid_request" });
    redirect("/rstmc/mcp?oauth=invalid_request");
  }

  try {
    const code = await createAuthorizationCode({
      clientId,
      userId: session.id,
      redirectUri,
      codeChallenge,
      codeChallengeMethod: "S256",
      scopes: scopes.length ? scopes : ["archive:read"],
    });
    await writeAudit({
      actorType: "admin",
      actorId: session.id,
      actorLabel: session.username,
      action: "oauth.consent_granted",
      targetType: "oauth_client",
      targetId: clientId,
      scope: scopes.join(" "),
    });
    redirect(appendQuery(redirectUri, { code, state }));
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error) throw error;
    logger.error("mcp.oauth.consent_failed", errorContext(error));
    redirect(appendQuery(redirectUri, { error: "server_error", state }));
  }
}

export async function denyConsentAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const clientId = String(formData.get("clientId") ?? "").slice(0, 120);
  const redirectUri = String(formData.get("redirectUri") ?? "").slice(0, 500);
  const state = String(formData.get("state") ?? "").slice(0, 200);
  const client = redirectUri ? await getOAuthClient(clientId || "none") : null;
  await writeAudit({
    actorType: "admin",
    actorId: session.id,
    actorLabel: session.username,
    action: "oauth.consent_denied",
    targetType: "oauth_client",
    targetId: client?.clientId ?? (clientId || null),
  });
  const safe = client && redirectUriAllowed(client, redirectUri) ? redirectUri : "/rstmc/mcp?oauth=denied";
  redirect(appendQuery(safe, { error: "access_denied", state }));
}
