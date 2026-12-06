export type AuthFailureReason =
  | "UNAUTHENTICATED"
  | "TOKEN_EXPIRED"
  | "SESSION_REVOKED"
  | "INVALID_REFRESH_TOKEN"
  | "REFRESH_FAILED";

export type AuthFailureEvent = {
  reason: AuthFailureReason;
  next?: string;
};

type AuthFailureHandler = (event: AuthFailureEvent) => void;

let onAuthFailure: AuthFailureHandler | null = null;

export function setOnAuthFailure(handler: AuthFailureHandler | null): void {
  onAuthFailure = handler;
}

export function emitAuthFailure(event: AuthFailureEvent): void {
  onAuthFailure?.(event);
}

export function getSafeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  // Disallow protocol-like prefixes embedded after slash (defensive).
  if (/^\/[a-zA-Z]+:/.test(value)) return null;
  return value;
}

export function getCurrentRelativePath(): string | null {
  if (typeof window === "undefined") return null;
  const path = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  return getSafeNextPath(path);
}
