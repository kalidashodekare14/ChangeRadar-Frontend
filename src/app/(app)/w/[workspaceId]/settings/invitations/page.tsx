"use client";

import { useParams } from "next/navigation";
import { PageHeader } from "@/shared/PageHeader";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { useWorkspaceRole } from "@/features/workspaces/hooks/useWorkspaceRole";
import { WORKSPACE_PERMISSIONS } from "@/features/workspaces/types";
import { CreateInvitationForm } from "@/features/workspaces/components/CreateInvitationForm";
import { InvitationsTable } from "@/features/workspaces/components/InvitationsTable";

export default function WorkspaceInvitationsPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const { workspace, permissions, isLoading, isError, refetch } = useWorkspaceRole(workspaceId);

  const canManageInvitations = permissions.includes(WORKSPACE_PERMISSIONS.invitationManage);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader title="Invitations" description="Invite people to this workspace and manage pending invitations." />
        <LoadingSkeleton className="h-40 w-full" />
        <LoadingSkeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !workspace) {
    return (
      <div className="space-y-4">
        <PageHeader title="Invitations" description="Invite people to this workspace and manage pending invitations." />
        <ErrorState
          title="Could not load workspace"
          description="We couldn't load workspace details. Please try again."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!canManageInvitations) {
    return (
      <div className="space-y-4">
        <PageHeader title="Invitations" description="Invite people to this workspace and manage pending invitations." />
        <ErrorState
          title="Access restricted"
          description="You don't have permission to manage invitations in this workspace."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invitations"
        description="Invite people to this workspace, copy the one-time link, and manage pending invitations."
      />
      <CreateInvitationForm workspaceId={workspaceId} />
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Invitation history</h2>
        <InvitationsTable workspaceId={workspaceId} canManage={canManageInvitations} />
      </div>
    </div>
  );
}
