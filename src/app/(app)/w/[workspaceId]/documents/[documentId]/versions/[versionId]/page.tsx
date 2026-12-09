"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/shared/PageHeader";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import {
  useGetDocumentQuery,
  useGetDocumentVersionQuery,
  useGetVersionContentQuery,
  useGetVersionDownloadUrlMutation,
} from "@/features/documents/api";
import { VersionStatusBadge } from "@/features/documents/components/VersionStatusBadge";
import { VersionContentViewer } from "@/features/documents/components/VersionContentViewer";
import { formatBytes } from "@/features/documents/types";
import { usePolling } from "@/hooks/usePolling";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { isApiError, getProcessingErrorMessage } from "@/lib/api/errors";

function formatDate(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

export default function VersionPreviewPage() {
  const params = useParams<{ workspaceId: string; documentId: string; versionId: string }>();
  const { workspaceId, documentId, versionId } = params;
  const searchParams = useSearchParams();
  const targetBlockId = searchParams.get("block");

  const { data: doc } = useGetDocumentQuery({ workspaceId, documentId });
  const {
    data: version,
    isLoading: versionLoading,
    isError: versionError,
    error: versionErr,
    refetch: refetchVersion,
  } = useGetDocumentVersionQuery({ workspaceId, documentId, versionId });

  const isCompleted = version?.processingStatus === "COMPLETED";
  const isProcessing = version?.processingStatus === "PENDING" || version?.processingStatus === "PROCESSING";

  usePolling({
    refetch: refetchVersion,
    enabled: !!isProcessing,
    status: version?.processingStatus,
    terminalStatuses: ["COMPLETED", "FAILED"],
    intervalMs: 2000,
    backoffIntervalMs: 5000,
    backoffAfterMs: 30000,
  });

  const {
    data: content,
    isLoading: contentLoading,
    isError: contentError,
    error: contentErr,
    refetch: refetchContent,
  } = useGetVersionContentQuery(
    { workspaceId, documentId, versionId },
    { skip: !isCompleted },
  );

  const [getDownloadUrl, { isLoading: isGettingDownload }] = useGetVersionDownloadUrlMutation();

  const onDownload = async () => {
    try {
      const res = await getDownloadUrl({ workspaceId, documentId, versionId }).unwrap();
      window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not get download link."));
    }
  };

  if (versionLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton className="h-8 w-64" />
        <LoadingSkeleton className="h-4 w-96" />
        <LoadingSkeleton className="h-[60vh] w-full" />
      </div>
    );
  }

  if (versionError || !version) {
    const notFound = isApiError(versionErr) && (versionErr.statusCode === 404 || versionErr.errorCode === "VERSION_NOT_FOUND" || versionErr.errorCode === "DOCUMENT_NOT_FOUND");
    return (
      <div className="space-y-4">
        <ErrorState
          title={notFound ? "Version not found" : "Could not load version"}
          description={notFound ? "This version doesn't exist or you don't have access to it." : getApiErrorMessage(versionErr, "Please try again.")}
          onRetry={notFound ? undefined : () => refetchVersion()}
        />
        <Button asChild variant="outline">
          <Link href={`/w/${workspaceId}/documents/${documentId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to document
          </Link>
        </Button>
      </div>
    );
  }

  const targetMissing = !!(targetBlockId && isCompleted && content && !content.blocks.some((b) => b.id === targetBlockId));

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/w/${workspaceId}/documents/${documentId}`}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Back to document
          </Link>
        </Button>
      </div>

      <PageHeader
        title={doc ? `${doc.title} — v${version.versionNumber}` : `Version ${version.versionNumber}`}
        description={`${version.originalFilename} • ${formatBytes(version.fileSize)} • Uploaded ${formatDate(version.createdAt)} by ${version.uploadedBy.name}`}
        actions={
          <Button variant="outline" onClick={() => void onDownload()} disabled={isGettingDownload}>
            <Download className="mr-2 h-4 w-4" aria-hidden="true" />
            {isGettingDownload ? "Getting link..." : "Download original"}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Processing status:</span>
        <VersionStatusBadge status={version.processingStatus} />
        {version.errorCode ? <span className="text-sm text-destructive">{getProcessingErrorMessage(version.errorCode, "This version could not be processed.")}</span> : null}
      </div>

      {targetMissing ? (
        <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground" role="status">
          The requested block was not found in this version. Showing the full document.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Extracted content</CardTitle>
          <CardDescription>
            Structured preview of the extracted document text. Page markers are shown where available.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isProcessing ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">This version is still being processed. The preview will appear when extraction completes.</p>
              <div className="h-24 animate-pulse rounded bg-muted" />
              <div className="h-24 animate-pulse rounded bg-muted" />
            </div>
          ) : version.processingStatus === "FAILED" ? (
            <ErrorState
              title="Version processing failed"
              description={getProcessingErrorMessage(version.errorCode, "The version could not be processed. Please try uploading the file again.")}
            />
          ) : contentLoading ? (
            <div className="space-y-2">
              <div className="h-10 animate-pulse rounded bg-muted" />
              <div className="h-10 animate-pulse rounded bg-muted" />
              <div className="h-10 animate-pulse rounded bg-muted" />
            </div>
          ) : contentError ? (
            <ErrorState
              title="Could not load version content"
              description={getApiErrorMessage(contentErr, "Please try again.")}
              onRetry={() => refetchContent()}
            />
          ) : content ? (
            <VersionContentViewer blocks={content.blocks} targetBlockId={targetBlockId} />
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
