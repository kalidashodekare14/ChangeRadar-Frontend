import * as React from "react";
import { cn } from "@/lib/utils";

type KnownCategory = "added" | "removed" | "modified" | "structural";
export type CategoryBadgeCategory = KnownCategory | (string & {});

const categoryConfig: Record<KnownCategory, { label: string; symbol: string; cls: string }> = {
  added: { label: "Added", symbol: "+", cls: "bg-diff-added-bg text-diff-added-fg border border-diff-added-border" },
  removed: { label: "Removed", symbol: "-", cls: "bg-diff-removed-bg text-diff-removed-fg border border-diff-removed-border" },
  modified: { label: "Modified", symbol: "~", cls: "bg-diff-modified-bg text-diff-modified-fg border border-diff-modified-border" },
  structural: { label: "Structural", symbol: "≡", cls: "bg-diff-structural-bg text-diff-structural-fg border border-diff-structural-border" },
};

function normalizeCategory(category: string): KnownCategory | null {
  const key = category.toLowerCase() as KnownCategory;
  return key in categoryConfig ? key : null;
}

export function CategoryBadge({ category }: { category: CategoryBadgeCategory }) {
  const normalized = normalizeCategory(String(category));
  const cfg = normalized
    ? categoryConfig[normalized]
    : { label: String(category) || "Unknown", symbol: "•", cls: "bg-muted text-muted-foreground border border-border" };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium", cfg.cls)}>
      <span aria-hidden="true">{cfg.symbol}</span>
      {cfg.label}
    </span>
  );
}