// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok } from "@/test/msw/handlers/auth";
import DocumentsPage from "@/app/(app)/w/[workspaceId]/documents/page";

installRelativeFetchPatch();

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws-1" }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams("status=ACTIVE&sort=updatedAt&order=desc&page=1"),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderPage() {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <DocumentsPage />
    </Provider>,
  );
}

beforeEach(() => {
  server.use(
    http.get("*/api/v1/auth/me", () => ok({ id: "user-1", name: "Viewer", email: "viewer@example.com" })),
    http.get("*/api/v1/workspaces/:workspaceId", () =>
      ok({
        id: "ws-1",
        name: "Acme",
        settings: { aiEnabled: true },
        myRole: "VIEWER",
        permissions: ["workspace:read"],
      }),
    ),
  );
});

afterEach(() => {
  cleanup();
});

describe("Documents permissions", () => {
  it("hides create action when user cannot write documents", async () => {
    renderPage();
    await screen.findByText("Supplier Agreement");
    expect(screen.queryByRole("button", { name: /new document/i })).not.toBeInTheDocument();
  });
});
