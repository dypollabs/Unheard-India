import type { NextRequest } from "next/server";

/**
 * Best-effort client identifier for rate limiting, using the platform's
 * forwarded headers. This is only ever used as a rate-limit key — the raw
 * address is hashed before storage.
 */
export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim().slice(0, 100);
  return headers.get("x-real-ip") ?? "unknown";
}

export function clientKeyFromHeaders(headers: Headers): string {
  return clientIpFromHeaders(headers);
}

export function absoluteUrl(request: NextRequest, path: string): string {
  return new URL(path, request.nextUrl.origin).toString();
}
