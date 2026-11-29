import { NextResponse, type NextRequest } from "next/server";

import { homePathFor, SESSION_COOKIE, verifySession } from "@/lib/auth/session-token";

/**
 * Optimistic routing only: sends signed-out visitors to /login and signed-in
 * users to their own area. Real permission checks happen in the data access
 * layer (src/lib/auth/session.ts) on every request.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/" || pathname === "/login") {
    if (session) return NextResponse.redirect(new URL(homePathFor(session.role), request.url));
    if (pathname === "/") return NextResponse.redirect(new URL("/login", request.url));
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const isClientArea = pathname.startsWith("/portal");
  if (isClientArea !== (session.role === "client")) {
    return NextResponse.redirect(new URL(homePathFor(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/admin/:path*", "/portal/:path*"],
};
