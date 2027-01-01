import { NextResponse, type NextRequest } from 'next/server';

const SESSION_COOKIE_NAME = 'ui_admin_session';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/rstmc/') && !request.cookies.has(SESSION_COOKIE_NAME)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/rstmc';
    loginUrl.search = '';
    return NextResponse.redirect(loginUrl, 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/rstmc/:path+'],
};
