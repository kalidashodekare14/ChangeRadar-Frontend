"use client";

import { useParams } from "next/navigation";
import { PageHeader } from "@/shared/PageHeader";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { WorkspaceSettingsForm } from "@/features/workspaces/components/WorkspaceSettingsForm";
import { useWorkspaceRole } from "@/features/workspaces/hooks/useWorkspaceRole";
import { WORKSPACE_PERMISSIONS } from "@/features/workspaces/types";

export default function WorkspaceSettingsPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const { workspace, isLoading, isError, refetch, hasPermission } = useWorkspaceRole(workspaceId);

  if (isLoading) {
    return (
      <div>
        <PageHeader title="Settings" description="Manage workspace settings." />
        <LoadingSkeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div>
        <PageHeader title="Settings" description="Manage workspace settings." />
        <ErrorState
          title="Could not load settings"
          description="We couldn't load workspace settings. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage workspace name and AI privacy preferences."
      />
      <WorkspaceSettingsForm
        workspace={workspace}
        canUpdate={hasPermission(WORKSPACE_PERMISSIONS.workspaceUpdate)}
      />
    </div>
  );
}
