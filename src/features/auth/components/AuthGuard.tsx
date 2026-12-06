"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useGetMeQuery } from "@/features/auth/api";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { ErrorState } from "@/shared/ErrorState";
import { AccountMenu } from "./AccountMenu";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    data: user,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetMeQuery();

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
            <Link href={`/login?next=${encodeURIComponent(pathname || "/workspaces")}`} className="text-sm text-primary underline underline-offset-4">
              Go to sign in
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-4">
            <Link href="/workspaces" className="text-sm font-semibold text-foreground">
              ChangeRadar
            </Link>
            <nav className="hidden items-center gap-3 text-sm text-muted-foreground sm:flex" aria-label="Primary">
              <Link href="/workspaces" className="hover:text-foreground">
                Workspaces
              </Link>
              <Link href="/account" className="hover:text-foreground">
                Account
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-2">
            {isFetching ? <span className="text-xs text-muted-foreground">Syncing...</span> : null}
            <AccountMenu user={user} />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
