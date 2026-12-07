"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { useGetDocumentsQuery } from "@/features/documents/api";
import { CreateComparisonForm } from "@/features/comparisons/components/CreateComparisonForm";

export default function NewComparisonPage() {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const searchParams = useSearchParams();
  const preselectedDocumentId = searchParams.get("documentId") ?? "";
  const [documentId, setDocumentId] = React.useState(preselectedDocumentId);

  React.useEffect(() => {
    if (preselectedDocumentId) setDocumentId(preselectedDocumentId);
  }, [preselectedDocumentId]);

  const { data: docsData, isLoading, isError, error, refetch } = useGetDocumentsQuery({
    workspaceId,
    page: 1,
    pageSize: 100,
    status: "ACTIVE",
    sort: "updatedAt",
    order: "desc",
  });

  const documents = docsData?.items ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/w/${workspaceId}/comparisons`}>
            <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
            Comparisons
          </Link>
        </Button>
      </div>

      <PageHeader
        title="New comparison"
        description="Compare two completed versions of a document."
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base">Comparison details</CardTitle>
          <CardDescription>Select a document and two different completed versions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="space-y-2">
              <LoadingSkeleton className="h-10 w-full" />
              <LoadingSkeleton className="h-10 w-full" />
            </div>
          ) : isError ? (
            <ErrorState title="Could not load documents" description={getApiErrorMessage(error, "Please try again.")} onRetry={() => refetch()} />
          ) : documents.length === 0 ? (
            <EmptyState
              title="No active documents"
              description="Upload and process a document with at least two versions before creating a comparison."
              action={<Button asChild variant="outline"><Link href={`/w/${workspaceId}/documents`}>Go to documents</Link></Button>}
            />
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="documentId" className="text-sm font-medium text-foreground">Document</label>
                <select
                  id="documentId"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                >
                  <option value="">Select a document</option>
                  {documents.map((d) => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </select>
              </div>

              {documentId ? (
                <CreateComparisonForm workspaceId={workspaceId} documentId={documentId} />
              ) : (
                <p className="text-sm text-muted-foreground">Choose a document to load its versions.</p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
