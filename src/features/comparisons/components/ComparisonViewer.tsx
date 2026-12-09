"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowLeft, Keyboard, PanelRight, PanelRightClose, PanelRightOpen } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/shared/PageHeader";
import { EmptyState } from "@/shared/EmptyState";
import { ErrorState } from "@/shared/ErrorState";
import { LoadingSkeleton } from "@/shared/LoadingSkeleton";
import { StatusBadge } from "@/shared/StatusBadge";
import { CategoryBadge } from "@/shared/CategoryBadge";
import { SeverityBadge } from "@/shared/SeverityBadge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api/formErrors";
import { getProcessingErrorMessage } from "@/lib/api/errors";
import { usePolling } from "@/hooks/usePolling";
import { useWorkspaceRole } from "@/features/workspaces/hooks/useWorkspaceRole";
import { WORKSPACE_PERMISSIONS } from "@/features/workspaces/types";
import { useAppDispatch } from "@/store/hooks";
import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import {
  useGetAiAnalysesQuery,
  useGetComparisonQuery,
  useLazyGetComparisonChangeQuery,
  useLazyGetComparisonChangesQuery,
  useUpdateChangeReviewMutation,
} from "../api";
import {
  CHANGE_PAGE_SIZE,
  getCategoryMarker,
  isTerminalComparisonStatus,
  type ComparisonChangeDto,
  type ComparisonViewMode,
  type ReviewStatus,
} from "../types";
import { makeChangesCacheKey } from "../lib/paging";
import { buildSideSegments, focusSideSegments } from "../lib/inlineDiff";
import { useSparseChanges } from "../lib/useSparseChanges";
import { AiAnalysisPanel } from "./AiAnalysisPanel";

const CATEGORIES = ["ADDED", "REMOVED", "MODIFIED", "STRUCTURAL"] as const;
const SEVERITIES = ["HIGH", "MEDIUM", "LOW"] as const;
const REVIEW_STATUSES = ["UNREVIEWED", "REVIEWED", "NEEDS_ATTENTION", "IGNORED"] as const;

function formatDate(value: string | null | undefined): string {
  if (!value) return "â€”";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

function safeText(value: string | null | undefined): string {
  return value && value.trim() ? value : "â€”";
}

function InlineDiffText({ change }: { change: ComparisonChangeDto }) {
  const ops = change.metadata?.inlineDiff;
  if (!ops || ops.length === 0) {
    // fallback to old/new plain text
    const text = change.newText ?? change.oldText ?? "";
    return <span className="whitespace-pre-wrap break-words text-[13px] leading-6">{text || "â€”"}</span>;
  }
  return (
    <span className="whitespace-pre-wrap break-words text-[13px] leading-6">
      {ops.map((op, i) => {
        const kind = (op.op || "").toLowerCase();
        if (kind === "insert" || kind === "add" || kind === "added") {
          return (
            <span key={i} className="rounded-sm bg-diff-added-bg px-0.5 text-diff-added-fg">
              {op.text}
            </span>
          );
        }
        if (kind === "delete" || kind === "remove" || kind === "removed") {
          return (
            <span key={i} className="rounded-sm bg-diff-removed-bg px-0.5 text-diff-removed-fg line-through">
              {op.text}
            </span>
          );
        }
        return <span key={i}>{op.text}</span>;
      })}
    </span>
  );
}

function DiffSideText({
  change,
  side,
  focus,
}: {
  change: ComparisonChangeDto;
  side: "old" | "new";
  focus: boolean;
}) {
  if (side === "old" && change.category === "ADDED") {
    return <span className="text-[13px] leading-6 text-muted-foreground italic">No previous value</span>;
  }
  if (side === "new" && change.category === "REMOVED") {
    return <span className="text-[13px] leading-6 text-muted-foreground italic">Removed</span>;
  }

  const segments = buildSideSegments(change, side);
  const visible = focus ? focusSideSegments(segments) : segments;

  if (visible.length === 0) {
    return (
      <span className="text-[13px] leading-6 text-muted-foreground italic">
        {focus ? "No changed text on this side" : "â€”"}
      </span>
    );
  }

  return (
    <span className="whitespace-pre-wrap break-words text-[13px] leading-6">
      {visible.map((segment, i) => {
        if (segment.kind === "added") {
          return (
            <span key={i} className="rounded-sm bg-diff-added-bg px-0.5 text-diff-added-fg">
              {segment.text}
            </span>
          );
        }
        if (segment.kind === "removed") {
          return (
            <span
              key={i}
              className="rounded-sm bg-diff-removed-bg px-0.5 text-diff-removed-fg line-through decoration-diff-removed-fg/70"
            >
              {segment.text}
            </span>
          );
        }
        if (segment.kind === "context") {
          return (
            <span key={i} className="px-0.5 text-muted-foreground">
              {segment.text}
            </span>
          );
        }
        return <span key={i}>{segment.text}</span>;
      })}
    </span>
  );
}

function ChangeRowSummary({ change }: { change: ComparisonChangeDto }) {
  const text = (change.newText ?? change.oldText ?? "").trim();
  return <p className="truncate text-xs text-muted-foreground">{text || "No text preview"}</p>;
}

export function ComparisonViewer({
  workspaceId,
  comparisonId,
}: {
  workspaceId: string;
  comparisonId: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const category = searchParams.get("category") ?? "";
  const severity = searchParams.get("severity") ?? "";
  const reviewStatus = searchParams.get("reviewStatus") ?? "";
  const viewParam = searchParams.get("view");
  const view = (viewParam === "split" ? "split" : "unified") as ComparisonViewMode;
  const selectedChangeId = searchParams.get("change") ?? "";

  const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
  const [mobileTab, setMobileTab] = React.useState("diff");
  const [selectionNotice, setSelectionNotice] = React.useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = React.useState<number | null>(null);
  const [reviewNoteDraft, setReviewNoteDraft] = React.useState("");
  const [reviewNoteDirty, setReviewNoteDirty] = React.useState(false);
  const [selectedAnalysisId, setSelectedAnalysisId] = React.useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = React.useState(false);
  const [detailsSheetOpen, setDetailsSheetOpen] = React.useState(false);
  const [focusDiff, setFocusDiff] = React.useState(false);

  const listParentRef = React.useRef<HTMLDivElement | null>(null);
  const diffParentRef = React.useRef<HTMLDivElement | null>(null);
  const mobileDiffParentRef = React.useRef<HTMLDivElement | null>(null);
  const mobileListParentRef = React.useRef<HTMLDivElement | null>(null);

  const role = useWorkspaceRole(workspaceId);
  const canReview = role.hasPermission(WORKSPACE_PERMISSIONS.reviewUpdate);
  const canRunAi = role.hasPermission(WORKSPACE_PERMISSIONS.aiRun);
  const canManageSettings = role.hasPermission(WORKSPACE_PERMISSIONS.workspaceUpdate);
  const workspaceAiEnabled = role.workspace?.settings?.aiEnabled !== false;

  const { data: comparison, isLoading, isFetching, isError, error, refetch } = useGetComparisonQuery({
    workspaceId,
    runId: comparisonId,
  });
  const [updateChangeReview, updateReviewState] = useUpdateChangeReviewMutation();
  const { data: aiAnalyses = [] } = useGetAiAnalysesQuery(
    { workspaceId, runId: comparisonId },
    { skip: !comparison || comparison.status !== "COMPLETED" },
  );

  usePolling({
    refetch,
    enabled: !!comparison && !isTerminalComparisonStatus(comparison.status),
    status: comparison?.status,
    terminalStatuses: ["COMPLETED", "FAILED", "CANCELLED"],
    terminalAnnouncement: (s) => `Comparison ${s.toLowerCase()}.`,
    onTerminal: () => {
      dispatch(
        baseApi.util.invalidateTags([
          { type: API_TAGS.Comparison, id: "LIST" },
          { type: API_TAGS.Comparison, id: comparisonId },
          { type: API_TAGS.Dashboard, id: workspaceId },
          API_TAGS.Dashboard,
          API_TAGS.Processing,
          API_TAGS.Document,
        ]),
      );
    },
  });

  const [triggerGetChanges] = useLazyGetComparisonChangesQuery();
  const [triggerGetChange] = useLazyGetComparisonChangeQuery();

  // Total count: use summary.total when completed, otherwise fetch page 1 meta.
  const [metaTotal, setMetaTotal] = React.useState<number>(0);
  const [metaLoading, setMetaLoading] = React.useState(false);
  const [metaError, setMetaError] = React.useState<string | null>(null);

  const cacheKey = React.useMemo(
    () => makeChangesCacheKey({ workspaceId, runId: comparisonId, category, severity, reviewStatus }),
    [workspaceId, comparisonId, category, severity, reviewStatus],
  );

  const fetchPage = React.useCallback(
    async (page: number) => {
      const res = await triggerGetChanges({
        workspaceId,
        runId: comparisonId,
        page,
        pageSize: CHANGE_PAGE_SIZE,
        category: category || undefined,
        severity: severity || undefined,
        reviewStatus: reviewStatus || undefined,
      }).unwrap();
      setMetaTotal(res.meta.total);
      return res;
    },
    [triggerGetChanges, workspaceId, comparisonId, category, severity, reviewStatus],
  );

  // Load initial page/meta when comparison is completed or filters change.
  // Depend on status (not the whole comparison object) so review/summary refetches
  // don't reset selection, scroll, or local view state.
  const comparisonStatus = comparison?.status;
  React.useEffect(() => {
    if (comparisonStatus !== "COMPLETED") return;
    let cancelled = false;
    setMetaLoading(true);
    setMetaError(null);
    setSelectedIndex(null);
    setSelectionNotice(null);
    fetchPage(1)
      .catch((e) => {
        if (!cancelled) setMetaError(getApiErrorMessage(e, "Could not load changes."));
      })
      .finally(() => {
        if (!cancelled) setMetaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [comparisonStatus, cacheKey, fetchPage]);

  const totalFromSummary = comparison?.summary?.total ?? 0;
  const total = Math.max(metaTotal, totalFromSummary, 0);

  const sortedAnalyses = React.useMemo(
    () => [...aiAnalyses].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
    [aiAnalyses],
  );
  const selectedAnalysis = sortedAnalyses.find((a) => a.id === selectedAnalysisId) ?? sortedAnalyses[0] ?? null;

  const sparse = useSparseChanges({
    total,
    pageSize: CHANGE_PAGE_SIZE,
    cacheKey,
    fetchPage,
    enabled: comparison?.status === "COMPLETED" && total > 0,
  });
  const [selectionLoadError, setSelectionLoadError] = React.useState<string | null>(null);
  const getSparseItem = sparse.getItem;
  const ensureSparseIndex = sparse.ensureIndex;

  const listVirtualizer = useVirtualizer({
    count: total,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 72,
    overscan: 8,
  });

  const diffVirtualizer = useVirtualizer({
    count: total,
    getScrollElement: () => diffParentRef.current,
    estimateSize: () => 160,
    overscan: 6,
  });

  // The mobile tab renders a second diff stream. It must not share the desktop
  // virtualizer, otherwise the `display:none` copy measures rows at height 0 and
  // collapses every row to the same offset (causing overlapping headers).
  const mobileDiffVirtualizer = useVirtualizer({
    count: total,
    getScrollElement: () => mobileDiffParentRef.current,
    estimateSize: () => 160,
    overscan: 6,
  });

  // Same reasoning for the mobile changes tab: it renders a second copy of the
  // list while the standalone Changes card is also mounted.
  const mobileListVirtualizer = useVirtualizer({
    count: total,
    getScrollElement: () => mobileListParentRef.current,
    estimateSize: () => 72,
    overscan: 8,
  });

  // Prefetch pages for the rows that are actually mounted in each virtualized
  // list. Reading the virtual items is render-safe; the actual store updates
  // happen in an effect after commit instead of during render.
  const listVirtualItems = listVirtualizer.getVirtualItems();
  const diffVirtualItems = diffVirtualizer.getVirtualItems();
  const mobileDiffVirtualItems = mobileDiffVirtualizer.getVirtualItems();
  const mobileListVirtualItems = mobileListVirtualizer.getVirtualItems();
  const listVisibleKey = listVirtualItems.length
    ? `${listVirtualItems[0].index}:${listVirtualItems[listVirtualItems.length - 1].index}`
    : "";
  const diffVisibleKey = diffVirtualItems.length
    ? `${diffVirtualItems[0].index}:${diffVirtualItems[diffVirtualItems.length - 1].index}`
    : "";
  const mobileDiffVisibleKey = mobileDiffVirtualItems.length
    ? `${mobileDiffVirtualItems[0].index}:${mobileDiffVirtualItems[mobileDiffVirtualItems.length - 1].index}`
    : "";
  const mobileListVisibleKey = mobileListVirtualItems.length
    ? `${mobileListVirtualItems[0].index}:${mobileListVirtualItems[mobileListVirtualItems.length - 1].index}`
    : "";

  React.useEffect(() => {
    if (!listVisibleKey && !mobileListVisibleKey) return;
    const ranges = [listVisibleKey, mobileListVisibleKey].filter(Boolean);
    for (const key of ranges) {
      const [start, end] = key.split(":").map(Number);
      for (let i = start; i <= end; i += 1) {
        ensureSparseIndex(i);
      }
    }
  }, [listVisibleKey, mobileListVisibleKey, ensureSparseIndex]);

  React.useEffect(() => {
    if (!diffVisibleKey && !mobileDiffVisibleKey) return;
    const ranges = [diffVisibleKey, mobileDiffVisibleKey].filter(Boolean);
    for (const key of ranges) {
      const [start, end] = key.split(":").map(Number);
      for (let i = start; i <= end; i += 1) {
        ensureSparseIndex(i);
      }
    }
  }, [diffVisibleKey, mobileDiffVisibleKey, ensureSparseIndex, sparse.retryNonce]);

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>, mode: "push" | "replace" = "replace") => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [k, v] of Object.entries(updates)) {
        if (v === null || v === "") next.delete(k);
        else next.set(k, v);
      }
      const qs = next.toString();
      const href = qs ? `${pathname}?${qs}` : pathname;
      if (mode === "push") router.push(href, { scroll: false });
      else router.replace(href, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  // Resolve deep-linked change id -> index.
  React.useEffect(() => {
    if (!comparison || comparison.status !== "COMPLETED" || !selectedChangeId) return;
    let cancelled = false;
    (async () => {
      try {
        const detail = await triggerGetChange({
          workspaceId,
          runId: comparisonId,
          changeId: selectedChangeId,
          category: category || undefined,
          severity: severity || undefined,
          reviewStatus: reviewStatus || undefined,
        }).unwrap();
        if (cancelled) return;
        if (detail.indexInFilter === null || detail.indexInFilter < 0) {
          setSelectedIndex(null);
          setSelectionNotice("The selected change is not in the current filter results.");
          updateParams({ change: null }, "replace");
          return;
        }
        setSelectionNotice(null);
        setSelectedIndex(detail.indexInFilter);
        sparse.prefetchAroundIndex(detail.indexInFilter);
        listVirtualizer.scrollToIndex(detail.indexInFilter, { align: "center" });
        diffVirtualizer.scrollToIndex(detail.indexInFilter, { align: "center" });
        mobileDiffVirtualizer.scrollToIndex(detail.indexInFilter, { align: "center" });
        mobileListVirtualizer.scrollToIndex(detail.indexInFilter, { align: "center" });
      } catch {
        if (!cancelled) setSelectionNotice("Could not resolve the selected change.");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChangeId, comparison?.status, cacheKey]);

  const onSelectIndex = React.useCallback(
    (index: number, mode: "push" | "replace" = "push") => {
      const item = sparse.getItem(index);
      setSelectedIndex(index);
      setSelectionNotice(null);
      sparse.prefetchAroundIndex(index);
      listVirtualizer.scrollToIndex(index, { align: "auto" });
      diffVirtualizer.scrollToIndex(index, { align: "auto" });
      mobileDiffVirtualizer.scrollToIndex(index, { align: "auto" });
      mobileListVirtualizer.scrollToIndex(index, { align: "auto" });
      if (item?.id) updateParams({ change: item.id }, mode);
      else updateParams({ change: null }, mode);
    },
    [sparse, listVirtualizer, diffVirtualizer, mobileDiffVirtualizer, mobileListVirtualizer, updateParams],
  );

  // When an item becomes loaded after selection by index, sync URL.
  React.useEffect(() => {
    if (selectedIndex === null) return;
    const item = sparse.getItem(selectedIndex);
    if (item && selectedChangeId !== item.id) {
      updateParams({ change: item.id }, "replace");
    }
  }, [selectedIndex, sparse, selectedChangeId, updateParams, total]);

  const selectedItemForActions = selectedIndex !== null ? sparse.getItem(selectedIndex) : undefined;
  const lastSelectedChangeIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    const id = selectedItemForActions?.id ?? null;
    const changed = lastSelectedChangeIdRef.current !== id;
    if (changed) {
      lastSelectedChangeIdRef.current = id;
      setReviewNoteDraft(selectedItemForActions?.review?.note ?? "");
      setReviewNoteDirty(false);
      return;
    }
    if (!reviewNoteDirty) {
      setReviewNoteDraft(selectedItemForActions?.review?.note ?? "");
    }
  }, [selectedItemForActions?.id, selectedItemForActions?.review?.note, reviewNoteDirty]);

  const handleReviewStatus = React.useCallback(
    async (status: ReviewStatus) => {
      if (!comparison || comparison.status !== "COMPLETED") return;
      if (!selectedItemForActions?.id) return;
      if (!canReview) return;
      if (updateReviewState.isLoading) return;
      const noteValue = reviewNoteDirty ? reviewNoteDraft : (selectedItemForActions.review?.note ?? null);
      const normalizedNote = typeof noteValue === "string" && noteValue.trim() === "" ? null : noteValue;
      const changeId = selectedItemForActions.id;
      const previousReview = selectedItemForActions.review ?? null;

      // Optimistically patch the local sparse list so the UI updates immediately.
      sparse.patchItemById(changeId, (item) => ({
        ...item,
        review: {
          status,
          note: normalizedNote,
          reviewedBy: item.review?.reviewedBy ?? null,
          reviewedAt: item.review?.reviewedAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      }));

      try {
        const updated = await updateChangeReview({
          workspaceId,
          runId: comparisonId,
          changeId,
          body: { status, note: normalizedNote },
          hasActiveReviewFilter: Boolean(reviewStatus),
        }).unwrap();
        // Reconcile with authoritative server response.
        sparse.patchItemById(changeId, (item) => ({
          ...item,
          review: updated,
        }));

        // When a review-status filter is active, the updated item may no longer
        // belong in the current result set. Reload the list so counts/order stay
        // consistent without requiring a manual page refresh, but keep the
        // current selection/layout stable (no skeleton swap, no collapsed details).
        if (reviewStatus) {
          const currentIndex = selectedIndex;
          try {
            const res = await fetchPage(1);
            const nextTotal = res.meta.total;
            setMetaTotal(nextTotal);
            sparse.reset();
            setMetaError(null);

            if (currentIndex !== null && nextTotal > 0) {
              const nextIndex = Math.min(currentIndex, nextTotal - 1);
              setSelectedIndex(nextIndex);
              // The page for nextIndex will be loaded by the selection/visible-range effects.
            } else if (currentIndex !== null) {
              setSelectedIndex(null);
              updateParams({ change: null }, "replace");
            }
          } catch (reloadError) {
            // The review mutation already succeeded; keep the current list/selection intact.
            setMetaError(getApiErrorMessage(reloadError, "Could not refresh changes."));
          }
        }

        setReviewNoteDirty(false);
        setReviewNoteDraft(updated.note ?? "");
        toast.success("Review updated.");
      } catch (e) {
        // Roll back local sparse state on failure.
        sparse.patchItemById(changeId, (item) => ({
          ...item,
          review: previousReview,
        }));
        toast.error(getApiErrorMessage(e, "Could not update review."));
      }
    },
    [comparison, selectedItemForActions, canReview, updateReviewState.isLoading, updateChangeReview, workspaceId, comparisonId, reviewNoteDirty, reviewNoteDraft, reviewStatus, sparse, fetchPage, updateParams, selectedIndex],
  );

  // Keyboard navigation.
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
      if (shortcutsOpen) return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      if (e.key === "j" || e.key === "k") {
        if (total <= 0) return;
        e.preventDefault();
        const current = selectedIndex ?? 0;
        const next = e.key === "j" ? Math.min(total - 1, current + 1) : Math.max(0, current - 1);
        onSelectIndex(next, "replace");
        return;
      }
      if ((e.key === "r" || e.key === "a" || e.key === "i") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (!canReview || !selectedItemForActions?.id || comparison?.status !== "COMPLETED") return;
        e.preventDefault();
        const status: ReviewStatus = e.key === "r" ? "REVIEWED" : e.key === "a" ? "NEEDS_ATTENTION" : "IGNORED";
        void handleReviewStatus(status);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [total, selectedIndex, onSelectIndex, shortcutsOpen, canReview, selectedItemForActions, comparison?.status, handleReviewStatus]);


  const selectedItem = selectedIndex !== null ? sparse.getItem(selectedIndex) : undefined;

  // If the selected row's page is not loaded yet, request it after commit.
  React.useEffect(() => {
    if (selectedIndex === null) return;
    if (getSparseItem(selectedIndex)) return;
    ensureSparseIndex(selectedIndex);
  }, [selectedIndex, getSparseItem, ensureSparseIndex]);

  const selectedInsights = React.useMemo(() => {
    if (!selectedItem || !selectedAnalysis || selectedAnalysis.status !== "COMPLETED") return [];
    return selectedAnalysis.insights.filter((ins) => ins.changeId === selectedItem.id);
  }, [selectedItem, selectedAnalysis]);

  const reviewProgress = React.useMemo(() => {
    const summary = comparison?.summary;
    if (!summary) return null;
    const totalCount = summary.total ?? 0;
    const byReview = (summary.byReview ?? {}) as Record<string, number>;
    const unreviewed = Number(byReview.UNREVIEWED ?? 0);
    const reviewed = Math.max(0, totalCount - unreviewed);
    const needsAttention = Number(byReview.NEEDS_ATTENTION ?? 0);
    return { total: totalCount, reviewed, needsAttention };
  }, [comparison?.summary]);

  const detailBody = selectedIndex === null ? (
          <p className="text-sm text-muted-foreground">Select a change to see details. Use <kbd className="rounded border border-border px-1">j</kbd>/<kbd className="rounded border border-border px-1">k</kbd> to navigate.</p>
        ) : !selectedItem ? (
          selectionLoadError ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">{selectionLoadError}</p>
              <Button size="sm" variant="outline" onClick={() => {
                if (!selectedChangeId) return;
                setSelectionLoadError(null);
                void triggerGetChange({ workspaceId, runId: comparisonId, changeId: selectedChangeId, category: category || undefined, severity: severity || undefined, reviewStatus: reviewStatus || undefined }, false)
                  .unwrap()
                  .then((detail) => {
                    if (detail.indexInFilter !== null && detail.indexInFilter >= 0) {
                      setSelectedIndex(detail.indexInFilter);
                      sparse.ensureIndex(detail.indexInFilter);
                    } else {
                      setSelectionLoadError("The selected change is not in the current filter results.");
                    }
                  })
                  .catch((err) => setSelectionLoadError(getApiErrorMessage(err, "Could not load the selected change. Please try again.")));
              }}>Retry</Button>
            </div>
          ) : (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-32 rounded bg-muted" />
              <div className="h-16 w-full rounded bg-muted" />
            </div>
          )
        ) : (
          <div className="flex h-full min-h-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="shrink-0"><CategoryBadge category={selectedItem.category} /></span>
              {selectedItem.severity ? <span className="shrink-0"><SeverityBadge severity={selectedItem.severity} /></span> : <span className="text-xs text-muted-foreground">No severity</span>}
              {selectedItem.review?.status ? <span className="shrink-0"><StatusBadge status={selectedItem.review.status} /></span> : null}
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">#{selectedItem.sequenceNumber}</span>
            </div>

            <Tabs defaultValue="review" className="flex min-h-0 flex-1 flex-col">
              <TabsList className="grid w-full shrink-0 grid-cols-3">
                <TabsTrigger value="review">Review</TabsTrigger>
                <TabsTrigger value="ai">AI insight</TabsTrigger>
                <TabsTrigger value="evidence">Evidence</TabsTrigger>
              </TabsList>

              <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
                <TabsContent value="review" className="mt-0 space-y-3">
                  <div className="space-y-2 rounded-md border border-border bg-muted/20 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Review</p>
                      <p className="min-h-4 text-xs text-muted-foreground">
                        {selectedItem.review?.reviewedAt
                          ? <>{selectedItem.review.reviewedBy?.name ? `By ${selectedItem.review.reviewedBy.name}` : "Reviewed"} Â· {formatDate(selectedItem.review.reviewedAt)}</>
                          : "Not reviewed yet"}
                      </p>
                    </div>
                    {canReview ? (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {(["REVIEWED", "NEEDS_ATTENTION", "IGNORED", "UNREVIEWED"] as const).map((status) => (
                            <Button
                              key={status}
                              type="button"
                              size="sm"
                              variant={selectedItem.review?.status === status ? "default" : "outline"}
                              disabled={updateReviewState.isLoading}
                              onClick={() => void handleReviewStatus(status)}
                            >
                              {status === "NEEDS_ATTENTION" ? "Needs attention" : status.charAt(0) + status.slice(1).toLowerCase()}
                            </Button>
                          ))}
                        </div>
                        <label className="block text-sm">
                          <span className="mb-1 block text-muted-foreground">Note (optional)</span>
                          <textarea
                            className="min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
                            value={reviewNoteDraft}
                            maxLength={2000}
                            onChange={(e) => { setReviewNoteDraft(e.target.value); setReviewNoteDirty(true); }}
                            placeholder="Add a review note"
                          />
                        </label>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">{reviewNoteDraft.length}/2000</p>
                          {(() => {
                            const originalNote = selectedItem.review?.note ?? "";
                            const noteHasChanges = reviewNoteDraft !== originalNote;
                            return (
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                disabled={updateReviewState.isLoading || !noteHasChanges}
                                onClick={() => void handleReviewStatus((selectedItem.review?.status as ReviewStatus) || "UNREVIEWED")}
                              >
                                Save note
                              </Button>
                            );
                          })()}
                        </div>
                      </>
                    ) : (
                      <div className="space-y-1 text-sm">
                        <p className="text-foreground">Status: {(selectedItem.review?.status ?? "UNREVIEWED").replaceAll("_", " ")}</p>
                        {selectedItem.review?.note ? <p className="whitespace-pre-wrap text-muted-foreground">{selectedItem.review.note}</p> : <p className="text-muted-foreground">No review note.</p>}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="ai" className="mt-0 space-y-2">
                  <div className="space-y-2 rounded-md border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">AI insight (potential impact)</p>
                      <span className="text-xs text-muted-foreground">Not guaranteed fact</span>
                    </div>
                    {!selectedAnalysis ? (
                      <p className="text-sm text-muted-foreground">No AI analysis selected yet.</p>
                    ) : selectedAnalysis.status !== "COMPLETED" ? (
                      <p className="text-sm text-muted-foreground">AI insights are available when analysis completes.</p>
                    ) : selectedInsights.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Not analyzed by AI.</p>
                    ) : (
                      <div className="space-y-2">
                        {selectedInsights.map((ins) => (
                          <div key={ins.id} className="rounded-md border border-border bg-muted/20 p-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{ins.type.replaceAll("_", " ")}</span>
                              {ins.severity ? <SeverityBadge severity={ins.severity} /> : null}
                              {ins.isUncertain ? <span className="rounded-md bg-status-queued-bg px-2 py-0.5 text-xs font-medium text-status-queued-fg">Uncertain</span> : null}
                              {typeof ins.confidenceScore === "number" ? <span className="text-xs text-muted-foreground">Confidence: {Math.round(ins.confidenceScore * 100)}%</span> : null}
                            </div>
                            {ins.title ? <p className="mt-1 text-sm font-medium text-foreground">{ins.title}</p> : null}
                            <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{ins.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="evidence" className="mt-0 space-y-3">
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs font-medium text-muted-foreground">Category / marker</p>
                    <p className="text-sm text-foreground">{selectedItem.category} ({getCategoryMarker(selectedItem.category)})</p>
                  </div>
                  <div className="rounded-md border border-border p-3">
                    <p className="text-xs font-medium text-muted-foreground">Metadata</p>
                    <p className="break-words text-sm text-foreground">{selectedItem.metadata?.signals?.join(", ") || selectedItem.metadata?.structuralKind || selectedItem.metadata?.blockType || "No metadata signals."}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Verified evidence</p>
                    {selectedItem.evidence?.length ? selectedItem.evidence.map((ev) => (
                      <div key={ev.id} className="rounded-md border border-border bg-muted/30 p-2">
                        <p className="text-xs text-muted-foreground">{ev.evidenceType}{ev.page ? ` Â· page ${ev.page}` : ""}</p>
                        {ev.sectionPath?.length ? <p className="text-xs text-muted-foreground">{ev.sectionPath.join(" / ")}</p> : null}
                        {ev.excerpt ? <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">{ev.excerpt}</p> : null}
                      </div>
                    )) : <p className="text-sm text-muted-foreground">No evidence records.</p>}
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">Show in document</p>
                    <div className="flex flex-wrap gap-2">
                      {(() => {
                        const pickBlockId = (loc: unknown): string | null => {
                          if (!loc || typeof loc !== "object") return null;
                          const rec = loc as Record<string, unknown>;
                          const v = rec.blockId ?? rec.block_id ?? rec.id;
                          return typeof v === "string" && v ? v : null;
                        };
                        const sourceBlock = pickBlockId(selectedItem.oldLocation);
                        const targetBlock = pickBlockId(selectedItem.newLocation);
                        const sourceHref = `/w/${workspaceId}/documents/${comparison!.document.id}/versions/${comparison!.sourceVersion.id}${sourceBlock ? `?block=${encodeURIComponent(sourceBlock)}` : ""}`;
                        const targetHref = `/w/${workspaceId}/documents/${comparison!.document.id}/versions/${comparison!.targetVersion.id}${targetBlock ? `?block=${encodeURIComponent(targetBlock)}` : ""}`;
                        return (
                          <>
                            <Button asChild size="sm" variant="outline">
                              <Link href={sourceHref}>Source v{comparison!.sourceVersion.versionNumber}{sourceBlock ? " (block)" : ""}</Link>
                            </Button>
                            <Button asChild size="sm" variant="outline">
                              <Link href={targetHref}>Target v{comparison!.targetVersion.versionNumber}{targetBlock ? " (block)" : ""}</Link>
                            </Button>
                          </>
                        );
                      })()}
                    </div>
                    <p className="text-xs text-muted-foreground">Opens the version preview. When a block reference is available, it deep-links with <code>?block=</code>.</p>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        );

  const detailPanel = (
    <Card className="flex h-full min-h-0 flex-col">
      <CardHeader className="shrink-0">
        <CardTitle className="text-base">Change details</CardTitle>
        <CardDescription>Evidence, review, and AI insight for the selected change.</CardDescription>
      </CardHeader>
      <CardContent className="min-h-0 flex-1 pt-0">{detailBody}</CardContent>
    </Card>
  );

  const reviewStatusForIndicator = selectedItem?.review?.status ?? "UNREVIEWED";
  const reviewDotClass =
    reviewStatusForIndicator === "REVIEWED"
      ? "bg-status-completed-fg"
      : reviewStatusForIndicator === "NEEDS_ATTENTION"
        ? "bg-status-failed-fg"
        : reviewStatusForIndicator === "IGNORED"
          ? "bg-status-cancelled-fg"
          : "bg-status-queued-fg";

  const detailsIndicator = selectedItem ? (
    <span
      className="inline-flex items-center gap-1 rounded-full bg-background/20 px-1.5 py-0.5 text-[11px] font-medium leading-none"
      title={reviewStatusForIndicator.replaceAll("_", " ")}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", reviewDotClass)} aria-hidden="true" />
      #{selectedItem.sequenceNumber}
      <span className="sr-only">{reviewStatusForIndicator.replaceAll("_", " ")}</span>
    </span>
  ) : null;

  const desktopDetailsButton = (
    <Button
      type="button"
      size="sm"
      variant={detailsOpen ? "secondary" : "outline"}
      aria-controls="change-details-panel"
      aria-expanded={detailsOpen}
      onClick={() => setDetailsOpen((open) => !open)}
    >
      {detailsOpen ? (
        <PanelRightClose className="h-4 w-4" aria-hidden="true" />
      ) : (
        <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
      )}
      Details
      {detailsIndicator}
    </Button>
  );

  const sheetDetailsButton = (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-haspopup="dialog"
      aria-expanded={detailsSheetOpen}
      onClick={() => setDetailsSheetOpen(true)}
    >
      <PanelRight className="h-4 w-4" aria-hidden="true" />
      Details
      {detailsIndicator}
    </Button>
  );

  const densityToggle = view === "split" ? (
    <div
      role="group"
      aria-label="Diff display level"
      className="inline-flex items-center rounded-md border border-border bg-background p-0.5"
    >
      <button
        type="button"
        aria-pressed={!focusDiff}
        onClick={() => setFocusDiff(false)}
        className={cn(
          "rounded px-2 py-1 text-xs font-medium transition-colors",
          !focusDiff ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        Full paragraph
      </button>
      <button
        type="button"
        aria-pressed={focusDiff}
        onClick={() => setFocusDiff(true)}
        className={cn(
          "rounded px-2 py-1 text-xs font-medium transition-colors",
          focusDiff ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        Focus diff
      </button>
    </div>
  ) : null;

  if (!comparison) {
    return (
      <div className="space-y-4">
        <div>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/w/${workspaceId}/comparisons`}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Comparisons
            </Link>
          </Button>
        </div>
        {isLoading || isFetching || !isError ? (
          <div className="space-y-4" aria-busy="true" aria-label="Loading comparison">
            <LoadingSkeleton className="h-8 w-64" />
            <LoadingSkeleton className="h-4 w-96 max-w-full" />
            <LoadingSkeleton className="h-64 w-full" />
          </div>
        ) : (
          <ErrorState
            title="Could not load comparison"
            description={getApiErrorMessage(
              error,
              "The comparison could not be found or you may not have access to it.",
            )}
            onRetry={() => refetch()}
          />
        )}
      </div>
    );
  }
  const isCompleted = comparison.status === "COMPLETED";
  const isProcessing = comparison.status === "QUEUED" || comparison.status === "PROCESSING";
  const isFailed = comparison.status === "FAILED" || comparison.status === "CANCELLED";

  const onFilterChange = (key: "category" | "severity" | "reviewStatus" | "view", value: string) => {
    updateParams({ [key]: value || null, change: null }, "replace");
    setSelectedIndex(null);
    setSelectionNotice(null);
  };

  const renderChangeListItems = (
    virtualItems: Array<{ index: number; key: React.Key; start: number; size: number }>,
  ) =>
    virtualItems.map((virtualRow) => {
      const index = virtualRow.index;
      const item = sparse.getItem(index);
      const selected = selectedIndex === index;
      return (
        <button
          key={virtualRow.key}
          type="button"
          data-index={index}
          onClick={() => {
            if (item) { onSelectIndex(index, "push"); return; }
            if (sparse.loadError) { sparse.retryFailedPages(); sparse.ensureIndex(index); }
          }}
          className={cn(
            "absolute left-0 top-0 w-full border-b border-border px-3 py-2 text-left hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            selected && "bg-accent",
          )}
          style={{ transform: `translateY(${virtualRow.start}px)`, height: `${virtualRow.size}px` }}
        >
          {item ? (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">#{item.sequenceNumber}</span>
                <CategoryBadge category={item.category} />
                {item.severity ? <SeverityBadge severity={item.severity} /> : null}
              </div>
              <ChangeRowSummary change={item} />
            </div>
          ) : sparse.loadError ? (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Could not load this change.</p>
              <span className="text-xs underline">Retry</span>
            </div>
          ) : (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-32 rounded bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
            </div>
          )}
        </button>
      );
    });

  const renderDiffItems = (
    virtualItems: Array<{ index: number; key: React.Key; start: number }>,
    measureElement: (node: HTMLDivElement | null) => void,
  ) =>
    virtualItems.map((virtualRow) => {
      const index = virtualRow.index;
      const item = sparse.getItem(index);
      const selected = selectedIndex === index;
      return (
        <div
          key={virtualRow.key}
          data-index={index}
          ref={measureElement}
          className={cn("absolute left-0 top-0 w-full border-b border-border p-3", selected && "bg-accent/30")}
          style={{ transform: `translateY(${virtualRow.start}px)` }}
          onClick={() => {
            if (item) { onSelectIndex(index, "push"); return; }
            if (sparse.loadError) { sparse.retryFailedPages(); sparse.ensureIndex(index); }
          }}
          onKeyDown={(e) => {
            if (item && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onSelectIndex(index, "push");
            }
          }}
          role="button"
          tabIndex={0}
        >
          {item ? (
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="shrink-0 text-xs font-medium text-muted-foreground">#{item.sequenceNumber}</span>
                <span className="shrink-0"><CategoryBadge category={item.category} /></span>
                {item.severity ? <span className="shrink-0"><SeverityBadge severity={item.severity} /></span> : null}
                <span className="ml-auto shrink-0 whitespace-nowrap text-xs text-muted-foreground">Marker: {getCategoryMarker(item.category)}</span>
              </div>
              {view === "split" ? (
                <div className="grid min-w-0 gap-2 sm:gap-3 md:grid-cols-2">
                  <div className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-background">
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-1.5">
                      <p className="truncate text-xs font-medium text-muted-foreground">
                        Source (v{comparison!.sourceVersion.versionNumber})
                      </p>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-diff-removed-fg" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 p-3">
                      <DiffSideText change={item} side="old" focus={focusDiff} />
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-col overflow-hidden rounded-md border border-border bg-background">
                    <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-1.5">
                      <p className="truncate text-xs font-medium text-muted-foreground">
                        Target (v{comparison!.targetVersion.versionNumber})
                      </p>
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-diff-added-fg" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1 p-3">
                      <DiffSideText change={item} side="new" focus={focusDiff} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="min-w-0 rounded-md border border-border bg-background p-3">
                  <p className="mb-1 text-xs font-medium text-muted-foreground">Unified diff</p>
                  <InlineDiffText change={item} />
                </div>
              )}
              {item.evidence?.length ? (
                <div className="break-words text-xs text-muted-foreground">
                  Evidence: {item.evidence.map((ev) => ev.sectionPath?.join(" / ") || ev.evidenceType).filter(Boolean).join("; ")}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-2 animate-pulse">
              <div className="h-4 w-40 rounded bg-muted" />
              <div className="h-20 w-full rounded bg-muted" />
            </div>
          )}
        </div>
      );
    });

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/w/${workspaceId}/comparisons`}><ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />Comparisons</Link>
        </Button>
      </div>

      <PageHeader
        title={`Comparison: ${comparison.document.title}`}
        description={`Source v${comparison.sourceVersion.versionNumber} â†’ Target v${comparison.targetVersion.versionNumber}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={comparison.status} />
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts"
            >
              <Keyboard className="h-4 w-4 sm:mr-2" aria-hidden="true" />
              <span className="hidden sm:inline">Shortcuts</span>
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
        <span>Created {formatDate(comparison.createdAt)}</span>
        <span>Completed {formatDate(comparison.completedAt)}</span>
        {comparison.createdBy?.name ? <span>By {comparison.createdBy.name}</span> : null}
      </div>

      {isProcessing ? (
        <Card>
          <CardContent className="py-6">
            <div className="flex items-center gap-3">
              <StatusBadge status={comparison.status} />
              <p className="text-sm text-muted-foreground">Comparison is {comparison.status.toLowerCase()}. This page will update automatically.</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {isFailed ? (
        <ErrorState
          title={`Comparison ${comparison.status.toLowerCase()}`}
          description={getProcessingErrorMessage(comparison.errorCode, "The comparison could not be completed. Please try again.")}
        />
      ) : null}

      {isCompleted ? (
        <>
          <AiAnalysisPanel
            workspaceId={workspaceId}
            runId={comparisonId}
            workspaceAiEnabled={workspaceAiEnabled}
            canRunAi={canRunAi}
            canManageSettings={canManageSettings}
            selectedAnalysisId={selectedAnalysisId}
            onSelectedAnalysisIdChange={setSelectedAnalysisId}
            onJumpToChange={(changeId) => updateParams({ change: changeId }, "push")}
          />

          <div className="flex flex-wrap items-center gap-3 text-sm">
            {reviewProgress ? (
              <>
                <span className="text-muted-foreground">{reviewProgress.reviewed} of {reviewProgress.total} reviewed</span>
                <span className="rounded-md bg-status-failed-bg px-2 py-0.5 text-xs font-medium text-status-failed-fg">
                  Needs attention: {reviewProgress.needsAttention}
                </span>
              </>
            ) : null}
          </div>

          <Card>
            <CardContent className="py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex min-w-0 flex-wrap gap-2">
                  <label className="min-w-0 text-sm">
                    <span className="mb-1 block text-muted-foreground">Category</span>
                    <select className="h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm text-foreground" value={category} onChange={(e) => onFilterChange("category", e.target.value)}>
                      <option value="">All categories</option>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                  <label className="min-w-0 text-sm">
                    <span className="mb-1 block text-muted-foreground">Severity</span>
                    <select className="h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm text-foreground" value={severity} onChange={(e) => onFilterChange("severity", e.target.value)}>
                      <option value="">All severities</option>
                      {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </label>
                  <label className="min-w-0 text-sm">
                    <span className="mb-1 block text-muted-foreground">Review status</span>
                    <select className="h-9 max-w-full rounded-md border border-input bg-background px-2 text-sm text-foreground" value={reviewStatus} onChange={(e) => onFilterChange("reviewStatus", e.target.value)}>
                      <option value="">All review states</option>
                      {REVIEW_STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll("_", " ")}</option>)}
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant={view === "split" ? "default" : "outline"} size="sm" onClick={() => onFilterChange("view", "split")}>Side by side</Button>
                  <Button variant={view === "unified" ? "default" : "outline"} size="sm" onClick={() => onFilterChange("view", "unified")}>Unified</Button>
                </div>
              </div>
              {selectionNotice ? <p className="mt-3 text-sm text-muted-foreground" role="status">{selectionNotice}</p> : null}
              {sparse.loadError && total > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
                  <p className="text-muted-foreground">{getApiErrorMessage(sparse.loadError, "Some changes could not be loaded.")}</p>
                  <Button size="sm" variant="outline" onClick={() => { sparse.retryFailedPages(); sparse.ensureIndex(selectedIndex ?? 0); }}>Retry</Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {metaError ? (
            <ErrorState title="Could not load changes" description={metaError} onRetry={() => void fetchPage(1).then((r) => { setMetaTotal(r.meta.total); setMetaError(null); }).catch((e) => setMetaError(getApiErrorMessage(e, "Could not load changes. Please try again.")))} />
          ) : sparse.loadError && total === 0 ? (
            <ErrorState title="Could not load changes" description={getApiErrorMessage(sparse.loadError, "Could not load changes. Please try again.")} onRetry={() => { sparse.retryFailedPages(); void fetchPage(1).then((r) => { setMetaTotal(r.meta.total); setMetaError(null); }).catch((e) => setMetaError(getApiErrorMessage(e, "Could not load changes. Please try again."))); }} />
          ) : metaLoading && total === 0 ? (
            <LoadingSkeleton className="h-64 w-full" />
          ) : total === 0 ? (
            <EmptyState title="No changes found" description="No comparison changes match the current filters." />
          ) : (
            <div
              className={cn(
                "grid min-w-0 gap-4",
                "lg:grid-cols-[260px_minmax(0,1fr)]",
                detailsOpen
                  ? "xl:grid-cols-[280px_minmax(0,1fr)_360px]"
                  : "xl:grid-cols-[280px_minmax(0,1fr)]",
              )}
            >
              <Card className="hidden min-w-0 flex-col lg:flex">
                <CardHeader className="shrink-0 pb-2">
                  <CardTitle className="text-base">Changes</CardTitle>
                  <CardDescription>{total} change{total === 1 ? "" : "s"} (paged)</CardDescription>
                </CardHeader>
                <CardContent className="min-w-0 flex-1 p-0">
                  <div ref={listParentRef} className="h-[70vh] min-w-0 overflow-auto" aria-label="Change list">
                    <div style={{ height: `${listVirtualizer.getTotalSize()}px`, position: "relative" }}>
                      {renderChangeListItems(listVirtualItems)}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="flex min-w-0 flex-col">
                <CardHeader className="shrink-0 pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="min-w-0">
                      <CardTitle className="text-base">Diff</CardTitle>
                      <CardDescription>
                        {view === "split" ? "Side-by-side Source and Target" : "Unified view"} with virtualized loading.
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {densityToggle}
                      <div className="hidden xl:block">{desktopDetailsButton}</div>
                      <div className="xl:hidden">{sheetDetailsButton}</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="min-w-0 flex-1 p-0">
                  <div className="hidden min-w-0 lg:block">
                    <div ref={diffParentRef} className="h-[70vh] min-w-0 overflow-auto" aria-label="Diff stream">
                      <div style={{ height: `${diffVirtualizer.getTotalSize()}px`, position: "relative" }}>
                        {renderDiffItems(diffVirtualItems, diffVirtualizer.measureElement)}
                      </div>
                    </div>
                  </div>
                  <div className="p-3 lg:hidden">
                    <Tabs value={mobileTab} onValueChange={setMobileTab}>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="diff" className="flex-1">Diff</TabsTrigger>
                        <TabsTrigger value="changes" className="flex-1">Changes</TabsTrigger>
                      </TabsList>
                      <TabsContent value="diff">
                        <div ref={mobileDiffParentRef} className="h-[60vh] overflow-auto rounded-md border border-border" aria-label="Diff stream mobile">
                          <div style={{ height: `${mobileDiffVirtualizer.getTotalSize()}px`, position: "relative" }}>
                            {renderDiffItems(mobileDiffVirtualItems, mobileDiffVirtualizer.measureElement)}
                          </div>
                        </div>
                      </TabsContent>
                      <TabsContent value="changes">
                        <p className="mb-2 text-xs text-muted-foreground">
                          Showing {total} change{total === 1 ? "" : "s"}
                        </p>
                        <div ref={mobileListParentRef} className="h-[60vh] overflow-auto rounded-md border border-border" aria-label="Change list mobile">
                          <div style={{ height: `${mobileListVirtualizer.getTotalSize()}px`, position: "relative" }}>
                            {renderChangeListItems(mobileListVirtualItems)}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                </CardContent>
              </Card>

              <div
                id="change-details-panel"
                className={detailsOpen ? "hidden min-h-0 flex-col xl:flex" : "hidden"}
              >
                {detailPanel}
              </div>
            </div>
          )}
        </>
      ) : null}

      <Sheet open={detailsSheetOpen} onOpenChange={setDetailsSheetOpen}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-6">
            <SheetHeader className="mb-3 space-y-1 pr-8 text-left">
              <SheetTitle className="text-base">Change details</SheetTitle>
              <SheetDescription>Review, AI insight, and evidence for the selected change.</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1">{detailBody}</div>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Keyboard shortcuts</DialogTitle>
            <DialogDescription>Use these shortcuts while viewing a comparison.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p><kbd className="rounded border border-border px-1">j</kbd> â€” Next change</p>
            <p><kbd className="rounded border border-border px-1">k</kbd> â€” Previous change</p>
            <p><kbd className="rounded border border-border px-1">r</kbd> â€” Mark selected change Reviewed</p>
            <p><kbd className="rounded border border-border px-1">a</kbd> â€” Mark selected change Needs attention</p>
            <p><kbd className="rounded border border-border px-1">i</kbd> â€” Mark selected change Ignored</p>
            <p><kbd className="rounded border border-border px-1">?</kbd> â€” Open shortcuts help</p>
            <p><kbd className="rounded border border-border px-1">Esc</kbd> â€” Close dialogs</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

