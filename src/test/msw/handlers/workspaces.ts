import { http, HttpResponse } from "msw";
import type {
  CreateWorkspaceInvitationResponseDto,
  InvitationPreviewDto,
  WorkspaceDetailDto,
  WorkspaceInvitationDto,
  WorkspaceListItemDto,
  WorkspaceMemberDto,
  WorkspaceRole,
} from "@/features/workspaces/types";
import { err, ok, mockUser } from "./auth";

const API = "*/api/v1";

export const mockWorkspaceListItem: WorkspaceListItemDto = {
  id: "ws-1",
  name: "Acme Workspace",
  role: "OWNER",
};

export const mockWorkspaceDetail: WorkspaceDetailDto = {
  id: "ws-1",
  name: "Acme Workspace",
  settings: { aiEnabled: false },
  myRole: "OWNER",
  permissions: [
    "workspace:read",
    "workspace:update",
    "member:manage",
    "workspace:leave",
    "invitation:manage",
    "document:write",
    "document:delete",
    "comparison:create",
    "review:update",
  ],
};

export const mockMembers: WorkspaceMemberDto[] = [
  {
    id: "wm-1",
    user: { id: mockUser.id, name: mockUser.name, email: mockUser.email },
    role: "OWNER",
    joinedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    id: "wm-2",
    user: { id: "user-2", name: "Alice Admin", email: "alice@example.com" },
    role: "ADMIN",
    joinedAt: "2026-12-02T10:00:00.000Z",
  },
  {
    id: "wm-3",
    user: { id: "user-3", name: "Mina Member", email: "mina@example.com" },
    role: "MEMBER",
    joinedAt: "2026-12-03T10:00:00.000Z",
  },
];

export function makeWorkspace(overrides: Partial<WorkspaceDetailDto> = {}): WorkspaceDetailDto {
  return { ...mockWorkspaceDetail, ...overrides, settings: { ...mockWorkspaceDetail.settings, ...(overrides.settings ?? {}) } };
}

export function makeWorkspaceListItem(overrides: Partial<WorkspaceListItemDto> = {}): WorkspaceListItemDto {
  return { ...mockWorkspaceListItem, ...overrides };
}

export function makeMember(overrides: Partial<WorkspaceMemberDto> = {}): WorkspaceMemberDto {
  return {
    ...mockMembers[0],
    ...overrides,
    user: { ...mockMembers[0].user, ...(overrides.user ?? {}) },
  };
}

export const mockInvitations: WorkspaceInvitationDto[] = [
  {
    id: "inv-1",
    email: "pending@example.com",
    role: "MEMBER",
    status: "PENDING",
    expiresAt: "2026-12-31T10:00:00.000Z",
    invitedBy: { id: mockUser.id, name: mockUser.name },
    usedCount: 0,
    maxUses: 1,
  },
  {
    id: "inv-2",
    email: "accepted@example.com",
    role: "VIEWER",
    status: "ACCEPTED",
    expiresAt: "2026-12-20T10:00:00.000Z",
    invitedBy: { id: mockUser.id, name: mockUser.name },
    usedCount: 1,
    maxUses: 1,
  },
];

export const workspaceHandlers = [
  http.get(`${API}/workspaces`, () => {
    return ok<WorkspaceListItemDto[]>([mockWorkspaceListItem]);
  }),

  http.post(`${API}/workspaces`, async ({ request }) => {
    const body = (await request.json()) as { name?: string };
    return ok<WorkspaceListItemDto>({
      id: "ws-new",
      name: body.name ?? "New Workspace",
      role: "OWNER",
    });
  }),

  http.get(`${API}/workspaces/:workspaceId`, ({ params }) => {
    if (params.workspaceId === "missing") {
      return err({
        status: 404,
        errorCode: "WORKSPACE_NOT_FOUND",
        message: "Workspace not found.",
        path: `/api/v1/workspaces/${String(params.workspaceId)}`,
      });
    }
    return ok<WorkspaceDetailDto>(makeWorkspace({ id: String(params.workspaceId) }));
  }),

  http.patch(`${API}/workspaces/:workspaceId`, async ({ params, request }) => {
    const body = (await request.json()) as { name?: string; settings?: { aiEnabled?: boolean } };
    return ok<WorkspaceDetailDto>(
      makeWorkspace({
        id: String(params.workspaceId),
        ...(body.name ? { name: body.name } : {}),
        ...(body.settings ? { settings: { ...mockWorkspaceDetail.settings, ...body.settings } } : {}),
      }),
    );
  }),

  http.get(`${API}/workspaces/:workspaceId/members`, () => {
    return ok<WorkspaceMemberDto[]>(mockMembers);
  }),

  http.patch(`${API}/workspaces/:workspaceId/members/:memberId`, async ({ params, request }) => {
    const body = (await request.json()) as { role?: WorkspaceRole };
    const existing = mockMembers.find((m) => m.id === params.memberId) ?? mockMembers[1];
    return ok<WorkspaceMemberDto>({
      ...existing,
      role: (body.role as WorkspaceMemberDto["role"]) ?? existing.role,
    });
  }),

  http.delete(`${API}/workspaces/:workspaceId/members/:memberId`, () => {
    return ok({ removed: true });
  }),

  http.get(`${API}/workspaces/:workspaceId/invitations`, () => {
    return ok<WorkspaceInvitationDto[]>(mockInvitations);
  }),

  http.post(`${API}/workspaces/:workspaceId/invitations`, async ({ request }) => {
    const body = (await request.json()) as { email: string; role: WorkspaceRole; expiresInDays?: number };
    const response: CreateWorkspaceInvitationResponseDto = {
      id: "inv-new",
      email: body.email,
      role: body.role,
      status: "PENDING",
      expiresAt: "2026-12-31T10:00:00.000Z",
      invitedBy: { id: mockUser.id, name: mockUser.name },
      usedCount: 0,
      maxUses: 1,
      inviteUrl: "https://changeradar.example/invitations/test-token-123",
    };
    return ok(response);
  }),

  http.delete(`${API}/workspaces/:workspaceId/invitations/:invitationId`, ({ params }) => {
    if (params.invitationId === "missing") {
      return err({
        status: 404,
        errorCode: "INVITATION_NOT_FOUND",
        message: "Invitation not found.",
        path: `/api/v1/workspaces/${String(params.workspaceId)}/invitations/${String(params.invitationId)}`,
      });
    }
    return ok({ revoked: true });
  }),

  http.get(`${API}/invitations/:token`, ({ params }) => {
    if (params.token === "missing") {
      return err({
        status: 404,
        errorCode: "INVITATION_NOT_FOUND",
        message: "Invitation not found.",
        path: `/api/v1/invitations/${String(params.token)}`,
      });
    }
    const preview: InvitationPreviewDto = {
      workspaceName: "Acme Workspace",
      role: "MEMBER",
      status: "PENDING",
      expiresAt: "2026-12-31T10:00:00.000Z",
      emailMatches: true,
    };
    return ok(preview);
  }),

  http.post(`${API}/invitations/:token/accept`, ({ params }) => {
    if (params.token === "already-member") {
      return err({
        status: 409,
        errorCode: "ALREADY_MEMBER",
        message: "You are already a member of this workspace.",
        path: `/api/v1/invitations/${String(params.token)}/accept`,
      });
    }
    return ok({ workspaceId: "ws-1", role: "MEMBER" });
  }),
];
