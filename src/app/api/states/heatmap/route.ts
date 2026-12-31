import { NextResponse, type NextRequest } from "next/server";
import { getStateFacts } from "@/lib/queries";
import { logger, errorContext } from "@/lib/logger";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientKeyFromHeaders } from "@/lib/request";

/**
 * Heatmap data for a selected window. Public, read-only and cheap, but still
 * rate limited: the endpoint is the only one a visitor can call repeatedly
 * while dragging a slider.
 */
export async function GET(request: NextRequest) {
  const key = `heatmap:${clientKeyFromHeaders(request.headers)}`;
  const limit = await checkRateLimit(key, { limit: 60, windowSeconds: 60 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
  }

  const start = request.nextUrl.searchParams.get("start");
  const end = request.nextUrl.searchParams.get("end");
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  if ((start && !datePattern.test(start)) || (end && !datePattern.test(end))) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  try {
    const states = await getStateFacts(start ?? undefined, end ?? undefined);
    return NextResponse.json(
      { states, window: { start: start ?? null, end: end ?? null }, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    logger.error("api.heatmap.failed", errorContext(error));
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
