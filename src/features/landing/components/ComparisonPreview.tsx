"use client";

import * as React from "react";
import {
  Bot,
  CheckCircle2,
  CircleAlert,
  FileDiff,
  Fingerprint,
  ShieldCheck,
} from "lucide-react";
import { buildTokenDiff } from "@/features/comparisons/lib/inlineDiff";
import { cn } from "@/lib/utils";

type PreviewChange = {
  id: string;
  label: string;
  type: "Modified" | "Added" | "Removed";
  severity: "High" | "Medium" | "Low";
  status: "Needs attention" | "Reviewed" | "Pending";
  before: string | null;
  after: string | null;
  impact: string;
  block: string;
  line: number;
  confidence: string;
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
    impact:
      "Shorter payment window increases cash-flow pressure and may require billing process updates.",
    block: "Block 12 · Section 4.1",
    line: 48,
    confidence: "0.92",
  },
  {
    id: "c2",
    label: "Liability cap added",
    type: "Added",
    severity: "Medium",
    status: "Pending",
    before: null,
    after: "Total liability is limited to fees paid in the previous 12 months.",
    impact:
      "New cap limits recovery exposure; legal review should confirm it matches policy.",
    block: "Block 18 · Section 7.3",
    line: 72,
    confidence: "0.88",
  },
  {
    id: "c3",
    label: "Auto-renewal removed",
    type: "Removed",
    severity: "Low",
    status: "Reviewed",
    before: "This agreement renews automatically for successive one-year terms.",
    after: null,
    impact:
      "Removes silent renewal risk; owners must track renewal dates manually.",
    block: "Block 24 · Section 9.2",
    line: 96,
    confidence: "0.95",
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

function statusTone(status: PreviewChange["status"]) {
  if (status === "Reviewed") return "text-status-completed-fg";
  if (status === "Needs attention") return "text-diff-modified-fg";
  return "text-muted-foreground";
}

function DiffLine({
  change,
  side,
}: {
  change: PreviewChange;
  side: "before" | "after";
}) {
  const text = side === "before" ? change.before : change.after;
  const segments = React.useMemo(() => {
    const diff = buildTokenDiff(change.before ?? "", change.after ?? "");
    return side === "before" ? diff.old : diff.new;
  }, [change.before, change.after, side]);

  if (text === null) {
    return (
      <div className="flex items-start gap-2">
        <span className="w-9 shrink-0 select-none text-right font-mono text-[9px] leading-5 text-muted-foreground/40">
          {change.line}
        </span>
        <p className="min-w-0 flex-1 text-[11px] italic leading-5 text-muted-foreground/70">
          {side === "before" ? "Not present in v2" : "Not present in v3"}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2">
      <span className="flex w-9 shrink-0 select-none items-baseline justify-end gap-1 font-mono text-[9px] leading-5 text-muted-foreground/40">
        <span>{change.line}</span>
        <span
          className={cn(
            "text-[11px] font-semibold",
            side === "before" ? "text-diff-removed-fg" : "text-diff-added-fg",
          )}
          aria-hidden="true"
        >
          {side === "before" ? "−" : "+"}
        </span>
      </span>
      <p className="min-w-0 flex-1 text-[11px] leading-5 text-foreground/90">
        {segments.map((segment, index) => {
          if (segment.kind === "equal") {
            return <span key={index}>{segment.text}</span>;
          }
          return (
            <span
              key={index}
              className={cn(
                "rounded-[2px] px-0.5",
                segment.kind === "removed"
                  ? "bg-diff-removed-bg text-diff-removed-fg"
                  : "bg-diff-added-bg text-diff-added-fg",
              )}
            >
              {segment.text}
            </span>
          );
        })}
      </p>
    </div>
  );
}

function PaneLabel({
  label,
  tone,
}: {
  label: string;
  tone: "removed" | "added" | "neutral";
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full opacity-70",
          tone === "removed"
            ? "bg-diff-removed-fg"
            : tone === "added"
              ? "bg-diff-added-fg"
              : "bg-diff-modified-fg",
        )}
        aria-hidden="true"
      />
    </div>
  );
}

export function ComparisonPreview() {
  const [selectedId, setSelectedId] = React.useState(CHANGES[0].id);
  const [view, setView] = React.useState<"split" | "unified">("split");
  const selected = CHANGES.find((change) => change.id === selectedId) ?? CHANGES[0];
  const StatusIcon = statusIcon(selected.status);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-[0_24px_70px_-30px_rgba(15,23,42,0.35)] dark:shadow-[0_28px_80px_-32px_rgba(0,0,0,0.75)]"
      aria-label="Interactive preview of the ChangeRadar comparison viewer"
      role="region"
    >
      {/* Window chrome */}
      <div className="relative flex items-center justify-between gap-3 border-b border-border/80 bg-muted px-4 py-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
        >
          <span className="landing-scan block h-px w-1/3 bg-gradient-to-r from-transparent via-primary/80 to-transparent" />
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-diff-removed-border opacity-40" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-diff-modified-border opacity-40" aria-hidden="true" />
          <span className="h-2.5 w-2.5 rounded-full bg-diff-added-border opacity-40" aria-hidden="true" />
          <span className="ml-2 truncate font-mono text-[9px] text-muted-foreground sm:text-[10px]">
            MSA-v2.docx → MSA-v3.docx
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-status-completed-bg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-status-completed-fg">
            <span className="landing-pulse h-1.5 w-1.5 rounded-full bg-status-completed-fg" aria-hidden="true" />
            Completed
          </span>
          <div
            className="hidden items-center rounded-md border border-border bg-background p-0.5 sm:flex"
            role="group"
            aria-label="Preview diff layout"
          >
            {(["split", "unified"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => setView(mode)}
                className={cn(
                  "rounded px-2 py-0.5 text-[10px] font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  view === mode
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode === "split" ? "Split" : "Unified"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid min-h-[360px] lg:grid-cols-[200px_minmax(0,1fr)]">
        {/* Change list */}
        <div className="border-b border-border/80 bg-muted p-3 lg:border-b-0 lg:border-r">
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Changes
              </p>
              <span className="rounded-full bg-background px-2 py-0.5 font-mono text-[9px] text-muted-foreground ring-1 ring-border">
                3 of 12
              </span>
            </div>
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                <span>Review progress</span>
                <span className="font-mono">2 / 12</span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-[17%] rounded-full bg-status-completed-fg" />
              </div>
            </div>
          </div>
          <div className="space-y-1.5" role="listbox" aria-label="Example changes">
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
                    "relative w-full rounded-lg border px-2.5 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                    isSelected
                      ? "border-primary/35 bg-background shadow-sm"
                      : "border-transparent bg-transparent hover:border-border hover:bg-background",
                  )}
                >
                  {isSelected ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary"
                    />
                  ) : null}
                  <div className="flex items-start gap-2">
                    <Icon
                      className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", statusTone(change.status))}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-medium leading-4 text-foreground">
                        {change.label}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[8px] font-semibold",
                            typeStyles[change.type],
                          )}
                        >
                          {change.type}
                        </span>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[8px] font-semibold",
                            severityStyles[change.severity],
                          )}
                        >
                          {change.severity}
                        </span>
                        <span className="truncate font-mono text-[8px] text-muted-foreground">
                          {change.block}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-3 hidden text-[10px] leading-4 text-muted-foreground lg:block">
            Select a change to preview evidence and AI context.
          </p>
        </div>

        {/* Diff + AI */}
        <div className="flex min-w-0 flex-col">
          {view === "split" ? (
            <div
              key={`split-${selected.id}`}
              className="landing-panel-in grid min-w-0 flex-1 grid-cols-1 gap-0 md:grid-cols-2"
            >
              <div className="min-w-0 border-b border-border/80 p-3 md:border-b-0 md:border-r">
                <PaneLabel label="Before · v2" tone="removed" />
                <div className="rounded-lg border border-border bg-[color-mix(in_srgb,var(--diff-removed-bg)_45%,var(--background))] p-2.5">
                  <DiffLine change={selected} side="before" />
                </div>
              </div>
              <div className="min-w-0 p-3">
                <PaneLabel label="After · v3" tone="added" />
                <div className="rounded-lg border border-border bg-[color-mix(in_srgb,var(--diff-added-bg)_45%,var(--background))] p-2.5">
                  <DiffLine change={selected} side="after" />
                </div>
              </div>
            </div>
          ) : (
            <div key={`unified-${selected.id}`} className="landing-panel-in flex min-w-0 flex-1 flex-col">
              <div className="border-b border-border/80 p-3">
                <PaneLabel label="Unified diff · v2 → v3" tone="neutral" />
                <div className="divide-y divide-border/40 rounded-lg border border-border bg-background">
                  <div className="bg-[color-mix(in_srgb,var(--diff-removed-bg)_55%,var(--background))] p-2.5">
                    <DiffLine change={selected} side="before" />
                  </div>
                  <div className="bg-[color-mix(in_srgb,var(--diff-added-bg)_55%,var(--background))] p-2.5">
                    <DiffLine change={selected} side="after" />
                  </div>
                </div>
              </div>
              <div className="flex-1 bg-muted" aria-hidden="true" />
            </div>
          )}

          <div className="border-t border-border/80 bg-muted p-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <p className="text-[11px] font-semibold text-foreground">AI impact summary</p>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-medium text-muted-foreground">
                    Assistive
                  </span>
                  <span className="font-mono text-[9px] text-muted-foreground">
                    {selected.confidence} confidence
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">{selected.impact}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-start rounded-lg border border-border bg-background px-2.5 py-2">
                <StatusIcon className={cn("h-3.5 w-3.5", statusTone(selected.status))} aria-hidden="true" />
                <span className="text-[10px] font-medium text-foreground">{selected.status}</span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/60 pt-2.5 text-[10px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3 w-3 text-status-completed-fg" aria-hidden="true" />
                Evidence linked to {selected.block}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Fingerprint className="h-3 w-3 text-primary" aria-hidden="true" />
                Deterministic diff
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
