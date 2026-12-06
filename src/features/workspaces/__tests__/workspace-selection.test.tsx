// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { err, ok, mockUser } from "@/test/msw/handlers/auth";
import { makeWorkspaceListItem } from "@/test/msw/handlers/workspaces";
import WorkspacesPage from "@/app/(app)/(topbar)/workspaces/page";

installRelativeFetchPatch();

const pushMock = vi.fn();
const replaceMock = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock, refresh: vi.fn() }),
  useSearchParams: () => searchParams,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

beforeEach(() => {
  pushMock.mockReset();
  replaceMock.mockReset();
  searchParams = new URLSearchParams();
  server.use(http.get("*/api/v1/auth/me", () => ok(mockUser)));
});

afterEach(() => {
  cleanup();
});

describe("WorkspacesPage", () => {
  it("renders workspace list", async () => {
    server.use(
      http.get("*/api/v1/workspaces", () =>
        ok([makeWorkspaceListItem({ id: "ws-1", name: "Acme Workspace", role: "OWNER" })]),
      ),
    );

    renderWithStore(<WorkspacesPage />);

    expect(await screen.findByText("Acme Workspace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("href", "/w/ws-1");
  });

  it("shows empty state when there are no workspaces", async () => {
    server.use(http.get("*/api/v1/workspaces", () => ok([])));

    renderWithStore(<WorkspacesPage />);

    expect(await screen.findByText("No workspaces yet")).toBeInTheDocument();
  });

  it("creates a workspace and navigates to it", async () => {
    server.use(
      http.get("*/api/v1/workspaces", () => ok([])),
      http.post("*/api/v1/workspaces", async ({ request }) => {
        const body = (await request.json()) as { name: string };
        return ok({ id: "ws-new", name: body.name, role: "OWNER" });
      }),
    );

    const { store } = renderWithStore(<WorkspacesPage />);
    const createButtons = await screen.findAllByRole("button", { name: /create workspace/i });
    fireEvent.click(createButtons[0]);
    fireEvent.change(screen.getByLabelText(/workspace name/i), { target: { value: "New Team" } });
    fireEvent.click(screen.getByRole("button", { name: "Create workspace" }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/w/ws-new");
    });
    expect(store.getState().ui.lastWorkspaceId).toBe("ws-new");
  });

  it("shows server validation error on create", async () => {
    server.use(
      http.get("*/api/v1/workspaces", () => ok([])),
      http.post("*/api/v1/workspaces", () =>
        err({
          status: 422,
          errorCode: "VALIDATION_ERROR",
          message: "Validation failed.",
          details: [{ field: "name", message: "Workspace name is required" }],
        }),
      ),
    );

    renderWithStore(<WorkspacesPage />);
    const createButtons = await screen.findAllByRole("button", { name: /create workspace/i });
    fireEvent.click(createButtons[0]);
    fireEvent.change(screen.getByLabelText(/workspace name/i), { target: { value: "A" } });
    const submitButtons = screen.getAllByRole("button", { name: "Create workspace" });
    fireEvent.click(submitButtons[submitButtons.length - 1]);

    expect(await screen.findByText("Workspace name is required")).toBeInTheDocument();
    expect(pushMock).not.toHaveBeenCalled();
  });
});
