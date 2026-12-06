// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const replaceMock = vi.fn();
const pushMock = vi.fn();

const useGetMeQueryMock = vi.fn();
const useGetInvitationPreviewQueryMock = vi.fn();
const acceptMutationMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: pushMock, refresh: vi.fn() }),
  useParams: () => ({ token: "test-token-123" }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/features/auth/api", () => ({
  useGetMeQuery: () => useGetMeQueryMock(),
}));

vi.mock("@/features/workspaces/api", () => ({
  useGetInvitationPreviewQuery: (...args: unknown[]) => useGetInvitationPreviewQueryMock(...args),
  useAcceptInvitationMutation: () => [acceptMutationMock, { isLoading: false }],
}));

import InviteAcceptPage from "../../../app/invite/[token]/page";

beforeEach(() => {
  replaceMock.mockReset();
  pushMock.mockReset();
  useGetMeQueryMock.mockReset();
  useGetInvitationPreviewQueryMock.mockReset();
  acceptMutationMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("InviteAcceptPage", () => {
  it("redirects unauthenticated users to login with next", async () => {
    useGetMeQueryMock.mockReturnValue({ data: null, isLoading: false, isError: true });
    useGetInvitationPreviewQueryMock.mockReturnValue({ data: undefined, isLoading: false, isError: false });

    render(<InviteAcceptPage />);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
    const target = String(replaceMock.mock.calls[0]?.[0] ?? "");
    expect(target).toContain("/login?next=");
    expect(decodeURIComponent(target)).toContain("/invite/test-token-123");
  });

  it("shows a pending invitation and accepts it", async () => {
    useGetMeQueryMock.mockReturnValue({
      data: { id: "u1", name: "Test User", email: "test@example.com" },
      isLoading: false,
      isError: false,
    });
    useGetInvitationPreviewQueryMock.mockReturnValue({
      data: {
        workspaceName: "Acme Workspace",
        role: "MEMBER",
        status: "PENDING",
        expiresAt: "2026-12-31T10:00:00.000Z",
        emailMatches: true,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    acceptMutationMock.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ workspaceId: "ws-1", role: "MEMBER" }),
    });

    render(<InviteAcceptPage />);

    expect(await screen.findByText("Acme Workspace")).toBeInTheDocument();
    const acceptBtn = screen.getByRole("button", { name: "Accept invitation" });
    expect(acceptBtn).toBeEnabled();
    fireEvent.click(acceptBtn);

    await waitFor(() => {
      expect(acceptMutationMock).toHaveBeenCalledWith("test-token-123");
      expect(replaceMock).toHaveBeenCalledWith("/w/ws-1");
    });
  });

  it("disables accept when email does not match", async () => {
    useGetMeQueryMock.mockReturnValue({
      data: { id: "u1", name: "Test User", email: "test@example.com" },
      isLoading: false,
      isError: false,
    });
    useGetInvitationPreviewQueryMock.mockReturnValue({
      data: {
        workspaceName: "Acme Workspace",
        role: "MEMBER",
        status: "PENDING",
        expiresAt: "2026-12-31T10:00:00.000Z",
        emailMatches: false,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<InviteAcceptPage />);

    expect(await screen.findByText("Different email address")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept invitation" })).toBeDisabled();
  });

  it("shows terminal state for expired invitations", async () => {
    useGetMeQueryMock.mockReturnValue({
      data: { id: "u1", name: "Test User", email: "test@example.com" },
      isLoading: false,
      isError: false,
    });
    useGetInvitationPreviewQueryMock.mockReturnValue({
      data: {
        workspaceName: "Acme Workspace",
        role: "MEMBER",
        status: "EXPIRED",
        expiresAt: "2026-12-01T10:00:00.000Z",
        emailMatches: true,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });

    render(<InviteAcceptPage />);

    expect(await screen.findByText("Invitation expired")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Accept invitation" })).toBeDisabled();
  });

  it("shows already-member error with workspace link", async () => {
    useGetMeQueryMock.mockReturnValue({
      data: { id: "u1", name: "Test User", email: "test@example.com" },
      isLoading: false,
      isError: false,
    });
    useGetInvitationPreviewQueryMock.mockReturnValue({
      data: {
        workspaceName: "Acme Workspace",
        role: "MEMBER",
        status: "PENDING",
        expiresAt: "2026-12-31T10:00:00.000Z",
        emailMatches: true,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    acceptMutationMock.mockReturnValue({
      unwrap: vi.fn().mockRejectedValue({ statusCode: 409, errorCode: "ALREADY_MEMBER", message: "Already a member." }),
    });

    render(<InviteAcceptPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Accept invitation" }));

    expect(await screen.findByText("You are already a member of this workspace.")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Go to workspaces" }).length).toBeGreaterThan(0);
  });
});
