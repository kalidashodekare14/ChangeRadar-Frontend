import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll, vi } from "vitest";
import { server } from "./msw/server";
import { resetCsrfBootstrapForTests } from "@/lib/api/csrf";
import { resetApiAuthStateForTests } from "@/lib/api/baseApi";
import { setOnAuthFailure } from "@/lib/api/auth-events";

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
  if (typeof window !== "undefined" && typeof window.HTMLElement !== "undefined") {
    window.HTMLElement.prototype.scrollIntoView = vi.fn();
    window.HTMLElement.prototype.hasPointerCapture = vi.fn() as unknown as typeof window.HTMLElement.prototype.hasPointerCapture;
    window.HTMLElement.prototype.setPointerCapture = vi.fn() as unknown as typeof window.HTMLElement.prototype.setPointerCapture;
    window.HTMLElement.prototype.releasePointerCapture = vi.fn() as unknown as typeof window.HTMLElement.prototype.releasePointerCapture;
  }
  if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
    window.matchMedia = ((query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList) as typeof window.matchMedia;
  }
});

afterEach(() => {
  server.resetHandlers();
  resetCsrfBootstrapForTests();
  resetApiAuthStateForTests();
  setOnAuthFailure(null);
  // Clear cookies when DOM globals are present (jsdom tests).
  if (typeof document !== "undefined") {
    document.cookie.split(";").forEach((cookie) => {
      const eqPos = cookie.indexOf("=");
      const name = (eqPos > -1 ? cookie.slice(0, eqPos) : cookie).trim();
      if (name) {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
      }
    });
  }
});

afterAll(() => {
  server.close();
});
