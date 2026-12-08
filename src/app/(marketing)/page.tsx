import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import * as React from "react";
import {
  ArrowRight,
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
    title: "Version every document",
    description:
      "Upload PDF, DOCX, TXT, and Markdown files into a workspace, keep versions organized, and track processing status before comparison.",
    icon: Layers3,
    eyebrow: "Documents",
    className: "md:col-span-2 xl:col-span-2",
  },
  {
    title: "Deterministic diff views",
    description:
      "Compare versions in side-by-side or unified views. See ADDED, REMOVED, MODIFIED, and STRUCTURAL changes backed by source evidence.",
    icon: GitCompareArrows,
    eyebrow: "Comparison",
    className: "md:col-span-1 xl:col-span-1",
  },
  {
    title: "Evidence you can trace",
    description:
      "Every change stays connected to its source location, so reviewers can inspect context instead of trusting a black box.",
    icon: FileDiff,
    eyebrow: "Auditability",
    className: "md:col-span-1 xl:col-span-1",
  },
  {
    title: "AI-assisted impact analysis",
    description:
      "Get summaries, per-change explanations, severity, and confidence signals. AI is clearly labeled as assistive, not a source of truth.",
    icon: Sparkles,
    eyebrow: "AI context",
    className: "md:col-span-2 xl:col-span-2",
  },
  {
    title: "Team review workflow",
    description:
      "Mark changes as Reviewed, Needs Attention, or Ignored, leave notes, and track review progress across the comparison.",
    icon: FileCheck2,
    eyebrow: "Review",
    className: "md:col-span-3 xl:col-span-3",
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

export default async function HomePage() {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.has(ACCESS_COOKIE_NAME);
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;

  return (
    <div className="overflow-x-clip">
      {/* Hero */}
      <section className="relative border-b border-border/70">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(29,78,216,0.14),transparent_72%)] dark:bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(96,165,250,0.16),transparent_72%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-1/2 bg-[linear-gradient(to_left,rgba(29,78,216,0.04),transparent)] dark:bg-[linear-gradient(to_left,rgba(96,165,250,0.06),transparent)] lg:block"
        />
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-6 sm:pb-18 sm:pt-14 lg:pb-20 lg:pt-16">
          <div className="grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12">
            <div className="max-w-2xl">
              <p className="landing-fade-up inline-flex w-fit items-center gap-2 rounded-full border border-border/80 bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-status-completed-fg" aria-hidden="true" />
                Document change intelligence for real review workflows
              </p>

              <h1 className="landing-fade-up landing-delay-1 mt-6 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
                Catch risky document changes
                <span className="text-primary"> before they slip through.</span>
              </h1>

              <p className="landing-fade-up landing-delay-2 mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                ChangeRadar compares document versions, shows deterministic evidence for every change, and adds
                AI-assisted impact analysis so teams can review faster without guessing.
              </p>

              <div className="landing-fade-up landing-delay-3 mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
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
                    <Button asChild variant="outline" size="lg">
                      <Link href="/login">Sign in</Link>
                    </Button>
                  </>
                )}
              </div>

              <div className="landing-fade-up landing-delay-4 mt-6 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-status-completed-fg" aria-hidden="true" />
                  <span className="font-medium text-foreground/85">Deterministic diff first</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="font-medium text-foreground/85">AI is assistive, not a source of truth</span>
                </span>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="text-muted-foreground/80">Built for</span>
                {["Contracts", "Policies", "SOPs", "Technical specs"].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-foreground/75"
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
                    className="font-medium text-primary underline decoration-primary/30 underline-offset-4 transition-colors hover:decoration-primary"
                  >
                    View on GitHub
                  </a>
                  .
                </p>
              ) : null}
            </div>

            <div className="landing-fade-in landing-delay-2 relative mx-auto w-full max-w-2xl lg:max-w-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-[conic-gradient(from_180deg_at_50%_50%,rgba(29,78,216,0.10),transparent_25%,rgba(29,78,216,0.06),transparent_55%,rgba(29,78,216,0.10))] blur-2xl dark:bg-[conic-gradient(from_180deg_at_50%_50%,rgba(96,165,250,0.14),transparent_25%,rgba(96,165,250,0.08),transparent_55%,rgba(96,165,250,0.14))]"
              />
              <ComparisonPreview />
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Illustrative preview. Real comparisons are generated from your document versions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why / Problem */}
      <section
        id={LANDING_SECTIONS.why.id}
        aria-labelledby="why-heading"
        className="scroll-mt-24 border-b border-border/70 bg-muted/20"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-primary">Why ChangeRadar</p>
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
              <div className="mt-6 rounded-2xl border border-border/80 bg-card p-5 shadow-sm">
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border/80 bg-background p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Manual review</p>
                <ul className="mt-4 space-y-3">
                  {[
                    "Side-by-side reading across long documents",
                    "Easy to miss small but risky edits",
                    "No consistent evidence trail for decisions",
                    "Hard to share review context with a team",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-6 text-muted-foreground">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-diff-removed-fg/60" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-primary/20 bg-card p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">With ChangeRadar</p>
                <ul className="mt-4 space-y-3">
                  {[
                    "Deterministic diff with change-by-change navigation",
                    "Evidence anchored to the source location",
                    "AI impact summaries with severity and confidence",
                    "Review statuses, notes, and progress in one place",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm leading-6 text-foreground/85">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-completed-fg" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section
        id={LANDING_SECTIONS.capabilities.id}
        aria-labelledby="capabilities-heading"
        className="scroll-mt-24 border-b border-border/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-primary">Core capabilities</p>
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
            <p className="max-w-sm text-sm leading-6 text-muted-foreground md:text-right">
              Built around real product behavior: workspaces, versioning, diff evidence, AI analysis, and review controls.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {capabilityCards.map((card) => {
              const Icon = card.icon;
              return (
                <article
                  key={card.title}
                  className={cn(
                    "group relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-[0_16px_40px_-24px_rgba(15,23,42,0.25)] dark:hover:shadow-[0_20px_50px_-28px_rgba(0,0,0,0.6)]",
                    card.className,
                  )}
                >
                  <div className="pointer-events-none absolute right-0 top-0 h-24 w-24 rounded-full bg-primary/[0.04] blur-2xl transition-opacity group-hover:opacity-100 dark:bg-primary/[0.08]" aria-hidden="true" />
                  <div className="relative">
                    <div className="flex items-center justify-between gap-4">
                      <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-muted/40 text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        {card.eyebrow}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">{card.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.description}</p>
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
        className="scroll-mt-24 border-b border-border/70 bg-muted/20"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">How it works</p>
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

      {/* Use cases / Trust */}
      <section
        id={LANDING_SECTIONS.useCases.id}
        aria-labelledby="use-cases-heading"
        className="scroll-mt-24 border-b border-border/70"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-10 xl:grid-cols-[1.1fr_0.9fr] xl:items-start">
            <div>
              <p className="text-sm font-semibold text-primary">Use cases</p>
              <h2
                id="use-cases-heading"
                data-section-heading
                tabIndex={-1}
                className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-foreground outline-none sm:text-4xl"
              >
                Made for documents where small changes carry real risk.
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                ChangeRadar helps teams review versioned documents with evidence, context, and a clear record of decisions.
              </p>

              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {useCases.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-border/80 bg-card p-5 transition-colors duration-200 hover:bg-muted/20"
                    >
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-border/80 bg-muted/20 p-6 sm:p-7">
              <p className="text-sm font-semibold text-primary">Trust & governance</p>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">
                Designed to support careful decisions.
              </h3>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                ChangeRadar keeps the review workflow grounded in deterministic results and workspace controls.
              </p>

              <div className="mt-6 space-y-4">
                {trustPrinciples.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="flex gap-4 rounded-xl border border-border/70 bg-background/70 p-4">
                      <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item.title}</p>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-xl border border-diff-modified-border/15 bg-diff-modified-bg/30 px-4 py-3">
                <p className="text-xs leading-5 text-muted-foreground">
                  <span className="font-semibold text-foreground">AI note:</span> AI insights are assistive analysis. Deterministic diff evidence remains the source of truth.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section aria-labelledby="final-cta-heading" className="px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-3xl border border-primary/15 bg-[linear-gradient(135deg,rgba(29,78,216,0.08),rgba(255,255,255,0.0)_38%,rgba(29,78,216,0.05))] p-7 shadow-sm dark:bg-[linear-gradient(135deg,rgba(96,165,250,0.16),rgba(17,26,43,0.0)_40%,rgba(96,165,250,0.08))] sm:p-10">
            <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-10 h-40 w-40 rounded-full bg-status-completed-fg/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-sm font-semibold text-primary">Try ChangeRadar</p>
                <h2
                  id="final-cta-heading"
                  className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
                >
                  See a real comparison workflow in minutes.
                </h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground">
                  Start with the demo when available, or create an account to upload your own document versions and review
                  changes with evidence.
                </p>
              </div>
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
                    <Button asChild variant="outline" size="lg">
                      <Link href="/register">Create account</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
