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

function isSafeWorkspaceId(value: string): boolean {
  return /^[A-Za-z0-9._:-]+$/.test(value);
}

export function getLastWorkspacePath(lastWorkspaceId: string | null | undefined): string | null {
  if (!lastWorkspaceId) return null;
  const trimmed = lastWorkspaceId.trim();
  if (!trimmed || !isSafeWorkspaceId(trimmed)) return null;
  return `/w/${encodeURIComponent(trimmed)}`;
}

export function resolvePostAuthRedirect(
  nextValue: string | null | undefined,
  fallbackOrOptions?:
    | string
    | {
        fallback?: string;
        lastWorkspaceId?: string | null;
      },
): string {
  const fallback =
    typeof fallbackOrOptions === "string"
      ? fallbackOrOptions
      : fallbackOrOptions?.fallback ?? DEFAULT_AUTHENTICATED_PATH;
  const lastWorkspaceId =
    typeof fallbackOrOptions === "object" && fallbackOrOptions !== null
      ? fallbackOrOptions.lastWorkspaceId
      : null;

  const safeNext = getSafeNextPath(nextValue);
  if (safeNext && !safeNext.startsWith("/login") && !safeNext.startsWith("/register") && !safeNext.startsWith("/invite")) {
    return safeNext;
  }

  return getLastWorkspacePath(lastWorkspaceId) ?? fallback;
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
