import { NextResponse, type NextRequest } from "next/server";
import { LOCALE_COOKIE, normaliseLocale } from "@/lib/i18n";

/**
 * Language preference endpoint. A plain link (no JS required) sets the cookie
 * and returns the visitor to the page they came from. Only same-origin,
 * relative destinations are accepted to avoid an open redirect.
 */
export async function GET(request: NextRequest) {
  const to = normaliseLocale(request.nextUrl.searchParams.get("to"));
  const rawNext = request.nextUrl.searchParams.get("next") ?? "/";
  const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  const response = NextResponse.redirect(new URL(safeNext, request.nextUrl.origin));
  response.cookies.set(LOCALE_COOKIE, to, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
