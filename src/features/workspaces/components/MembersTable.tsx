"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/ui/select";
import { ConfirmDialog } from "@/shared/ConfirmDialog";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { useGetMeQuery } from "@/features/auth/api";
import { getApiErrorMessage, isApiErrorCode } from "@/lib/api/formErrors";
import { useAppDispatch } from "@/store/hooks";
import { setLastWorkspaceId } from "@/store/uiSlice";
import { useGetWorkspaceMembersQuery, useRemoveWorkspaceMemberMutation, useUpdateWorkspaceMemberRoleMutation } from "../api";
import { ASSIGNABLE_WORKSPACE_ROLES } from "../schemas";
import { WORKSPACE_PERMISSIONS, type WorkspaceMemberDto, type WorkspaceRole } from "../types";

function formatJoinedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function roleLabel(role: WorkspaceRole): string {
  switch (role) {
    case "OWNER":
      return "Owner";
    case "ADMIN":
      return "Admin";
    case "MEMBER":
      return "Member";
    case "VIEWER":
      return "Viewer";
    default:
      return role;
  }
}

export function MembersTable({
  workspaceId,
  permissions,
}: {
  workspaceId: string;
  permissions: string[];
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { data: me } = useGetMeQuery();
  const { data: members, isLoading, isError, refetch } = useGetWorkspaceMembersQuery(workspaceId);
  const [updateRole, { isLoading: isUpdatingRole }] = useUpdateWorkspaceMemberRoleMutation();
  const [removeMember, { isLoading: isRemoving }] = useRemoveWorkspaceMemberMutation();

  const [pendingRemove, setPendingRemove] = React.useState<WorkspaceMemberDto | null>(null);

  const canManageMembers = permissions.includes(WORKSPACE_PERMISSIONS.memberManage);
  const canLeaveWorkspace = permissions.includes(WORKSPACE_PERMISSIONS.workspaceLeave);

  const currentMember = members?.find((m) => m.user.id === me?.id) ?? null;

  async function handleRoleChange(member: WorkspaceMemberDto, nextRole: WorkspaceRole) {
    if (nextRole === "OWNER" || nextRole === member.role) return;
    try {
      await updateRole({
        workspaceId,
        memberId: member.id,
        body: { role: nextRole as Exclude<WorkspaceRole, "OWNER"> },
      }).unwrap();
      toast.success(`Updated ${member.user.name}'s role.`);
    } catch (error) {
      if (isApiErrorCode(error, "LAST_OWNER")) {
        toast.error("This workspace must keep at least one owner.");
        return;
      }
      toast.error(getApiErrorMessage(error, "Could not update member role."));
    }
  }

  async function handleConfirmRemove() {
    if (!pendingRemove) return;
    const isSelf = currentMember?.id === pendingRemove.id;
    try {
      await removeMember({ workspaceId, memberId: pendingRemove.id }).unwrap();
      setPendingRemove(null);
      if (isSelf) {
        dispatch(setLastWorkspaceId(null));
        toast.success("You left the workspace.");
        router.replace("/workspaces");
        router.refresh();
        return;
      }
      toast.success("Member removed.");
    } catch (error) {
      if (isApiErrorCode(error, "LAST_OWNER")) {
        toast.error(isSelf ? "You are the last owner and cannot leave this workspace." : "This workspace must keep at least one owner.");
        return;
      }
      toast.error(getApiErrorMessage(error, isSelf ? "Could not leave workspace." : "Could not remove member."));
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
        title="Could not load members"
        description="We couldn't load workspace members. Please try again."
        onRetry={() => refetch()}
      />
    );
  }

  if (!members || members.length === 0) {
    return <EmptyState title="No members found" description="This workspace has no members yet." />;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Member</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Joined</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {members.map((member) => {
              const isSelf = currentMember?.id === member.id;
              const canChangeRole = canManageMembers && member.role !== "OWNER";
              const canRemoveOther = canManageMembers && !isSelf;
              const canLeave = isSelf && canLeaveWorkspace;

              return (
                <tr key={member.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div>
                        <div className="font-medium text-foreground">
                          {member.user.name}
                          {isSelf ? <span className="ml-2 text-xs text-muted-foreground">(You)</span> : null}
                        </div>
                        <div className="text-xs text-muted-foreground">{member.user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {canChangeRole ? (
                      <div className="max-w-[160px]">
                        <Select
                          value={member.role}
                          onValueChange={(value) => void handleRoleChange(member, value as WorkspaceRole)}
                          disabled={isUpdatingRole}
                        >
                          <SelectTrigger aria-label={`Role for ${member.user.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ASSIGNABLE_WORKSPACE_ROLES.map((role) => (
                              <SelectItem key={role} value={role}>
                                {roleLabel(role)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <Badge variant="outline">{roleLabel(member.role)}</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{formatJoinedAt(member.joinedAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {canLeave ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPendingRemove(member)}
                          disabled={isRemoving}
                        >
                          Leave workspace
                        </Button>
                      ) : null}
                      {canRemoveOther ? (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setPendingRemove(member)}
                          disabled={isRemoving}
                        >
                          Remove
                        </Button>
                      ) : null}
                      {!canLeave && !canRemoveOther ? (
                        <span className="text-xs text-muted-foreground">No actions</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title={
          pendingRemove && currentMember?.id === pendingRemove.id
            ? "Leave workspace?"
            : "Remove member?"
        }
        description={
          pendingRemove && currentMember?.id === pendingRemove.id
            ? "You will lose access to this workspace. You can rejoin only if invited again."
            : pendingRemove
              ? `Remove ${pendingRemove.user.name} from this workspace? They will lose access immediately.`
              : undefined
        }
        confirmLabel={
          pendingRemove && currentMember?.id === pendingRemove.id ? "Leave workspace" : "Remove member"
        }
        destructive
        onCancel={() => setPendingRemove(null)}
        onConfirm={() => void handleConfirmRemove()}
      />
    </div>
  );
}
