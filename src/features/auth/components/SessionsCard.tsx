"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { ConfirmDialog } from "@/shared/ConfirmDialog";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import {
  useGetSessionsQuery,
  useRevokeOtherSessionsMutation,
  useRevokeSessionMutation,
} from "@/features/auth/api";
import type { AuthSession } from "@/features/auth/types";

function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function describeSession(session: AuthSession): string {
  return session.userAgent?.trim() || "Unknown device";
}

export function SessionsCard() {
  const { data: sessions, isLoading, isError, refetch } = useGetSessionsQuery();
  const [revokeSession, { isLoading: isRevokingOne }] = useRevokeSessionMutation();
  const [revokeOthers, { isLoading: isRevokingOthers }] = useRevokeOtherSessionsMutation();
  const [sessionToRevoke, setSessionToRevoke] = React.useState<AuthSession | null>(null);
  const [confirmRevokeOthers, setConfirmRevokeOthers] = React.useState(false);

  const onConfirmRevokeOne = async () => {
    if (!sessionToRevoke) return;
    const target = sessionToRevoke;
    setSessionToRevoke(null);
    try {
      await revokeSession(target.id).unwrap();
      toast.success("Session revoked");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not revoke the session."));
    }
  };

  const onConfirmRevokeOthers = async () => {
    setConfirmRevokeOthers(false);
    try {
      const result = await revokeOthers().unwrap();
      toast.success(
        result.revokedCount === 1
          ? "1 other session was signed out."
          : `${result.revokedCount} other sessions were signed out.`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Could not sign out other sessions."));
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>
            Manage devices that are signed in to your account.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmRevokeOthers(true)}
          disabled={isRevokingOthers || isLoading || !sessions || sessions.length === 0}
        >
          {isRevokingOthers ? "Signing out others..." : "Sign out other devices"}
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <LoadingSkeleton className="h-16 w-full" />
            <LoadingSkeleton className="h-16 w-full" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load sessions"
            description="We couldn't fetch your active sessions."
            onRetry={() => refetch()}
          />
        ) : !sessions || sessions.length === 0 ? (
          <EmptyState
            title="No active sessions"
            description="Active sessions will appear here."
          />
        ) : (
          <ul className="space-y-3">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-col gap-3 rounded-md border border-border p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium text-foreground break-words">
                    {describeSession(session)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Created: {formatDateTime(session.createdAt)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Last used: {formatDateTime(session.lastUsedAt)} · Expires: {formatDateTime(session.expiresAt)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSessionToRevoke(session)}
                  disabled={isRevokingOne}
                >
                  Revoke
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ConfirmDialog
        open={!!sessionToRevoke}
        title="Revoke this session?"
        description={
          sessionToRevoke
            ? `This will sign out "${describeSession(sessionToRevoke)}". If this is your current session, you will need to sign in again.`
            : undefined
        }
        confirmLabel="Revoke session"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setSessionToRevoke(null)}
        onConfirm={() => void onConfirmRevokeOne()}
      />

      <ConfirmDialog
        open={confirmRevokeOthers}
        title="Sign out other devices?"
        description="This will revoke all active sessions except your current one."
        confirmLabel="Sign out other devices"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setConfirmRevokeOthers(false)}
        onConfirm={() => void onConfirmRevokeOthers()}
      />
    </Card>
  );
}
