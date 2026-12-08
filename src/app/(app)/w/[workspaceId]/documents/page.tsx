"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FileText, Plus, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { ConfirmDialog } from "@/shared/ConfirmDialog";
import { Button } from "@/ui/button";
import { Card, CardContent } from "@/ui/card";
import { Input } from "@/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { Can, WORKSPACE_PERMISSIONS, useWorkspaceRole } from "@/features/workspaces";
import {
  useArchiveDocumentMutation,
  useDeleteDocumentMutation,
  useGetDocumentsQuery,
  useUnarchiveDocumentMutation,
} from "@/features/documents/api";
import type { DocumentDto, DocumentStatusFilter, DocumentsSort, SortOrder } from "@/features/documents/types";
import { CreateDocumentDialog } from "@/features/documents/components/CreateDocumentDialog";
import { EditDocumentDialog } from "@/features/documents/components/EditDocumentDialog";
import { DocumentStatusBadge } from "@/features/documents/components/DocumentStatusBadge";
import { VersionStatusBadge } from "@/features/documents/components/VersionStatusBadge";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { isApiError } from "@/lib/api/errors";
import { usePolling } from "@/hooks/usePolling";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function DocumentsPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const role = useWorkspaceRole(workspaceId);
  const canWriteDocuments = role.hasPermission(WORKSPACE_PERMISSIONS.documentWrite);

  const status = (searchParams.get("status") as DocumentStatusFilter) || "ACTIVE";
  const sort = (searchParams.get("sort") as DocumentsSort) || "updatedAt";
  const order = (searchParams.get("order") as SortOrder) || "desc";
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const pageSize = 20;
  const qParam = searchParams.get("q") ?? "";

  const [searchInput, setSearchInput] = React.useState(qParam);
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  React.useEffect(() => {
    setSearchInput(qParam);
  }, [qParam]);

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      router.replace(qs ? `?${qs}` : "?");
    },
    [router, searchParams],
  );

  React.useEffect(() => {
    if (debouncedSearch !== qParam) {
      updateParams({ q: debouncedSearch || null, page: "1" });
    }
  }, [debouncedSearch, qParam, updateParams]);

  const { data, isLoading, isFetching, isError, error, refetch } = useGetDocumentsQuery({
    workspaceId,
    page,
    pageSize,
    search: qParam || undefined,
    status: status === "ARCHIVED" ? "ARCHIVED" : "ACTIVE",
    sort,
    order,
  });

  const [archiveDocument, { isLoading: isArchiving }] = useArchiveDocumentMutation();
  const [unarchiveDocument, { isLoading: isUnarchiving }] = useUnarchiveDocumentMutation();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editDoc, setEditDoc] = React.useState<DocumentDto | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<DocumentDto | null>(null);

  const documents = data?.items ?? [];
  const meta = data?.meta;

  const hasProcessingDocuments = documents.some(
    (d) => d.latestVersion?.processingStatus === "PENDING" || d.latestVersion?.processingStatus === "PROCESSING",
  );
  usePolling({
    refetch,
    enabled: hasProcessingDocuments,
    status: hasProcessingDocuments ? "PROCESSING" : "COMPLETED",
    terminalStatuses: ["COMPLETED"],
    intervalMs: 3000,
    backoffIntervalMs: 7000,
    backoffAfterMs: 30000,
  });

  const onArchiveToggle = async (doc: DocumentDto) => {
    try {
      if (doc.status === "ARCHIVED") {
        await unarchiveDocument({ workspaceId, documentId: doc.id }).unwrap();
        toast.success("Document unarchived.");
      } else {
        await archiveDocument({ workspaceId, documentId: doc.id }).unwrap();
        toast.success("Document archived.");
      }
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not update document status."));
    }
  };

  const onDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deleteDocument({ workspaceId, documentId: confirmDelete.id }).unwrap();
      toast.success("Document deleted.");
      setConfirmDelete(null);
    } catch (e) {
      if (isApiError(e) && e.statusCode === 403) {
        toast.error("You don't have permission to delete this document.");
      } else {
        toast.error(getApiErrorMessage(e, "Could not delete document."));
      }
    }
  };

  return (
    <div>
      <PageHeader
        title="Documents"
        description="Upload document versions and track changes over time."
        actions={
          <Can permission={WORKSPACE_PERMISSIONS.documentWrite}>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              New document
            </Button>
          </Can>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-1 flex-col gap-3 sm:flex-row">
              <div className="w-full sm:max-w-xs">
                <label htmlFor="doc-search" className="mb-1 block text-sm font-medium text-foreground">
                  Search title
                </label>
                <Input
                  id="doc-search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search documents..."
                />
              </div>
              <div>
                <label htmlFor="doc-status" className="mb-1 block text-sm font-medium text-foreground">
                  Status
                </label>
                <select
                  id="doc-status"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={status}
                  onChange={(e) => updateParams({ status: e.target.value, page: "1" })}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="ARCHIVED">Archived</option>
                </select>
              </div>
              <div>
                <label htmlFor="doc-sort" className="mb-1 block text-sm font-medium text-foreground">
                  Sort by
                </label>
                <select
                  id="doc-sort"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={sort}
                  onChange={(e) => updateParams({ sort: e.target.value, page: "1" })}
                >
                  <option value="updatedAt">Updated</option>
                  <option value="createdAt">Created</option>
                  <option value="title">Title</option>
                </select>
              </div>
              <div>
                <label htmlFor="doc-order" className="mb-1 block text-sm font-medium text-foreground">
                  Order
                </label>
                <select
                  id="doc-order"
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  value={order}
                  onChange={(e) => updateParams({ order: e.target.value, page: "1" })}
                >
                  <option value="desc">Descending</option>
                  <option value="asc">Ascending</option>
                </select>
              </div>
            </div>
            {isFetching && !isLoading ? <p className="text-xs text-muted-foreground">Updating...</p> : null}
          </div>

          <div className="mt-4">
            {isLoading ? (
              <div className="space-y-3">
                <div className="h-10 w-full animate-pulse rounded bg-muted" />
                <div className="h-10 w-full animate-pulse rounded bg-muted" />
                <div className="h-10 w-full animate-pulse rounded bg-muted" />
              </div>
            ) : isError ? (
              <ErrorState
                title="Could not load documents"
                description={getApiErrorMessage(error, "Please try again.")}
                onRetry={() => refetch()}
              />
            ) : documents.length === 0 ? (
              <EmptyState
                title={qParam ? "No matching documents" : status === "ARCHIVED" ? "No archived documents" : "No documents yet"}
                description={
                  qParam
                    ? "Try a different title or clear the search."
                    : status === "ARCHIVED"
                      ? "Archived documents will appear here."
                      : canWriteDocuments
                        ? "Create a document to start uploading versions and comparing changes."
                        : "Documents will appear here once someone with write access uploads one."
                }
                action={
                  !qParam && status !== "ARCHIVED" ? (
                    <Can permission={WORKSPACE_PERMISSIONS.documentWrite}>
                      <Button onClick={() => setCreateOpen(true)}>Create document</Button>
                    </Can>
                  ) : undefined
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Latest version</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="w-[80px] text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>
                          <div className="min-w-0">
                            <Link
                              href={`/w/${workspaceId}/documents/${doc.id}`}
                              className="font-medium text-foreground hover:underline"
                            >
                              {doc.title}
                            </Link>
                            {doc.description ? (
                              <p className="mt-1 max-w-md truncate text-xs text-muted-foreground">{doc.description}</p>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <DocumentStatusBadge status={doc.status} />
                        </TableCell>
                        <TableCell>
                          {doc.latestVersion ? (
                            <div className="flex items-center gap-2">
                              <span className="text-sm text-foreground">v{doc.latestVersion.versionNumber}</span>
                              <VersionStatusBadge status={doc.latestVersion.processingStatus} />
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">No versions</span>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(doc.updatedAt)}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" aria-label={`Actions for ${doc.title}`}>
                                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/w/${workspaceId}/documents/${doc.id}`}>Open</Link>
                              </DropdownMenuItem>
                              <Can permission={WORKSPACE_PERMISSIONS.documentWrite}>
                                <DropdownMenuItem onSelect={() => setEditDoc(doc)}>Rename / edit</DropdownMenuItem>
                                <DropdownMenuItem
                                  onSelect={() => void onArchiveToggle(doc)}
                                  disabled={isArchiving || isUnarchiving}
                                >
                                  {doc.status === "ARCHIVED" ? "Unarchive" : "Archive"}
                                </DropdownMenuItem>
                              </Can>
                              <Can
                                permission={[WORKSPACE_PERMISSIONS.documentDelete, WORKSPACE_PERMISSIONS.documentDeleteOwn]}
                                ownerId={doc.createdBy.id}
                              >
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onSelect={() => setConfirmDelete(doc)}
                                >
                                  Delete
                                </DropdownMenuItem>
                              </Can>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>

                {meta && meta.totalPages > 1 ? (
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">
                      Page {meta.page} of {meta.totalPages} ({meta.total} total)
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!meta.hasPrev}
                        onClick={() => updateParams({ page: String(meta.page - 1) })}
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!meta.hasNext}
                        onClick={() => updateParams({ page: String(meta.page + 1) })}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <CreateDocumentDialog
        workspaceId={workspaceId}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(doc) => router.push(`/w/${workspaceId}/documents/${doc.id}`)}
      />
      <EditDocumentDialog
        workspaceId={workspaceId}
        document={editDoc}
        open={!!editDoc}
        onOpenChange={(open) => {
          if (!open) setEditDoc(null);
        }}
      />
      <ConfirmDialog
        open={!!confirmDelete}
        title="Delete document?"
        description={
          confirmDelete
            ? `Delete "${confirmDelete.title}"? This action cannot be undone.`
            : undefined
        }
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        destructive
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
