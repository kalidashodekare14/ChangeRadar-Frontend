"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/ui/dialog";
import { Badge } from "@/ui/badge";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { FormField } from "@/shared/FormField";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setLastWorkspaceId } from "@/store/uiSlice";
import { useCreateWorkspaceMutation, useGetWorkspacesQuery } from "@/features/workspaces/api";
import { createWorkspaceSchema, type CreateWorkspaceFormValues } from "@/features/workspaces/schemas";

function roleLabel(role: string) {
  switch (role) {
    case "OWNER":
      return "Owner";
    case "ADMIN":
      return "Admin";
    case "MEMBER":
      return "Member";
    case "VIEWER":
      return "Viewer";
    default:
      return role;
  }
}

export default function WorkspacesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const lastWorkspaceId = useAppSelector((s) => s.ui.lastWorkspaceId);
  const { data: workspaces, isLoading, isError, refetch } = useGetWorkspacesQuery();
  const [createWorkspace, { isLoading: isCreating }] = useCreateWorkspaceMutation();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (searchParams.get("create") === "1") {
      setOpen(true);
    }
  }, [searchParams]);

  const form = useForm<CreateWorkspaceFormValues>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const created = await createWorkspace({ name: values.name.trim() }).unwrap();
      toast.success("Workspace created.");
      dispatch(setLastWorkspaceId(created.id));
      setOpen(false);
      form.reset({ name: "" });
      router.push(`/w/${created.id}`);
    } catch (error) {
      const applied = applyApiFieldErrors(error, form.setError, ["name"]);
      if (!applied) {
        toast.error(getApiErrorMessage(error, "Could not create workspace."));
      }
    }
  });

  const lastWorkspace = workspaces?.find((w) => w.id === lastWorkspaceId) ?? null;

  return (
    <div>
      <PageHeader
        title="Workspaces"
        description="Select a workspace or create a new one."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
                Create workspace
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create workspace</DialogTitle>
                <DialogDescription>
                  Workspaces organize documents, comparisons, and team members.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                <FormField label="Workspace name" htmlFor="workspace-name" error={form.formState.errors.name?.message} required>
                  <Input id="workspace-name" {...form.register("name")} maxLength={150} placeholder="Acme Legal" disabled={isCreating} />
                </FormField>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isCreating}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreating}>
                    {isCreating ? "Creating..." : "Create workspace"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {lastWorkspace ? (
        <Card className="mb-6 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Continue where you left off</CardTitle>
            <CardDescription>Jump back into your most recently used workspace.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div>
              <p className="font-medium text-foreground">{lastWorkspace.name}</p>
              <p className="text-sm text-muted-foreground">{roleLabel(lastWorkspace.role)}</p>
            </div>
            <Button asChild>
              <Link href={`/w/${lastWorkspace.id}`}>Open workspace</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <LoadingSkeleton className="h-32 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
          <LoadingSkeleton className="h-32 w-full" />
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load workspaces"
          description="We couldn't load your workspaces. Please try again."
          onRetry={() => refetch()}
        />
      ) : !workspaces || workspaces.length === 0 ? (
        <EmptyState
          title="No workspaces yet"
          description="Create your first workspace to start comparing document versions."
          action={
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
              Create workspace
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {workspaces.map((workspace) => (
            <Card key={workspace.id} className="transition-colors hover:bg-accent/30">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base">{workspace.name}</CardTitle>
                    <CardDescription>Workspace</CardDescription>
                  </div>
                  <Badge variant="outline">{roleLabel(workspace.role)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">ID: {workspace.id.slice(0, 8)}...</span>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/w/${workspace.id}`}>Open</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
