import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth/session-token";

/**
 * Clears a session cookie that is still signed but no longer valid (login
 * blocked, customer hidden). Without this the proxy would keep sending the
 * user back to their area.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login?signedOut=1", request.url));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
