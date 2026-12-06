import * as React from "react";
import { cn } from "@/lib/utils";

type KnownStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";
export type StatusBadgeStatus = KnownStatus | (string & {});

const statusConfig: Record<KnownStatus, { label: string; symbol: string; cls: string }> = {
  queued: { label: "Queued", symbol: "◌", cls: "bg-status-queued-bg text-status-queued-fg" },
  processing: { label: "Processing", symbol: "◔", cls: "bg-status-processing-bg text-status-processing-fg" },
  completed: { label: "Completed", symbol: "✓", cls: "bg-status-completed-bg text-status-completed-fg" },
  failed: { label: "Failed", symbol: "✕", cls: "bg-status-failed-bg text-status-failed-fg" },
  cancelled: { label: "Cancelled", symbol: "⊘", cls: "bg-status-cancelled-bg text-status-cancelled-fg" },
};

function normalizeStatus(status: string): KnownStatus | null {
  const key = status.toLowerCase() as KnownStatus;
  return key in statusConfig ? key : null;
}

export function StatusBadge({ status }: { status: StatusBadgeStatus }) {
  const normalized = normalizeStatus(String(status));
  const cfg = normalized
    ? statusConfig[normalized]
    : { label: String(status) || "Unknown", symbol: "•", cls: "bg-muted text-muted-foreground" };
  return (
    <span
      className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", cfg.cls)}
    >
      <span aria-hidden="true">{cfg.symbol}</span>
      {cfg.label}
    </span>
  );
}