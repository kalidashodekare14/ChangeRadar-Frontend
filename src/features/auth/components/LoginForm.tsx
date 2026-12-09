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
import { useLoginMutation } from "@/features/auth/api";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas";
import { DemoButton } from "./DemoButton";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [login, { isLoading }] = useLoginMutation();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setRootError(null);
    try {
      await login(values).unwrap();
      toast.success("Signed in");
      router.replace(resolvePostAuthRedirect(next, { lastWorkspaceId: loadLastWorkspaceId() }));
      router.refresh();
    } catch (error) {
      const applied = applyApiFieldErrors(error, setError, ["email", "password"]);
      if (!applied) {
        setRootError(getApiErrorMessage(error, "Could not sign in. Please try again."));
      }
    }
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to continue to ChangeRadar.
        </p>
      </div>

      <form className="space-y-4" onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormRootError message={rootError} />

        <FormField label="Email" htmlFor="login-email" error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            {...register("email")}
            aria-invalid={!!errors.email}
          />
        </FormField>

        <FormField label="Password" htmlFor="login-password" error={errors.password?.message} required>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            {...register("password")}
            aria-invalid={!!errors.password}
          />
        </FormField>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <DemoButton className="w-full" variant="secondary" />

      <p className="text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-medium text-primary underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
