import * as React from "react";
import { cn } from "@/lib/utils";

type Status = "queued" | "processing" | "completed" | "failed" | "cancelled";

const statusConfig: Record<Status, { label: string; symbol: string; cls: string }> = {
  queued: { label: "Queued", symbol: "◌", cls: "bg-status-queued-bg text-status-queued-fg" },
  processing: { label: "Processing", symbol: "◔", cls: "bg-status-processing-bg text-status-processing-fg" },
  completed: { label: "Completed", symbol: "✓", cls: "bg-status-completed-bg text-status-completed-fg" },
  failed: { label: "Failed", symbol: "✕", cls: "bg-status-failed-bg text-status-failed-fg" },
  cancelled: { label: "Cancelled", symbol: "⊘", cls: "bg-status-cancelled-bg text-status-cancelled-fg" },
};

export function StatusBadge({ status }: { status: Status }) {
  const cfg = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium",
        cfg.cls
      )}
    >
      <span aria-hidden="true">{cfg.symbol}</span>
      {cfg.label}
    </span>
  );
}