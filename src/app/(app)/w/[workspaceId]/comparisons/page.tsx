"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams, useRouter, usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { StatusBadge } from "@/shared/StatusBadge";
import { Button } from "@/ui/button";
import { Card, CardContent } from "@/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Can, WORKSPACE_PERMISSIONS } from "@/features/workspaces";
import { useGetComparisonsQuery } from "@/features/comparisons/api";
import { isTerminalComparisonStatus } from "@/features/comparisons/types";
import { usePolling } from "@/hooks/usePolling";
import { getApiErrorMessage } from "@/lib/api/formErrors";

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function ComparisonsPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const status = searchParams.get("status") ?? "";

  const { data, isLoading, isError, error, refetch } = useGetComparisonsQuery({
    workspaceId,
    page,
    pageSize: 20,
    status: status || undefined,
  });

  const hasActive = (data?.items ?? []).some((c) => !isTerminalComparisonStatus(c.status));
  usePolling({
    refetch,
    enabled: hasActive,
    status: hasActive ? "PROCESSING" : "COMPLETED",
    terminalStatuses: ["COMPLETED"],
  });

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparisons"
        description="Track document version comparisons and review changes."
        actions={
          <Can permission={WORKSPACE_PERMISSIONS.comparisonCreate}>
            <Button asChild>
              <Link href={`/w/${workspaceId}/comparisons/new`}>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                New comparison
              </Link>
            </Button>
          </Can>
        }
      />

      <Card>
        <CardContent className="py-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm">
              <span className="mb-1 block text-muted-foreground">Status</span>
              <select
                className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                value={status}
                onChange={(e) => setParam("status", e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="QUEUED">Queued</option>
                <option value="PROCESSING">Processing</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </label>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-2">
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
          <LoadingSkeleton className="h-10 w-full" />
        </div>
      ) : isError ? (
        <ErrorState title="Could not load comparisons" description={getApiErrorMessage(error, "Please try again.")} onRetry={() => refetch()} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title="No comparisons yet"
          description="Create a comparison to see differences between two document versions."
          action={
            <Can permission={WORKSPACE_PERMISSIONS.comparisonCreate}>
              <Button asChild>
                <Link href={`/w/${workspaceId}/comparisons/new`}>Create comparison</Link>
              </Button>
            </Can>
          }
        />
      ) : (
        <Card>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Document</TableHead>
                  <TableHead>Versions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium text-foreground">{c.document.title}</TableCell>
                    <TableCell className="text-muted-foreground">v{c.sourceVersion.versionNumber} {"->"} v{c.targetVersion.versionNumber}</TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/w/${workspaceId}/comparisons/${c.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Page {data.meta.page} of {data.meta.totalPages} Â· {data.meta.total} total</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!data.meta.hasPrev} onClick={() => setParam("page", String(page - 1))}>Previous</Button>
                <Button variant="outline" size="sm" disabled={!data.meta.hasNext} onClick={() => setParam("page", String(page + 1))}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

