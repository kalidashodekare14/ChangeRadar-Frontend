"use client";

import * as React from "react";
import { ArrowRight, FileSearch, GitCompareArrows, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "upload",
    number: "01",
    title: "Upload & Version",
    description: "Add PDF, DOCX, TXT, or Markdown files to a workspace and keep every version organized with clear processing status.",
    icon: Upload,
    points: ["Presigned upload flow", "Version history per document", "Processing status you can trust"],
    preview: {
      label: "Workspace document",
      rows: [
        { name: "MSA-v2.docx", meta: "Version 2 · Processed", tone: "muted" as const },
        { name: "MSA-v3.docx", meta: "Version 3 · Processed", tone: "active" as const },
        { name: "Policy-update.pdf", meta: "Version 1 · Processing", tone: "processing" as const },
      ],
    },
  },
  {
    id: "compare",
    number: "02",
    title: "Compare & Inspect Evidence",
    description: "Run a deterministic comparison and inspect exactly what changed with side-by-side or unified diffs tied to source evidence.",
    icon: GitCompareArrows,
    points: ["Side-by-side and unified views", "ADDED / REMOVED / MODIFIED / STRUCTURAL", "Evidence anchored to source blocks"],
    preview: {
      label: "Comparison result",
      rows: [
        { name: "Payment terms updated", meta: "Modified · High · Block 12", tone: "warning" as const },
        { name: "Liability cap added", meta: "Added · Medium · Block 18", tone: "active" as const },
        { name: "Auto-renewal removed", meta: "Removed · Low · Block 24", tone: "muted" as const },
      ],
    },
  },
  {
    id: "review",
    number: "03",
    title: "Review & Decide with AI Context",
    description: "Use assistive AI summaries and per-change insights to prioritize review, then record a human decision with notes and status.",
    icon: FileSearch,
    points: ["AI impact with severity & confidence", "Reviewed / Needs attention / Ignored", "Review notes and progress tracking"],
    preview: {
      label: "Review outcome",
      rows: [
        { name: "Needs attention", meta: "Payment terms · note added", tone: "warning" as const },
        { name: "Reviewed", meta: "Liability cap · approved by owner", tone: "success" as const },
        { name: "AI summary ready", meta: "3 insights · 0.92 confidence", tone: "active" as const },
      ],
    },
  },
] as const;

const toneStyles = {
  muted: "border-border bg-background/60 text-muted-foreground",
  active: "border-primary/25 bg-accent/60 text-foreground",
  processing: "border-status-processing-fg/20 bg-status-processing-bg/40 text-foreground",
  warning: "border-diff-modified-border/20 bg-diff-modified-bg/40 text-foreground",
  success: "border-status-completed-fg/20 bg-status-completed-bg/40 text-foreground",
} as const;

export function WorkflowSection() {
  const [activeId, setActiveId] = React.useState<(typeof STEPS)[number]["id"]>(STEPS[0].id);
  const active = STEPS.find((step) => step.id === activeId) ?? STEPS[0];
  const ActiveIcon = active.icon;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
      <div className="space-y-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          const isActive = step.id === activeId;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setActiveId(step.id)}
              aria-pressed={isActive}
              aria-controls="workflow-preview"
              className={cn(
                "group flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5",
                isActive
                  ? "border-primary/30 bg-card shadow-sm"
                  : "border-border/80 bg-card/40 hover:border-border hover:bg-card/80",
              )}
            >
              <div
                className={cn(
                  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                  isActive
                    ? "border-primary/20 bg-accent text-primary"
                    : "border-border bg-muted/50 text-muted-foreground group-hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <span className={cn("text-xs font-semibold tracking-[0.16em]", isActive ? "text-primary" : "text-muted-foreground")}>
                    {step.number}
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-foreground">{step.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
              </div>
              <ArrowRight
                className={cn(
                  "mt-1 hidden h-4 w-4 shrink-0 transition-transform duration-200 sm:block",
                  isActive ? "translate-x-0 text-primary" : "-translate-x-1 text-muted-foreground/60",
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div
        id="workflow-preview"
        className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-5 shadow-sm sm:p-6"
        aria-live="polite"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.10),_transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(96,165,250,0.12),_transparent_70%)]" />
        <div className="relative">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">{active.number} · {active.preview.label}</p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-foreground">{active.title}</p>
            </div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-accent text-primary">
              <ActiveIcon className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {active.preview.rows.map((row) => (
              <div
                key={row.name}
                className={cn("flex items-center justify-between gap-4 rounded-xl border px-4 py-3", toneStyles[row.tone])}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{row.meta}</p>
                </div>
                <span className="hidden h-2 w-2 shrink-0 rounded-full bg-current opacity-50 sm:block" aria-hidden="true" />
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {active.points.map((point) => (
              <div key={point} className="rounded-xl border border-border/80 bg-muted/25 px-3 py-3">
                <p className="text-xs leading-5 text-muted-foreground">{point}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
