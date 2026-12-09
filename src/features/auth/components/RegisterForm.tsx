"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { FormField, FormRootError } from "@/shared/FormField";
import { PasswordInput } from "@/shared/PasswordInput";
import { applyApiFieldErrors, getApiErrorMessage } from "@/lib/api/formErrors";
import { resolvePostAuthRedirect } from "@/lib/auth/routeProtection";
import { loadLastWorkspaceId } from "@/store/uiPersistence";
import { useRegisterMutation } from "@/features/auth/api";
import { registerSchema, type RegisterFormValues } from "@/features/auth/schemas";
import { DemoButton } from "./DemoButton";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    try {
      await registerUser(values).unwrap();
      toast.success("Account created");
      router.replace(resolvePostAuthRedirect(next, { lastWorkspaceId: loadLastWorkspaceId() }));
      router.refresh();
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["name", "email", "password"]);
      if (!applied) {
        setRootError(getApiErrorMessage(error, "Could not create your account. Please try again."));
      }
    }
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Create account</h1>
        <p className="text-sm text-muted-foreground">
          Create your account to start tracking document changes.
        </p>
      </div>

      <form className="space-y-4" onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormRootError message={rootError} />

        <FormField label="Name" htmlFor="register-name" error={errors.name?.message} required>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            {...register("name")}
            aria-invalid={!!errors.name}
          />
        </FormField>

        <FormField label="Email" htmlFor="register-email" error={errors.email?.message} required>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            {...register("email")}
            aria-invalid={!!errors.email}
          />
        </FormField>

        <FormField
          label="Password"
          htmlFor="register-password"
          error={errors.password?.message}
          hint="At least 8 characters."
          required
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            {...register("password")}
            aria-invalid={!!errors.password}
          />
        </FormField>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <DemoButton className="w-full" variant="secondary" />

      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}
          className="font-medium text-primary underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
