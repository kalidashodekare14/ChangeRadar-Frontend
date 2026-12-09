"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { StatusBadge } from "@/shared/StatusBadge";
import { SeverityBadge } from "@/shared/SeverityBadge";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { isApiError, getProcessingErrorMessage } from "@/lib/api/errors";
import { usePolling } from "@/hooks/usePolling";
import { useCreateAiAnalysisMutation, useGetAiAnalysesQuery } from "../api";
import { isTerminalAiAnalysisStatus, type AiAnalysisDto } from "../types";

function formatDate(value: string | null | undefined): string {
  if (!value) return "â€”";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function analysisLabel(a: AiAnalysisDto): string {
  return `${formatDate(a.createdAt)} Â· ${a.status}`;
}

export function AiAnalysisPanel({
  workspaceId,
  runId,
  workspaceAiEnabled,
  canRunAi,
  canManageSettings,
  selectedAnalysisId,
  onSelectedAnalysisIdChange,
  onJumpToChange,
}: {
  workspaceId: string;
  runId: string;
  workspaceAiEnabled: boolean;
  canRunAi: boolean;
  canManageSettings: boolean;
  selectedAnalysisId: string | null;
  onSelectedAnalysisIdChange: (id: string | null) => void;
  onJumpToChange: (changeId: string) => void;
}) {
  const { data: analyses = [], isLoading, isError, error, refetch } = useGetAiAnalysesQuery(
    { workspaceId, runId },
    { skip: !workspaceId || !runId },
  );
  const [createAiAnalysis, createState] = useCreateAiAnalysisMutation();
  const [actionError, setActionError] = React.useState<string | null>(null);

  const sorted = React.useMemo(
    () => [...analyses].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [analyses],
  );

  React.useEffect(() => {
    if (sorted.length === 0) {
      if (selectedAnalysisId !== null) onSelectedAnalysisIdChange(null);
      return;
    }
    if (!selectedAnalysisId || !sorted.some((a) => a.id === selectedAnalysisId)) {
      onSelectedAnalysisIdChange(sorted[0].id);
    }
  }, [sorted, selectedAnalysisId, onSelectedAnalysisIdChange]);

  const selected = sorted.find((a) => a.id === selectedAnalysisId) ?? sorted[0] ?? null;

  usePolling({
    refetch,
    enabled: !!selected && !isTerminalAiAnalysisStatus(selected.status),
    status: selected?.status,
    terminalStatuses: ["COMPLETED", "FAILED", "CANCELLED"],
    terminalAnnouncement: (s) => `AI analysis ${s.toLowerCase()}.`,
  });

  const handleRun = async () => {
    setActionError(null);
    try {
      const created = await createAiAnalysis({ workspaceId, runId }).unwrap();
      onSelectedAnalysisIdChange(created.id);
    } catch (e) {
      if (isApiError(e) && e.errorCode === "AI_LIMIT_REACHED") {
        setActionError("AI analysis limit reached for this workspace. Try again later or review existing analysis.");
        return;
      }
      if (isApiError(e) && e.errorCode === "AI_DISABLED") {
        setActionError("AI analysis is disabled for this workspace.");
        return;
      }
      setActionError(getApiErrorMessage(e, "Could not start AI analysis."));
    }
  };

  const latestIsActive = !!selected && !isTerminalAiAnalysisStatus(selected.status);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            AI analysis
          </CardTitle>
          <CardDescription>
            AI analysis is assistive and not guaranteed fact. Verified evidence remains in the diff and evidence panels.
          </CardDescription>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {sorted.length > 1 ? (
            <label className="min-w-0 text-sm">
              <span className="sr-only">Analysis history</span>
              <select
                className="h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                value={selected?.id ?? ""}
                onChange={(e) => onSelectedAnalysisIdChange(e.target.value || null)}
                aria-label="Analysis history"
              >
                {sorted.map((a) => (
                  <option key={a.id} value={a.id}>
                    {analysisLabel(a)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {canRunAi ? (
            <Button size="sm" className="shrink-0" onClick={() => void handleRun()} disabled={createState.isLoading || latestIsActive || !workspaceAiEnabled}>
              {createState.isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {sorted.length > 0 ? "Run again" : "Run analysis"}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!workspaceAiEnabled ? (
          <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
            <p className="font-medium text-foreground">AI analysis is disabled for this workspace.</p>
            <p className="mt-1 text-muted-foreground">Comparisons and evidence are still available. Enable AI in workspace settings if you want AI summaries and insights.</p>
            {canManageSettings ? (
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link href={`/w/${workspaceId}/settings`}>Open workspace settings</Link>
              </Button>
            ) : null}
          </div>
        ) : null}

        {actionError ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-foreground" role="alert">
            {actionError}
          </div>
        ) : null}

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading AI analysisâ€¦</p>
        ) : isError ? (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{getApiErrorMessage(error, "Could not load AI analyses.")}</p>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="rounded-md border border-border bg-muted/20 p-3 text-sm text-muted-foreground">
            {workspaceAiEnabled ? "No AI analysis has been run for this comparison yet." : "AI is disabled, so no new analysis can be run."}
          </div>
        ) : selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <StatusBadge status={selected.status} />
              <span className="text-muted-foreground">Requested {formatDate(selected.createdAt)}</span>
              {selected.provider ? <span className="text-muted-foreground">Provider: {selected.provider}</span> : null}
              {selected.model ? <span className="text-muted-foreground">Model: {selected.model}</span> : null}
            </div>

            {selected.status === "QUEUED" || selected.status === "PROCESSING" ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                AI analysis is {selected.status.toLowerCase()}. This panel will update automatically.
              </div>
            ) : null}

            {selected.status === "FAILED" ? (
              <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 text-destructive" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-foreground">AI analysis failed.</p>
                    <p className="text-muted-foreground">{selected.errorCode ? getProcessingErrorMessage(selected.errorCode, "AI analysis could not be completed. Please try again.") : "You can retry by running analysis again."}</p>
                  </div>
                </div>
              </div>
            ) : null}

            {selected.status === "CANCELLED" ? <p className="text-sm text-muted-foreground">This AI analysis was cancelled.</p> : null}

            {selected.status === "COMPLETED" ? (
              <>
                <div className="rounded-md border border-border bg-background p-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Coverage</p>
                  <p className="mt-1 text-sm text-foreground">
                    Analyzed {selected.analyzedChangeCount ?? 0} of {selected.totalChangeCount} changes.
                  </p>
                </div>

                {selected.summary ? (
                  <div className="rounded-md border border-border bg-muted/20 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">AI summary (potential impact)</p>
                    <p className="mt-1 font-medium text-foreground">{selected.summary.title}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{selected.summary.content}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No AI summary was returned.</p>
                )}

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">Change insights</p>
                    <p className="text-xs text-muted-foreground">Potential impact / AI analysis</p>
                  </div>
                  {selected.insights.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No per-change insights were returned.</p>
                  ) : (
                    <ul className="space-y-2">
                      {selected.insights.map((ins) => (
                        <li key={ins.id} className="rounded-md border border-border bg-background p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{ins.type.replaceAll("_", " ")}</span>
                            {ins.severity ? <SeverityBadge severity={ins.severity} /> : null}
                            {ins.isUncertain ? <span className="rounded-md bg-status-queued-bg px-2 py-0.5 text-xs font-medium text-status-queued-fg">Uncertain</span> : null}
                            {typeof ins.confidenceScore === "number" ? <span className="text-xs text-muted-foreground">Confidence: {Math.round(ins.confidenceScore * 100)}%</span> : null}
                          </div>
                          {ins.title ? <p className="mt-2 text-sm font-medium text-foreground">{ins.title}</p> : null}
                          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{ins.content}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span>Verified evidence stays in the diff/change details.</span>
                            {ins.changeId ? (
                              <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => onJumpToChange(ins.changeId!)}>
                                Jump to change
                              </button>
                            ) : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

