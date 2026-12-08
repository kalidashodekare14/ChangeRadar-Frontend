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
import { useGetDocumentsQuery } from "@/features/documents/api";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export function RecentDocumentsWidget({ workspaceId }: { workspaceId: string }) {
  const { data, isLoading, isError, refetch } = useGetDocumentsQuery({
    workspaceId,
    status: "ACTIVE",
    sort: "updatedAt",
    order: "desc",
    page: 1,
    pageSize: 5,
  });

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-base">Recent documents</CardTitle>
          <CardDescription>Latest updated active documents.</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm" className="shrink-0 self-start">
          <Link href={`/w/${workspaceId}/documents`}>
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
            title="Could not load documents"
            description="We couldn't load recent documents."
            onRetry={() => refetch()}
          />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            title="No documents yet"
            description="Upload a document to start tracking changes."
            action={
              <Button asChild size="sm">
                <Link href={`/w/${workspaceId}/documents`}>Go to documents</Link>
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {data.items.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <Link
                    href={`/w/${workspaceId}/documents/${doc.id}`}
                    className="block truncate text-sm font-medium text-foreground hover:underline"
                  >
                    {doc.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">Updated {formatDate(doc.updatedAt)}</p>
                </div>
                <div className="shrink-0">
                  {doc.latestVersion ? (
                    <StatusBadge status={doc.latestVersion.processingStatus} />
                  ) : (
                    <span className="text-xs text-muted-foreground">No version</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

