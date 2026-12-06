// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { ok } from "@/test/msw/handlers/auth";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { SessionsCard } from "../components/SessionsCard";

installRelativeFetchPatch();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return render(<Provider store={store}>{ui}</Provider>);
}

beforeEach(() => {
  Object.defineProperty(document, "cookie", {
    writable: true,
    configurable: true,
    value: "cr_csrf=csrf-test-token",
  });
});

afterEach(() => {
  cleanup();
});

describe("SessionsCard", () => {
  it("renders sessions and revokes a session", async () => {
    let revokedId: string | null = null;
    server.use(
      http.get("*/api/v1/auth/sessions", () =>
        ok([
          {
            id: "sess-1",
            userAgent: "Chrome on Windows",
            expiresAt: "2026-12-31T00:00:00.000Z",
            lastUsedAt: "2026-12-06T00:00:00.000Z",
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        ]),
      ),
      http.delete("*/api/v1/auth/sessions/:sessionId", ({ params }) => {
        revokedId = String(params.sessionId);
        return ok({ revoked: true });
      }),
    );

    renderWithStore(<SessionsCard />);

    expect(await screen.findByText("Chrome on Windows")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revoke" }));
    expect(await screen.findByText("Revoke this session?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Revoke session" }));

    await waitFor(() => {
      expect(revokedId).toBe("sess-1");
    });
  });

  it("signs out other devices", async () => {
    let called = 0;
    server.use(
      http.get("*/api/v1/auth/sessions", () =>
        ok([
          {
            id: "sess-1",
            userAgent: "Current",
            expiresAt: "2026-12-31T00:00:00.000Z",
            lastUsedAt: null,
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        ]),
      ),
      http.post("*/api/v1/auth/sessions/revoke-others", () => {
        called += 1;
        return ok({ revokedCount: 2 });
      }),
    );

    renderWithStore(<SessionsCard />);
    expect(await screen.findByText("Current")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sign out other devices" }));
    expect(await screen.findByText("Sign out other devices?")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Sign out other devices" }).at(-1)!);

    await waitFor(() => {
      expect(called).toBe(1);
    });
  });
});
