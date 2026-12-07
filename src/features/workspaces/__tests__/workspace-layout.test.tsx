// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { err, ok, mockUser } from "@/test/msw/handlers/auth";
import { makeWorkspace } from "@/test/msw/handlers/workspaces";
import WorkspaceLayout from "@/app/(app)/w/[workspaceId]/layout";

installRelativeFetchPatch();

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "missing" }),
  usePathname: () => "/w/missing",
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement, preloadedLastWorkspaceId: string | null = null) {
  const store = makeStore();
  if (preloadedLastWorkspaceId) {
    store.dispatch({ type: "ui/setLastWorkspaceId", payload: preloadedLastWorkspaceId });
  }
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

beforeEach(() => {
  server.use(http.get("*/api/v1/auth/me", () => ok(mockUser)));
});

afterEach(() => {
  cleanup();
});

describe("WorkspaceLayout 404 fallback", () => {
  it("shows workspace not found and clears lastWorkspaceId", async () => {
    server.use(
      http.get("*/api/v1/workspaces/missing", () =>
        err({ status: 404, errorCode: "WORKSPACE_NOT_FOUND", message: "Workspace not found." }),
      ),
    );

    const { store } = renderWithStore(<WorkspaceLayout><div>child</div></WorkspaceLayout>, "missing");

    expect(await screen.findByText("Workspace not found")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to workspaces/i })).toHaveAttribute("href", "/workspaces");

    await waitFor(() => {
      expect(store.getState().ui.lastWorkspaceId).toBeNull();
    });
  });

});

