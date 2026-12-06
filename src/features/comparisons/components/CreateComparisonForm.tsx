"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/ui/button";
// using native label for consistency with existing form patterns
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useGetDocumentVersionsQuery } from "@/features/documents/api";
import { useCreateComparisonMutation } from "../api";
import { createComparisonSchema, type CreateComparisonFormValues } from "../schemas";

export function CreateComparisonForm({
  workspaceId,
  documentId,
}: {
  workspaceId: string;
  documentId: string;
}) {
  const router = useRouter();
  const { data: versions, isLoading: versionsLoading } = useGetDocumentVersionsQuery(
    { workspaceId, documentId },
    { skip: !workspaceId || !documentId },
  );
  const [createComparison, { isLoading }] = useCreateComparisonMutation();

  const completedVersions = React.useMemo(
    () => (versions ?? []).filter((v) => v.processingStatus === "COMPLETED"),
    [versions],
  );

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CreateComparisonFormValues>({
    resolver: zodResolver(createComparisonSchema),
    defaultValues: {
      documentId,
      sourceVersionId: "",
      targetVersionId: "",
      ignoreWhitespace: false,
      ignoreCase: false,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const result = await createComparison({
        workspaceId,
        body: {
          documentId: values.documentId,
          sourceVersionId: values.sourceVersionId,
          targetVersionId: values.targetVersionId,
          configuration: {
            ignoreWhitespace: values.ignoreWhitespace,
            ignoreCase: values.ignoreCase,
          },
        },
      }).unwrap();
      toast.success("Comparison created.");
      router.push(`/w/${workspaceId}/comparisons/${result.id}`);
    } catch (err) {
      const applied = applyApiFieldErrors(err, setError, ["documentId", "sourceVersionId", "targetVersionId"]);
      if (!applied) toast.error(getApiErrorMessage(err, "Could not create comparison."));
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" {...register("documentId")} />

      <div className="space-y-1.5">
        <label htmlFor="sourceVersionId" className="text-sm font-medium text-foreground">Source version</label>
        <select
          id="sourceVersionId"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          disabled={versionsLoading || isLoading}
          {...register("sourceVersionId")}
        >
          <option value="">Select source version</option>
          {completedVersions.map((v) => (
            <option key={v.id} value={v.id}>
              v{v.versionNumber} — {v.originalFilename}
            </option>
          ))}
        </select>
        {errors.sourceVersionId?.message ? (
          <p className="text-sm text-destructive" role="alert">{errors.sourceVersionId.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="targetVersionId" className="text-sm font-medium text-foreground">Target version</label>
        <select
          id="targetVersionId"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          disabled={versionsLoading || isLoading}
          {...register("targetVersionId")}
        >
          <option value="">Select target version</option>
          {completedVersions.map((v) => (
            <option key={v.id} value={v.id}>
              v{v.versionNumber} — {v.originalFilename}
            </option>
          ))}
        </select>
        {errors.targetVersionId?.message ? (
          <p className="text-sm text-destructive" role="alert">{errors.targetVersionId.message}</p>
        ) : null}
      </div>

      {completedVersions.length < 2 && !versionsLoading ? (
        <p className="text-sm text-muted-foreground">At least two completed versions are required to create a comparison.</p>
      ) : null}

      <fieldset className="space-y-2 rounded-md border border-border p-3">
        <legend className="px-1 text-sm font-medium text-foreground">Options</legend>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" className="h-4 w-4 rounded border-input" {...register("ignoreWhitespace")} />
          Ignore whitespace
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input type="checkbox" className="h-4 w-4 rounded border-input" {...register("ignoreCase")} />
          Ignore case
        </label>
      </fieldset>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading || versionsLoading || completedVersions.length < 2}>
          {isLoading ? "Creating..." : "Create comparison"}
        </Button>
      </div>
    </form>
  );
}
