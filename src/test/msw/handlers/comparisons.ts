import { http, HttpResponse } from "msw";
import type { ComparisonChangeDto, ComparisonRunDto } from "@/features/comparisons/types";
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
    if (runId === "cmp-processing") {
      return ok<ComparisonRunDto>({ ...comparisonsStore[1] });
    }
    if (runId === "cmp-5000") {
      return ok<ComparisonRunDto>({
        ...mockComparison,
        id: "cmp-5000",
        status: "COMPLETED",
        summary: {
          total: 5000,
          byCategory: { ADDED: 1250, REMOVED: 1250, MODIFIED: 1250, STRUCTURAL: 1250 },
          bySeverity: { HIGH: 1667, MEDIUM: 1667, LOW: 1666 },
          byReview: { UNREVIEWED: 5000, REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 },
        },
      });
    }
    return ok<ComparisonRunDto>({ ...mockComparison, id: runId });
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
    const all = runId === "cmp-5000" ? generateComparisonChanges(5000) : defaultChanges;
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
    const all = runId === "cmp-5000" ? generateComparisonChanges(5000) : defaultChanges;
    const filtered = filterChanges(all, url);
    const index = filtered.findIndex((c) => c.id === changeId);
    const found = all.find((c) => c.id === changeId);
    if (!found) {
      return err({ status: 404, errorCode: "CHANGE_NOT_FOUND", message: "Change not found.", path: `/api/v1/workspaces/${params.workspaceId}/comparisons/${runId}/changes/${changeId}` });
    }
    return ok({ ...found, indexInFilter: index >= 0 ? index : null });
  }),
];
