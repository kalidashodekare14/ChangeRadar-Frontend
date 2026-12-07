import * as React from "react";
import Link from "next/link";
import { Button } from "@/ui/button";

export function MarketingLayout({ children }: { children: React.ReactNode }) {
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground" aria-hidden="true">
              CR
            </span>
            <span className="text-sm font-semibold tracking-tight">ChangeRadar</span>
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-2">
            {githubUrl ? (
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
                <a href={githubUrl} target="_blank" rel="noreferrer noopener">
                  GitHub
                </a>
              </Button>
            ) : null}
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} ChangeRadar. AI-assisted document change intelligence.</p>
          <div className="flex items-center gap-4">
            {githubUrl ? (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                GitHub
              </a>
            ) : null}
            <Link href="/login" className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
