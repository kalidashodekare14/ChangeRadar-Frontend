"use client";

import * as React from "react";
import { useGetWorkspaceQuery } from "../api";

export function useWorkspaceRole(workspaceId: string | undefined) {
  const query = useGetWorkspaceQuery(workspaceId ?? "", {
    skip: !workspaceId,
  });

  const permissions = React.useMemo(() => query.data?.permissions ?? [], [query.data?.permissions]);
  const myRole = query.data?.myRole ?? null;

  const hasPermission = React.useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions],
  );

  return {
    workspace: query.data,
    myRole,
    permissions,
    hasPermission,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}
