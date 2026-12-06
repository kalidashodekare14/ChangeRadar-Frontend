import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { server } from "./msw/server";
import { resetCsrfBootstrapForTests } from "@/lib/api/csrf";
import { resetApiAuthStateForTests } from "@/lib/api/baseApi";
import { setOnAuthFailure } from "@/lib/api/auth-events";

beforeAll(() => {
  server.listen({ onUnhandledRequest: "error" });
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
