"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, Pencil, Archive, ArchiveRestore, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { ConfirmDialog } from "@/shared/ConfirmDialog";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { StatusBadge } from "@/shared/StatusBadge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Can, WORKSPACE_PERMISSIONS } from "@/features/workspaces";
import {
  useArchiveDocumentMutation,
  useDeleteDocumentMutation,
  useGetDocumentQuery,
  useGetDocumentVersionsQuery,
  useGetVersionDownloadUrlMutation,
  useUnarchiveDocumentMutation,
} from "@/features/documents/api";
import { DocumentStatusBadge } from "@/features/documents/components/DocumentStatusBadge";
import { VersionStatusBadge } from "@/features/documents/components/VersionStatusBadge";
import { EditDocumentDialog } from "@/features/documents/components/EditDocumentDialog";
import { DocumentUploadPanel } from "@/features/documents/components/DocumentUploadPanel";
import { formatBytes } from "@/features/documents/types";
import { useGetComparisonsQuery } from "@/features/comparisons/api";
import { usePolling } from "@/hooks/usePolling";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { isApiError, getProcessingErrorMessage } from "@/lib/api/errors";

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function DocumentDetailPage() {
  const params = useParams<{ workspaceId: string; documentId: string }>();
  const workspaceId = params.workspaceId;
  const documentId = params.documentId;
  const router = useRouter();

  const { data: doc, isLoading, isError, error, refetch } = useGetDocumentQuery({ workspaceId, documentId });
  const {
    data: versions,
    isLoading: versionsLoading,
    isError: versionsError,
    error: versionsErr,
    refetch: refetchVersions,
  } = useGetDocumentVersionsQuery({ workspaceId, documentId });

  const [archiveDocument, { isLoading: isArchiving }] = useArchiveDocumentMutation();
  const [unarchiveDocument, { isLoading: isUnarchiving }] = useUnarchiveDocumentMutation();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation();
  const [getDownloadUrl, { isLoading: isGettingDownload }] = useGetVersionDownloadUrlMutation();

  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [downloadingVersionId, setDownloadingVersionId] = React.useState<string | null>(null);

  const hasProcessingVersions = (versions ?? []).some(
    (v) => v.processingStatus === "PENDING" || v.processingStatus === "PROCESSING",
  );

  const refetchVersionsAndDocument = React.useCallback(async () => {
    await Promise.all([refetchVersions(), refetch()]);
  }, [refetchVersions, refetch]);

  usePolling({
    refetch: refetchVersionsAndDocument,
    enabled: hasProcessingVersions,
    status: hasProcessingVersions ? "PROCESSING" : "COMPLETED",
    terminalStatuses: ["COMPLETED"],
    intervalMs: 2000,
    backoffIntervalMs: 5000,
    backoffAfterMs: 30000,
  });

  const {
    data: comparisonsData,
    isLoading: comparisonsLoading,
    refetch: refetchComparisons,
  } = useGetComparisonsQuery({
    workspaceId,
    documentId,
    page: 1,
    pageSize: 10,
  });

  const hasProcessingComparisons = (comparisonsData?.items ?? []).some(
    (c) => c.status === "QUEUED" || c.status === "PROCESSING",
  );

  usePolling({
    refetch: refetchComparisons,
    enabled: hasProcessingComparisons,
    status: hasProcessingComparisons ? "PROCESSING" : "COMPLETED",
    terminalStatuses: ["COMPLETED"],
    intervalMs: 2000,
    backoffIntervalMs: 5000,
    backoffAfterMs: 30000,
  });

  const onArchiveToggle = async () => {
    if (!doc) return;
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
    if (!doc) return;
    try {
      await deleteDocument({ workspaceId, documentId: doc.id }).unwrap();
      toast.success("Document deleted.");
      router.push(`/w/${workspaceId}/documents`);
      router.refresh();
    } catch (e) {
      if (isApiError(e) && e.statusCode === 403) {
        toast.error("You don't have permission to delete this document.");
      } else {
        toast.error(getApiErrorMessage(e, "Could not delete document."));
      }
    }
  };

  const onDownload = async (versionId: string) => {
    setDownloadingVersionId(versionId);
    try {
      const res = await getDownloadUrl({ workspaceId, documentId, versionId }).unwrap();
      window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not get download link."));
    } finally {
      setDownloadingVersionId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton className="h-8 w-64" />
        <LoadingSkeleton className="h-4 w-96" />
        <LoadingSkeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !doc) {
    const notFound = isApiError(error) && (error.errorCode === "DOCUMENT_NOT_FOUND" || error.statusCode === 404);
    return (
      <div className="space-y-4">
        <ErrorState
          title={notFound ? "Document not found" : "Could not load document"}
          description={
            notFound
              ? "This document doesn't exist or you don't have access to it."
              : getApiErrorMessage(error, "Please try again.")
          }
          onRetry={notFound ? undefined : () => refetch()}
        />
        <Button asChild variant="outline">
          <Link href={`/w/${workspaceId}/documents`}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to documents
          </Link>
        </Button>
      </div>
    );
  }

  const canWrite = doc.status === "ACTIVE";
  const comparisons = comparisonsData?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-4">
          <Button asChild variant="ghost" size="sm">
            <Link href={`/w/${workspaceId}/documents`}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Documents
            </Link>
          </Button>
        </div>
        <PageHeader
          title={doc.title}
          description={doc.description || "No description."}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Can permission={WORKSPACE_PERMISSIONS.documentWrite}>
                <Button variant="outline" onClick={() => setEditOpen(true)}>
                  <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void onArchiveToggle()}
                  disabled={isArchiving || isUnarchiving}
                >
                  {doc.status === "ARCHIVED" ? (
                    <ArchiveRestore className="mr-2 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Archive className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {doc.status === "ARCHIVED" ? "Unarchive" : "Archive"}
                </Button>
              </Can>
              <Can
                permission={[WORKSPACE_PERMISSIONS.documentDelete, WORKSPACE_PERMISSIONS.documentDeleteOwn]}
                ownerId={doc.createdBy.id}
              >
                <Button variant="destructive" onClick={() => setConfirmDeleteOpen(true)}>
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Delete
                </Button>
              </Can>
            </div>
          }
        />
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            Status: <DocumentStatusBadge status={doc.status} />
          </span>
          <span>Created by {doc.createdBy.name}</span>
          <span>Updated {formatDate(doc.updatedAt)}</span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Versions</CardTitle>
              <CardDescription>
                Uploads are processed asynchronously. Only completed versions can be previewed or compared.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {versionsLoading ? (
                <div className="space-y-2">
                  <div className="h-10 animate-pulse rounded bg-muted" />
                  <div className="h-10 animate-pulse rounded bg-muted" />
                </div>
              ) : versionsError ? (
                <ErrorState
                  title="Could not load versions"
                  description={getApiErrorMessage(versionsErr, "Please try again.")}
                  onRetry={() => refetchVersions()}
                />
              ) : !versions || versions.length === 0 ? (
                <EmptyState
                  title="No versions yet"
                  description="Upload the first version of this document to begin."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Version</TableHead>
                      <TableHead>File</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {versions.map((v) => {
                      const isCompleted = v.processingStatus === "COMPLETED";
                      return (
                        <TableRow key={v.id}>
                          <TableCell className="font-medium text-foreground">v{v.versionNumber}</TableCell>
                          <TableCell>
                            <div className="min-w-0">
                              <p className="truncate text-sm text-foreground">{v.originalFilename}</p>
                              <p className="text-xs text-muted-foreground">{formatBytes(v.fileSize)}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <VersionStatusBadge status={v.processingStatus} />
                              {v.processingStatus === "FAILED" && v.errorCode ? (
                                <p className="text-xs text-destructive">{getProcessingErrorMessage(v.errorCode, "Processing failed.")}</p>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            <div>
                              <p>{formatDate(v.createdAt)}</p>
                              <p className="text-xs">{v.uploadedBy.name}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              {isCompleted ? (
                                <Button asChild size="sm" variant="outline">
                                  <Link href={`/w/${workspaceId}/documents/${documentId}/versions/${v.id}`}>View</Link>
                                </Button>
                              ) : (
                                <Button size="sm" variant="outline" disabled>
                                  View
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => void onDownload(v.id)}
                                disabled={isGettingDownload && downloadingVersionId === v.id}
                                aria-label={`Download version ${v.versionNumber}`}
                              >
                                <Download className="h-4 w-4" aria-hidden="true" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
              <div>
                <CardTitle className="text-base">Comparisons</CardTitle>
                <CardDescription>Comparisons for this document.</CardDescription>
              </div>
              <Can permission={WORKSPACE_PERMISSIONS.comparisonCreate}>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/w/${workspaceId}/comparisons/new?documentId=${encodeURIComponent(documentId)}`}>Compare versions</Link>
                </Button>
              </Can>
            </CardHeader>
            <CardContent>
              {comparisonsLoading ? (
                <div className="h-10 animate-pulse rounded bg-muted" />
              ) : comparisons.length === 0 ? (
                <EmptyState
                  title="No comparisons yet"
                  description="Comparisons created for this document will appear here."
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Versions</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {comparisons.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="text-foreground">
                          v{c.sourceVersion.versionNumber} {"->"} v{c.targetVersion.versionNumber}
                        </TableCell>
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
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <Can permission={WORKSPACE_PERMISSIONS.documentWrite}>
            <DocumentUploadPanel
              workspaceId={workspaceId}
              documentId={documentId}
              disabled={!canWrite}
              disabledReason={!canWrite ? "Only active documents can receive new versions." : undefined}
              onVersionReady={() => {
                void refetchVersions();
                void refetch();
              }}
            />
          </Can>
          {!canWrite ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Upload is unavailable because this document is not active.
            </p>
          ) : null}
        </div>
      </div>

      <EditDocumentDialog workspaceId={workspaceId} document={doc} open={editOpen} onOpenChange={setEditOpen} />
      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete document?"
        description={`Delete "${doc.title}"? This action cannot be undone.`}
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        destructive
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void onDelete()}
      />
    </div>
  );
}
