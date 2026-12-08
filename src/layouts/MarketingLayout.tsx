import * as React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { MarketingHeader } from "@/features/landing/components/MarketingHeader";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/routeProtection";

export async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.has(ACCESS_COOKIE_NAME);
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        Skip to content
      </a>
      <MarketingHeader isAuthenticated={isAuthenticated} githubUrl={githubUrl} />
      <main id="main-content" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <footer className="border-t border-border/80 bg-muted/20">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground"
                aria-hidden="true"
              >
                CR
              </span>
              <span className="text-sm font-semibold tracking-tight text-foreground">ChangeRadar</span>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Document change intelligence for teams that need deterministic evidence, clear impact, and auditable review decisions.
            </p>
            <p className="text-xs text-muted-foreground">Ac {new Date().getFullYear()} ChangeRadar. Built for careful review workflows.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {githubUrl ? (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                GitHub
              </a>
            ) : null}
            {isAuthenticated ? (
              <Link
                href="/workspaces"
                className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="rounded-sm underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
