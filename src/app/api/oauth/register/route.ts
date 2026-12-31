import { NextResponse, type NextRequest } from "next/server";
import { registerOAuthClient, validateRedirectUriShape, parseScopes } from "@/lib/mcp/oauth";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/request";
import { pseudonymise } from "@/lib/crypto";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * Dynamic client registration (RFC 7591), used by MCP clients that cannot be
 * pre-registered. Registration alone grants no access: a signed-in administrator
 * must still approve the consent screen, and only that administrator's role
 * determines what the resulting token can do.
 */
export async function POST(request: NextRequest) {
  const ip = pseudonymise(clientIpFromHeaders(request.headers)) ?? "unknown";
  const limit = await checkRateLimit(`oauth:register:${ip}`, { limit: 10, windowSeconds: 3600 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "temporarily_unavailable", error_description: "Registration limit reached." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid_client_metadata", error_description: "Expected a JSON body." }, { status: 400 });
  }

  const clientName = typeof body.client_name === "string" ? body.client_name.trim() : "";
  const rawUris = Array.isArray(body.redirect_uris) ? body.redirect_uris.filter((value): value is string => typeof value === "string") : [];
  if (!clientName || clientName.length > 120) {
    return NextResponse.json({ error: "invalid_client_metadata", error_description: "client_name is required (max 120 characters)." }, { status: 400 });
  }
  if (!rawUris.length || rawUris.length > 10) {
    return NextResponse.json({ error: "invalid_redirect_uri", error_description: "Provide 1–10 redirect_uris." }, { status: 400 });
  }
  for (const uri of rawUris) {
    if (!validateRedirectUriShape(uri)) {
      return NextResponse.json(
        { error: "invalid_redirect_uri", error_description: "Redirect URIs must be https, or http on a loopback address, with no fragment." },
        { status: 400 },
      );
    }
  }

  const rawScopes = Array.isArray(body.scope)
    ? (body.scope as unknown[]).filter((value): value is string => typeof value === "string").join(" ")
    : typeof body.scope === "string"
      ? body.scope
      : "archive:read";
  const requested = parseScopes(rawScopes);
  const scopes = requested.length ? requested : parseScopes("archive:read");

  const created = await registerOAuthClient({ clientName, redirectUris: rawUris, scopes });
  await writeAudit({
    actorType: "system",
    actorLabel: "oauth_dcr",
    action: "oauth.client_registered",
    targetType: "oauth_client",
    targetId: created.clientId,
    outcome: "success",
  });

  return NextResponse.json(
    {
      client_id: created.clientId,
      client_name: created.clientName,
      redirect_uris: created.redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: scopes.join(" "),
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
