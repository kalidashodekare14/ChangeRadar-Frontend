const CSRF_COOKIE_NAME = "cr_csrf";
const CSRF_HEADER_NAME = "X-CSRF-Token";
const CSRF_BOOTSTRAP_PATH = "/auth/csrf";

export { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, CSRF_BOOTSTRAP_PATH };

export function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${name}=`;
  const parts = document.cookie ? document.cookie.split(";") : [];
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      const value = trimmed.slice(prefix.length);
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

export function getCsrfToken(): string | null {
  return readCookie(CSRF_COOKIE_NAME);
}

type CsrfBootstrapResponse = {
  success: true;
  data: { csrfToken: string };
};

let csrfBootstrapPromise: Promise<string> | null = null;

function extractCsrfToken(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const data = record.data;
  if (data && typeof data === "object") {
    const token = (data as Record<string, unknown>).csrfToken;
    if (typeof token === "string" && token) return token;
  }
  return null;
}

async function requestCsrfToken(
  fetcher: (path: string, init?: RequestInit) => Promise<Response>,
): Promise<string> {
  const res = await fetcher(CSRF_BOOTSTRAP_PATH, {
    method: "GET",
    credentials: "include",
  });
  if (!res.ok) {
    throw new Error(`CSRF bootstrap failed (${res.status})`);
  }
  const json = (await res.json()) as CsrfBootstrapResponse;
  const token = extractCsrfToken(json) ?? getCsrfToken();
  if (!token) {
    throw new Error("CSRF bootstrap did not return a token");
  }
  return token;
}

/**
 * Ensures a CSRF cookie/token exists. Concurrent callers share one in-flight request.
 * Uses plain fetch (not RTK Query) to avoid circular deps and to keep bootstrap atomic.
 */
export async function ensureCsrfToken(
  fetcher: (path: string, init?: RequestInit) => Promise<Response> = (path, init) =>
    fetch(`/api/v1${path}`, init),
): Promise<string> {
  const existing = getCsrfToken();
  if (existing) return existing;
  return forceBootstrapCsrfToken(fetcher);
}

/**
 * Always fetches a fresh CSRF token (used after CSRF_INVALID). Single-flight.
 */
export async function forceBootstrapCsrfToken(
  fetcher: (path: string, init?: RequestInit) => Promise<Response> = (path, init) =>
    fetch(`/api/v1${path}`, init),
): Promise<string> {
  if (!csrfBootstrapPromise) {
    csrfBootstrapPromise = requestCsrfToken(fetcher).finally(() => {
      csrfBootstrapPromise = null;
    });
  }
  return csrfBootstrapPromise;
}

export function resetCsrfBootstrapForTests(): void {
  csrfBootstrapPromise = null;
}
