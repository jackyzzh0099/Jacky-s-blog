import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, TOKEN_FORMAT } from "./lib/session-cookie";

// Fast rejection only. Each page and protected query independently checks D1.
export function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value ?? "";
  const response = request.nextUrl.pathname !== "/admin/login" && !TOKEN_FORMAT.test(token)
    ? NextResponse.redirect(new URL("/admin/login", request.url))
    : NextResponse.next();
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  return response;
}

export const config = { matcher: ["/admin/:path*"] };
