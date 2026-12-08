"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Settings, Users, LayoutDashboard, ArrowLeft, FileText, GitCompareArrows, Mail, Menu } from "lucide-react";
import { useGetWorkspaceQuery } from "@/features/workspaces/api";
import { WorkspaceSwitcher } from "@/features/workspaces/components/WorkspaceSwitcher";
import { useGetMeQuery } from "@/features/auth/api";
import { AccountMenu } from "@/features/auth/components/AccountMenu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setLastWorkspaceId } from "@/store/uiSlice";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { ErrorState } from "@/shared/ErrorState";
import { ThemeToggle } from "@/shared/ThemeToggle";
import { BrandMark } from "@/shared/BrandMark";
import { Button } from "@/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/ui/sheet";
import { isApiError } from "@/lib/api/errors";

function NavLinks({ workspaceId, onNavigate }: { workspaceId: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const links = [
    { href: `/w/${workspaceId}`, label: "Dashboard", icon: LayoutDashboard },
    { href: `/w/${workspaceId}/documents`, label: "Documents", icon: FileText },
    { href: `/w/${workspaceId}/comparisons`, label: "Comparisons", icon: GitCompareArrows },
    { href: `/w/${workspaceId}/settings`, label: "Settings", icon: Settings },
    { href: `/w/${workspaceId}/settings/members`, label: "Members", icon: Users },
    { href: `/w/${workspaceId}/settings/invitations`, label: "Invitations", icon: Mail },
  ];

  return (
    <nav className="space-y-1" aria-label="Workspace">
      {links.map((link) => {
        const active =
          link.href === `/w/${workspaceId}`
            ? pathname === link.href
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            className={[
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            ].join(" ")}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ workspaceId: string }>();
  const workspaceId = params.workspaceId;
  const dispatch = useAppDispatch();
  const storedLastWorkspaceId = useAppSelector((s) => s.ui.lastWorkspaceId);
  const { data: workspace, isLoading, isError, error, refetch } = useGetWorkspaceQuery(workspaceId);
  const { data: me } = useGetMeQuery();
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);

  React.useEffect(() => {
    if (workspace?.id) {
      dispatch(setLastWorkspaceId(workspace.id));
    }
  }, [workspace?.id, dispatch]);

  React.useEffect(() => {
    if (isError && isApiError(error) && error.errorCode === "WORKSPACE_NOT_FOUND" && storedLastWorkspaceId === workspaceId) {
      dispatch(setLastWorkspaceId(null));
    }
  }, [isError, error, storedLastWorkspaceId, workspaceId, dispatch]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="sticky top-0 z-40 border-b border-border bg-card/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-card/90">
          <div className="flex items-center gap-3">
            <LoadingSkeleton className="h-9 w-48" />
            <div className="ml-auto">
              <ThemeToggle />
            </div>
          </div>
        </div>
        <div className="flex">
          <aside className="hidden w-64 border-r border-border bg-card p-4 md:block">
            <div className="space-y-2">
              <LoadingSkeleton className="h-9 w-full" />
              <LoadingSkeleton className="h-9 w-full" />
              <LoadingSkeleton className="h-9 w-full" />
            </div>
          </aside>
          <main id="main-content" tabIndex={-1} className="flex-1 p-4 md:p-6">
            <LoadingSkeleton className="h-8 w-56" />
            <LoadingSkeleton className="mt-4 h-4 w-80" />
            <LoadingSkeleton className="mt-6 h-40 w-full" />
          </main>
        </div>
      </div>
    );
  }

  if (isError || !workspace) {
    const notFound = isApiError(error) && (error.errorCode === "WORKSPACE_NOT_FOUND" || error.statusCode === 404);
    return (
      <div className="min-h-screen bg-background text-foreground">
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title={notFound ? "Workspace not found" : "Could not load workspace"}
            description={
              notFound
                ? "This workspace doesn't exist or you don't have access to it."
                : "We couldn't load this workspace. Please try again."
            }
            onRetry={notFound ? undefined : () => refetch()}
          />
          <div className="mt-4 text-center">
            <Button asChild variant="outline">
              <Link href="/workspaces">
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Back to workspaces
              </Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 border-r border-border bg-card md:block">
          <div className="flex h-14 items-center border-b border-border px-4">
            <Link
              href="/workspaces"
              className="flex items-center gap-2.5 rounded-sm text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              aria-label="ChangeRadar home"
            >
              <BrandMark size={32} decorative className="shrink-0" />
              <span className="truncate">ChangeRadar</span>
            </Link>
          </div>
          <div className="p-4">
            <p className="mb-3 truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {workspace.name}
            </p>
            <NavLinks workspaceId={workspaceId} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/90">
            <div className="flex h-14 items-center justify-between gap-2 px-4 sm:gap-3">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <div className="shrink-0 md:hidden">
                  <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                    <SheetTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        aria-label="Open workspace navigation"
                        title="Open workspace navigation"
                      >
                        <Menu className="h-4 w-4 sm:mr-2" aria-hidden="true" />
                        <span className="hidden sm:inline">Menu</span>
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72">
                      <SheetHeader>
                        <SheetTitle>{workspace.name}</SheetTitle>
                      </SheetHeader>
                      <div className="mt-4">
                        <NavLinks workspaceId={workspaceId} onNavigate={() => setMobileNavOpen(false)} />
                        <div className="mt-6 border-t border-border pt-4">
                          <Link
                            href="/workspaces"
                            className="text-sm text-muted-foreground hover:text-foreground"
                            onClick={() => setMobileNavOpen(false)}
                          >
                            All workspaces
                          </Link>
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                </div>
                <div className="min-w-0">
                  <WorkspaceSwitcher currentWorkspaceId={workspaceId} currentWorkspaceName={workspace.name} />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <ThemeToggle />
                {me ? (
                  <AccountMenu user={me} />
                ) : (
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/account">Account</Link>
                  </Button>
                )}
              </div>
            </div>
          </header>
          <main id="main-content" tabIndex={-1} className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
