"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useGetMeQuery } from "@/features/auth/api";
import { useWorkspaceRole } from "../hooks/useWorkspaceRole";
import { WORKSPACE_PERMISSIONS } from "../types";

type CanProps = {
  permission: string | string[];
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
  const params = useParams<{ workspaceId?: string }>();
  const resolvedWorkspaceId = workspaceId ?? params?.workspaceId;
  const { data: me } = useGetMeQuery();
  const role = useWorkspaceRole(permissionsProp ? undefined : resolvedWorkspaceId);

  const permissions = permissionsProp ?? role.permissions;
  const resolvedCurrentUserId = currentUserId ?? me?.id ?? null;

  const requested = Array.isArray(permission) ? permission : [permission];

  const allowed = requested.some((perm) => {
    if (permissions.includes(perm)) return true;
    if (
      perm === WORKSPACE_PERMISSIONS.documentDelete &&
      permissions.includes(WORKSPACE_PERMISSIONS.documentDeleteOwn) &&
      Boolean(ownerId) &&
      Boolean(resolvedCurrentUserId) &&
      ownerId === resolvedCurrentUserId
    ) {
      return true;
    }
    return false;
  });

  if (!allowed) return <>{fallback}</>;
  return <>{children}</>;
}
