// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { err, ok } from "@/test/msw/handlers/auth";
import { InvitationsTable } from "../components/InvitationsTable";
import { CreateInvitationForm } from "../components/CreateInvitationForm";

installRelativeFetchPatch();

const toastError = vi.fn();
const toastSuccess = vi.fn();
vi.mock("sonner", () => ({
  toast: { success: (...args: unknown[]) => toastSuccess(...args), error: (...args: unknown[]) => toastError(...args) },
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

const invitations = [
  {
    id: "inv-1",
    email: "pending@example.com",
    role: "MEMBER",
    status: "PENDING",
    expiresAt: "2026-12-31T10:00:00.000Z",
    invitedBy: { id: "u1", name: "Test User" },
    usedCount: 0,
    maxUses: 1,
  },
  {
    id: "inv-2",
    email: "accepted@example.com",
    role: "VIEWER",
    status: "ACCEPTED",
    expiresAt: "2026-12-20T10:00:00.000Z",
    invitedBy: { id: "u1", name: "Test User" },
    usedCount: 1,
    maxUses: 1,
  },
];

beforeEach(() => {
  toastError.mockReset();
  toastSuccess.mockReset();
  server.use(http.get("*/api/v1/workspaces/:workspaceId/invitations", () => ok(invitations)));
  Object.assign(navigator, {
    clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
  });
});

afterEach(() => {
  cleanup();
});

describe("InvitationsTable", () => {
  it("renders invitations and revoke action for pending items when manager", async () => {
    renderWithStore(<InvitationsTable workspaceId="ws-1" canManage />);

    expect(await screen.findByText("pending@example.com")).toBeInTheDocument();
    expect(screen.getByText("accepted@example.com")).toBeInTheDocument();
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Accepted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke" })).toBeInTheDocument();
  });

  it("hides revoke action when not allowed to manage", async () => {
    renderWithStore(<InvitationsTable workspaceId="ws-1" canManage={false} />);

    expect(await screen.findByText("pending@example.com")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revoke" })).not.toBeInTheDocument();
  });

  it("revokes an invitation after confirmation", async () => {
    let revokedId: string | null = null;
    server.use(
      http.delete("*/api/v1/workspaces/:workspaceId/invitations/:invitationId", ({ params }) => {
        revokedId = String(params.invitationId);
        return ok({ revoked: true });
      }),
    );

    renderWithStore(<InvitationsTable workspaceId="ws-1" canManage />);

    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Revoke invitation" }));

    await waitFor(() => {
      expect(revokedId).toBe("inv-1");
      expect(toastSuccess).toHaveBeenCalledWith("Invitation revoked.");
    });
  });

  it("shows a friendly error when revoke fails with terminal invitation state", async () => {
    server.use(
      http.delete("*/api/v1/workspaces/:workspaceId/invitations/:invitationId", () =>
        err({ status: 410, errorCode: "INVITATION_EXPIRED", message: "Invitation expired." }),
      ),
    );

    renderWithStore(<InvitationsTable workspaceId="ws-1" canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Revoke" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Revoke invitation" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalled();
    });
  });
});

describe("CreateInvitationForm", () => {
  it("validates required email", async () => {
    renderWithStore(<CreateInvitationForm workspaceId="ws-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Create invitation" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
  });

  it("creates an invitation and shows one-time copyable link", async () => {
    let body: any = null;
    server.use(
      http.post("*/api/v1/workspaces/:workspaceId/invitations", async ({ request }) => {
        body = await request.json();
        return ok({
          id: "inv-new",
          email: body.email,
          role: body.role,
          status: "PENDING",
          expiresAt: "2026-12-31T10:00:00.000Z",
          invitedBy: { id: "u1", name: "Test User" },
          usedCount: 0,
          maxUses: 1,
          inviteUrl: "https://changeradar.example/invitations/test-token-123",
        });
      }),
    );

    renderWithStore(<CreateInvitationForm workspaceId="ws-1" />);

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: "New@Example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Create invitation" }));

    expect(await screen.findByText("Invitation link (shown once)")).toBeInTheDocument();
    expect(screen.getByDisplayValue("https://changeradar.example/invitations/test-token-123")).toBeInTheDocument();
    expect(body).toMatchObject({ email: "new@example.com", role: "MEMBER", expiresInDays: 7 });

    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    await waitFor(() => {
      expect((navigator.clipboard.writeText as any)).toHaveBeenCalledWith(
        "https://changeradar.example/invitations/test-token-123",
      );
    });
  });
});
