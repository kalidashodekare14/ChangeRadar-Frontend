"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { FormField } from "@/shared/FormField";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useUpdateDocumentMutation } from "../api";
import { updateDocumentSchema, type UpdateDocumentFormValues } from "../schemas";
import type { DocumentDto } from "../types";

export function EditDocumentDialog({
  workspaceId,
  document,
  open,
  onOpenChange,
}: {
  workspaceId: string;
  document: DocumentDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [updateDocument, { isLoading }] = useUpdateDocumentMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UpdateDocumentFormValues>({
    resolver: zodResolver(updateDocumentSchema),
    defaultValues: { title: "", description: "" },
  });

  React.useEffect(() => {
    if (open && document) {
      reset({ title: document.title, description: document.description ?? "" });
    }
  }, [open, document, reset]);

  const onSubmit = handleSubmit(async (values) => {
    if (!document) return;
    try {
      await updateDocument({
        workspaceId,
        documentId: document.id,
        body: {
          title: values.title.trim(),
          description: values.description?.trim() ? values.description.trim() : null,
        },
      }).unwrap();
      toast.success("Document updated.");
      onOpenChange(false);
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["title", "description"]);
      if (!applied) toast.error(getApiErrorMessage(error, "Could not update document."));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit document</DialogTitle>
          <DialogDescription>Update the document title or description.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <FormField label="Title" htmlFor="edit-doc-title" error={errors.title?.message} required>
            <Input id="edit-doc-title" {...register("title")} maxLength={255} disabled={isLoading} />
          </FormField>
          <FormField label="Description" htmlFor="edit-doc-description" error={errors.description?.message}>
            <textarea
              id="edit-doc-description"
              {...register("description")}
              maxLength={10000}
              disabled={isLoading}
              rows={3}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading || !document}>
              {isLoading ? "Saving..." : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
