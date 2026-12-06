import { http, HttpResponse } from "msw";
import type { DocumentDto, VersionContentDto, VersionDto } from "@/features/documents/types";
import type { ComparisonRunDto } from "@/features/comparisons/types";
import { err, ok, mockUser } from "./auth";

const API = "*/api/v1";

export const mockDocument: DocumentDto = {
  id: "doc-1",
  title: "Supplier Agreement",
  description: "Main contract",
  status: "ACTIVE",
  createdBy: { id: mockUser.id, name: mockUser.name },
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z",
  latestVersion: { id: "ver-1", versionNumber: 1, processingStatus: "COMPLETED" },
};

export const mockVersionCompleted: VersionDto = {
  id: "ver-1",
  versionNumber: 1,
  originalFilename: "agreement-v1.pdf",
  mimeType: "application/pdf",
  fileSize: 1024,
  processingStatus: "COMPLETED",
  errorCode: null,
  uploadedBy: { id: mockUser.id, name: mockUser.name },
  createdAt: "2026-12-01T10:00:00.000Z",
};

export const mockVersionProcessing: VersionDto = {
  id: "ver-2",
  versionNumber: 2,
  originalFilename: "agreement-v2.pdf",
  mimeType: "application/pdf",
  fileSize: 2048,
  processingStatus: "PROCESSING",
  errorCode: null,
  uploadedBy: { id: mockUser.id, name: mockUser.name },
  createdAt: "2026-12-02T10:00:00.000Z",
};

export const mockVersionFailed: VersionDto = {
  id: "ver-3",
  versionNumber: 3,
  originalFilename: "broken.pdf",
  mimeType: "application/pdf",
  fileSize: 512,
  processingStatus: "FAILED",
  errorCode: "EXTRACTION_FAILED",
  uploadedBy: { id: mockUser.id, name: mockUser.name },
  createdAt: "2026-12-03T10:00:00.000Z",
};

export const mockVersionContent: VersionContentDto = {
  blocks: [
    { id: "b1", type: "heading", level: 1, text: "Agreement", sectionPath: ["Agreement"], page: 1 },
    { id: "b2", type: "paragraph", level: null, text: "This is paragraph one.", sectionPath: ["Agreement"], page: 1 },
    { id: "b3", type: "list_item", level: null, text: "First item", sectionPath: ["Agreement"], page: 1 },
    { id: "b4", type: "page_marker", level: null, text: "Page 2", sectionPath: null, page: 2 },
    { id: "b5", type: "paragraph", level: null, text: "Second page text.", sectionPath: ["Agreement"], page: 2 },
  ],
};

export const mockComparison: ComparisonRunDto = {
  id: "cmp-1",
  status: "COMPLETED",
  errorCode: null,
  document: { id: mockDocument.id, title: mockDocument.title },
  sourceVersion: { id: "ver-1", versionNumber: 1 },
  targetVersion: { id: "ver-2", versionNumber: 2 },
  configuration: { ignoreWhitespace: false, ignoreCase: false },
  createdBy: { id: mockUser.id, name: mockUser.name },
  createdAt: "2026-12-02T12:00:00.000Z",
  completedAt: "2026-12-02T12:01:00.000Z",
  summary: {
    total: 120,
    byCategory: { ADDED: 30, REMOVED: 30, MODIFIED: 30, STRUCTURAL: 30, SEMANTIC: 0, FORMATTING: 0 },
    bySeverity: { HIGH: 40, MEDIUM: 40, LOW: 40 },
    byReview: { UNREVIEWED: 120, REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 },
  },
};

export function okPaginated<T>(items: T[], page = 1, pageSize = 20, total?: number) {
  const actualTotal = total ?? items.length;
  const totalPages = Math.max(1, Math.ceil(actualTotal / pageSize));
  return HttpResponse.json({
    success: true,
    data: items,
    meta: {
      page,
      pageSize,
      total: actualTotal,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
    correlationId: "cid-test",
  });
}

export const documentHandlers = [
  http.get(`${API}/workspaces/:workspaceId/documents`, ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") ?? "ACTIVE";
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    let items = [mockDocument];
    if (status === "ARCHIVED") {
      items = [{ ...mockDocument, id: "doc-archived", title: "Archived Doc", status: "ARCHIVED" }];
    }
    if (search) {
      items = items.filter((d) => d.title.toLowerCase().includes(search));
    }
    return okPaginated(items, 1, 20, items.length);
  }),

  http.post(`${API}/workspaces/:workspaceId/documents`, async ({ request }) => {
    const body = (await request.json()) as { title?: string; description?: string };
    return ok<DocumentDto>({
      ...mockDocument,
      id: "doc-new",
      title: body.title ?? "Untitled",
      description: body.description ?? null,
      latestVersion: null,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
  }),

  http.get(`${API}/workspaces/:workspaceId/documents/:documentId`, ({ params }) => {
    if (params.documentId === "missing") {
      return err({ status: 404, errorCode: "DOCUMENT_NOT_FOUND", message: "Document not found.", path: `/api/v1/workspaces/${params.workspaceId}/documents/${params.documentId}` });
    }
    return ok<DocumentDto>({ ...mockDocument, id: String(params.documentId) });
  }),

  http.patch(`${API}/workspaces/:workspaceId/documents/:documentId`, async ({ params, request }) => {
    const body = (await request.json()) as { title?: string; description?: string | null };
    return ok<DocumentDto>({
      ...mockDocument,
      id: String(params.documentId),
      ...(body.title ? { title: body.title } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
    });
  }),

  http.post(`${API}/workspaces/:workspaceId/documents/:documentId/archive`, ({ params }) => {
    return ok<DocumentDto>({ ...mockDocument, id: String(params.documentId), status: "ARCHIVED" });
  }),

  http.post(`${API}/workspaces/:workspaceId/documents/:documentId/unarchive`, ({ params }) => {
    return ok<DocumentDto>({ ...mockDocument, id: String(params.documentId), status: "ACTIVE" });
  }),

  http.delete(`${API}/workspaces/:workspaceId/documents/:documentId`, () => {
    return ok({ deleted: true });
  }),

  http.get(`${API}/workspaces/:workspaceId/documents/:documentId/versions`, () => {
    return ok<VersionDto[]>([mockVersionCompleted]);
  }),

  http.get(`${API}/workspaces/:workspaceId/documents/:documentId/versions/:versionId`, ({ params }) => {
    if (params.versionId === "missing") {
      return err({ status: 404, errorCode: "VERSION_NOT_FOUND", message: "Version not found.", path: `/api/v1/workspaces/${params.workspaceId}/documents/${params.documentId}/versions/${params.versionId}` });
    }
    return ok<VersionDto>({ ...mockVersionCompleted, id: String(params.versionId) });
  }),

  http.get(`${API}/workspaces/:workspaceId/documents/:documentId/versions/:versionId/content`, () => {
    return ok<VersionContentDto>(mockVersionContent);
  }),

  http.post(`${API}/workspaces/:workspaceId/documents/:documentId/versions/upload-url`, () => {
    return ok({ uploadUrl: "https://storage.local/upload/test", uploadToken: "upload-token-1" });
  }),

  http.post(`${API}/workspaces/:workspaceId/documents/:documentId/versions`, () => {
    return ok<VersionDto>({ ...mockVersionProcessing, id: "ver-new", versionNumber: 2 });
  }),

  http.get(`${API}/workspaces/:workspaceId/documents/:documentId/versions/:versionId/download-url`, () => {
    return ok({ downloadUrl: "https://storage.local/download/test" });
  }),
];
