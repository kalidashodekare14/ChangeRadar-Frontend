"use client";

import * as React from "react";

import Link from "next/link";
import { Activity } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { StatusBadge } from "@/shared/StatusBadge";
import { usePolling } from "@/hooks/usePolling";
import { useAppDispatch } from "@/store/hooks";
import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import { useGetWorkspaceProcessingQuery } from "../api";
import { getProcessingTypeLabel, type ProcessingItemDto } from "../types";

function formatDate(value: string | null): string {
  if (!value) return "Not started";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function getProcessingHref(workspaceId: string, item: ProcessingItemDto): string | null {
  if (item.resourceType === "document_version" && item.documentId && item.resourceId) {
    return `/w/${workspaceId}/documents/${item.documentId}/versions/${item.resourceId}`;
  }
  if (item.comparisonId) {
    return `/w/${workspaceId}/comparisons/${item.comparisonId}`;
  }
  if (item.documentId) {
    return `/w/${workspaceId}/documents/${item.documentId}`;
  }
  return null;
}

export function ProcessingStatusWidget({ workspaceId }: { workspaceId: string }) {
  const dispatch = useAppDispatch();
  const { data, isLoading, isError, refetch } = useGetWorkspaceProcessingQuery({
    workspaceId,
    status: "active",
  });

  const hasActiveItems = (data?.length ?? 0) > 0;
  const previousActiveIdsRef = React.useRef<string[] | null>(null);

  // When active processing items complete/disappear, refresh related resources so
  // status/count widgets update without a manual page reload.
  React.useEffect(() => {
    const currentIds = (data ?? []).map((item) => item.id).sort();
    const previousIds = previousActiveIdsRef.current;
    previousActiveIdsRef.current = currentIds;

    if (previousIds === null) return;
    const previousSet = new Set(previousIds);
    const completedOrRemoved = previousIds.some((id) => !currentIds.includes(id));
    const becameIdle = previousIds.length > 0 && currentIds.length === 0;
    if (!completedOrRemoved && !becameIdle) return;

    // Invalidate broadly but safely; active subscriptions will refetch.
    dispatch(
      baseApi.util.invalidateTags([
        API_TAGS.Dashboard,
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Document,
        API_TAGS.Version,
        API_TAGS.Comparison,
        API_TAGS.AiAnalysis,
        API_TAGS.Processing,
      ]),
    );

    // Avoid unused var lint in case of future refactor; keeps intent explicit.
    void previousSet;
  }, [data, dispatch, workspaceId]);

  // usePolling is status-terminal based. Map "has active items" to a non-terminal
  // status so the shared hook handles interval/backoff/visibility without duplicating polling logic.
  usePolling({
    refetch,
    enabled: true,
    status: hasActiveItems ? "ACTIVE" : "IDLE",
    terminalStatuses: ["IDLE"],
    intervalMs: 2000,
    backoffIntervalMs: 5000,
    backoffAfterMs: 30000,
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <CardTitle className="text-base">Processing status</CardTitle>
        </div>
        <CardDescription>Active background jobs for this workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            <LoadingSkeleton className="h-10 w-full" />
            <LoadingSkeleton className="h-10 w-full" />
          </div>
        ) : isError ? (
          <ErrorState
            title="Could not load processing status"
            description="We couldn't load active processing items."
            onRetry={() => refetch()}
          />
        ) : !data || data.length === 0 ? (
          <EmptyState
            title="No active processing"
            description="Background jobs will appear here while documents, comparisons, or AI analyses are running."
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.map((item) => {
              const href = getProcessingHref(workspaceId, item);
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    {href ? (
                      <Link href={href} className="block truncate text-sm font-medium text-foreground hover:underline">
                        {item.label || getProcessingTypeLabel(item.type)}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.label || getProcessingTypeLabel(item.type)}
                      </p>
                    )}
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {getProcessingTypeLabel(item.type)} · Started {formatDate(item.startedAt)}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <StatusBadge status={item.status} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

