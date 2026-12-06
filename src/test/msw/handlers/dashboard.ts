import { http } from "msw";
import type { ProcessingItemDto, WorkspaceDashboardDto } from "@/features/dashboard/types";
import { ok } from "./auth";

const API = "*/api/v1";

export const mockDashboard: WorkspaceDashboardDto = {
  documentCount: 3,
  comparisonCount: 2,
  needsAttentionCount: 1,
};

export const mockProcessingItems: ProcessingItemDto[] = [
  {
    id: "proc-1",
    type: "DOCUMENT_EXTRACTION",
    status: "PROCESSING",
    resourceType: "document_version",
    resourceId: "ver-1",
    label: "Policy.pdf",
    documentId: "doc-1",
    comparisonId: null,
    startedAt: "2026-12-06T10:00:00.000Z",
  },
];

export const dashboardHandlers = [
  http.get(`${API}/workspaces/:workspaceId/dashboard`, () => {
    return ok<WorkspaceDashboardDto>(mockDashboard);
  }),

  http.get(`${API}/workspaces/:workspaceId/processing`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    if (status !== "active") {
      // Contract says 422 for missing/invalid status
      return ok<ProcessingItemDto[]>([]);
    }
    return ok<ProcessingItemDto[]>(mockProcessingItems);
  }),
];
