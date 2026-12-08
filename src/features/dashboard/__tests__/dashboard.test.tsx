// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { http } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import { ok, err } from "@/test/msw/handlers/auth";
import WorkspaceDashboardPage from "@/app/(app)/w/[workspaceId]/page";

installRelativeFetchPatch();

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws-1" }),
}));

function renderWithStore(ui: React.ReactElement) {
  const store = makeStore();
  return { store, ...render(<Provider store={store}>{ui}</Provider>) };
}

beforeEach(() => {
  server.use(
    http.get("*/api/v1/workspaces/:workspaceId/dashboard", () =>
      ok({ documentCount: 3, comparisonCount: 2, needsAttentionCount: 1 }),
    ),
    http.get("*/api/v1/workspaces/:workspaceId/documents", () =>
      ok({
        data: [
          {
            id: "doc-1",
            title: "Policy A",
            description: null,
            status: "ACTIVE",
            createdBy: { id: "u1", name: "Test User" },
            createdAt: "2026-12-01T10:00:00.000Z",
            updatedAt: "2026-12-05T10:00:00.000Z",
            latestVersion: { id: "v1", versionNumber: 2, processingStatus: "COMPLETED" },
          },
        ],
        meta: { page: 1, pageSize: 5, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      }),
    ),
    http.get("*/api/v1/workspaces/:workspaceId/comparisons", () =>
      ok({
        data: [
          {
            id: "cmp-1",
            status: "COMPLETED",
            errorCode: null,
            document: { id: "doc-1", title: "Policy A" },
            sourceVersion: { id: "v1", versionNumber: 1 },
            targetVersion: { id: "v2", versionNumber: 2 },
            configuration: { ignoreWhitespace: false, ignoreCase: false },
            createdBy: { id: "u1", name: "Test User" },
            createdAt: "2026-12-05T10:00:00.000Z",
            completedAt: "2026-12-05T10:01:00.000Z",
            summary: { total: 1, byCategory: { MODIFIED: 1 }, bySeverity: {}, byReview: { UNREVIEWED: 1 } },
          },
        ],
        meta: { page: 1, pageSize: 5, total: 1, totalPages: 1, hasNext: false, hasPrev: false },
      }),
    ),
    http.get("*/api/v1/workspaces/:workspaceId/processing", () => ok([])),
  );
});

afterEach(() => {
  cleanup();
});

describe("WorkspaceDashboardPage", () => {
  it("renders summary and widgets independently", async () => {
    renderWithStore(<WorkspaceDashboardPage />);

    expect(await screen.findByText("Documents")).toBeInTheDocument();
    expect(screen.getByText("Completed comparisons")).toBeInTheDocument();
    expect(screen.getByText("Needs attention")).toBeInTheDocument();
    expect((await screen.findAllByText("Policy A")).length).toBeGreaterThan(0);
    expect(screen.getByText("Recent documents")).toBeInTheDocument();
    expect(screen.getByText("Recent comparisons")).toBeInTheDocument();
    expect(await screen.findByText("No active processing")).toBeInTheDocument();
  });

  it("shows onboarding card for empty workspace", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/dashboard", () =>
        ok({ documentCount: 0, comparisonCount: 0, needsAttentionCount: 0 }),
      ),
      http.get("*/api/v1/workspaces/:workspaceId/documents", () =>
        ok({ data: [], meta: { page: 1, pageSize: 5, total: 0, totalPages: 1, hasNext: false, hasPrev: false } }),
      ),
      http.get("*/api/v1/workspaces/:workspaceId/comparisons", () =>
        ok({ data: [], meta: { page: 1, pageSize: 5, total: 0, totalPages: 1, hasNext: false, hasPrev: false } }),
      ),
    );

    renderWithStore(<WorkspaceDashboardPage />);

    expect(await screen.findByText("Welcome to your workspace")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Upload a document" })).toBeInTheDocument();
  });

  it("keeps other widgets working when one widget errors", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/documents", () =>
        err({ status: 500, errorCode: "INTERNAL_ERROR", message: "boom" }),
      ),
    );

    renderWithStore(<WorkspaceDashboardPage />);

    expect(await screen.findByText("Could not load documents")).toBeInTheDocument();
    // summary still renders
    expect(await screen.findByText("Needs attention")).toBeInTheDocument();
    // comparisons still renders
    expect(await screen.findByText("Policy A")).toBeInTheDocument();
  });

  it("shows processing items when active jobs exist", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/processing", () =>
        ok([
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
        ]),
      ),
    );

    renderWithStore(<WorkspaceDashboardPage />);

    expect(await screen.findByText("Policy.pdf")).toBeInTheDocument();
    expect(screen.getAllByText(/Document extraction/).length).toBeGreaterThan(0);
  });

  it("renders processing widget with active item link", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/processing", () =>
        ok([
          {
            id: "proc-2",
            type: "COMPARISON",
            status: "QUEUED",
            resourceType: "comparison_run",
            resourceId: "cmp-9",
            label: "Queued comparison",
            documentId: "doc-1",
            comparisonId: "cmp-9",
            startedAt: null,
          },
        ]),
      ),
    );

    renderWithStore(<WorkspaceDashboardPage />);

    const link = await screen.findByRole("link", { name: "Queued comparison" });
    expect(link).toHaveAttribute("href", "/w/ws-1/comparisons/cmp-9");
    expect(screen.getAllByText(/Comparison/).length).toBeGreaterThan(0);
  });

  it("hides create and upload actions for viewers", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId", () =>
        ok({
          id: "ws-1",
          name: "Acme",
          settings: { aiEnabled: false },
          myRole: "VIEWER",
          permissions: ["workspace:read"],
        }),
      ),
      http.get("*/api/v1/workspaces/:workspaceId/dashboard", () =>
        ok({ documentCount: 0, comparisonCount: 0, needsAttentionCount: 0 }),
      ),
      http.get("*/api/v1/workspaces/:workspaceId/documents", () =>
        ok({ data: [], meta: { page: 1, pageSize: 5, total: 0, totalPages: 1, hasNext: false, hasPrev: false } }),
      ),
      http.get("*/api/v1/workspaces/:workspaceId/comparisons", () =>
        ok({ data: [], meta: { page: 1, pageSize: 5, total: 0, totalPages: 1, hasNext: false, hasPrev: false } }),
      ),
    );

    renderWithStore(<WorkspaceDashboardPage />);

    expect(await screen.findByText("No comparisons yet")).toBeInTheDocument();
    expect(screen.queryByText("Welcome to your workspace")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "New comparison" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Upload a document" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Create a comparison" })).not.toBeInTheDocument();
  });
});
