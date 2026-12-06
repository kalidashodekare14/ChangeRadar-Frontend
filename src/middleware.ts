import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  getRouteProtectionDecision,
} from "@/lib/auth/routeProtection";

export function middleware(request: NextRequest) {
  const decision = getRouteProtectionDecision({
    pathname: request.nextUrl.pathname,
    hasAccessCookie: request.cookies.has(ACCESS_COOKIE_NAME),
    requestUrl: request.nextUrl,
  });

  if (decision.action === "redirect") {
    return NextResponse.redirect(decision.to);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/login",
    "/register",
    "/account",
    "/account/:path*",
    "/workspaces",
    "/workspaces/:path*",
    "/w/:path*",
  ],
};
