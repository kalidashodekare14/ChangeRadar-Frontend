// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok } from "@/test/msw/handlers/auth";
import { makeWorkspace } from "@/test/msw/handlers/workspaces";
import { WorkspaceSettingsForm } from "../components/WorkspaceSettingsForm";

installRelativeFetchPatch();

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return render(<Provider store={store}>{ui}</Provider>);
}

beforeEach(() => {
  server.use(http.get("*/api/v1/auth/me", () => ok({ id: "user-1", name: "Test User", email: "test@example.com" })));
});

afterEach(() => {
  cleanup();
});

describe("WorkspaceSettingsForm", () => {
  it("renders workspace name and AI toggle", () => {
    renderWithStore(<WorkspaceSettingsForm workspace={makeWorkspace({ name: "Acme", settings: { aiEnabled: true } })} canUpdate={true} />);

    expect(screen.getByLabelText(/workspace name/i)).toHaveValue("Acme");
    expect(screen.getByLabelText(/enable ai analysis/i)).toBeChecked();
  });

  it("saves updated settings", async () => {
    let patchBody: unknown = null;
    server.use(
      http.patch("*/api/v1/workspaces/:workspaceId", async ({ request, params }) => {
        patchBody = await request.json();
        return ok(makeWorkspace({ id: String(params.workspaceId), name: "Renamed", settings: { aiEnabled: true } }));
      }),
    );

    renderWithStore(<WorkspaceSettingsForm workspace={makeWorkspace({ id: "ws-1", name: "Acme", settings: { aiEnabled: false } })} canUpdate={true} />);

    fireEvent.change(screen.getByLabelText(/workspace name/i), { target: { value: "Renamed" } });
    fireEvent.click(screen.getByLabelText(/enable ai analysis/i));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(patchBody).toEqual({ name: "Renamed", settings: { aiEnabled: true } });
    });
  });

  it("disables controls when user cannot update", () => {
    renderWithStore(<WorkspaceSettingsForm workspace={makeWorkspace()} canUpdate={false} />);

    expect(screen.getByLabelText(/workspace name/i)).toBeDisabled();
    expect(screen.getByLabelText(/enable ai analysis/i)).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(screen.getByText(/do not have permission/i)).toBeInTheDocument();
  });
});
