import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const CRM_SESSION_COOKIE = "tws_crm_session";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSessionCookie = Boolean(request.cookies.get(CRM_SESSION_COOKIE)?.value);

  if (!hasSessionCookie && (pathname.startsWith("/crm") || pathname.startsWith("/cms"))) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/cms/:path*", "/crm/:path*"],
};
