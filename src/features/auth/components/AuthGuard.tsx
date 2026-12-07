"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useGetMeQuery } from "@/features/auth/api";
import { isApiError } from "@/lib/api/errors";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { ErrorState } from "@/shared/ErrorState";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: user, isLoading, isError, error, refetch } = useGetMeQuery();
  const [nextPath, setNextPath] = React.useState(pathname || "/workspaces");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    setNextPath(current || pathname || "/workspaces");
  }, [pathname]);

  const isUnauthenticated =
    isError && isApiError(error) && (error.errorCode === "UNAUTHENTICATED" || error.statusCode === 401);

  React.useEffect(() => {
    if (isUnauthenticated) {
      router.replace(`/login?next=${encodeURIComponent(nextPath)}`);
    }
  }, [isUnauthenticated, nextPath, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <span className="text-sm font-semibold">ChangeRadar</span>
            <LoadingSkeleton className="h-8 w-24" />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">
          <div className="space-y-4">
            <LoadingSkeleton className="h-8 w-48" />
            <LoadingSkeleton className="h-4 w-72" />
            <LoadingSkeleton className="h-40 w-full" />
          </div>
        </main>
      </div>
    );
  }

  // If unauthenticated, the baseApi/auth-failure bridge will redirect to /login.
  // Render a minimal fallback to avoid flashing protected content.
  if (isError || !user) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b border-border bg-card">
          <div className="mx-auto flex h-14 max-w-6xl items-center px-4">
            <Link href="/" className="text-sm font-semibold">
              ChangeRadar
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title="Session check failed"
            description="We couldn't confirm your session. Please try again or sign in."
            onRetry={() => refetch()}
          />
          <div className="mt-4 text-center">
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="text-sm text-primary underline underline-offset-4"
            >
              Go to sign in
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return <>{children}</>;
}
