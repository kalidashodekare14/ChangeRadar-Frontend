"use client";

import * as React from "react";
import Link from "next/link";
import { useGetMeQuery } from "@/features/auth/api";
import { AccountMenu } from "@/features/auth/components/AccountMenu";
import { ThemeToggle } from "@/shared/ThemeToggle";
import { BrandMark } from "@/shared/BrandMark";

export default function TopbarLayout({ children }: { children: React.ReactNode }) {
  const { data: user, isFetching } = useGetMeQuery();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-4">
            <Link
              href="/workspaces"
              className="flex items-center gap-2.5 rounded-sm text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="ChangeRadar home"
            >
              <BrandMark size={32} decorative className="shrink-0" />
              <span>ChangeRadar</span>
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
            {isFetching ? <span className="hidden text-xs text-muted-foreground sm:inline">Syncing...</span> : null}
            <ThemeToggle />
            {user ? <AccountMenu user={user} /> : null}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
