import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware for the admin surface.
 *
 * This is a *fast rejection* layer only: it checks that a session cookie is
 * present so unauthenticated visitors are redirected before any page renders.
 * It is not the security boundary — every admin page and server action verifies
 * the session against the database and checks permissions server-side.
 *
 * Admin responses are additionally marked noindex and never cached.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/rstmc/login" || pathname.startsWith("/rstmc/login/");
  const hasSession = Boolean(request.cookies.get("ui_admin_session")?.value);

  if (pathname.startsWith("/rstmc")) {
    if (!hasSession && !isLogin) {
      const url = request.nextUrl.clone();
      url.pathname = "/rstmc/login";
      url.search = "";
      const response = NextResponse.redirect(url);
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      return response;
    }
    if (hasSession && pathname === "/rstmc/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/rstmc";
      const response = NextResponse.redirect(url);
      response.headers.set("X-Robots-Tag", "noindex, nofollow");
      return response;
    }
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  }

  if (pathname.startsWith("/mcp")) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/rstmc/:path*", "/mcp/:path*"],
};
