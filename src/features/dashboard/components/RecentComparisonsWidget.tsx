"use client";

import * as React from "react";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { StatusBadge } from "@/shared/StatusBadge";
import { useGetComparisonsQuery } from "@/features/comparisons/api";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function RecentComparisonsWidget({
  workspaceId,
  canCreate = true,
}: {
  workspaceId: string;
  canCreate?: boolean;
}) {
  const { data, isLoading, isError, refetch } = useGetComparisonsQuery({
    workspaceId,
    page: 1,
    pageSize: 5,
  });

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base">Recent comparisons</CardTitle>
          <CardDescription>Latest comparison runs in this workspace.</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0 self-start">
          <Link href={`/w/${workspaceId}/comparisons`}>
            View all <ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <LoadingSkeleton className="h-10 w-full" />
            <LoadingSkeleton className="h-10 w-full" />
            <LoadingSkeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load comparisons"
            description="We couldn't load recent comparisons."
            onRetry={() => refetch()}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No comparisons yet"
            description={
              canCreate
                ? "Compare two document versions to see what changed."
                : "Comparisons will appear here once a member creates one."
            }
            action={
              canCreate ? (
                <Button asChild size="sm">
                  <Link href={`/w/${workspaceId}/comparisons/new`}>New comparison</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.items.map((run) => (
              <li key={run.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link
                    href={`/w/${workspaceId}/comparisons/${run.id}`}
                    className="block truncate text-sm font-medium text-foreground hover:underline"
                  >
                    {run.document.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    v{run.sourceVersion.versionNumber} → v{run.targetVersion.versionNumber} · {formatDate(run.createdAt)}
                  </p>
                </div>
                <div className="shrink-0">
                  <StatusBadge status={run.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

