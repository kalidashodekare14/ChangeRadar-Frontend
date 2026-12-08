import Image from "next/image";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, FileDiff, GitCompareArrows, MessageSquareWarning, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { DemoButton } from "@/features/auth/components/DemoButton";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/routeProtection";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";

const highlights = [
  {
    title: "Upload and version documents",
    description: "Keep PDF, DOCX, TXT, and Markdown versions organized in one workspace with clear processing status.",
    icon: Upload,
  },
  {
    title: "See deterministic diffs",
    description: "Compare versions with side-by-side or unified views, evidence, and change navigation you can trust.",
    icon: GitCompareArrows,
  },
  {
    title: "Understand impact with AI",
    description: "Get AI summaries and per-change insights with severity and confidence, clearly labeled as assistive analysis.",
    icon: Sparkles,
  },
  {
    title: "Review with confidence",
    description: "Mark changes as reviewed, needs attention, or ignored, add notes, and track progress across the comparison.",
    icon: MessageSquareWarning,
  },
] as const;

const steps = [
  {
    title: "Add versions",
    description: "Upload two versions of the same document to a workspace.",
  },
  {
    title: "Compare changes",
    description: "ChangeRadar highlights what changed, where it changed, and the evidence behind it.",
  },
  {
    title: "Review and decide",
    description: "Use AI context and human review status to resolve changes before they become surprises.",
  },
] as const;

export default async function HomePage() {
  const cookieStore = await cookies();
  const isAuthenticated = cookieStore.has(ACCESS_COOKIE_NAME);
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL;

  return (
    <div className="space-y-16 sm:space-y-20">
      <section className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div className="space-y-6">
          <p className="inline-flex w-fit items-center rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            Document change intelligence for real review workflows
          </p>
          <div className="space-y-4">
            <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Catch risky document changes before they slip through.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              ChangeRadar compares document versions, shows deterministic evidence for every change, and adds AI-assisted
              impact analysis so teams can review faster without guessing.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {isAuthenticated ? (
              <Button asChild size="lg">
                <Link href="/workspaces">
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <>
                <DemoButton className="sm:w-auto" />
                <Button asChild size="lg">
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

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-status-completed" aria-hidden="true" />
              Deterministic diff first
            </span>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-status-processing" aria-hidden="true" />
              AI is assistive, not a source of truth
            </span>
          </div>

          {githubUrl ? (
            <p className="text-sm text-muted-foreground">
              Want to inspect the project?{" "}
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="font-medium text-primary underline underline-offset-4"
              >
                View on GitHub
              </a>
              .
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-border bg-card p-2 shadow-sm">
          <div className="mb-2 flex items-center justify-between gap-3 px-2 pt-1">
            <p className="text-sm font-medium text-foreground">Comparison viewer preview</p>
            <p className="text-xs text-muted-foreground">Illustrative sanitized demo</p>
          </div>
          <Image
            src="/marketing/comparison-viewer.svg"
            alt="ChangeRadar comparison viewer showing a change list, side-by-side diff, AI summary, and review controls."
            width={1600}
            height={960}
            priority
            className="h-auto w-full rounded-lg border border-border bg-muted"
          />
        </div>
      </section>

      <section aria-labelledby="problem-heading" className="grid gap-6 rounded-xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-3">
          <p className="text-sm font-medium text-primary">The problem</p>
          <h2 id="problem-heading" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Manual document comparison misses what matters.
          </h2>
        </div>
        <div className="space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
          <p>
            Contracts, policies, and operational documents change in small but high-impact ways. Reading two versions side by
            side is slow, easy to miss, and hard to audit.
          </p>
          <p>
            ChangeRadar turns version noise into a reviewable workflow: deterministic changes first, evidence always visible,
            and AI insights to help prioritize review. The final decision stays with your team.
          </p>
        </div>
      </section>

      <section aria-labelledby="features-heading" className="space-y-6">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium text-primary">MVP capabilities</p>
          <h2 id="features-heading" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Built for practical change review
          </h2>
          <p className="text-sm leading-7 text-muted-foreground sm:text-base">
            The MVP focuses on the core workflow: upload versions, compare them, understand impact, and record review decisions.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="h-full">
                <CardHeader className="space-y-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-6">{item.description}</CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="how-heading" className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-xl border border-border bg-muted/40 p-6 sm:p-8">
          <p className="text-sm font-medium text-primary">How it works</p>
          <h2 id="how-heading" className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            From two versions to a reviewed decision
          </h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
            ChangeRadar is designed for fast understanding: open a comparison, inspect the evidence, use AI context when helpful,
            and mark the outcome.
          </p>
          <div className="mt-6 rounded-lg border border-border bg-background p-4">
            <div className="flex items-start gap-3">
              <FileDiff className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-foreground">Evidence stays attached to changes</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  Every review action is tied to backend comparison results, not manual copy-paste or guesswork.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          {steps.map((step, index) => (
            <div key={step.title} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start gap-4">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {index + 1}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="cta-heading" className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <p className="text-sm font-medium text-primary">Try ChangeRadar</p>
            <h2 id="cta-heading" className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              See a real comparison workflow in minutes.
            </h2>
            <p className="text-sm leading-7 text-muted-foreground sm:text-base">
              Start with the demo when available, or create an account to upload your own document versions.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            {isAuthenticated ? (
              <Button asChild size="lg">
                <Link href="/workspaces">
                  Go to Dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <>
                <DemoButton className="sm:w-auto" />
                <Button asChild variant="outline" size="lg">
                  <Link href="/register">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
