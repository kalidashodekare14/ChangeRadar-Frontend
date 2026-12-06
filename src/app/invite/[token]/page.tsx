"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Mail, ShieldAlert, Clock, Ban, CheckCircle2, type LucideIcon } from "lucide-react";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { ErrorState } from "@/shared/ErrorState";
import { useGetMeQuery } from "@/features/auth/api";
import { useAcceptInvitationMutation, useGetInvitationPreviewQuery } from "@/features/workspaces/api";
import { getApiErrorMessage, isApiErrorCode } from "@/lib/api/formErrors";
import { isApiError } from "@/lib/api/errors";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function roleLabel(role: string): string {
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

function StatusNotice({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-md border border-border bg-muted/30 p-4">
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 text-muted-foreground" aria-hidden={true} />
        <div>
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
    </div>
  );
}

export default function InviteAcceptPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const router = useRouter();
  const nextPath = `/invite/${encodeURIComponent(token)}`;

  const { data: me, isLoading: meLoading, isError: meError } = useGetMeQuery();
  const {
    data: preview,
    isLoading: previewLoading,
    isError: previewError,
    error: previewErr,
    refetch,
  } = useGetInvitationPreviewQuery(token, { skip: !me });

  const [acceptInvitation, { isLoading: isAccepting }] = useAcceptInvitationMutation();
  const [acceptedWorkspaceId, setAcceptedWorkspaceId] = React.useState<string | null>(null);
  const [acceptError, setAcceptError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!meLoading && (meError || !me)) {
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
    }
  }, [meLoading, meError, me, router, nextPath]);

  async function handleAccept() {
    if (!preview) return;
    setAcceptError(null);
    try {
      const result = await acceptInvitation(token).unwrap();
      setAcceptedWorkspaceId(result.workspaceId);
      toast.success("Invitation accepted.");
      router.replace(`/w/${result.workspaceId}`);
    } catch (error) {
      if (isApiErrorCode(error, "ALREADY_MEMBER")) {
        // We don't know workspaceId from this error response; preview doesn't include it.
        // Show a friendly state with link to workspaces.
        setAcceptError("You are already a member of this workspace.");
        return;
      }
      if (isApiErrorCode(error, "INVITATION_EMAIL_MISMATCH")) {
        setAcceptError("This invitation was sent to a different email address.");
        return;
      }
      if (
        isApiErrorCode(error, "INVITATION_REVOKED") ||
        isApiErrorCode(error, "INVITATION_EXPIRED") ||
        isApiErrorCode(error, "INVITATION_EXHAUSTED")
      ) {
        setAcceptError(getApiErrorMessage(error, "This invitation is no longer valid."));
        void refetch();
        return;
      }
      if (isApiErrorCode(error, "INVITATION_NOT_FOUND")) {
        setAcceptError("This invitation was not found.");
        return;
      }
      setAcceptError(getApiErrorMessage(error, "Could not accept invitation."));
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground">
      <div className="mx-auto max-w-lg">
        <div className="mb-6 text-center">
          <p className="text-sm font-semibold text-foreground">ChangeRadar</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Workspace invitation</h1>
          <p className="mt-1 text-sm text-muted-foreground">Review the invitation details before joining.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Invitation details</CardTitle>
            <CardDescription>
              {me ? `Signed in as ${me.email}` : "Checking your session..."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {meLoading || (!me && !meError) ? (
              <div className="space-y-3">
                <LoadingSkeleton className="h-4 w-48" />
                <LoadingSkeleton className="h-20 w-full" />
                <LoadingSkeleton className="h-10 w-32" />
              </div>
            ) : meError || !me ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">You need to sign in to accept this invitation.</p>
                <Button asChild>
                  <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in to continue</Link>
                </Button>
              </div>
            ) : previewLoading ? (
              <div className="space-y-3" aria-label="Loading invitation">
                <LoadingSkeleton className="h-4 w-48" />
                <LoadingSkeleton className="h-20 w-full" />
                <LoadingSkeleton className="h-10 w-32" />
              </div>
            ) : previewError || !preview ? (
              isApiError(previewErr) && previewErr.statusCode === 404 ? (
                <StatusNotice
                  icon={ShieldAlert}
                  title="Invitation not found"
                  description="This invitation link is invalid or no longer exists."
                />
              ) : (
                <ErrorState
                  title="Could not load invitation"
                  description={getApiErrorMessage(previewErr, "We couldn't load this invitation. Please try again.")}
                  onRetry={() => refetch()}
                />
              )
            ) : (
              <>
                <div className="rounded-md border border-border p-4">
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Workspace</dt>
                      <dd className="font-medium text-foreground">{preview.workspaceName}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Role</dt>
                      <dd><Badge variant="outline">{roleLabel(preview.role)}</Badge></dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Expires</dt>
                      <dd className="text-foreground">{formatDate(preview.expiresAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Status</dt>
                      <dd className="text-foreground">{preview.status}</dd>
                    </div>
                  </dl>
                </div>

                {preview.status === "PENDING" && !preview.emailMatches ? (
                  <StatusNotice
                    icon={Mail}
                    title="Different email address"
                    description={`This invitation was sent to a different email address. You are signed in as ${me.email}. Sign in with the invited email to accept it.`}
                  />
                ) : null}

                {preview.status === "EXPIRED" ? (
                  <StatusNotice
                    icon={Clock}
                    title="Invitation expired"
                    description="This invitation has expired. Ask a workspace admin to send a new invitation."
                  />
                ) : null}

                {preview.status === "REVOKED" ? (
                  <StatusNotice
                    icon={Ban}
                    title="Invitation revoked"
                    description="This invitation was revoked. Ask a workspace admin to send a new invitation."
                  />
                ) : null}

                {preview.status === "EXHAUSTED" ? (
                  <StatusNotice
                    icon={Ban}
                    title="Invitation no longer available"
                    description="This invitation has already been used and can no longer be accepted."
                  />
                ) : null}

                {preview.status === "PENDING" && preview.emailMatches ? (
                  <StatusNotice
                    icon={CheckCircle2}
                    title="Ready to join"
                    description={`You were invited to join ${preview.workspaceName} as ${roleLabel(preview.role)}.`}
                  />
                ) : null}

                {acceptError ? (
                  <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">
                    <p>{acceptError}</p>
                    {acceptError === "You are already a member of this workspace." ? (
                      <p className="mt-2">
                        <Link href="/workspaces" className="font-medium underline underline-offset-4">
                          Go to workspaces
                        </Link>
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    onClick={() => void handleAccept()}
                    disabled={
                      isAccepting ||
                      !preview.emailMatches ||
                      preview.status !== "PENDING" ||
                      Boolean(acceptedWorkspaceId)
                    }
                  >
                    {isAccepting ? "Accepting..." : "Accept invitation"}
                  </Button>
                  <Button asChild type="button" variant="outline">
                    <Link href="/workspaces">Go to workspaces</Link>
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

