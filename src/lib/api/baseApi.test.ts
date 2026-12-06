import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { baseApi } from "./baseApi";
import { setOnAuthFailure } from "./auth-events";

type CookieJar = Map<string, string>;

function installDomStubs() {
  const jar: CookieJar = new Map();
  const documentStub = {
    get cookie() {
      return Array.from(jar.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    },
    set cookie(value: string) {
      const [pair] = value.split(";");
      const eq = pair.indexOf("=");
      if (eq === -1) return;
      const name = pair.slice(0, eq).trim();
      const val = pair.slice(eq + 1).trim();
      const lower = value.toLowerCase();
      if (!val || lower.includes("expires=thu, 01 jan 1970")) {
        jar.delete(name);
      } else {
        jar.set(name, val);
      }
    },
  };

  const location = {
    pathname: "/",
    search: "",
    hash: "",
  };
  const history = {
    pushState(_state: unknown, _title: string, url: string) {
      const parsed = new URL(url, "http://localhost");
      location.pathname = parsed.pathname;
      location.search = parsed.search;
      location.hash = parsed.hash;
    },
  };
  const windowStub = { location, history, document: documentStub };

  vi.stubGlobal("document", documentStub);
  vi.stubGlobal("window", windowStub);
  vi.stubGlobal("history", history);
  vi.stubGlobal("location", location);

  return () => {
    jar.clear();
    location.pathname = "/";
    location.search = "";
    location.hash = "";
  };
}

const resetDomStubs = installDomStubs();

const API = "*/api/v1";

const testApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    ping: build.query<{ pong: boolean; id?: string }, string | void>({
      query: (id) => ({ url: id ? `/ping?id=${id}` : "/ping", method: "GET" }),
    }),
    login: build.mutation<{ id: string; name: string; email: string }, { email: string; password: string }>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
    }),
    refreshProbe: build.mutation<{ id: string }, void>({
      query: () => ({ url: "/auth/refresh", method: "POST" }),
    }),
    demo: build.mutation<{ ok: boolean }, void>({
      query: () => ({ url: "/auth/demo", method: "POST" }),
    }),
    upload: build.mutation<unknown, { url: string; body: string }>({
      query: ({ url, body }) => ({ url, method: "PUT", body }),
    }),
  }),
  overrideExisting: true,
});

function ok<T>(data: T) {
  return HttpResponse.json({ success: true, data, correlationId: "cid-test" });
}

function err(status: number, errorCode: string, message = "err") {
  return HttpResponse.json(
    {
      success: false,
      statusCode: status,
      errorCode,
      message,
      correlationId: "cid-test",
      timestamp: "2026-01-01T00:00:00.000Z",
      path: "/api/v1/test",
    },
    { status },
  );
}

beforeEach(() => {
  resetDomStubs();
  const OriginalRequest = globalThis.Request;
  const PatchedRequest = class extends OriginalRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === "string" && input.startsWith("/")) {
        input = `http://localhost${input}`;
      }
      super(input, init);
    }
  } as typeof Request;
  vi.stubGlobal("Request", PatchedRequest);

  const f = globalThis.fetch.bind(globalThis);
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === "string" && input.startsWith("/")) {
      return f(`http://localhost${input}`, init);
    }
    return f(input, init);
  });
});

describe("baseApi", () => {
  it("attaches CSRF header to non-GET requests and not to GET requests", async () => {
    document.cookie = "cr_csrf=token-123";
    let loginHeader: string | null = null;
    let getHeader: string | null = null;

    server.use(
      http.post(`${API}/auth/login`, ({ request }) => {
        loginHeader = request.headers.get("X-CSRF-Token");
        return ok({ id: "u1", name: "T", email: "t@example.com" });
      }),
      http.get(`${API}/ping`, ({ request }) => {
        getHeader = request.headers.get("X-CSRF-Token");
        return ok({ pong: true });
      }),
    );

    const store = makeStore();
    await store.dispatch(testApi.endpoints.login.initiate({ email: "a@b.com", password: "pass" }));
    await store.dispatch(testApi.endpoints.ping.initiate());

    expect(loginHeader).toBe("token-123");
    expect(getHeader).toBeNull();
  });

  it("bootstraps CSRF when cookie is missing (single shared request for concurrent mutations)", async () => {
    let csrfCalls = 0;
    const seenTokens: Array<string | null> = [];

    server.use(
      http.get(`${API}/auth/csrf`, () => {
        csrfCalls += 1;
        return ok({ csrfToken: "bootstrapped-token" });
      }),
      http.post(`${API}/auth/login`, ({ request }) => {
        seenTokens.push(request.headers.get("X-CSRF-Token"));
        return ok({ id: "u1", name: "T", email: "t@example.com" });
      }),
    );

    const store = makeStore();
    await Promise.all([
      store.dispatch(testApi.endpoints.login.initiate({ email: "a@b.com", password: "p1" })),
      store.dispatch(testApi.endpoints.login.initiate({ email: "b@b.com", password: "p2" })),
    ]);

    expect(csrfCalls).toBe(1);
    expect(seenTokens).toEqual(["bootstrapped-token", "bootstrapped-token"]);
  });

  it("retries once on CSRF_INVALID with a fresh bootstrap token", async () => {
    document.cookie = "cr_csrf=stale-token";
    let csrfCalls = 0;
    let loginCalls = 0;
    const loginTokens: Array<string | null> = [];

    server.use(
      http.get(`${API}/auth/csrf`, () => {
        csrfCalls += 1;
        return ok({ csrfToken: "fresh-token" });
      }),
      http.post(`${API}/auth/login`, ({ request }) => {
        loginCalls += 1;
        loginTokens.push(request.headers.get("X-CSRF-Token"));
        if (loginCalls === 1) {
          return err(403, "CSRF_INVALID", "Invalid CSRF token");
        }
        return ok({ id: "u1", name: "T", email: "t@example.com" });
      }),
    );

    const store = makeStore();
    const result = await store.dispatch(testApi.endpoints.login.initiate({ email: "a@b.com", password: "p1" }));

    expect("data" in result).toBe(true);
    expect(csrfCalls).toBe(1);
    expect(loginCalls).toBe(2);
    expect(loginTokens).toEqual(["stale-token", "fresh-token"]);
  });

  it("does not loop forever on repeated CSRF_INVALID", async () => {
    document.cookie = "cr_csrf=stale-token";
    let loginCalls = 0;

    server.use(
      http.get(`${API}/auth/csrf`, () => ok({ csrfToken: "fresh-token" })),
      http.post(`${API}/auth/login`, () => {
        loginCalls += 1;
        return err(403, "CSRF_INVALID", "Invalid CSRF token");
      }),
    );

    const store = makeStore();
    const result = await store.dispatch(testApi.endpoints.login.initiate({ email: "a@b.com", password: "p1" }));

    expect("error" in result).toBe(true);
    expect(loginCalls).toBe(2); // original + one retry
  });

  it("refreshes once for concurrent 401 TOKEN_EXPIRED and retries original requests", async () => {
    document.cookie = "cr_csrf=csrf-ok";
    let refreshCalls = 0;
    let protectedCalls = 0;

    server.use(
      http.post(`${API}/auth/refresh`, () => {
        refreshCalls += 1;
        return ok({ id: "u1", name: "T", email: "t@example.com" });
      }),
      http.get(`${API}/ping`, () => {
        protectedCalls += 1;
        if (protectedCalls <= 2) {
          return err(401, "TOKEN_EXPIRED", "Expired");
        }
        return ok({ pong: true });
      }),
    );

    const store = makeStore();
    const [a, b] = await Promise.all([
      store.dispatch(testApi.endpoints.ping.initiate("a")),
      store.dispatch(testApi.endpoints.ping.initiate("b")),
    ]);

    expect(refreshCalls).toBe(1);
    expect(protectedCalls).toBe(4); // 2 failed + 2 retried
    expect("data" in a).toBe(true);
    expect("data" in b).toBe(true);
  });

  it("redirects to login on refresh failure and resets API state", async () => {
    document.cookie = "cr_csrf=csrf-ok";
    const onAuthFailure = vi.fn();
    setOnAuthFailure(onAuthFailure);

    // Simulate being on a protected page.
    window.history.pushState({}, "", "/w/ws-1/documents?page=2");

    let refreshCalls = 0;
    server.use(
      http.post(`${API}/auth/refresh`, () => {
        refreshCalls += 1;
        return err(401, "INVALID_REFRESH_TOKEN", "Invalid refresh");
      }),
      http.get(`${API}/ping`, () => err(401, "TOKEN_EXPIRED", "Expired")),
    );

    const store = makeStore();
    const result = await store.dispatch(testApi.endpoints.ping.initiate());

    expect("error" in result).toBe(true);
    expect(refreshCalls).toBe(1);
    expect(onAuthFailure).toHaveBeenCalledTimes(1);
    expect(onAuthFailure).toHaveBeenCalledWith({
      reason: "REFRESH_FAILED",
      next: "/w/ws-1/documents?page=2",
    });
  });

  it("redirects on UNAUTHENTICATED without attempting refresh", async () => {
    const onAuthFailure = vi.fn();
    setOnAuthFailure(onAuthFailure);
    window.history.pushState({}, "", "/w/ws-1");

    let refreshCalls = 0;
    server.use(
      http.post(`${API}/auth/refresh`, () => {
        refreshCalls += 1;
        return ok({ id: "u1" });
      }),
      http.get(`${API}/ping`, () => err(401, "UNAUTHENTICATED", "No session")),
    );

    const store = makeStore();
    const result = await store.dispatch(testApi.endpoints.ping.initiate());

    expect("error" in result).toBe(true);
    expect(refreshCalls).toBe(0);
    expect(onAuthFailure).toHaveBeenCalledWith({ reason: "UNAUTHENTICATED", next: "/w/ws-1" });
  });

  it("does not attach CSRF header or API credentials handling to external storage-origin requests", async () => {
    document.cookie = "cr_csrf=token-123";
    let storageHeader: string | null = "unset";
    let storageCookie: string | null = "unset";

    server.use(
      http.put("https://storage.example.com/upload-signed", ({ request }) => {
        storageHeader = request.headers.get("X-CSRF-Token");
        storageCookie = request.headers.get("cookie");
        return HttpResponse.text("ok", { status: 200 });
      }),
    );

    const store = makeStore();
    const result = await store.dispatch(
      testApi.endpoints.upload.initiate({
        url: "https://storage.example.com/upload-signed",
        body: "file-bytes",
      }),
    );

    expect("data" in result).toBe(true);
    expect(storageHeader).toBeNull();
    // Cookie header is not set by fetch in jsdom for cross-origin omitted-credentials; we assert no CSRF.
    expect(storageCookie === null || storageCookie === "").toBe(true);
  });
});
