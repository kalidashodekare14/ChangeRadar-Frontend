import { http, HttpResponse } from "msw";
import type { AiAnalysisDto, ChangeReviewDto, ComparisonChangeDto, ComparisonRunDto } from "@/features/comparisons/types";
import { err, ok, mockUser } from "./auth";
import { mockComparison, okPaginated } from "./documents";

const API = "*/api/v1";

type ChangeCategory = "ADDED" | "REMOVED" | "MODIFIED" | "STRUCTURAL";
const CATS: ChangeCategory[] = ["ADDED", "REMOVED", "MODIFIED", "STRUCTURAL"];

function makeChange(index: number): ComparisonChangeDto {
  const n = index + 1;
  const category = CATS[index % CATS.length];
  return {
    id: `chg-${n}`,
    sequenceNumber: n,
    category,
    severity: index % 3 === 0 ? "HIGH" : index % 3 === 1 ? "MEDIUM" : "LOW",
    oldText: category === "ADDED" ? null : `Old text ${n}`,
    newText: category === "REMOVED" ? null : `New text ${n}`,
    oldLocation: category === "ADDED" ? null : { blockId: `b-old-${n}`, page: 1 },
    newLocation: category === "REMOVED" ? null : { blockId: `b-new-${n}`, page: 1 },
    metadata: {
      inlineDiff: [
        { op: "equal", text: "Prefix " },
        { op: category === "REMOVED" ? "delete" : "insert", text: `change ${n}` },
      ],
      signals: ["text_change"],
      blockType: "paragraph",
    },
    evidence: [
      {
        id: `ev-${n}`,
        evidenceType: "TEXT_BLOCK",
        sectionPath: ["Section", `Item ${n}`],
        page: 1,
        excerpt: `Excerpt for change ${n}`,
      },
    ],
    review: {
      status: "UNREVIEWED",
      note: null,
      reviewedBy: null,
      reviewedAt: null,
      updatedAt: null,
    },
  };
}

export function generateComparisonChanges(count: number): ComparisonChangeDto[] {
  return Array.from({ length: count }, (_, i) => makeChange(i));
}

const defaultChanges = generateComparisonChanges(120);

const reviewOverrides = new Map<string, ChangeReviewDto>();

function reviewKey(runId: string, changeId: string): string {
  return `${runId}:${changeId}`;
}

function applyReviewOverlay(runId: string, change: ComparisonChangeDto): ComparisonChangeDto {
  const override = reviewOverrides.get(reviewKey(runId, change.id));
  if (!override) return change;
  return { ...change, review: override };
}

function filterChanges(items: ComparisonChangeDto[], url: URL): ComparisonChangeDto[] {
  const category = url.searchParams.get("category");
  const severity = url.searchParams.get("severity");
  const reviewStatus = url.searchParams.get("reviewStatus");
  return items.filter((c) => {
    if (category && c.category !== category) return false;
    if (severity && c.severity !== severity) return false;
    if (reviewStatus && c.review?.status !== reviewStatus) return false;
    return true;
  });
}

function computeByReview(items: ComparisonChangeDto[]): Record<string, number> {
  const out: Record<string, number> = { UNREVIEWED: 0, REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 };
  for (const c of items) {
    const status = c.review?.status ?? "UNREVIEWED";
    out[status] = (out[status] ?? 0) + 1;
  }
  return out;
}

const comparisonsStore: ComparisonRunDto[] = [
  { ...mockComparison },
  {
    id: "cmp-processing",
    status: "PROCESSING",
    errorCode: null,
    document: { id: "doc-1", title: "Supplier Agreement" },
    sourceVersion: { id: "ver-1", versionNumber: 1 },
    targetVersion: { id: "ver-2", versionNumber: 2 },
    configuration: { ignoreWhitespace: false, ignoreCase: false },
    createdBy: { id: mockUser.id, name: mockUser.name },
    createdAt: "2026-12-03T10:00:00.000Z",
    completedAt: null,
    summary: null,
  },
];

function getRun(runId: string): ComparisonRunDto | undefined {
  if (runId === "cmp-5000") {
    return {
      ...mockComparison,
      id: "cmp-5000",
      status: "COMPLETED",
      summary: {
        total: 5000,
        byCategory: { ADDED: 1250, REMOVED: 1250, MODIFIED: 1250, STRUCTURAL: 1250 },
        bySeverity: { HIGH: 1667, MEDIUM: 1667, LOW: 1666 },
        byReview: { UNREVIEWED: 5000, REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 },
      },
    };
  }
  const found = comparisonsStore.find((c) => c.id === runId);
  if (found) return found;
  if (runId === "missing") return undefined;
  return { ...mockComparison, id: runId };
}

function getAllChanges(runId: string): ComparisonChangeDto[] {
  const base = runId === "cmp-5000" ? generateComparisonChanges(5000) : defaultChanges;
  return base.map((c) => applyReviewOverlay(runId, c));
}

function withUpdatedSummary(run: ComparisonRunDto, runId: string): ComparisonRunDto {
  if (!run.summary) return run;
  const all = getAllChanges(runId);
  return { ...run, summary: { ...run.summary, byReview: computeByReview(all), total: run.summary.total } };
}

const nowIso = () => new Date().toISOString();

let aiSeq = 1;
const aiAnalysesStore: AiAnalysisDto[] = [
  {
    id: "ai-1",
    status: "COMPLETED",
    errorCode: null,
    provider: "mock",
    model: "mock-ai-v1",
    createdAt: "2026-12-02T12:05:00.000Z",
    analyzedChangeCount: 2,
    totalChangeCount: 120,
    summary: { title: "Key changes", content: "The document introduces liability and timeline changes." },
    insights: [
      {
        id: "ins-1",
        changeId: "chg-1",
        type: "RISK",
        title: "Liability expansion",
        content: "This change may increase legal exposure.",
        severity: "HIGH",
        confidenceScore: 0.91,
        isUncertain: false,
        evidenceReferences: { changeIds: ["chg-1"], evidenceIds: ["ev-1"] },
      },
      {
        id: "ins-2",
        changeId: "chg-3",
        type: "EXPLANATION",
        title: "Modified term",
        content: "The wording was adjusted; impact depends on context.",
        severity: "MEDIUM",
        confidenceScore: 0.62,
        isUncertain: true,
        evidenceReferences: { changeIds: ["chg-3"], evidenceIds: ["ev-3"] },
      },
    ],
  },
];

export const comparisonHandlers = [
  http.get(`${API}/workspaces/:workspaceId/comparisons`, ({ request }) => {
    const url = new URL(request.url);
    const documentId = url.searchParams.get("documentId");
    const status = url.searchParams.get("status");
    const page = Number(url.searchParams.get("page") || "1");
    const pageSize = Number(url.searchParams.get("pageSize") || "20");
    let items = [...comparisonsStore];
    if (documentId) items = items.filter((c) => c.document.id === documentId);
    if (status) items = items.filter((c) => c.status === status);
    const total = items.length;
    const start = (page - 1) * pageSize;
    const slice = items.slice(start, start + pageSize);
    return okPaginated(slice, page, pageSize, total);
  }),

  http.get(`${API}/workspaces/:workspaceId/comparisons/:runId`, ({ params }) => {
    const runId = String(params.runId);
    if (runId === "missing") {
      return err({ status: 404, errorCode: "COMPARISON_NOT_FOUND", message: "Comparison not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}` });
    }
    const run = getRun(runId);
    if (!run) {
      return err({ status: 404, errorCode: "COMPARISON_NOT_FOUND", message: "Comparison not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}` });
    }
    return ok<ComparisonRunDto>(withUpdatedSummary(run, runId));
  }),

  http.post(`${API}/workspaces/:workspaceId/comparisons`, async ({ request }) => {
    const body = (await request.json()) as { documentId: string; sourceVersionId: string; targetVersionId: string; configuration?: { ignoreWhitespace: boolean; ignoreCase: boolean } };
    const created: ComparisonRunDto = {
      id: "cmp-new",
      status: "QUEUED",
      errorCode: null,
      document: { id: body.documentId, title: "Supplier Agreement" },
      sourceVersion: { id: body.sourceVersionId, versionNumber: 1 },
      targetVersion: { id: body.targetVersionId, versionNumber: 2 },
      configuration: body.configuration ?? { ignoreWhitespace: false, ignoreCase: false },
      createdBy: { id: mockUser.id, name: mockUser.name },
      createdAt: new Date().toISOString(),
      completedAt: null,
      summary: null,
    };
    comparisonsStore.unshift(created);
    return ok<ComparisonRunDto>(created);
  }),

  http.get(`${API}/workspaces/:workspaceId/comparisons/:runId/changes`, ({ request, params }) => {
    const runId = String(params.runId);
    const url = new URL(request.url);
    const page = Number(url.searchParams.get("page") || "1");
    const pageSize = Number(url.searchParams.get("pageSize") || "50");
    const all = getAllChanges(runId);
    const filtered = filterChanges(all, url);
    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);
    return okPaginated(items, page, pageSize, total);
  }),

  http.get(`${API}/workspaces/:workspaceId/comparisons/:runId/changes/:changeId`, ({ request, params }) => {
    const runId = String(params.runId);
    const changeId = String(params.changeId);
    const url = new URL(request.url);
    const all = getAllChanges(runId);
    const filtered = filterChanges(all, url);
    const index = filtered.findIndex((c) => c.id === changeId);
    const found = all.find((c) => c.id === changeId);
    if (!found) {
      return err({ status: 404, errorCode: "CHANGE_NOT_FOUND", message: "Change not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}/changes/${changeId}` });
    }
    return ok({ ...found, indexInFilter: index >= 0 ? index : null });
  }),

  http.put(`${API}/workspaces/:workspaceId/comparisons/:runId/changes/:changeId/review`, async ({ request, params }) => {
    const runId = String(params.runId);
    const changeId = String(params.changeId);
    const body = (await request.json()) as { status: string; note?: string | null };
    const all = getAllChanges(runId);
    const found = all.find((c) => c.id === changeId);
    if (!found) {
      return err({ status: 404, errorCode: "CHANGE_NOT_FOUND", message: "Change not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}/changes/${changeId}` });
    }
    const review: ChangeReviewDto = {
      status: (body.status as ChangeReviewDto["status"]) || "UNREVIEWED",
      note: body.note ?? null,
      reviewedBy: { id: mockUser.id, name: mockUser.name },
      reviewedAt: nowIso(),
      updatedAt: nowIso(),
    };
    reviewOverrides.set(reviewKey(runId, changeId), review);
    return ok<ChangeReviewDto>(review);
  }),

  http.get(`${API}/workspaces/:workspaceId/comparisons/:runId/ai-analyses`, ({ params }) => {
    const runId = String(params.runId);
    if (runId === "missing") {
      return err({ status: 404, errorCode: "COMPARISON_NOT_FOUND", message: "Comparison not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}/ai-analyses` });
    }
    const items = aiAnalysesStore.filter((a) => {
      const r = (a as unknown as { __runId?: string }).__runId;
      return r ? r === runId : runId === "cmp-1";
    });
    return ok<AiAnalysisDto[]>(items);
  }),

  http.get(`${API}/workspaces/:workspaceId/ai-analyses/:analysisId`, ({ params }) => {
    const analysisId = String(params.analysisId);
    const found = aiAnalysesStore.find((a) => a.id === analysisId);
    if (!found) {
      return err({ status: 404, errorCode: "AI_ANALYSIS_NOT_FOUND", message: "AI analysis not found.", path: `/api/v1/workspaces/${params.workspaceId}/ai-analyses/${analysisId}` });
    }
    return ok<AiAnalysisDto>(found);
  }),

  http.post(`${API}/workspaces/:workspaceId/comparisons/:runId/ai-analyses`, ({ params }) => {
    const runId = String(params.runId);
    if (runId === "missing") {
      return err({ status: 404, errorCode: "COMPARISON_NOT_FOUND", message: "Comparison not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}/ai-analyses` });
    }
    const id = `ai-new-${aiSeq++}`;
    const created: AiAnalysisDto & { __runId?: string } = {
      id,
      status: "QUEUED",
      errorCode: null,
      provider: "mock",
      model: "mock-ai-v1",
      createdAt: nowIso(),
      analyzedChangeCount: null,
      totalChangeCount: runId === "cmp-5000" ? 5000 : 120,
      summary: null,
      insights: [],
      __runId: runId,
    };
    aiAnalysesStore.unshift(created);
    return ok<AiAnalysisDto>(created);
  }),
];
