"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Copy, Check } from "lucide-react";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { FormField, FormRootError } from "@/shared/FormField";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useCreateWorkspaceInvitationMutation } from "../api";
import { ASSIGNABLE_WORKSPACE_ROLES, createInvitationSchema, type CreateInvitationFormValues } from "../schemas";

function roleLabel(role: string): string {
  switch (role) {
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

export function CreateInvitationForm({ workspaceId }: { workspaceId: string }) {
  const [createInvitation, { isLoading }] = useCreateWorkspaceInvitationMutation();
  const [rootError, setRootError] = React.useState<string | null>(null);
  const [createdInviteUrl, setCreatedInviteUrl] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateInvitationFormValues>({
    resolver: zodResolver(createInvitationSchema),
    defaultValues: { email: "", role: "MEMBER", expiresInDays: 7 },
  });

  const selectedRole = watch("role");

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    setCopied(false);
    try {
      const res = await createInvitation({ workspaceId, body: values }).unwrap();
      setCreatedInviteUrl(res.inviteUrl);
      toast.success("Invitation created.");
      reset({ email: "", role: values.role, expiresInDays: values.expiresInDays });
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["email", "role", "expiresInDays"]);
      if (!applied) setRootError(getApiErrorMessage(error, "Could not create invitation."));
    }
  });

  async function handleCopy() {
    if (!createdInviteUrl) return;
    try {
      await navigator.clipboard.writeText(createdInviteUrl);
      setCopied(true);
      toast.success("Invite link copied.");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link. Please copy it manually.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Invite a member</CardTitle>
        <CardDescription>
          Create a one-time invitation link. The link is shown only after creation.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)} noValidate>
          <FormRootError message={rootError} />
          <div className="grid gap-4 md:grid-cols-[1fr_180px_140px]">
            <FormField label="Email" htmlFor="invite-email" error={errors.email?.message} required>
              <Input
                id="invite-email"
                type="email"
                autoComplete="off"
                placeholder="person@example.com"
                {...register("email")}
                aria-invalid={!!errors.email}
              />
            </FormField>

            <FormField label="Role" htmlFor="invite-role" error={errors.role?.message} required>
              <Select
                value={selectedRole}
                onValueChange={(value) => setValue("role", value as CreateInvitationFormValues["role"], { shouldValidate: true })}
              >
                <SelectTrigger id="invite-role" aria-label="Invitation role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {ASSIGNABLE_WORKSPACE_ROLES.map((role) => (
                    <SelectItem key={role} value={role}>
                      {roleLabel(role)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            <FormField label="Expires in (days)" htmlFor="invite-expires" error={errors.expiresInDays?.message} required>
              <Input
                id="invite-expires"
                type="number"
                min={1}
                max={30}
                {...register("expiresInDays")}
                aria-invalid={!!errors.expiresInDays}
              />
            </FormField>
          </div>

          <Button type="submit" disabled={isLoading}>
            {isLoading ? "Creating invitation..." : "Create invitation"}
          </Button>
        </form>

        {createdInviteUrl ? (
          <div className="rounded-md border border-border bg-muted/30 p-3" aria-live="polite">
            <p className="text-sm font-medium text-foreground">Invitation link (shown once)</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Copy this link now and share it with the invitee. It won&apos;t be shown again.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Input readOnly value={createdInviteUrl} aria-label="Invitation link" className="font-mono text-xs" />
              <Button type="button" variant="outline" onClick={() => void handleCopy()} className="shrink-0">
                {copied ? <Check className="mr-2 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-2 h-4 w-4" aria-hidden="true" />}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

