"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FilePlus2, GitCompareArrows } from "lucide-react";
import { PageHeader } from "@/shared/PageHeader";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { useWorkspaceRole, WORKSPACE_PERMISSIONS } from "@/features/workspaces";
import { useGetWorkspaceDashboardQuery } from "@/features/dashboard/api";
import { DashboardSummaryCards } from "@/features/dashboard/components/DashboardSummaryCards";
import { RecentDocumentsWidget } from "@/features/dashboard/components/RecentDocumentsWidget";
import { RecentComparisonsWidget } from "@/features/dashboard/components/RecentComparisonsWidget";
import { ProcessingStatusWidget } from "@/features/dashboard/components/ProcessingStatusWidget";

export default function WorkspaceDashboardPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const { data: summary } = useGetWorkspaceDashboardQuery(workspaceId);
  const role = useWorkspaceRole(workspaceId);
  const canWriteDocuments = role.hasPermission(WORKSPACE_PERMISSIONS.documentWrite);
  const canCreateComparison = role.hasPermission(WORKSPACE_PERMISSIONS.comparisonCreate);

  const isEmptyWorkspace =
    !!summary &&
    summary.documentCount === 0 &&
    summary.comparisonCount === 0 &&
    summary.needsAttentionCount === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Track recent documents, comparisons, and background processing in this workspace."
        actions={
          <div className="flex flex-wrap gap-2">
            {canCreateComparison ? (
              <Button asChild variant="outline">
                <Link href={`/w/${workspaceId}/comparisons/new`}>
                  <GitCompareArrows className="mr-2 h-4 w-4" aria-hidden="true" />
                  New comparison
                </Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link href={`/w/${workspaceId}/documents`}>
                <FilePlus2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Go to documents
              </Link>
            </Button>
          </div>
        }
      />

      {isEmptyWorkspace && (canWriteDocuments || canCreateComparison) ? (
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="text-base">Welcome to your workspace</CardTitle>
            <CardDescription>
              Get started by uploading a document, then compare two versions to see meaningful changes.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {canWriteDocuments ? (
              <Button asChild>
                <Link href={`/w/${workspaceId}/documents`}>Upload a document</Link>
              </Button>
            ) : null}
            {canCreateComparison ? (
              <Button asChild variant="outline">
                <Link href={`/w/${workspaceId}/comparisons/new`}>Create a comparison</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <section aria-labelledby="dashboard-summary-heading" className="space-y-3">
        <h2 id="dashboard-summary-heading" className="text-base font-semibold text-foreground">
          Summary
        </h2>
        <DashboardSummaryCards workspaceId={workspaceId} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <RecentDocumentsWidget workspaceId={workspaceId} />
        <RecentComparisonsWidget workspaceId={workspaceId} canCreate={canCreateComparison} />
      </div>

      <ProcessingStatusWidget workspaceId={workspaceId} />
    </div>
  );
}
