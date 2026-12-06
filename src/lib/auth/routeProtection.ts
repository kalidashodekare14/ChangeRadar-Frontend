import { getSafeNextPath } from "@/lib/api/auth-events";

export const ACCESS_COOKIE_NAME = "cr_access";

export const PROTECTED_PATH_PREFIXES = ["/workspaces", "/account", "/w"] as const;
export const GUEST_ONLY_PATHS = ["/login", "/register"] as const;
export const DEFAULT_AUTHENTICATED_PATH = "/workspaces";

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isGuestOnlyPath(pathname: string): boolean {
  return GUEST_ONLY_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function buildLoginRedirectUrl(requestUrl: URL): string {
  const next = getSafeNextPath(`${requestUrl.pathname}${requestUrl.search}${requestUrl.hash}`);
  const loginUrl = new URL("/login", requestUrl.origin);
  if (next && !next.startsWith("/login") && !next.startsWith("/register")) {
    loginUrl.searchParams.set("next", next);
  }
  return loginUrl.toString();
}

export function resolvePostAuthRedirect(
  nextValue: string | null | undefined,
  fallback = DEFAULT_AUTHENTICATED_PATH,
): string {
  const safeNext = getSafeNextPath(nextValue);
  if (!safeNext) return fallback;
  if (safeNext.startsWith("/login") || safeNext.startsWith("/register") || safeNext.startsWith("/invite")) {
    return fallback;
  }
  return safeNext;
}

export type RouteProtectionDecision =
  | { action: "next" }
  | { action: "redirect"; to: string };

export function getRouteProtectionDecision(args: {
  pathname: string;
  hasAccessCookie: boolean;
  requestUrl: URL;
}): RouteProtectionDecision {
  const { pathname, hasAccessCookie, requestUrl } = args;

  if (isProtectedPath(pathname) && !hasAccessCookie) {
    return { action: "redirect", to: buildLoginRedirectUrl(requestUrl) };
  }

  if (isGuestOnlyPath(pathname) && hasAccessCookie) {
    const next = getSafeNextPath(requestUrl.searchParams.get("next"));
    return {
      action: "redirect",
      to: new URL(resolvePostAuthRedirect(next), requestUrl.origin).toString(),
    };
  }

  return { action: "next" };
}
