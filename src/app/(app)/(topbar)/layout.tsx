"use client";

import * as React from "react";
import Link from "next/link";
import { useGetMeQuery } from "@/features/auth/api";
import { AccountMenu } from "@/features/auth/components/AccountMenu";

export default function TopbarLayout({ children }: { children: React.ReactNode }) {
  const { data: user, isFetching } = useGetMeQuery();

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
            {user ? <AccountMenu user={user} /> : null}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
