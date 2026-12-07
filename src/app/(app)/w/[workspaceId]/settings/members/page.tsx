"use client";

import { useParams } from "next/navigation";
import { PageHeader } from "@/shared/PageHeader";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { MembersTable } from "@/features/workspaces/components/MembersTable";
import { useWorkspaceRole } from "@/features/workspaces/hooks/useWorkspaceRole";

export default function WorkspaceMembersPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const { workspace, permissions, isLoading, isError, refetch } = useWorkspaceRole(workspaceId);

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Members" description="Manage workspace members and roles." />
        <LoadingSkeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div>
        <PageHeader title="Members" description="Manage workspace members and roles." />
        <ErrorState
          title="Could not load workspace"
          description="We couldn't load workspace details. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Members"
        description="View workspace members, manage roles, and control access."
      />
      <MembersTable workspaceId={workspaceId} permissions={permissions} />
    </div>
  );
}
