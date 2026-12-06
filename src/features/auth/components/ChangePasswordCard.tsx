"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { FormField, FormRootError } from "@/shared/FormField";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { useChangePasswordMutation } from "@/features/auth/api";
import { changePasswordSchema, type ChangePasswordFormValues } from "@/features/auth/schemas";

export function ChangePasswordCard() {
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    try {
      await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }).unwrap();
      reset();
      toast.success("Password changed. Other sessions were signed out.");
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["currentPassword", "newPassword"]);
      if (!applied) {
        setRootError(getApiErrorMessage(error, "Could not change your password."));
      }
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Change password</CardTitle>
        <CardDescription>
          Use a strong password. Changing your password signs out your other sessions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)} noValidate>
          <FormRootError message={rootError} />

          <FormField
            label="Current password"
            htmlFor="current-password"
            error={errors.currentPassword?.message}
            required
          >
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              {...register("currentPassword")}
              aria-invalid={!!errors.currentPassword}
            />
          </FormField>

          <FormField
            label="New password"
            htmlFor="new-password"
            error={errors.newPassword?.message}
            hint="At least 8 characters."
            required
          >
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              {...register("newPassword")}
              aria-invalid={!!errors.newPassword}
            />
          </FormField>

          <FormField
            label="Confirm new password"
            htmlFor="confirm-new-password"
            error={errors.confirmNewPassword?.message}
            required
          >
            <Input
              id="confirm-new-password"
              type="password"
              autoComplete="new-password"
              {...register("confirmNewPassword")}
              aria-invalid={!!errors.confirmNewPassword}
            />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Changing password..." : "Change password"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
