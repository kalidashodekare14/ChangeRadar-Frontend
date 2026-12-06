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

export const createInvitationSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address")
    .transform((v) => v.toLowerCase()),
  role: z.enum(ASSIGNABLE_WORKSPACE_ROLES, {
    required_error: "Role is required",
  }),
  expiresInDays: z.coerce
    .number({ invalid_type_error: "Expiry must be a number" })
    .int("Expiry must be a whole number")
    .min(1, "Expiry must be at least 1 day")
    .max(30, "Expiry cannot be more than 30 days")
    .default(7),
});

export type CreateInvitationFormValues = z.infer<typeof createInvitationSchema>;
