import { NextResponse, type NextRequest } from "next/server";
import { exchangeAuthorizationCode, getOAuthClient, rotateRefreshToken, logOauthFailure, type OAuthError } from "@/lib/mcp/oauth";
import { checkRateLimit } from "@/lib/rate-limit";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

function oauthError(error: OAuthError) {
  return NextResponse.json(
    { error: error.error, error_description: error.error_description },
    { status: error.status, headers: { "Cache-Control": "no-store", Pragma: "no-cache" } },
  );
}

/**
 * Token endpoint: `authorization_code` and `refresh_token` grants only, public
 * clients (PKCE), form-encoded per RFC 6749 §4.1.3. Rate limited per client id.
 */
export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/x-www-form-urlencoded")) {
    return NextResponse.json({ error: "invalid_request", error_description: "Use application/x-www-form-urlencoded." }, { status: 400 });
  }
  const form = await request.formData();
  const grantType = String(form.get("grant_type") ?? "");
  const clientId = String(form.get("client_id") ?? "");

  if (!clientId) {
    return NextResponse.json({ error: "invalid_request", error_description: "client_id is required." }, { status: 400 });
  }
  const limit = await checkRateLimit(`oauth:token:${clientId.slice(0, 80)}`, { limit: 60, windowSeconds: 300 });
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "temporarily_unavailable", error_description: "Too many token requests. Retry later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const client = await getOAuthClient(clientId);
  if (!client || client.revokedAt) {
    logOauthFailure("unknown_client", { clientId: clientId.slice(0, 24) });
    return NextResponse.json({ error: "invalid_client", error_description: "Unknown or revoked client." }, { status: 401 });
  }

  if (grantType === "authorization_code") {
    const code = String(form.get("code") ?? "");
    const redirectUri = String(form.get("redirect_uri") ?? "");
    const codeVerifier = String(form.get("code_verifier") ?? "");
    if (!code || !redirectUri || !codeVerifier) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "code, redirect_uri and code_verifier are required." },
        { status: 400 },
      );
    }
    const result = await exchangeAuthorizationCode({ code, clientId, redirectUri, codeVerifier });
    if ("error" in result) {
      logOauthFailure("code_exchange_failed", { clientId, reason: result.error_description });
      return oauthError(result);
    }
    await writeAudit({
      actorType: "system",
      actorLabel: clientId,
      action: "oauth.token_issued",
      targetType: "oauth_client",
      targetId: clientId,
      scope: result.scope,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store", Pragma: "no-cache" } });
  }

  if (grantType === "refresh_token") {
    const refreshToken = String(form.get("refresh_token") ?? "");
    if (!refreshToken) {
      return NextResponse.json({ error: "invalid_request", error_description: "refresh_token is required." }, { status: 400 });
    }
    const result = await rotateRefreshToken({ refreshToken, clientId });
    if ("error" in result) {
      logOauthFailure("refresh_failed", { clientId, reason: result.error_description });
      return oauthError(result);
    }
    await writeAudit({
      actorType: "system",
      actorLabel: clientId,
      action: "oauth.token_refreshed",
      targetType: "oauth_client",
      targetId: clientId,
      scope: result.scope,
    });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store", Pragma: "no-cache" } });
  }

  return NextResponse.json(
    { error: "unsupported_grant_type", error_description: "Supported grants: authorization_code, refresh_token." },
    { status: 400 },
  );
}
