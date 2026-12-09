import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import * as React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileDiff,
  FileText,
  GitCompareArrows,
  History,
  Layers3,
  Scale,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { DemoButton } from "@/features/auth/components/DemoButton";
import { ComparisonPreview } from "@/features/landing/components/ComparisonPreview";
import { WorkflowSection } from "@/features/landing/components/WorkflowSection";
import { LANDING_SECTIONS } from "@/features/landing/content";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/routeProtection";
import { cn } from "@/lib/utils";
import { Button } from "@/ui/button";

export const metadata: Metadata = {
  title: "ChangeRadar | Document change intelligence for careful review",
  description:
    "Compare document versions with deterministic diffs, evidence-anchored changes, AI-assisted impact analysis, and auditable review workflows.",
};

const capabilityCards = [
  {
    index: "01",
    title: "Version every document",
    description:
      "Upload PDF, DOCX, TXT, and Markdown files into a workspace, keep versions organized, and track processing status before comparison.",
    icon: Layers3,
    eyebrow: "Documents",
    signal: "workspace.documents.version",
    chips: ["PDF", "DOCX", "TXT", "MD"],
    className: "md:col-span-2 lg:col-span-2",
  },
  {
    index: "02",
    title: "Deterministic diff views",
    description:
      "Compare versions in side-by-side or unified views. See ADDED, REMOVED, MODIFIED, and STRUCTURAL changes backed by source evidence.",
    icon: GitCompareArrows,
    eyebrow: "Comparison",
    signal: "diff.engine.deterministic",
    chips: ["Split view", "Unified view"],
    className: "md:col-span-1 lg:col-span-1",
  },
  {
    index: "03",
    title: "Evidence you can trace",
    description:
      "Every change stays connected to its source location, so reviewers can inspect context instead of trusting a black box.",
    icon: FileDiff,
    eyebrow: "Auditability",
    signal: "evidence.source.block",
    chips: ["Block refs", "Line ranges"],
    className: "md:col-span-1 lg:col-span-1",
  },
  {
    index: "04",
    title: "AI-assisted impact analysis",
    description:
      "Get summaries, per-change explanations, severity, and confidence signals. AI is clearly labeled as assistive, not a source of truth.",
    icon: Sparkles,
    eyebrow: "AI context",
    signal: "ai.assistive.impact",
    chips: ["Severity", "Confidence"],
    className: "md:col-span-2 lg:col-span-2",
  },
  {
    index: "05",
    title: "Team review workflow",
    description:
      "Mark changes as Reviewed, Needs Attention, or Ignored, leave notes, and track review progress across the comparison.",
    icon: FileCheck2,
    eyebrow: "Review",
    signal: "review.status.human_decision",
    chips: ["Reviewed", "Needs attention", "Ignored", "Notes"],
    className: "md:col-span-2 lg:col-span-3",
  },
] as const;

const useCases = [
  {
    title: "Contracts & agreements",
    description: "Catch payment, liability, renewal, and term changes before they are signed or renewed.",
    icon: Scale,
  },
  {
    title: "Policies & compliance",
    description: "Review policy updates with clear evidence and a record of what was reviewed and why.",
    icon: ScrollText,
  },
  {
    title: "SOPs & procedures",
    description: "Spot operational changes that affect teams, handoffs, and day-to-day execution.",
    icon: Building2,
  },
  {
    title: "Technical specs",
    description: "Compare requirement revisions and understand impact before changes reach delivery.",
    icon: FileText,
  },
] as const;

const trustPrinciples = [
  {
    title: "Deterministic before AI",
    description: "The diff engine establishes what changed first. AI adds context on top of evidence.",
    icon: ShieldCheck,
  },
  {
    title: "Workspace isolation & roles",
    description: "Work stays inside workspaces with role-based permissions and invitation-based access.",
    icon: Users,
  },
  {
    title: "Auditable decisions",
    description: "Review statuses, notes, and change evidence create a trail teams can follow.",
    icon: History,
  },
] as const;

const manualReviewPoints = [
  "Side-by-side reading across long documents",
  "Easy to miss small but risky edits",
  "No consistent evidence trail for decisions",
  "Hard to share review context with a team",
] as const;

const changeRadarPoints = [
  "Deterministic diff with change-by-change navigation",
  "Evidence anchored to the source location",
  "AI impact summaries with severity and confidence",
  "Review statuses, notes, and progress in one place",
] as const;

export default async function HomePage() {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.has(ACCESS_COOKIE_NAME);
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;

  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border/70">
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade pointer-events-none absolute inset-0 -z-10 opacity-70"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_-12%,rgba(29,78,216,0.16),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_55%_at_50%_-12%,rgba(96,165,250,0.18),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-1/2 bg-[linear-gradient(to_left,rgba(29,78,216,0.05),transparent)] dark:bg-[linear-gradient(to_left,rgba(96,165,250,0.07),transparent)] lg:block"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 -z-10 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-border/50 to-transparent lg:block"
        />

        <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-16">
          <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-10">
            <div className="max-w-2xl">
              <div className="landing-fade-up flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm">
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="landing-pulse absolute inline-flex h-full w-full rounded-full bg-status-completed-fg opacity-60" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-status-completed-fg" />
                  </span>
                  Review infrastructure for versioned documents
                </span>
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80 sm:inline">
                  [ deterministic first ]
                </span>
              </div>

              <h1 className="landing-fade-up landing-delay-1 mt-6 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-[3.45rem]">
                Catch risky document changes{" "}
                <span className="text-primary">before they slip through.</span>
              </h1>

              <p className="landing-fade-up landing-delay-2 mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                ChangeRadar compares document versions, shows deterministic evidence for every change, and adds
                AI-assisted impact analysis so teams can review faster without guessing.
              </p>

              <div className="landing-fade-up landing-delay-3 mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {isAuthenticated ? (
                  <Button asChild size="lg" className="shadow-sm">
                    <Link href="/workspaces">
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg" className="shadow-sm">
                      <Link href="/register">
                        Create account
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                    <DemoButton className="shadow-sm sm:w-auto" />
                    <Button asChild variant="ghost" size="lg">
                      <Link href="/login">Sign in</Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="landing-fade-up landing-delay-4 mt-8 grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-sm backdrop-blur-sm">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-status-completed-fg/20 bg-status-completed-bg text-status-completed-fg">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Deterministic diff first</p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                      Every change is traceable to its source.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-card p-3.5 shadow-sm backdrop-blur-sm">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/15 bg-accent text-primary">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">AI is assistive, not a source of truth</p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                      Human review stays in control.
                    </p>
                  </div>
                </div>
              </div>

              <div className="landing-fade-up landing-delay-4 mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border/70 pt-5 text-xs text-muted-foreground">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground/80">
                  Built for
                </span>
                {["Contracts", "Policies", "SOPs", "Technical specs"].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-border/70 bg-muted px-2.5 py-1 text-foreground/75"
                  >
                    {item}
                  </span>
                ))}
              </div>

              {githubUrl ? (
                <p className="mt-6 text-sm text-muted-foreground">
                  Want to inspect the project?{" "}
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
                  >
                    View on GitHub
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </p>
              ) : null}
            </div>

            <div className="landing-fade-in landing-delay-2 relative mx-auto w-full max-w-2xl lg:max-w-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 -z-10 rounded-[2.25rem] bg-[radial-gradient(ellipse_at_center,rgba(29,78,216,0.16),transparent_70%)] blur-2xl dark:bg-[radial-gradient(ellipse_at_center,rgba(96,165,250,0.18),transparent_70%)]"
              />
              <div
                aria-hidden="true"
                className="landing-dots landing-dots-fade pointer-events-none absolute -right-8 -top-8 -z-10 h-40 w-40 opacity-70"
              />

              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-px rounded-[1.35rem] bg-gradient-to-br from-primary/35 via-border/50 to-transparent"
                />
                <div className="relative rounded-2xl border border-border/70 bg-background p-1.5 backdrop-blur-sm">
                  <ComparisonPreview />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 px-1 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <span className="landing-pulse h-1.5 w-1.5 rounded-full bg-status-completed-fg" aria-hidden="true" />
                  Live preview · illustrative data
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em]">v2 → v3</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why / Problem vs solution */}
      <section
        id={LANDING_SECTIONS.why.id}
        aria-labelledby="why-heading"
        className="relative isolate scroll-mt-24 overflow-hidden border-b border-border/70 bg-muted"
      >
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade pointer-events-none absolute inset-0 -z-10 opacity-60"
        />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="landing-reveal grid gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:items-start lg:gap-12">
            <div className="max-w-xl">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                {"// Why it matters"}
              </p>
              <h2
                id="why-heading"
                data-section-heading
                tabIndex={-1}
                className="mt-3 text-3xl font-semibold tracking-tight text-foreground outline-none sm:text-4xl"
              >
                Manual comparison is slow. Missed changes are expensive.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                Contracts, policies, and operational documents often change in small but high-impact ways. Reading two
                versions side by side is hard to audit and easy to get wrong.
              </p>
              <div className="mt-7 rounded-2xl border border-border/80 bg-card p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Built for evidence, not guesswork</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                      ChangeRadar shows deterministic changes first, keeps evidence visible, and uses AI only to help
                      prioritize review. The final decision stays with your team.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-0 hidden h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-border to-transparent sm:block"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="group relative overflow-hidden rounded-2xl border border-border/80 bg-background p-5 transition-colors duration-200 hover:border-diff-removed-border/30">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-diff-removed-fg/60 via-diff-removed-fg/20 to-transparent"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      Manual review
                    </p>
                    <span className="rounded-full bg-diff-removed-bg px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-diff-removed-fg">
                      High friction
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3">
                    {manualReviewPoints.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-diff-removed-fg opacity-70" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3 font-mono text-[10px] text-muted-foreground">
                    <span>Missed-change risk</span>
                    <span className="text-diff-removed-fg">Elevated</span>
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-card p-5 shadow-[0_18px_45px_-30px_rgba(15,23,42,0.35)] dark:shadow-[0_22px_55px_-32px_rgba(0,0,0,0.75)]">
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary/70 via-primary/25 to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary opacity-10 blur-2xl"
                  />
                  <div className="relative">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                        With ChangeRadar
                      </p>
                      <span className="rounded-full bg-status-completed-bg px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-status-completed-fg">
                        Evidence-first
                      </span>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {changeRadarPoints.map((item) => (
                        <li key={item} className="flex items-start gap-3 text-sm leading-6 text-foreground/85">
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-status-completed-fg"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/70 pt-3">
                      {["ADDED", "REMOVED", "MODIFIED", "STRUCTURAL"].map((item) => (
                        <span
                          key={item}
                          className={cn(
                            "rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold",
                            item === "ADDED"
                              ? "bg-diff-added-bg text-diff-added-fg"
                              : item === "REMOVED"
                                ? "bg-diff-removed-bg text-diff-removed-fg"
                                : item === "MODIFIED"
                                  ? "bg-diff-modified-bg text-diff-modified-fg"
                                  : "bg-diff-structural-bg text-diff-structural-fg",
                          )}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3 rounded-xl border border-border/70 bg-background px-4 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Outcome</span>
                <span className="h-px flex-1 bg-border/70" aria-hidden="true" />
                <span className="text-right text-xs font-medium text-foreground">
                  Same documents. Clear evidence. Faster decisions.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section
        id={LANDING_SECTIONS.capabilities.id}
        aria-labelledby="capabilities-heading"
        className="relative isolate scroll-mt-24 overflow-hidden border-b border-border/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="landing-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                {"// Core capabilities"}
              </p>
              <h2
                id="capabilities-heading"
                data-section-heading
                tabIndex={-1}
                className="mt-3 text-3xl font-semibold tracking-tight text-foreground outline-none sm:text-4xl"
              >
                Everything needed for a practical change review.
              </h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                The MVP is focused on the workflow that matters: version documents, compare them deterministically,
                understand impact, and record a clear review decision.
              </p>
            </div>
            <div className="max-w-sm border-l border-border/70 pl-4 md:border-l-0 md:border-r md:pl-0 md:pr-4 md:text-right">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Product behavior
              </p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Workspaces, versioning, diff evidence, AI analysis, and review controls.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {capabilityCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className={cn(
                    "landing-reveal group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-primary/25 hover:shadow-[0_22px_50px_-30px_rgba(15,23,42,0.35)] dark:hover:shadow-[0_24px_60px_-32px_rgba(0,0,0,0.75)]",
                    card.className,
                  )}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary opacity-[0.06] blur-2xl transition-opacity duration-300 group-hover:opacity-[0.12]"
                  />
                  <div className="relative flex items-start justify-between gap-4">
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted text-primary transition-colors duration-200 group-hover:border-primary/25 group-hover:bg-accent">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground/70">
                      {card.index}
                    </span>
                  </div>
                  <div className="relative mt-5 flex-1">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {card.eyebrow}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.description}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {card.chips.map((chip) => (
                        <span
                          key={chip}
                          className="rounded border border-border/70 bg-muted px-1.5 py-0.5 font-mono text-[9px] text-muted-foreground"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="relative mt-6 flex items-center gap-2 border-t border-border/60 pt-3 font-mono text-[10px] text-muted-foreground/80">
                    <span className="h-1 w-1 rounded-full bg-primary/60" aria-hidden="true" />
                    <span className="truncate">{card.signal}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow */}
      <section
        id={LANDING_SECTIONS.workflow.id}
        aria-labelledby="workflow-heading"
        className="relative isolate scroll-mt-24 overflow-hidden border-b border-border/70 bg-muted"
      >
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade pointer-events-none absolute inset-0 -z-10 opacity-50"
        />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="landing-reveal max-w-2xl">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
              {"// How it works"}
            </p>
            <h2
              id="workflow-heading"
              data-section-heading
              tabIndex={-1}
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground outline-none sm:text-4xl"
            >
              From two versions to a reviewed decision.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              A clear workflow for teams who need to understand what changed, why it matters, and what to do next.
            </p>
          </div>
          <div className="mt-10">
            <WorkflowSection />
          </div>
        </div>
      </section>

      {/* Use cases / Core principles */}
      <section
        id={LANDING_SECTIONS.useCases.id}
        aria-labelledby="use-cases-heading"
        className="relative isolate scroll-mt-24 overflow-hidden border-b border-border/70"
      >
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade pointer-events-none absolute inset-0 -z-10 opacity-40"
        />
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="landing-reveal grid gap-10 xl:grid-cols-[1.08fr_0.92fr] xl:items-start">
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                {"// Use cases"}
              </p>
              <h2
                id="use-cases-heading"
                data-section-heading
                tabIndex={-1}
                className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-foreground outline-none sm:text-4xl"
              >
                Made for documents where small changes carry real risk.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                ChangeRadar helps teams review versioned documents with evidence, context, and a clear record of
                decisions.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {useCases.map((item, index) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="group relative overflow-hidden rounded-xl border border-border/80 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:bg-accent hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary transition-transform duration-200 group-hover:scale-105">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground/60">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className="mt-4 flex items-center gap-1.5 text-base font-semibold text-foreground">
                        {item.title}
                        <ArrowUpRight
                          className="h-3.5 w-3.5 opacity-0 transition-opacity duration-200 group-hover:opacity-60"
                          aria-hidden="true"
                        />
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0b1424] p-6 text-slate-200 shadow-[0_30px_70px_-40px_rgba(2,6,23,0.8)] sm:p-7">
              <div
                aria-hidden="true"
                className="landing-grid pointer-events-none absolute inset-0 opacity-[0.16]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl"
              />
              <div className="relative">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-sky-300/80">
                  {"// Core principles"}
                </p>
                <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white">
                  Designed to support careful decisions.
                </h3>
                <p className="mt-3 text-sm leading-6 text-slate-400">
                  ChangeRadar keeps the review workflow grounded in deterministic results and workspace controls.
                </p>

                <div className="mt-6 space-y-3">
                  {trustPrinciples.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-colors duration-200 hover:border-sky-300/20 hover:bg-white/[0.06]"
                      >
                        <div className="flex flex-col items-center gap-2">
                          <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-sky-300">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <span className="font-mono text-[9px] text-slate-500">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-slate-400">{item.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-4 py-3">
                  <p className="text-xs leading-5 text-amber-100/70">
                    <span className="font-semibold text-amber-200">AI note:</span> AI insights are assistive analysis.
                    Deterministic diff evidence remains the source of truth.
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {["Deterministic first", "Workspace roles", "Evidence linked", "Human decisions"].map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.1em] text-slate-400"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section
        aria-labelledby="final-cta-heading"
        className="relative isolate overflow-hidden px-4 py-16 sm:px-6 sm:py-20"
      >
        <div
          aria-hidden="true"
          className="landing-grid landing-grid-fade pointer-events-none absolute inset-0 -z-10 opacity-40"
        />
        <div className="mx-auto max-w-6xl">
          <div className="landing-reveal relative overflow-hidden rounded-3xl border border-primary/20 bg-[linear-gradient(135deg,rgba(29,78,216,0.10),rgba(255,255,255,0.01)_40%,rgba(29,78,216,0.06))] p-7 shadow-sm dark:bg-[linear-gradient(135deg,rgba(96,165,250,0.16),rgba(17,26,43,0.02)_40%,rgba(96,165,250,0.08))] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary opacity-10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full bg-status-completed-fg opacity-10 blur-3xl"
            />
            <span aria-hidden="true" className="absolute left-4 top-4 h-5 w-5 border-l border-t border-primary/30" />
            <span
              aria-hidden="true"
              className="absolute right-4 top-4 h-5 w-5 border-r border-t border-primary/30"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-4 left-4 h-5 w-5 border-b border-l border-primary/30"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-4 right-4 h-5 w-5 border-b border-r border-primary/30"
            />

            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                  {"// Start a review"}
                </p>
                <h2
                  id="final-cta-heading"
                  className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                >
                  See a real comparison workflow in minutes.
                </h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground">
                  Start with the demo when available, or create an account to upload your own document versions and
                  review changes with evidence.
                </p>
                <div className="mt-5 flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                  {["Deterministic diff engine", "Evidence-linked changes", "Human review decisions"].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-2.5 py-1"
                    >
                      <span className="h-1 w-1 rounded-full bg-primary/70" aria-hidden="true" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3 sm:items-end">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {isAuthenticated ? (
                    <Button asChild size="lg" className="shadow-sm">
                      <Link href="/workspaces">
                        Go to Dashboard
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : (
                    <>
                      <DemoButton className="shadow-sm sm:w-auto" />
                      <Button asChild size="lg" className="shadow-sm">
                        <Link href="/register">
                          Create account
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </Button>
                    </>
                  )}
                </div>
                {!isAuthenticated ? (
                  <p className="text-xs text-muted-foreground sm:text-right">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      Sign in
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
