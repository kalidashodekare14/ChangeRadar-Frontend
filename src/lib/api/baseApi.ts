import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { API_TAG_TYPES } from "./tags";
import { getErrorMessage, toApiError } from "./errors";
import {
  CSRF_HEADER_NAME,
  ensureCsrfToken,
  forceBootstrapCsrfToken,
  getCsrfToken,
} from "./csrf";
import {
  emitAuthFailure,
  getCurrentRelativePath,
  type AuthFailureReason,
} from "./auth-events";
import type { ApiError } from "./types";

const API_BASE_URL = "/api/v1";
const REFRESH_PATH = "/auth/refresh";
const CSRF_BOOTSTRAP_PATH = "/auth/csrf";

type QueryArgs = string | FetchArgs;

function isObjectArgs(args: QueryArgs): args is FetchArgs {
  return typeof args === "object";
}

function getUrl(args: QueryArgs): string {
  return typeof args === "string" ? args : args.url;
}

function getMethod(args: QueryArgs): string {
  if (typeof args === "string") return "GET";
  return (args.method ?? "GET").toUpperCase();
}

function isAbsoluteUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

function isApiRequestUrl(url: string): boolean {
  // Relative URLs are resolved against our same-origin API base.
  if (!isAbsoluteUrl(url)) return true;
  if (typeof window === "undefined") return false;
  try {
    const parsed = new URL(url);
    return parsed.origin === window.location.origin && parsed.pathname.startsWith(API_BASE_URL);
  } catch {
    return false;
  }
}

function withCsrfHeader(args: QueryArgs, token: string): QueryArgs {
  if (typeof args === "string") {
    return {
      url: args,
      headers: { [CSRF_HEADER_NAME]: token },
    };
  }
  return {
    ...args,
    headers: {
      ...(args.headers as Record<string, string> | undefined),
      [CSRF_HEADER_NAME]: token,
    },
  };
}

function shouldAttachCsrf(args: QueryArgs): boolean {
  const method = getMethod(args);
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  const url = getUrl(args);
  if (!isApiRequestUrl(url)) return false;
  return true;
}

function normalizeFetchError(error: FetchBaseQueryError | undefined): ApiError {
  if (!error) {
    return toApiError(null, { statusCode: 500, errorCode: "INTERNAL_ERROR" });
  }

  if (typeof error.status === "number") {
    return toApiError(error.data, { statusCode: error.status, errorCode: "INTERNAL_ERROR" });
  }

  if (error.status === "FETCH_ERROR") {
    return toApiError(null, {
      statusCode: 0,
      errorCode: "NETWORK_ERROR",
      message: getErrorMessage("NETWORK_ERROR"),
      details: { kind: "FETCH_ERROR" },
    });
  }

  if (error.status === "TIMEOUT_ERROR") {
    return toApiError(null, {
      statusCode: 0,
      errorCode: "NETWORK_ERROR",
      message: "The request timed out. Please try again.",
      details: { kind: "TIMEOUT_ERROR" },
    });
  }

  if (error.status === "PARSING_ERROR") {
    return toApiError(null, {
      statusCode: error.originalStatus,
      errorCode: "INTERNAL_ERROR",
      message: "Received an unexpected response from the server.",
      details: { kind: "PARSING_ERROR" },
    });
  }

  // CUSTOM_ERROR or unknown
  const maybeData = (error as { data?: unknown }).data;
  return toApiError(maybeData, {
    statusCode: 500,
    errorCode: "INTERNAL_ERROR",
  });
}

function unwrapEnvelopeData(data: unknown): unknown {
  if (!data || typeof data !== "object") return data;
  const record = data as Record<string, unknown>;
  if (record.success === true && "data" in record) {
    // Preserve pagination meta alongside data for paginated responses.
    if ("meta" in record && record.meta && typeof record.meta === "object") {
      return {
        data: record.data,
        meta: record.meta,
        correlationId: record.correlationId,
      };
    }
    return record.data;
  }
  return data;
}

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
});

let refreshPromise: Promise<boolean> | null = null;
let authFailureEmitted = false;

export function resetApiAuthStateForTests(): void {
  refreshPromise = null;
  authFailureEmitted = false;
}

function isRefreshRequest(args: QueryArgs): boolean {
  return getUrl(args) === REFRESH_PATH;
}

function isAuthMeRequest(args: QueryArgs): boolean {
  return getUrl(args) === "/auth/me";
}

function isCsrfBootstrapRequest(args: QueryArgs): boolean {
  return getUrl(args) === CSRF_BOOTSTRAP_PATH;
}

async function runRefresh(
  baseQuery: typeof rawBaseQuery,
  api: Parameters<typeof rawBaseQuery>[1],
  extraOptions: Parameters<typeof rawBaseQuery>[2],
): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        // Ensure CSRF token exists for the refresh POST (refresh requires CSRF).
        let refreshArgs: QueryArgs = { url: REFRESH_PATH, method: "POST" };
        const csrf = getCsrfToken() ?? (await ensureCsrfToken());
        refreshArgs = withCsrfHeader(refreshArgs, csrf);

        let result = await baseQuery(refreshArgs, api, extraOptions);
        if (result.error && typeof result.error.status === "number") {
          const err = normalizeFetchError(result.error);
          if (err.errorCode === "CSRF_INVALID") {
            const fresh = await forceBootstrapCsrfToken();
            result = await baseQuery(withCsrfHeader({ url: REFRESH_PATH, method: "POST" }, fresh), api, extraOptions);
          }
        }
        return !result.error;
      } catch {
        return false;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

function handleAuthFailure(reason: AuthFailureReason): void {
  if (authFailureEmitted) return;
  authFailureEmitted = true;
  const next = getCurrentRelativePath() ?? undefined;
  // Avoid redirect loops / pointless next values for auth entry routes.
  const safeNext = next && !next.startsWith("/login") && !next.startsWith("/register")
    ? next
    : undefined;
  emitAuthFailure({ reason, next: safeNext });
}

let resetApiStateAction: (() => { type: string }) | null = null;

function dispatchResetApiState(api: { dispatch: (action: unknown) => unknown }): void {
  if (resetApiStateAction) {
    api.dispatch(resetApiStateAction());
  }
}

type BaseQueryResult = { data: unknown } | { error: ApiError };

async function executeExternalRequest(args: QueryArgs): Promise<BaseQueryResult> {
  const url = getUrl(args);
  const method = getMethod(args);
  const headers = isObjectArgs(args) ? (args.headers as HeadersInit | undefined) : undefined;
  const body = isObjectArgs(args) ? (args.body as BodyInit | null | undefined) : undefined;
  try {
    const res = await fetch(url, {
      method,
      headers,
      body,
      credentials: "omit",
    });
    const contentType = res.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json") ? await res.json() : await res.text();
    if (!res.ok) {
      return {
        error: toApiError(payload, { statusCode: res.status, errorCode: "INTERNAL_ERROR" }),
      };
    }
    return { data: payload };
  } catch {
    return {
      error: toApiError(null, {
        statusCode: 0,
        errorCode: "NETWORK_ERROR",
        message: getErrorMessage("NETWORK_ERROR"),
      }),
    };
  }
}

const baseQueryWithReauth: BaseQueryFn<QueryArgs, unknown, ApiError> = async (
  args,
  api,
  extraOptions,
): Promise<BaseQueryResult> => {
  const url = getUrl(args);
  if (isAbsoluteUrl(url) && !isApiRequestUrl(url)) {
    // Never attach CSRF/cookies to non-API origins (e.g. storage presigned URLs).
    return executeExternalRequest(args);
  }

  const prepareArgs = async (original: QueryArgs, forceCsrfBootstrap = false): Promise<QueryArgs> => {
    if (!shouldAttachCsrf(original)) return original;
    const token = forceCsrfBootstrap ? await forceBootstrapCsrfToken() : await ensureCsrfToken();
    return withCsrfHeader(original, token);
  };

  const execute = async (requestArgs: QueryArgs) => {
    const result = await rawBaseQuery(requestArgs, api, extraOptions);
    return result;
  };

  let preparedArgs: QueryArgs;
  try {
    preparedArgs = await prepareArgs(args, false);
  } catch {
    return {
      error: toApiError(null, {
        statusCode: 0,
        errorCode: "NETWORK_ERROR",
        message: getErrorMessage("NETWORK_ERROR"),
      }),
    };
  }

  let result = await execute(preparedArgs);

  // CSRF retry once (do not retry the bootstrap call itself).
  if (result.error && !isCsrfBootstrapRequest(args)) {
    const csrfError = normalizeFetchError(result.error);
    if (csrfError.statusCode === 403 && csrfError.errorCode === "CSRF_INVALID") {
      try {
        const retryArgs = await prepareArgs(args, true);
        result = await execute(retryArgs);
      } catch {
        return { error: csrfError };
      }
    }
  }

  if (!result.error) {
    // Successful response resets auth-failure guard so future real expirations work.
    authFailureEmitted = false;
    return { data: unwrapEnvelopeData(result.data) };
  }

  const normalized = normalizeFetchError(result.error);

  // 401 handling
  if (normalized.statusCode === 401) {
    if (normalized.errorCode === "UNAUTHENTICATED") {
      // Session probe can return UNAUTHENTICATED on public pages (e.g. invite preview).
      // Let callers decide; global redirect here breaks public routes.
      if (isAuthMeRequest(args)) {
        return { error: normalized };
      }
      dispatchResetApiState(api);
      handleAuthFailure("UNAUTHENTICATED");
      return { error: normalized };
    }

    if (normalized.errorCode === "TOKEN_EXPIRED" && !isRefreshRequest(args)) {
      const refreshed = await runRefresh(rawBaseQuery, api, extraOptions);
      if (refreshed) {
        const retryResult = await execute(preparedArgs);
        if (!retryResult.error) {
          authFailureEmitted = false;
          return { data: unwrapEnvelopeData(retryResult.data) };
        }
        const retryError = normalizeFetchError(retryResult.error);
        if (retryError.statusCode === 401) {
          dispatchResetApiState(api);
          handleAuthFailure((retryError.errorCode as AuthFailureReason) || "REFRESH_FAILED");
        }
        return { error: retryError };
      }

      dispatchResetApiState(api);
      handleAuthFailure("REFRESH_FAILED");
      return { error: normalized };
    }

    // SESSION_REVOKED / INVALID_REFRESH_TOKEN / refresh endpoint 401s / other 401s
    if (
      normalized.errorCode === "SESSION_REVOKED" ||
      normalized.errorCode === "INVALID_REFRESH_TOKEN" ||
      isRefreshRequest(args)
    ) {
      dispatchResetApiState(api);
      handleAuthFailure((normalized.errorCode as AuthFailureReason) || "REFRESH_FAILED");
      return { error: normalized };
    }
  }

  return { error: normalized };
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: API_TAG_TYPES,
  refetchOnMountOrArgChange: 30,
  endpoints: () => ({}),
});

resetApiStateAction = () => baseApi.util.resetApiState();

export type { ApiError };
