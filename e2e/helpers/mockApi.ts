import type { Page, Route } from "@playwright/test";

type Role = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
// (types aligned with src/features/comparisons/types.ts)

type MockUser = { id: string; name: string; email: string; isActive: boolean; createdAt: string; updatedAt: string };
type Workspace = { id: string; name: string; myRole: Role; permissions: string[]; aiEnabled: boolean; createdAt: string; updatedAt: string };

const NOW = "2026-12-06T12:00:00.000Z";

function permissionsFor(role: Role): string[] {
  const common = ["workspace:read", "document:read", "comparison:read", "review:read", "ai:read"];
  if (role === "VIEWER") return common;
  if (role === "MEMBER")
    return [
      ...common,
      "document:write",
      "document:create",
      "document:update",
      "document:delete:own",
      "version:upload",
      "comparison:create",
      "review:update",
      "ai:run",
    ];
  if (role === "ADMIN")
    return [
      ...common,
      "document:write",
      "document:create",
      "document:update",
      "document:delete",
      "document:delete:own",
      "version:upload",
      "comparison:create",
      "review:update",
      "ai:run",
      "workspace:update",
      "member:read",
      "member:manage",
      "member:invite",
      "member:role:update",
      "member:remove",
      "invitation:manage",
    ];
  return [
    ...common,
    "document:write",
    "document:create",
    "document:update",
    "document:delete",
    "document:delete:own",
    "version:upload",
    "comparison:create",
    "review:update",
    "ai:run",
    "workspace:update",
    "workspace:delete",
    "member:read",
    "member:manage",
    "member:invite",
    "member:role:update",
    "member:remove",
    "workspace:transfer",
    "invitation:manage",
  ];
}

function ok<T>(data: T, meta?: unknown) {
  return { success: true, data, correlationId: "e2e-corr", ...(meta ? { meta } : {}) };
}
function err(statusCode: number, errorCode: string, message: string, details?: unknown) {
  return {
    success: false,
    statusCode,
    errorCode,
    message,
    ...(details ? { details } : {}),
    correlationId: "e2e-corr",
    timestamp: NOW,
    path: "/api/v1/mock",
  };
}

function json(route: Route, status: number, body: unknown) {
  return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

function makeChanges(total: number) {
  const categories: Array<"MODIFIED" | "ADDED" | "REMOVED" | "STRUCTURAL"> = ["MODIFIED", "ADDED", "REMOVED", "STRUCTURAL"];
  return Array.from({ length: total }, (_, i) => {
    const n = i + 1;
    const category = categories[i % categories.length];
    return {
      id: `chg_${n}`,
      sequenceNumber: n,
      category,
      severity: n % 3 === 0 ? "HIGH" : "MEDIUM",
      oldText: category === "ADDED" ? null : `Change ${n} summary (old)`,
      newText: category === "REMOVED" ? null : `Change ${n} summary`,
      oldLocation: category === "ADDED" ? null : { blockId: `old_${n}`, pageNumber: Math.floor(i / 10) + 1, sectionPath: ["Doc", "Section"] },
      newLocation: category === "REMOVED" ? null : { blockId: `new_${n}`, pageNumber: Math.floor(i / 10) + 1, sectionPath: ["Doc", "Section"] },
      metadata: { signals: ["text"], inlineDiff: [{ op: "equal", text: `Change ${n} summary` }], blockType: "paragraph" },
      evidence: [],
      review: {
        status: "UNREVIEWED",
        note: null,
        reviewedBy: null,
        reviewedAt: null,
        updatedAt: null,
      },
    };
  });
}

export type MockApiOptions = {
  authenticated?: boolean;
  user?: Partial<MockUser>;
  role?: Role;
  comparisonStatus?: "PROCESSING" | "COMPLETED" | "FAILED";
  comparisonChangesTotal?: number;
  aiEnabled?: boolean;
  aiRunState?: "IDLE" | "PROCESSING" | "COMPLETED" | "FAILED";
  inviteStatus?: "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED";
  inviteEmailMatches?: boolean;
  demoEnabled?: boolean;
};

export async function installMockApi(page: Page, options: MockApiOptions = {}) {
  const state = {
    authed: options.authenticated ?? false,
    csrfIssued: false,
    role: options.role ?? ("OWNER" as Role),
    comparisonStatus: options.comparisonStatus ?? ("COMPLETED" as "PROCESSING" | "COMPLETED" | "FAILED"),
    comparisonChangesTotal: options.comparisonChangesTotal ?? 12,
    aiEnabled: options.aiEnabled ?? true,
    aiRunState: options.aiRunState ?? ("COMPLETED" as "IDLE" | "PROCESSING" | "COMPLETED" | "FAILED"),
    inviteStatus: options.inviteStatus ?? ("PENDING" as "PENDING" | "ACCEPTED" | "EXPIRED" | "REVOKED"),
    inviteEmailMatches: options.inviteEmailMatches ?? true,
    demoEnabled: options.demoEnabled ?? true,
    members: [
      { userId: "u_owner", name: "Owner User", email: "owner@example.com", role: "OWNER" as Role, joinedAt: NOW },
      { userId: "u_viewer", name: "Viewer User", email: "viewer@example.com", role: "VIEWER" as Role, joinedAt: NOW },
    ] as Array<{ userId: string; name: string; email: string; role: Role; joinedAt: string }>,
    invitations: [
      { id: "inv_1", workspaceId: "ws_1", email: "invitee@example.com", role: "MEMBER", status: "PENDING" as string, expiresAt: "2026-12-20T12:00:00.000Z", invitedBy: "u_owner", createdAt: NOW, revokedAt: null as string | null, acceptedAt: null as string | null, inviteUrl: undefined as string | undefined },
    ] as Array<any>,
    documents: [
      { id: "doc_1", workspaceId: "ws_1", title: "Master Service Agreement", status: "ACTIVE", createdBy: { id: "u_owner", name: "Owner User" }, createdAt: NOW, updatedAt: NOW, latestVersion: { id: "ver_2", versionNumber: 2, processingStatus: "COMPLETED" } as { id: string; versionNumber: number; processingStatus: string } | null },
    ],
    versionsByDoc: {
      doc_1: [
        { id: "ver_2", versionNumber: 2, originalFilename: "msa-v2.pdf", mimeType: "application/pdf", fileSize: 1200, processingStatus: "COMPLETED", errorCode: null, uploadedBy: { id: "u_owner", name: "Owner User" }, createdAt: NOW },
        { id: "ver_1", versionNumber: 1, originalFilename: "msa-v1.pdf", mimeType: "application/pdf", fileSize: 1100, processingStatus: "COMPLETED", errorCode: null, uploadedBy: { id: "u_owner", name: "Owner User" }, createdAt: NOW },
      ],
    } as Record<string, Array<any>>,
    comparisons: [
      {
        id: "cmp_1",
        status: (options.comparisonStatus ?? "COMPLETED") as string,
        errorCode: null,
        document: { id: "doc_1", title: "Master Service Agreement" },
        sourceVersion: { id: "ver_1", versionNumber: 1 },
        targetVersion: { id: "ver_2", versionNumber: 2 },
        configuration: { ignoreWhitespace: false, ignoreCase: false },
        createdBy: { id: "u_owner", name: "Owner User" },
        createdAt: NOW,
        completedAt: (options.comparisonStatus ?? "COMPLETED") === "COMPLETED" ? NOW : null,
        summary: {
          total: options.comparisonChangesTotal ?? 12,
          byCategory: { MODIFIED: Math.ceil((options.comparisonChangesTotal ?? 12) / 2), ADDED: 2, REMOVED: 1, STRUCTURAL: 1 },
          bySeverity: { HIGH: 1, MEDIUM: (options.comparisonChangesTotal ?? 12) - 1, LOW: 0, CRITICAL: 0 },
          byReview: { UNREVIEWED: (options.comparisonChangesTotal ?? 12), REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 } as Record<string, number>,
        },
      },
    ],
    changes: makeChanges(options.comparisonChangesTotal ?? 12) as Array<any>,
    aiAnalysis: {
      id: "ai_1",
      status: (options.aiRunState ?? "COMPLETED") as string,
      errorCode: null as string | null,
      provider: "fake",
      model: "fake-model",
      createdAt: NOW,
      analyzedChangeCount: 3,
      totalChangeCount: options.comparisonChangesTotal ?? 12,
      summary: { title: "AI summary", content: "Key contractual terms changed." },
      insights: [
        { id: "ins_1", changeId: "chg_1", type: "EXPLANATION", title: "Insight 1", content: "Potential impact for change 1.", severity: "HIGH", confidenceScore: 0.82, isUncertain: false, evidenceReferences: { changeIds: ["chg_1"], evidenceIds: [] } },
        { id: "ins_2", changeId: "chg_2", type: "RISK", title: "Insight 2", content: "Potential impact for change 2.", severity: "MEDIUM", confidenceScore: 0.7, isUncertain: false, evidenceReferences: { changeIds: ["chg_2"], evidenceIds: [] } },
      ],
    },
  };

  const user: MockUser = {
    id: "u_owner",
    name: "Owner User",
    email: "owner@example.com",
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...options.user,
  };
  if (state.role === "VIEWER") {
    user.id = "u_viewer";
    user.name = "Viewer User";
    user.email = "viewer@example.com";
  }

  const workspace = (): Workspace => ({
    id: "ws_1",
    name: "Acme Workspace",
    myRole: state.role,
    permissions: permissionsFor(state.role),
    aiEnabled: state.aiEnabled,
    createdAt: NOW,
    updatedAt: NOW,
  });

  const setAuthCookie = async () => {
    await page.context().addCookies([
      { name: "cr_access", value: "e2e-access", url: "http://localhost:3100" },
    ]);
  };
  const clearAuthCookie = async () => {
    await page.context().clearCookies();
  };
  if (state.authed) {
    await setAuthCookie();
  } else {
    await clearAuthCookie();
  }

  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname.replace(/^\/api\/v1/, "");
    const method = req.method().toUpperCase();

    // Auth / CSRF
    if (path === "/auth/csrf" && method === "GET") {
      state.csrfIssued = true;
      return json(route, 200, ok({ csrfToken: "e2e-csrf-token" }));
    }
    if (path === "/auth/me" && method === "GET") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      return json(route, 200, ok({ ...user, id: state.role === "VIEWER" ? "u_viewer" : user.id, email: state.role === "VIEWER" ? "viewer@example.com" : user.email, name: state.role === "VIEWER" ? "Viewer User" : user.name }));
    }
    if (path === "/auth/login" && method === "POST") {
      state.authed = true;
      await setAuthCookie();
      return json(route, 200, ok({ user: { ...user, id: "u_owner", email: "owner@example.com", name: "Owner User" } }));
    }
    if (path === "/auth/register" && method === "POST") {
      state.authed = true;
      await setAuthCookie();
      const body = req.postDataJSON() as any;
      return json(route, 201, ok({ user: { ...user, name: body?.name || user.name, email: body?.email || user.email } }));
    }
    if (path === "/auth/logout" && method === "POST") {
      state.authed = false;
      await clearAuthCookie();
      return json(route, 200, ok({ message: "Logged out" }));
    }
    if (path === "/auth/refresh" && method === "POST") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      return json(route, 200, ok({ refreshed: true }));
    }
    if (path === "/auth/demo" && method === "POST") {
      if (!state.demoEnabled) return json(route, 404, err(404, "NOT_FOUND", "Not found."));
      state.authed = true;
      state.role = "OWNER";
      await setAuthCookie();
      return json(route, 200, ok({ workspaceId: "ws_1", comparisonId: "cmp_1" }));
    }

    // Workspaces
    if (path === "/workspaces" && method === "GET") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      return json(route, 200, ok([workspace()]));
    }
    if (path === "/workspaces" && method === "POST") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      return json(route, 201, ok(workspace()));
    }
    if (path === "/workspaces/ws_1" && method === "GET") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      return json(route, 200, ok(workspace()));
    }
    if (path === "/workspaces/ws_1" && method === "PATCH") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      const body = req.postDataJSON() as any;
      if (typeof body?.aiEnabled === "boolean") state.aiEnabled = body.aiEnabled;
      return json(route, 200, ok(workspace()));
    }

    // Members
    if (path === "/workspaces/ws_1/members" && method === "GET") {
      return json(route, 200, ok(state.members));
    }

    // Invitations
    if (path === "/workspaces/ws_1/invitations" && method === "GET") {
      return json(route, 200, ok(state.invitations));
    }
    if (path === "/workspaces/ws_1/invitations" && method === "POST") {
      const body = req.postDataJSON() as any;
      const inv = { id: "inv_2", workspaceId: "ws_1", email: body?.email || "invitee@example.com", role: body?.role || "MEMBER", status: "PENDING", expiresAt: "2026-12-20T12:00:00.000Z", invitedBy: "u_owner", createdAt: NOW, revokedAt: null, acceptedAt: null, inviteUrl: "http://localhost:3100/invite/tok_123" };
      state.invitations = [inv, ...state.invitations];
      return json(route, 201, ok(inv));
    }
    if (path === "/workspaces/ws_1/invitations/inv_1/revoke" && method === "POST") {
      state.invitations = state.invitations.map((i) => (i.id === "inv_1" ? { ...i, status: "REVOKED", revokedAt: NOW } : i));
      return json(route, 200, ok(state.invitations.find((i) => i.id === "inv_1")));
    }
    if (path === "/invitations/tok_123" && method === "GET") {
      return json(route, 200, ok({ workspaceName: "Acme Workspace", role: "MEMBER", status: state.inviteStatus, emailMatches: state.inviteEmailMatches, expiresAt: "2026-12-20T12:00:00.000Z" }));
    }
    if (path === "/invitations/tok_123/accept" && method === "POST") {
      if (!state.authed) return json(route, 401, err(401, "UNAUTHENTICATED", "Authentication required."));
      if (state.inviteStatus !== "PENDING") return json(route, 409, err(409, "INVITATION_NOT_PENDING", "Invitation is not pending."));
      if (!state.inviteEmailMatches) return json(route, 403, err(403, "INVITATION_EMAIL_MISMATCH", "Email mismatch."));
      state.inviteStatus = "ACCEPTED";
      return json(route, 200, ok({ workspaceId: "ws_1", role: "MEMBER" }));
    }

    // Documents
    if (path === "/workspaces/ws_1/documents" && method === "GET") {
      const items = state.documents;
      return json(route, 200, ok({ data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1, hasNext: false, hasPrev: false } }));
    }
    if (path === "/workspaces/ws_1/documents" && method === "POST") {
      const body = req.postDataJSON() as any;
      const doc = { id: "doc_new", workspaceId: "ws_1", title: body?.title || "New Doc", status: "ACTIVE", createdBy: { id: "u_owner", name: "Owner User" }, createdAt: NOW, updatedAt: NOW, latestVersion: null };
      state.documents = [doc, ...state.documents];
      state.versionsByDoc["doc_new"] = [];
      return json(route, 201, ok(doc));
    }
    const documentMatch = path.match(/^\/workspaces\/ws_1\/documents\/(doc_[^/]+)$/);
    if (documentMatch && method === "GET") {
      const doc = state.documents.find((d) => d.id === documentMatch[1]);
      if (!doc) return json(route, 404, err(404, "DOCUMENT_NOT_FOUND", "Document not found."));
      return json(route, 200, ok(doc));
    }
    const documentVersionsMatch = path.match(/^\/workspaces\/ws_1\/documents\/(doc_[^/]+)\/versions$/);
    if (documentVersionsMatch && method === "GET") {
      return json(route, 200, ok(state.versionsByDoc[documentVersionsMatch[1]] || []));
    }
    if (/^\/workspaces\/ws_1\/documents\/doc_1\/versions\/ver_1\/content$/.test(path) && method === "GET") {
      return json(route, 200, ok({ versionId: "ver_1", blocks: [{ id: "old_1", type: "paragraph", text: "Old content 1", pageNumber: 1, sectionPath: ["Doc"] }] }));
    }
    if (/^\/workspaces\/ws_1\/documents\/doc_1\/versions\/ver_2\/content$/.test(path) && method === "GET") {
      return json(route, 200, ok({ versionId: "ver_2", blocks: [{ id: "new_1", type: "paragraph", text: "New content 1", pageNumber: 1, sectionPath: ["Doc"] }] }));
    }

    // Comparisons
    if (path === "/workspaces/ws_1/comparisons" && method === "GET") {
      const docId = url.searchParams.get("documentId");
      const items = state.comparisons.filter((c) => !docId || c.document?.id === docId);
      return json(route, 200, ok({ data: items, meta: { page: 1, pageSize: 20, total: items.length, totalPages: 1, hasNext: false, hasPrev: false } }));
    }
    if (path === "/workspaces/ws_1/comparisons" && method === "POST") {
      const created = { ...state.comparisons[0], id: "cmp_1", status: state.comparisonStatus, summary: { ...state.comparisons[0].summary, total: state.comparisonChangesTotal } };
      return json(route, 201, ok(created));
    }
    const comparisonGet = path.match(/^\/workspaces\/ws_1\/comparisons\/(cmp_[^/]+)$/);
    if (comparisonGet && method === "GET") {
      return json(route, 200, ok({ ...state.comparisons[0], id: comparisonGet[1], status: state.comparisonStatus, summary: { ...state.comparisons[0].summary, total: state.comparisonChangesTotal } }));
    }

    // Changes (paged)
    const changesListMatch = path.match(/^\/workspaces\/ws_1\/comparisons\/(cmp_[^/]+)\/changes$/);
    if (changesListMatch && method === "GET") {
      const pageNum = Number(url.searchParams.get("page") || "1");
      const limit = Number(url.searchParams.get("limit") || url.searchParams.get("pageSize") || "50");
      const category = url.searchParams.get("category") || url.searchParams.get("changeType");
      const reviewStatus = url.searchParams.get("reviewStatus");
      const severity = url.searchParams.get("severity");
      let items = [...state.changes];
      if (category) items = items.filter((c) => c.category === category);
      if (reviewStatus) items = items.filter((c) => (c.review?.status || "UNREVIEWED") === reviewStatus);
      if (severity) items = items.filter((c) => c.severity === severity);
      const total = items.length;
      const start = (pageNum - 1) * limit;
      const paged = items.slice(start, start + limit);
      return json(route, 200, ok({
        data: paged,
        meta: { page: pageNum, pageSize: limit, total, totalPages: Math.max(1, Math.ceil(total / limit)), hasNext: start + limit < total, hasPrev: pageNum > 1 },
        filters: { category: category || null, reviewStatus: reviewStatus || null, severity: severity || null },
      }));
    }
    // Change detail
    const changeMatch = path.match(/^\/workspaces\/ws_1\/comparisons\/(cmp_[^/]+)\/changes\/(chg_\d+)$/);
    if (changeMatch && method === "GET") {
      const change = state.changes.find((c) => c.id === changeMatch[2]);
      if (!change) return json(route, 404, err(404, "NOT_FOUND", "Not found."));
      const category = url.searchParams.get("category") || url.searchParams.get("changeType");
      const reviewStatus = url.searchParams.get("reviewStatus");
      const severity = url.searchParams.get("severity");
      let filtered = [...state.changes];
      if (category) filtered = filtered.filter((c) => c.category === category);
      if (reviewStatus) filtered = filtered.filter((c) => (c.review?.status || "UNREVIEWED") === reviewStatus);
      if (severity) filtered = filtered.filter((c) => c.severity === severity);
      const indexInFilter = filtered.findIndex((c) => c.id === change.id);
      return json(route, 200, ok({ ...change, indexInFilter }));
    }
    // Review update
    if (changeMatch && method === "PATCH") {
      const body = req.postDataJSON() as any;
      const nextStatus = body?.status || body?.reviewStatus || "UNREVIEWED";
      const nextNote = body?.note ?? body?.reviewNote ?? null;
      state.changes = state.changes.map((c) =>
        c.id === changeMatch[2]
          ? {
              ...c,
              review: {
                status: nextStatus,
                note: nextNote,
                reviewedBy: nextStatus === "UNREVIEWED" ? null : { id: "u_owner", name: "Owner User" },
                reviewedAt: nextStatus === "UNREVIEWED" ? null : NOW,
                updatedAt: NOW,
              },
            }
          : c,
      );
      const change = state.changes.find((c) => c.id === changeMatch[2]);
      const counts = { UNREVIEWED: 0, REVIEWED: 0, NEEDS_ATTENTION: 0, IGNORED: 0 } as Record<string, number>;
      for (const c of state.changes) {
        const st = c.review?.status || "UNREVIEWED";
        counts[st] = (counts[st] || 0) + 1;
      }
      state.comparisons[0].summary.byReview = counts as any;
      return json(route, 200, ok(change));
    }

    // AI
    const aiMatch = path.match(/^\/workspaces\/ws_1\/comparisons\/(cmp_[^/]+)\/ai-analyses$/);
    if (aiMatch && method === "GET") {
      if (state.aiRunState === "IDLE") return json(route, 200, ok([]));
      return json(route, 200, ok([{ ...state.aiAnalysis, status: state.aiRunState, comparisonId: aiMatch[1] }]));
    }
    if (aiMatch && method === "POST") {
      state.aiRunState = "COMPLETED";
      return json(route, 201, ok({ ...state.aiAnalysis, status: "COMPLETED", comparisonId: aiMatch[1] }));
    }

    // Dashboard
    if (path === "/workspaces/ws_1/dashboard" && method === "GET") {
      return json(route, 200, ok({ counts: { documents: state.documents.length, versions: 2, comparisons: state.comparisons.length, pendingReviews: state.changes.filter((c) => c.reviewStatus === "UNREVIEWED").length } }));
    }
    if (path === "/workspaces/ws_1/processing" && method === "GET") {
      return json(route, 200, ok([]));
    }

    // Fallback
    return json(route, 404, err(404, "NOT_FOUND", `No mock for ${method} ${path}`));
  });
}
