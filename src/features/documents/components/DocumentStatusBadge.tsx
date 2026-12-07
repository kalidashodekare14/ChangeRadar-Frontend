import * as React from "react";
import { cn } from "@/lib/utils";
import type { DocumentStatus } from "../types";

const config: Record<string, { label: string; className: string; symbol: string }> = {
  ACTIVE: { label: "Active", symbol: "●", className: "bg-status-completed-bg text-status-completed-fg" },
  ARCHIVED: { label: "Archived", symbol: "◌", className: "bg-status-queued-bg text-status-queued-fg" },
  DELETED: { label: "Deleted", symbol: "⊘", className: "bg-status-cancelled-bg text-status-cancelled-fg" },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const cfg = config[status] ?? { label: status, symbol: "•", className: "bg-muted text-muted-foreground" };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", cfg.className)}>
      <span aria-hidden="true">{cfg.symbol}</span>
      {cfg.label}
    </span>
  );
}
