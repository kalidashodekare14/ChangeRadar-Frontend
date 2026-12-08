"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { FormField } from "@/shared/FormField";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useUpdateWorkspaceMutation } from "../api";
import { workspaceSettingsSchema, type WorkspaceSettingsFormValues } from "../schemas";
import type { WorkspaceDetailDto } from "../types";

export function WorkspaceSettingsForm({
  workspace,
  canUpdate,
}: {
  workspace: WorkspaceDetailDto;
  canUpdate: boolean;
}) {
  const [updateWorkspace, { isLoading }] = useUpdateWorkspaceMutation();

  const form = useForm<WorkspaceSettingsFormValues>({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: {
      name: workspace.name,
      aiEnabled: workspace.settings?.aiEnabled ?? false,
    },
  });

  const lastWorkspaceIdRef = React.useRef(workspace.id);
  React.useEffect(() => {
    const workspaceChanged = lastWorkspaceIdRef.current !== workspace.id;
    lastWorkspaceIdRef.current = workspace.id;
    if (workspaceChanged || !form.formState.isDirty) {
      form.reset({
        name: workspace.name,
        aiEnabled: workspace.settings?.aiEnabled ?? false,
      });
    }
  }, [workspace.id, workspace.name, workspace.settings?.aiEnabled, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await updateWorkspace({
        workspaceId: workspace.id,
        body: {
          name: values.name.trim(),
          settings: { aiEnabled: values.aiEnabled },
        },
      }).unwrap();
      toast.success("Workspace settings saved.");
      form.reset(values);
    } catch (error) {
      const applied = applyApiFieldErrors(error, form.setError, ["name", "aiEnabled"]);
      if (!applied) {
        toast.error(getApiErrorMessage(error, "Could not save workspace settings."));
      }
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>General</CardTitle>
          <CardDescription>Manage workspace name and basic settings.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField
            label="Workspace name"
            htmlFor="workspace-name"
            error={form.formState.errors.name?.message}
            required
          >
            <Input
              id="workspace-name"
              {...form.register("name")}
              disabled={!canUpdate || isLoading}
              maxLength={150}
            />
          </FormField>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI privacy</CardTitle>
          <CardDescription>
            Control whether AI analysis features are enabled for this workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <label className="flex items-start gap-3 rounded-md border border-border bg-background p-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canUpdate || isLoading}
              {...form.register("aiEnabled")}
            />
            <span>
              <span className="block text-sm font-medium text-foreground">Enable AI analysis</span>
              <span className="mt-1 block text-sm text-muted-foreground">
                When enabled, workspace members can run AI analysis on comparisons. Document content used for an
                analysis is sent to the configured AI provider only when you run that analysis. When disabled, AI
                analysis actions are unavailable for this workspace.
              </span>
            </span>
          </label>
          {form.formState.errors.aiEnabled?.message ? (
            <p className="text-sm text-destructive" role="alert">
              {form.formState.errors.aiEnabled.message}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!canUpdate || isLoading}>
          {isLoading ? "Saving..." : "Save changes"}
        </Button>
        {!canUpdate ? (
          <p className="text-sm text-muted-foreground">You do not have permission to update this workspace.</p>
        ) : null}
      </div>
    </form>
  );
}
