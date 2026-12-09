"use client";

import * as React from "react";
import { ArrowRight, FileSearch, GitCompareArrows, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    id: "upload",
    number: "01",
    title: "Upload & Version",
    description:
      "Add PDF, DOCX, TXT, or Markdown files to a workspace and keep every version organized with clear processing status.",
    icon: Upload,
    points: ["Presigned upload flow", "Version history per document", "Processing status you can trust"],
    preview: {
      label: "Workspace document",
      rows: [
        { name: "MSA-v2.docx", meta: "Version 2 · Processed", tone: "muted" as const },
        { name: "MSA-v3.docx", meta: "Version 3 · Processed", tone: "active" as const },
        { name: "Policy-update.pdf", meta: "Version 1 · Processing", tone: "processing" as const },
      ],
      footer: "3 versions tracked · processing status visible",
    },
  },
  {
    id: "compare",
    number: "02",
    title: "Compare & Inspect Evidence",
    description:
      "Run a deterministic comparison and inspect exactly what changed with side-by-side or unified diffs tied to source evidence.",
    icon: GitCompareArrows,
    points: [
      "Side-by-side and unified views",
      "ADDED / REMOVED / MODIFIED / STRUCTURAL",
      "Evidence anchored to source blocks",
    ],
    preview: {
      label: "Comparison result",
      rows: [
        { name: "Payment terms updated", meta: "Modified · High · Block 12", tone: "warning" as const },
        { name: "Liability cap added", meta: "Added · Medium · Block 18", tone: "active" as const },
        { name: "Auto-renewal removed", meta: "Removed · Low · Block 24", tone: "muted" as const },
      ],
      footer: "3 changes · evidence anchored to source blocks",
    },
  },
  {
    id: "review",
    number: "03",
    title: "Review & Decide with AI Context",
    description:
      "Use assistive AI summaries and per-change insights to prioritize review, then record a human decision with notes and status.",
    icon: FileSearch,
    points: [
      "AI impact with severity & confidence",
      "Reviewed / Needs attention / Ignored",
      "Review notes and progress tracking",
    ],
    preview: {
      label: "Review outcome",
      rows: [
        { name: "Needs attention", meta: "Payment terms · note added", tone: "warning" as const },
        { name: "Reviewed", meta: "Liability cap · approved by owner", tone: "success" as const },
        { name: "AI summary ready", meta: "3 insights · 0.92 confidence", tone: "active" as const },
      ],
      footer: "2 reviewed · 1 needs attention · decision recorded",
    },
  },
] as const;

const toneStyles = {
  muted: "border-border bg-background text-muted-foreground",
  active: "border-primary bg-accent text-foreground",
  processing: "border-border bg-status-processing-bg text-foreground",
  warning: "border-border bg-diff-modified-bg text-foreground",
  success: "border-border bg-status-completed-bg text-foreground",
} as const;

export function WorkflowSection() {
  const [activeId, setActiveId] = React.useState<(typeof STEPS)[number]["id"]>(STEPS[0].id);
  const active = STEPS.find((step) => step.id === activeId) ?? STEPS[0];
  const ActiveIcon = active.icon;

  return (
    <div className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr] lg:items-start">
      <div className="relative space-y-3">
        <div
          aria-hidden="true"
          className="absolute bottom-10 left-[2.35rem] top-10 hidden w-px bg-gradient-to-b from-primary/40 via-border to-transparent sm:block"
        />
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
                "group relative z-10 flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5",
                isActive
                  ? "border-primary/30 bg-card shadow-sm"
                  : "border-border/80 bg-transparent hover:border-border hover:bg-card",
              )}
            >
              {isActive ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-y-4 left-0 w-0.5 rounded-full bg-primary"
                />
              ) : null}
              <div
                className={cn(
                  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
                  isActive
                    ? "border-primary/20 bg-accent text-primary"
                    : "border-border bg-muted text-muted-foreground group-hover:text-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold tracking-[0.16em]",
                      isActive ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {step.number}
                  </span>
                  <h3 className="text-base font-semibold tracking-tight text-foreground">{step.title}</h3>
                  {isActive ? (
                    <span className="ml-auto hidden rounded-full bg-accent px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-primary sm:inline">
                      Viewing
                    </span>
                  ) : null}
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
        className="relative overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm"
        aria-live="polite"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 landing-grid landing-grid-fade-top opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,_rgba(29,78,216,0.10),_transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(96,165,250,0.12),_transparent_70%)]"
        />

        <div key={active.id} className="landing-panel-in relative p-5 sm:p-6">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {STEPS.map((step) => (
              <span
                key={step.id}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors duration-300",
                  step.id === activeId ? "bg-primary" : "bg-border",
                )}
              />
            ))}
          </div>

          <div className="mt-5 flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {active.number} · {active.preview.label}
              </p>
              <p className="mt-2 text-lg font-semibold tracking-tight text-foreground">{active.title}</p>
            </div>
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-accent text-primary">
              <ActiveIcon className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {active.preview.rows.map((row) => (
              <div
                key={row.name}
                className={cn(
                  "group flex items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-transform duration-200 hover:translate-x-0.5",
                  toneStyles[row.tone],
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">{row.name}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">{row.meta}</p>
                </div>
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-current opacity-50 transition-opacity group-hover:opacity-90"
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {active.points.map((point) => (
              <div key={point} className="rounded-xl border border-border/80 bg-muted px-3 py-3">
                <p className="text-[11px] leading-5 text-muted-foreground">{point}</p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-3 font-mono text-[10px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-status-completed-fg" aria-hidden="true" />
            {active.preview.footer}
          </div>
        </div>
      </div>
    </div>
  );
}
