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
import { useGetMeQuery, useUpdateProfileMutation } from "@/features/auth/api";
import { updateProfileSchema, type UpdateProfileFormValues } from "@/features/auth/schemas";

export function ProfileSettingsCard() {
  const { data: me } = useGetMeQuery();
  const [updateProfile, { isLoading }] = useUpdateProfileMutation();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    values: { name: me?.name ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    try {
      const updated = await updateProfile(values).unwrap();
      reset({ name: updated.name });
      toast.success("Profile updated");
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["name"]);
      if (!applied) {
        setRootError(getApiErrorMessage(error, "Could not update your profile."));
      }
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Update your display name. Your email is shown for reference.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)} noValidate>
          <FormRootError message={rootError} />

          <FormField label="Name" htmlFor="profile-name" error={errors.name?.message} required>
            <Input id="profile-name" autoComplete="name" {...register("name")} aria-invalid={!!errors.name} />
          </FormField>

          <FormField label="Email" htmlFor="profile-email" hint="Email changes are not available in this version.">
            <Input id="profile-email" value={me?.email ?? ""} disabled readOnly />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading || !isDirty}>
              {isLoading ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
