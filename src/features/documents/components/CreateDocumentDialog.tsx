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
import { useCreateDocumentMutation } from "../api";
import { createDocumentSchema, type CreateDocumentFormValues } from "../schemas";
import type { DocumentDto } from "../types";

export function CreateDocumentDialog({
  workspaceId,
  open,
  onOpenChange,
  onCreated,
}: {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (doc: DocumentDto) => void;
}) {
  const [createDocument, { isLoading }] = useCreateDocumentMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateDocumentFormValues>({
    resolver: zodResolver(createDocumentSchema),
    defaultValues: { title: "", description: "" },
  });

  React.useEffect(() => {
    if (!open) reset({ title: "", description: "" });
  }, [open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const doc = await createDocument({
        workspaceId,
        body: {
          title: values.title.trim(),
          description: values.description?.trim() || undefined,
        },
      }).unwrap();
      toast.success("Document created.");
      onOpenChange(false);
      onCreated?.(doc);
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["title", "description"]);
      if (!applied) toast.error(getApiErrorMessage(error, "Could not create document."));
    }
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create document</DialogTitle>
          <DialogDescription>Add a document to upload and compare versions.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <FormField label="Title" htmlFor="doc-title" error={errors.title?.message} required>
            <Input id="doc-title" {...register("title")} maxLength={255} disabled={isLoading} />
          </FormField>
          <FormField label="Description" htmlFor="doc-description" error={errors.description?.message}>
            <textarea
              id="doc-description"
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
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
