"use client";

import * as React from "react";

import { FileText, GitCompareArrows, AlertTriangle, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { useGetWorkspaceDashboardQuery } from "../api";

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number;
  icon: LucideIcon;
  description: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden={true} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold text-foreground">{value}</div>
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardSummaryCards({ workspaceId }: { workspaceId: string }) {
  const { data, isLoading, isError, refetch } = useGetWorkspaceDashboardQuery(workspaceId);

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Dashboard summary loading">
        <LoadingSkeleton className="h-28 w-full" />
        <LoadingSkeleton className="h-28 w-full" />
        <LoadingSkeleton className="h-28 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        title="Could not load summary"
        description="We couldn't load workspace summary counts."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Workspace summary">
      <StatCard
        title="Documents"
        value={data.documentCount}
        icon={FileText}
        description="Non-deleted documents in this workspace"
      />
      <StatCard
        title="Completed comparisons"
        value={data.comparisonCount}
        icon={GitCompareArrows}
        description="Comparison runs completed"
      />
      <StatCard
        title="Needs attention"
        value={data.needsAttentionCount}
        icon={AlertTriangle}
        description="Changes marked as needs attention"
      />
    </div>
  );
}

