"use client";

import * as React from "react";
import { Bot, CheckCircle2, CircleAlert, FileDiff, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewChange = {
  id: string;
  label: string;
  type: "Modified" | "Added" | "Removed";
  severity: "High" | "Medium" | "Low";
  status: "Needs attention" | "Reviewed" | "Pending";
  before: string;
  after: string;
  impact: string;
};

const CHANGES: PreviewChange[] = [
  {
    id: "c1",
    label: "Payment terms updated",
    type: "Modified",
    severity: "High",
    status: "Needs attention",
    before: "Invoices are payable within 45 days of receipt.",
    after: "Invoices are payable within 30 days of receipt.",
    impact: "Shorter payment window increases cash-flow pressure and may require billing process updates.",
  },
  {
    id: "c2",
    label: "Liability cap added",
    type: "Added",
    severity: "Medium",
    status: "Pending",
    before: "No liability cap clause was present in this section.",
    after: "Total liability is limited to fees paid in the previous 12 months.",
    impact: "New cap limits recovery exposure; legal review should confirm it matches policy.",
  },
  {
    id: "c3",
    label: "Auto-renewal removed",
    type: "Removed",
    severity: "Low",
    status: "Reviewed",
    before: "This agreement renews automatically for successive one-year terms.",
    after: "Clause removed. Renewal requires written agreement.",
    impact: "Removes silent renewal risk; owners must track renewal dates manually.",
  },
];

const severityStyles: Record<PreviewChange["severity"], string> = {
  High: "bg-severity-high-bg text-severity-high-fg",
  Medium: "bg-severity-medium-bg text-severity-medium-fg",
  Low: "bg-severity-low-bg text-severity-low-fg",
};

const typeStyles: Record<PreviewChange["type"], string> = {
  Modified: "bg-diff-modified-bg text-diff-modified-fg",
  Added: "bg-diff-added-bg text-diff-added-fg",
  Removed: "bg-diff-removed-bg text-diff-removed-fg",
};

function statusIcon(status: PreviewChange["status"]) {
  if (status === "Reviewed") return CheckCircle2;
  if (status === "Needs attention") return CircleAlert;
  return FileDiff;
}

export function ComparisonPreview() {
  const [selectedId, setSelectedId] = React.useState(CHANGES[0].id);
  const selected = CHANGES.find((c) => c.id === selectedId) ?? CHANGES[0];
  const StatusIcon = statusIcon(selected.status);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_20px_60px_-24px_rgba(15,23,42,0.28)] dark:shadow-[0_24px_70px_-28px_rgba(0,0,0,0.65)]"
      aria-label="Interactive preview of the ChangeRadar comparison viewer"
      role="region"
    >
      {/* Window chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-diff-removed-border/45" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-diff-modified-border/45" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-diff-added-border/45" aria-hidden="true" />
          <span className="ml-2 hidden text-xs font-medium text-muted-foreground sm:inline">
            MSA-v2.docx vs MSA-v3.docx
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-status-completed-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-status-completed-fg">
            Completed
          </span>
          <span className="hidden rounded-md border border-border bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground md:inline">
            Side-by-side
          </span>
        </div>
      </div>

      <div className="grid min-h-[340px] lg:grid-cols-[210px_minmax(0,1fr)]">
        {/* Change list */}
        <div className="border-b border-border/80 bg-muted/15 p-3 lg:border-b-0 lg:border-r">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Changes</p>
            <span className="rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground ring-1 ring-border">
              3 of 12
            </span>
          </div>
          <div className="space-y-2" role="listbox" aria-label="Example changes">
            {CHANGES.map((change) => {
              const Icon = statusIcon(change.status);
              const isSelected = change.id === selectedId;
              return (
                <button
                  key={change.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(change.id)}
                  className={cn(
                    "w-full rounded-lg border px-2.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isSelected
                      ? "border-primary/35 bg-background shadow-sm"
                      : "border-transparent bg-background/40 hover:border-border hover:bg-background/80",
                  )}
                >
                  <div className="flex items-start gap-2">
                    <Icon
                      className={cn(
                        "mt-0.5 h-3.5 w-3.5 shrink-0",
                        change.status === "Needs attention"
                          ? "text-diff-modified-fg"
                          : change.status === "Reviewed"
                            ? "text-status-completed-fg"
                            : "text-muted-foreground",
                      )}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium leading-4 text-foreground">{change.label}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <span className={cn("rounded px-1.5 py-0.5 text-[9px] font-semibold", typeStyles[change.type])}>
                          {change.type}
                        </span>
                        <span className={cn("rounded px-1.5 py-0.5 text-[9px] font-semibold", severityStyles[change.severity])}>
                          {change.severity}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-3 hidden text-[10px] leading-4 text-muted-foreground lg:block">
            Click a change to preview evidence and AI context.
          </p>
        </div>

        {/* Diff + AI */}
        <div className="flex min-w-0 flex-col">
          <div className="grid min-w-0 flex-1 grid-cols-1 gap-0 md:grid-cols-2">
            <div className="min-w-0 border-b border-border/80 p-3 md:border-b-0 md:border-r">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Before · v2</p>
              <div className="rounded-lg border border-diff-removed-border/15 bg-diff-removed-bg/50 p-3">
                <p className="text-[11px] leading-5 text-foreground/90">
                  <span className="mr-2 inline-block rounded bg-diff-removed-bg px-1 font-mono text-[10px] text-diff-removed-fg">−</span>
                  {selected.before}
                </p>
              </div>
            </div>
            <div className="min-w-0 p-3">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">After · v3</p>
              <div className="rounded-lg border border-diff-added-border/15 bg-diff-added-bg/50 p-3">
                <p className="text-[11px] leading-5 text-foreground/90">
                  <span className="mr-2 inline-block rounded bg-diff-added-bg px-1 font-mono text-[10px] text-diff-added-fg">+</span>
                  {selected.after}
                </p>
              </div>
            </div>
          </div>

          <div className="border-t border-border/80 bg-muted/20 p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <p className="text-[11px] font-semibold text-foreground">AI impact summary</p>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-medium text-muted-foreground">Assistive</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{selected.impact}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-start rounded-lg border border-border bg-background px-2.5 py-2">
                <StatusIcon
                  className={cn(
                    "h-3.5 w-3.5",
                    selected.status === "Needs attention"
                      ? "text-diff-modified-fg"
                      : selected.status === "Reviewed"
                        ? "text-status-completed-fg"
                        : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
                <span className="text-[10px] font-medium text-foreground">{selected.status}</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3 text-status-completed-fg" aria-hidden="true" />
                Evidence linked to source block
              </span>
              <span>Confidence: 0.92</span>
              <span>Reviewed 2 of 12</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
