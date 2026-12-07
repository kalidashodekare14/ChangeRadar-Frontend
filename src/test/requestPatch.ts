import { vi } from "vitest";

/**
 * Node/undici Request rejects relative URLs. Our app uses relative `/api/v1` URLs,
 * so tests running outside a real browser origin need this normalization.
 *
 * Also normalizes AbortSignal for jsdom+undici mismatch (jsdom AbortSignal is not
 * accepted by undici fetch).
 */
function stripSignal(init?: RequestInit): RequestInit | undefined {
  if (!init || !("signal" in init) || !init.signal) return init;
  const { signal: _signal, ...rest } = init;
  return rest;
}

export function installRelativeFetchPatch() {
  const OriginalRequest = globalThis.Request;
  const PatchedRequest = class extends OriginalRequest {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      if (typeof input === "string" && input.startsWith("/")) {
        input = `http://localhost${input}`;
      }
      super(input, stripSignal(init));
    }
  } as typeof Request;
  vi.stubGlobal("Request", PatchedRequest);

  const f = globalThis.fetch.bind(globalThis);
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    let nextInput = input;
    if (typeof nextInput === "string" && nextInput.startsWith("/")) {
      nextInput = `http://localhost${nextInput}`;
    }
    const nextInit = stripSignal(init);

    // If a Request object carries a jsdom AbortSignal, reconstruct without it.
    if (nextInput instanceof Request) {
      const req = nextInput as Request;
      if (req.signal) {
        try {
          nextInput = new OriginalRequest(req.url, {
            method: req.method,
            headers: req.headers,
            body: req.method !== "GET" && req.method !== "HEAD" ? req.body : undefined,
            // duplex needed for streaming bodies in undici; ignore if not supported
            ...(req.body ? ({ duplex: "half" } as Record<string, unknown>) : {}),
          });
        } catch {
          // If reconstruction fails (body already used etc.), fall back.
          // This is test-only; better to fail loudly than silently.
        }
      }
    }

    return f(nextInput as RequestInfo | URL, nextInit);
  });
}
