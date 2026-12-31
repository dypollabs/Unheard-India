import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { getSession } from "@/lib/admin/session";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * QR image endpoint, used for authenticator enrolment only.
 *
 * Authenticated administrators only: an otpauth URI contains a TOTP seed, so it
 * must never be renderable by an unauthenticated caller. Responses are private
 * and never cached.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return new NextResponse("Unauthorised", { status: 401 });

  const limit = await checkRateLimit(`qr:${session.sessionId}`, { limit: 30, windowSeconds: 60 });
  if (!limit.allowed) return new NextResponse("Rate limited", { status: 429 });

  const data = request.nextUrl.searchParams.get("data");
  if (!data || data.length > 400 || !data.startsWith("otpauth://totp/")) {
    return new NextResponse("Invalid request", { status: 400 });
  }

  const png = await QRCode.toBuffer(data, { width: 360, margin: 1, errorCorrectionLevel: "M" });
  return new NextResponse(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
    },
  });
}
