import * as React from "react";
import { cn } from "@/lib/utils";

type Severity = "low" | "medium" | "high" | "critical";

const severityConfig: Record<Severity, { label: string; symbol: string; cls: string }> = {
  low: { label: "Low", symbol: "•", cls: "bg-severity-low-bg text-severity-low-fg" },
  medium: { label: "Medium", symbol: "•", cls: "bg-severity-medium-bg text-severity-medium-fg" },
  high: { label: "High", symbol: "▲", cls: "bg-severity-high-bg text-severity-high-fg" },
  critical: { label: "Critical", symbol: "!!", cls: "bg-severity-critical-bg text-severity-critical-fg" },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const cfg = severityConfig[severity];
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