"use client";

import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { ConfirmDialog } from "@/shared/ConfirmDialog";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { getApiErrorMessage, isApiErrorCode } from "@/lib/api/formErrors";
import { useGetWorkspaceInvitationsQuery, useRevokeWorkspaceInvitationMutation } from "../api";
import type { WorkspaceInvitationDto } from "../types";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function roleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "MEMBER":
      return "Member";
    case "VIEWER":
      return "Viewer";
    case "OWNER":
      return "Owner";
    default:
      return role;
  }
}

function invitationStatusBadge(status: WorkspaceInvitationDto["status"]) {
  const base = "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium";
  switch (status) {
    case "PENDING":
      return <span className={`${base} bg-status-queued-bg text-status-queued-fg`}><span aria-hidden="true">●</span>Pending</span>;
    case "ACCEPTED":
      return <span className={`${base} bg-status-completed-bg text-status-completed-fg`}><span aria-hidden="true">✓</span>Accepted</span>;
    case "EXPIRED":
      return <span className={`${base} bg-status-cancelled-bg text-status-cancelled-fg`}><span aria-hidden="true">◷</span>Expired</span>;
    case "REVOKED":
      return <span className={`${base} bg-status-failed-bg text-status-failed-fg`}><span aria-hidden="true">×</span>Revoked</span>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function InvitationsTable({
  workspaceId,
  canManage,
}: {
  workspaceId: string;
  canManage: boolean;
}) {
  const { data: invitations, isLoading, isError, refetch } = useGetWorkspaceInvitationsQuery(workspaceId);
  const [revokeInvitation, { isLoading: isRevoking }] = useRevokeWorkspaceInvitationMutation();
  const [pendingRevoke, setPendingRevoke] = React.useState<WorkspaceInvitationDto | null>(null);

  async function handleConfirmRevoke() {
    if (!pendingRevoke) return;
    try {
      await revokeInvitation({ workspaceId, invitationId: pendingRevoke.id }).unwrap();
      toast.success("Invitation revoked.");
      setPendingRevoke(null);
    } catch (error) {
      if (isApiErrorCode(error, "INVITATION_NOT_FOUND")) {
        toast.error("Invitation not found. It may have been removed.");
      } else if (
        isApiErrorCode(error, "INVITATION_REVOKED") ||
        isApiErrorCode(error, "INVITATION_EXPIRED") ||
        isApiErrorCode(error, "INVITATION_EXHAUSTED")
      ) {
        toast.error(getApiErrorMessage(error, "This invitation can no longer be revoked."));
      } else {
        toast.error(getApiErrorMessage(error, "Could not revoke invitation."));
      }
      setPendingRevoke(null);
      void refetch();
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        <LoadingSkeleton className="h-12 w-full" />
        <LoadingSkeleton className="h-12 w-full" />
        <LoadingSkeleton className="h-12 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        title="Could not load invitations"
        description="We couldn't load workspace invitations. Please try again."
        onRetry={() => refetch()}
      />
    );
  }

  if (!invitations || invitations.length === 0) {
    return <EmptyState title="No invitations" description="No invitations have been created for this workspace yet." />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Expires</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Invited by</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Uses</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {invitations.map((inv) => {
              const canRevoke = canManage && inv.status === "PENDING";
              return (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-medium text-foreground">{inv.email}</td>
                  <td className="px-4 py-3"><Badge variant="outline">{roleLabel(inv.role)}</Badge></td>
                  <td className="px-4 py-3">{invitationStatusBadge(inv.status)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(inv.expiresAt)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{inv.invitedBy?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{inv.usedCount}/{inv.maxUses}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      {canRevoke ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isRevoking}
                          onClick={() => setPendingRevoke(inv)}
                        >
                          Revoke
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">No actions</span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRevoke)}
        title="Revoke invitation?"
        description={
          pendingRevoke
            ? `Revoke the invitation for ${pendingRevoke.email}? They will no longer be able to use this link.`
            : undefined
        }
        confirmLabel="Revoke invitation"
        destructive
        onCancel={() => setPendingRevoke(null)}
        onConfirm={() => void handleConfirmRevoke()}
      />
    </div>
  );
}
