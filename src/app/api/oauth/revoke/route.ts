import { NextResponse, type NextRequest } from "next/server";
import { revokeToken } from "@/lib/mcp/oauth";
import { writeAudit } from "@/lib/audit";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** RFC 7009 token revocation. Always answers 200 so tokens cannot be probed. */
export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/x-www-form-urlencoded")) {
    return NextResponse.json({ error: "invalid_request", error_description: "Use application/x-www-form-urlencoded." }, { status: 400 });
  }
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const limit = await checkRateLimit("oauth:revoke", { limit: 120, windowSeconds: 300 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "temporarily_unavailable" }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
  }
  if (token) {
    const revoked = await revokeToken(token);
    if (revoked) {
      await writeAudit({
        actorType: "system",
        actorLabel: "oauth_revoke",
        action: "oauth.token_revoked",
        targetType: "oauth_token",
        targetId: null,
      });
    }
  }
  return new NextResponse(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}
