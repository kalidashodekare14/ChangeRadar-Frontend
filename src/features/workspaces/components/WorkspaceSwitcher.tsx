"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Plus, Building2 } from "lucide-react";
import { Button } from "@/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { useGetWorkspacesQuery } from "../api";

export function WorkspaceSwitcher({
  currentWorkspaceId,
  currentWorkspaceName,
}: {
  currentWorkspaceId: string;
  currentWorkspaceName?: string;
}) {
  const router = useRouter();
  const { data: workspaces, isLoading } = useGetWorkspacesQuery();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="min-w-0 max-w-[180px] gap-2 sm:max-w-[220px] sm:justify-between"
          aria-label={`${currentWorkspaceName ?? "Workspace"} (switch workspace)`}
          title={currentWorkspaceName ?? "Workspace"}
        >
          <Building2 className="h-4 w-4 shrink-0 sm:hidden" aria-hidden="true" />
          <span className="hidden truncate sm:inline">{currentWorkspaceName ?? "Workspace"}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {isLoading ? (
          <DropdownMenuItem disabled>Loading workspaces...</DropdownMenuItem>
        ) : (workspaces ?? []).length === 0 ? (
          <DropdownMenuItem disabled>No workspaces</DropdownMenuItem>
        ) : (
          (workspaces ?? []).map((ws) => (
            <DropdownMenuItem
              key={ws.id}
              onSelect={() => {
                if (ws.id !== currentWorkspaceId) {
                  router.push(`/w/${ws.id}`);
                }
              }}
              className="flex items-center justify-between gap-2"
            >
              <span className="truncate">{ws.name}</span>
              {ws.id === currentWorkspaceId ? (
                <span className="text-xs text-muted-foreground">Current</span>
              ) : (
                <span className="text-xs text-muted-foreground">{ws.role}</span>
              )}
            </DropdownMenuItem>
          ))
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/workspaces" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" aria-hidden="true" />
            All workspaces
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/workspaces?create=1" className="flex items-center gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create workspace
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
