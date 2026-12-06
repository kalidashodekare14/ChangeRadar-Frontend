export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";

export type WorkspaceListItemDto = {
  id: string;
  name: string;
  role: WorkspaceRole;
};

export type WorkspaceSettings = {
  aiEnabled?: boolean;
};

export type WorkspaceDetailDto = {
  id: string;
  name: string;
  settings: WorkspaceSettings;
  myRole: WorkspaceRole;
  permissions: string[];
};

export type WorkspaceMemberUserDto = {
  id: string;
  name: string;
  email: string;
};

export type WorkspaceMemberDto = {
  id: string; // workspace_members.id (NOT user id)
  user: WorkspaceMemberUserDto;
  role: WorkspaceRole;
  joinedAt: string;
};

export type CreateWorkspacePayload = {
  name: string;
};

export type UpdateWorkspacePayload = {
  name?: string;
  settings?: {
    aiEnabled?: boolean;
  };
};

export type UpdateWorkspaceMemberRolePayload = {
  role: Exclude<WorkspaceRole, "OWNER">;
};

export type InvitationStatus = "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
export type InvitationPreviewStatus = InvitationStatus | "EXHAUSTED";

export type WorkspaceInvitationDto = {
  id: string;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expiresAt: string;
  invitedBy: { id: string; name: string };
  usedCount: number;
  maxUses: number;
};

export type CreateWorkspaceInvitationPayload = {
  email: string;
  role: Exclude<WorkspaceRole, "OWNER">;
  expiresInDays?: number;
};

export type CreateWorkspaceInvitationResponseDto = WorkspaceInvitationDto & {
  inviteUrl: string;
};

export type InvitationPreviewDto = {
  workspaceName: string;
  role: WorkspaceRole;
  status: InvitationPreviewStatus;
  expiresAt: string;
  emailMatches: boolean;
};

export type AcceptInvitationResponseDto = {
  workspaceId: string;
  role: WorkspaceRole;
};

export const WORKSPACE_PERMISSIONS = {
  workspaceRead: "workspace:read",
  workspaceUpdate: "workspace:update",
  memberManage: "member:manage",
  workspaceLeave: "workspace:leave",
  invitationManage: "invitation:manage",
  documentWrite: "document:write",
  documentDelete: "document:delete",
  documentDeleteOwn: "document:delete:own",
  comparisonCreate: "comparison:create",
  aiRun: "ai:run",
  reviewUpdate: "review:update",
} as const;

export type WorkspacePermission =
  | (typeof WORKSPACE_PERMISSIONS)[keyof typeof WORKSPACE_PERMISSIONS]
  | (string & {});
