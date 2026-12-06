"use client";

import * as React from "react";
import { useGetMeQuery } from "@/features/auth/api";
import { useWorkspaceRole } from "../hooks/useWorkspaceRole";
import { WORKSPACE_PERMISSIONS } from "../types";

type CanProps = {
  permission: string;
  workspaceId?: string;
  permissions?: string[];
  ownerId?: string | null;
  currentUserId?: string | null;
  fallback?: React.ReactNode;
  children: React.ReactNode;
};

export function Can({
  permission,
  workspaceId,
  permissions: permissionsProp,
  ownerId,
  currentUserId,
  fallback = null,
  children,
}: CanProps) {
  const { data: me } = useGetMeQuery();
  const role = useWorkspaceRole(permissionsProp ? undefined : workspaceId);

  const permissions = permissionsProp ?? role.permissions;
  const resolvedCurrentUserId = currentUserId ?? me?.id ?? null;

  const allowed =
    permissions.includes(permission) ||
    (permission === WORKSPACE_PERMISSIONS.documentDelete &&
      permissions.includes(WORKSPACE_PERMISSIONS.documentDeleteOwn) &&
      Boolean(ownerId) &&
      Boolean(resolvedCurrentUserId) &&
      ownerId === resolvedCurrentUserId);

  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
