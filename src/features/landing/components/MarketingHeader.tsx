"use client";

import * as React from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { Button } from "@/ui/button";
import { ThemeToggle } from "@/shared/ThemeToggle";
import { cn } from "@/lib/utils";
import { LANDING_NAV_ITEMS } from "@/features/landing/content";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/ui/sheet";

type MarketingHeaderProps = {
  isAuthenticated: boolean;
  githubUrl?: string;
};

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const headerOffset = 88;
  const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? "auto" : "smooth" });

  // Move focus to the section heading region for keyboard/screen-reader users without
  // triggering another scroll jump.
  const focusTarget =
    el.querySelector<HTMLElement>("[data-section-heading]") ??
    el.querySelector<HTMLElement>("h2, h1") ??
    el;
  const previousTabIndex = focusTarget.getAttribute("tabindex");
  if (!focusTarget.hasAttribute("tabindex")) {
    focusTarget.setAttribute("tabindex", "-1");
  }
  focusTarget.focus({ preventScroll: true });
  if (previousTabIndex === null) {
    focusTarget.addEventListener(
      "blur",
      () => {
        // only remove if we added it and it's not the section root with an intentional tabindex
        if (focusTarget !== el) focusTarget.removeAttribute("tabindex");
      },
      { once: true },
    );
  }
}

export function MarketingHeader({ isAuthenticated, githubUrl }: MarketingHeaderProps) {
  const [open, setOpen] = React.useState(false);

  const handleNav = (id: string) => {
    setOpen(false);
    // Let the sheet close before scrolling on mobile.
    window.requestAnimationFrame(() => scrollToSection(id));
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label="ChangeRadar home"
          >
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-[13px] font-bold tracking-tight text-primary-foreground shadow-sm transition-transform duration-200 group-hover:scale-[1.02]"
              aria-hidden="true"
            >
              CR
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-foreground">ChangeRadar</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {LANDING_NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {githubUrl ? (
            <Button asChild variant="ghost" size="sm" className="hidden xl:inline-flex text-muted-foreground">
              <a href={githubUrl} target="_blank" rel="noreferrer noopener">
                GitHub
              </a>
            </Button>
          ) : null}

          <ThemeToggle />

          <div className="hidden items-center gap-2 sm:flex">
            {isAuthenticated ? (
              <Button asChild size="sm" className="shadow-sm">
                <Link href="/workspaces">Dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
                  <Link href="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm" className="shadow-sm">
                  <Link href="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[min(22rem,calc(100vw-2rem))] flex-col p-0">
              <SheetHeader className="border-b border-border px-5 py-4 pr-12">
                <SheetTitle className="flex items-center gap-2 text-left">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground" aria-hidden="true">
                    CR
                  </span>
                  ChangeRadar
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-1 flex-col overflow-y-auto px-3 py-4">
                <p className="px-3 pb-2 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                  On this page
                </p>
                <nav aria-label="Mobile primary" className="flex flex-col gap-1">
                  {LANDING_NAV_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className="rounded-md px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      {item.label}
                    </button>
                  ))}
                </nav>

                <div className="mt-6 border-t border-border px-1 pt-5">
                  <p className="px-2 pb-3 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Account
                  </p>
                  <div className="flex flex-col gap-2">
                    {isAuthenticated ? (
                      <SheetClose asChild>
                        <Button asChild className="w-full justify-center">
                          <Link href="/workspaces">Dashboard</Link>
                        </Button>
                      </SheetClose>
                    ) : (
                      <>
                        <SheetClose asChild>
                          <Button asChild className="w-full justify-center">
                            <Link href="/register">Get started</Link>
                          </Button>
                        </SheetClose>
                        <SheetClose asChild>
                          <Button asChild variant="outline" className="w-full justify-center">
                            <Link href="/login">Sign in</Link>
                          </Button>
                        </SheetClose>
                      </>
                    )}
                    {githubUrl ? (
                      <a
                        href={githubUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-2 inline-flex items-center justify-center rounded-md px-3 py-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      >
                        View on GitHub
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
