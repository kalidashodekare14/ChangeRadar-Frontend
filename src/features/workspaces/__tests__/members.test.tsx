// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { err, ok, mockUser } from "@/test/msw/handlers/auth";
import { makeMember } from "@/test/msw/handlers/workspaces";
import { MembersTable } from "../components/MembersTable";

installRelativeFetchPatch();

const replaceMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn(), refresh: refreshMock }),
}));

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => toastSuccess(...args), error: (...args: unknown[]) => toastError(...args) },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

const members = [
  makeMember({ id: "wm-1", user: { id: mockUser.id, name: "Test User", email: mockUser.email }, role: "OWNER", joinedAt: "2026-12-01T10:00:00.000Z" }),
  makeMember({ id: "wm-2", user: { id: "user-2", name: "Alice Admin", email: "alice@example.com" }, role: "ADMIN", joinedAt: "2026-12-02T10:00:00.000Z" }),
  makeMember({ id: "wm-3", user: { id: "user-3", name: "Mina Member", email: "mina@example.com" }, role: "MEMBER", joinedAt: "2026-12-03T10:00:00.000Z" }),
];

beforeEach(() => {
  replaceMock.mockReset();
  refreshMock.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
  server.use(
    http.get("*/api/v1/auth/me", () => ok(mockUser)),
    http.get("*/api/v1/workspaces/:workspaceId/members", () => ok(members)),
  );
});

afterEach(() => {
  cleanup();
});

describe("MembersTable", () => {
  it("renders members and role controls for manager", async () => {
    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );

    expect(await screen.findByText("Alice Admin")).toBeInTheDocument();
    expect(screen.getByText("Mina Member")).toBeInTheDocument();
    // manager can change non-owner roles
    expect(screen.getByLabelText("Role for Alice Admin")).toBeInTheDocument();
    // owner role should not be editable
    expect(screen.queryByLabelText("Role for Test User")).not.toBeInTheDocument();
    // remove button for other member
    expect(screen.getAllByRole("button", { name: "Remove" }).length).toBeGreaterThan(0);
    // self leave action
    expect(screen.getByRole("button", { name: "Leave workspace" })).toBeInTheDocument();
  });

  it("hides management controls for viewer/member without manage permission", async () => {
    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "workspace:leave"]} />,
    );

    expect(await screen.findByText("Alice Admin")).toBeInTheDocument();
    expect(screen.queryByLabelText("Role for Alice Admin")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    // can still leave self
    expect(screen.getByRole("button", { name: "Leave workspace" })).toBeInTheDocument();
  });

  it("updates a member role", async () => {
    let patchBody: unknown = null;
    let patchedMemberId: string | null = null;
    server.use(
      http.patch("*/api/v1/workspaces/:workspaceId/members/:memberId", async ({ request, params }) => {
        patchBody = await request.json();
        patchedMemberId = String(params.memberId);
        return ok(makeMember({ id: "wm-3", user: { id: "user-3", name: "Mina Member", email: "mina@example.com" }, role: "ADMIN" }));
      }),
    );

    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );

    const select = await screen.findByLabelText("Role for Mina Member");
    fireEvent.click(select);
    const option = await screen.findByRole("option", { name: "Admin" });
    fireEvent.click(option);

    await waitFor(() => {
      expect(patchedMemberId).toBe("wm-3");
      expect(patchBody).toEqual({ role: "ADMIN" });
    });
  });

  it("removes a member after confirmation", async () => {
    let deletedId: string | null = null;
    server.use(
      http.delete("*/api/v1/workspaces/:workspaceId/members/:memberId", ({ params }) => {
        deletedId = String(params.memberId);
        return ok({ removed: true });
      }),
    );

    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );

    const removeButtons = await screen.findAllByRole("button", { name: "Remove" });
    fireEvent.click(removeButtons[0]);

    expect(await screen.findByText("Remove member?")).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove member" }));

    await waitFor(() => {
      expect(deletedId).toBe("wm-2");
    });
  });

  it("leaves workspace and redirects to /workspaces", async () => {
    let deletedId: string | null = null;
    server.use(
      http.delete("*/api/v1/workspaces/:workspaceId/members/:memberId", ({ params }) => {
        deletedId = String(params.memberId);
        return ok({ removed: true });
      }),
    );

    const { store } = renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );
    store.dispatch({ type: "ui/setLastWorkspaceId", payload: "ws-1" });

    fireEvent.click(await screen.findByRole("button", { name: "Leave workspace" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Leave workspace" }));

    await waitFor(() => {
      expect(deletedId).toBe("wm-1");
      expect(replaceMock).toHaveBeenCalledWith("/workspaces");
    });
    expect(store.getState().ui.lastWorkspaceId).toBeNull();
  });

  it("shows LAST_OWNER message when leaving as last owner", async () => {
    server.use(
      http.delete("*/api/v1/workspaces/:workspaceId/members/:memberId", () =>
        err({ status: 409, errorCode: "LAST_OWNER", message: "Workspace must have at least one owner." }),
      ),
    );

    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Leave workspace" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Leave workspace" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("You are the last owner and cannot leave this workspace.");
    });
    expect(replaceMock).not.toHaveBeenCalled();
  });

  it("shows LAST_OWNER message when demoting/removing fails with LAST_OWNER", async () => {
    server.use(
      http.patch("*/api/v1/workspaces/:workspaceId/members/:memberId", () =>
        err({ status: 409, errorCode: "LAST_OWNER", message: "Workspace must have at least one owner." }),
      ),
    );

    renderWithStore(
      <MembersTable workspaceId="ws-1" permissions={["workspace:read", "member:manage", "workspace:leave"]} />,
    );

    const select = await screen.findByLabelText("Role for Mina Member");
    fireEvent.click(select);
    const option = await screen.findByRole("option", { name: "Viewer" });
    fireEvent.click(option);

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith("This workspace must keep at least one owner.");
    });
  });
});
