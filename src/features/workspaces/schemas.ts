import { z } from "zod";

export const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(150, "Workspace name must be 150 characters or fewer"),
});

export type CreateWorkspaceFormValues = z.infer<typeof createWorkspaceSchema>;

export const workspaceSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(150, "Workspace name must be 150 characters or fewer"),
  aiEnabled: z.boolean(),
});

export type WorkspaceSettingsFormValues = z.infer<typeof workspaceSettingsSchema>;

export const updateMemberRoleSchema = z.object({
  role: z.enum(["ADMIN", "MEMBER", "VIEWER"]),
});

export type UpdateMemberRoleFormValues = z.infer<typeof updateMemberRoleSchema>;

export const ASSIGNABLE_WORKSPACE_ROLES = ["ADMIN", "MEMBER", "VIEWER"] as const;
