import * as React from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { MarketingHeader } from "@/features/landing/components/MarketingHeader";
import { LANDING_NAV_ITEMS } from "@/features/landing/content";
import { BrandMark } from "@/shared/BrandMark";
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
      <footer className="relative overflow-hidden border-t border-border/80 bg-muted">
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade-top pointer-events-none absolute inset-0 opacity-40"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.8fr_0.8fr]">
            <div className="max-w-sm space-y-4">
              <div className="flex items-center gap-2.5">
                <BrandMark size={32} decorative className="shrink-0" />
                <span className="text-sm font-semibold tracking-tight text-foreground">ChangeRadar</span>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                Document change intelligence for teams that need deterministic evidence, clear impact, and auditable
                review decisions.
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground/80">
                Deterministic first · Human decisions
              </p>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Product
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {LANDING_NAV_ITEMS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Use cases
              </p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>Contracts</li>
                <li>Policies</li>
                <li>SOPs</li>
                <li>Technical specs</li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Account
              </p>
              <div className="mt-3 flex flex-col items-start gap-2 text-sm">
                {isAuthenticated ? (
                  <Link
                    href="/workspaces"
                    className="rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      className="rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Get started
                    </Link>
                  </>
                )}
                {githubUrl ? (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="rounded-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    GitHub
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} ChangeRadar. Built for careful review workflows.</p>
            <p className="font-mono uppercase tracking-[0.16em] text-muted-foreground/80">
              Deterministic diff · Evidence-linked review
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
