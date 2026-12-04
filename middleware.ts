import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge-safe route protection for /app/*.
 * NextAuth v4 database sessions store the session id in the
 * `next-auth.session-token` (or `__Secure-` prefixed in production) cookie.
 * Presence of that cookie is the gate; the API layer re-validates the session.
 */
export function middleware(req: NextRequest) {
  const sessionToken =
    req.cookies.get("next-auth.session-token") ??
    req.cookies.get("__Secure-next-auth.session-token");

  if (!sessionToken) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*"],
};
