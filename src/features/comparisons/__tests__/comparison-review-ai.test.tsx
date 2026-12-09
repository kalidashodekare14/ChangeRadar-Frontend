// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { toast } from "sonner";
import { Provider } from "react-redux";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { makeStore } from "@/store/store";
import { installRelativeFetchPatch } from "@/test/requestPatch";
import ComparisonDetailPage from "@/app/(app)/w/[workspaceId]/comparisons/[comparisonId]/page";

installRelativeFetchPatch();

const pushMock = vi.fn();
const replaceMock = vi.fn();
let currentParams = new URLSearchParams("");

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws-1", comparisonId: "cmp-1" }),
  useRouter: () => ({ push: pushMock, replace: replaceMock, back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/w/ws-1/comparisons/cmp-1",
  useSearchParams: () => currentParams,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: (opts: { count: number; estimateSize: () => number }) => {
    const [scrollIndex, setScrollIndex] = React.useState(0);
    const size = Math.max(1, opts.estimateSize());
    const start = Math.max(0, scrollIndex - 5);
    const end = Math.min(opts.count, start + 30);
    const items = [] as Array<{ key: number; index: number; start: number; size: number }>;
    for (let i = start; i < end; i++) items.push({ key: i, index: i, start: i * size, size });
    return {
      getVirtualItems: () => items,
      getTotalSize: () => opts.count * size,
      scrollToIndex: (index: number) => setScrollIndex(index),
      measureElement: () => {},
    };
  },
}));

function renderPage() {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <ComparisonDetailPage />
    </Provider>,
  );
}

function mockWorkspace(overrides?: { aiEnabled?: boolean; permissions?: string[] }) {
  server.use(
    http.get("*/api/v1/workspaces/:workspaceId", () =>
      HttpResponse.json({
        success: true,
        data: {
          id: "ws-1",
          name: "Acme",
          settings: { aiEnabled: overrides?.aiEnabled ?? true },
          myRole: "OWNER",
          permissions:
            overrides?.permissions ?? [
              "workspace:read",
              "workspace:update",
              "document:write",
              "comparison:create",
              "ai:run",
              "review:update",
            ],
        },
        correlationId: "cid-test",
      }),
    ),
  );
}

describe("Comparison review + AI", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    currentParams = new URLSearchParams("");
    vi.mocked(toast.success).mockReset();
    vi.mocked(toast.error).mockReset();
    mockWorkspace();
  });
  afterEach(() => cleanup());

  it("shows AI summary/coverage and per-change 'Not analyzed by AI' when no insight exists", async () => {
    renderPage();
    expect(await screen.findByText(/Key changes/i)).toBeInTheDocument();
    expect(screen.getByText(/Analyzed 2 of 120 changes/i)).toBeInTheDocument();

    // select change #2 (no insight in seeded ai-1, which has chg-1 and chg-3)
    const twos = await screen.findAllByText("#2");
    fireEvent.click(twos[0]);
    // AI insight content now lives in its own detail tab.
    const aiTabs = await screen.findAllByRole("tab", { name: "AI insight" });
    fireEvent.mouseDown(aiTabs[0]);
    fireEvent.click(aiTabs[0]);
    expect((await screen.findAllByText(/Not analyzed by AI/i)).length).toBeGreaterThan(0);
  });

  it("shows AI disabled state with settings link for admins", async () => {
    mockWorkspace({ aiEnabled: false });
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses", () =>
        HttpResponse.json({ success: true, data: [], correlationId: "cid-test" }),
      ),
    );

    renderPage();
    expect(await screen.findByText(/AI analysis is disabled for this workspace/i)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Open workspace settings/i });
    expect(link.getAttribute("href")).toContain("/w/ws-1/settings");
  });

  it("shows AI_LIMIT_REACHED message when run fails with 429 limit", async () => {
    let called = 0;
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses", () =>
        HttpResponse.json({ success: true, data: [], correlationId: "cid-test" }),
      ),
      http.post("*/api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses", () => {
        called++;
        return HttpResponse.json(
          {
            success: false,
            statusCode: 429,
            errorCode: "AI_LIMIT_REACHED",
            message: "Limit reached",
            correlationId: "cid-test",
            timestamp: "2026-01-01T00:00:00.000Z",
            path: "/api/v1/workspaces/ws-1/comparisons/cmp-1/ai-analyses",
          },
          { status: 429 },
        );
      }),
    );

    renderPage();
    const runBtn = await screen.findByRole("button", { name: /Run analysis/i });
    fireEvent.click(runBtn);
    await waitFor(() => expect(called).toBe(1));
    expect(await screen.findByRole("alert")).toHaveTextContent(/AI analysis limit reached/i);
  });

  it("shows failed AI state", async () => {
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses", () =>
        HttpResponse.json({
          success: true,
          data: [
            {
              id: "ai-failed",
              status: "FAILED",
              errorCode: "AI_PROVIDER_ERROR",
              provider: "mock",
              model: "mock-ai-v1",
              createdAt: "2026-12-02T12:05:00.000Z",
              analyzedChangeCount: null,
              totalChangeCount: 120,
              summary: null,
              insights: [],
            },
          ],
          correlationId: "cid-test",
        }),
      ),
    );

    renderPage();
    expect((await screen.findAllByText(/AI analysis failed/i)).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/couldn't be completed right now/i)).length).toBeGreaterThan(0);
  });

  it("updates review via button, updates progress, and rolls back on error", async () => {
    server.use(
      http.put("*/api/v1/workspaces/:workspaceId/comparisons/:runId/changes/:changeId/review", async () => {
        await new Promise((r) => setTimeout(r, 50));
        return HttpResponse.json(
          { success: false, error: { errorCode: "INTERNAL_ERROR", message: "Boom" }, correlationId: "cid-test" },
          { status: 500 },
        );
      }),
    );

    renderPage();
    expect(await screen.findByText(/0 of 120 reviewed/i)).toBeInTheDocument();

    const first = await screen.findAllByText("#1");
    fireEvent.click(first[0]);

    const reviewBtns = await screen.findAllByRole("button", { name: "Reviewed" });
    fireEvent.click(reviewBtns[0]);

    // optimistic progress update happens
    await waitFor(() => {
      expect(screen.getByText(/1 of 120 reviewed/i)).toBeInTheDocument();
    });

    // rollback on error
    await waitFor(() => {
      expect(screen.getByText(/0 of 120 reviewed/i)).toBeInTheDocument();
    });
  });

  it("supports r keyboard shortcut for review when permitted", async () => {
    let called = 0;
    server.use(
      http.put("*/api/v1/workspaces/:workspaceId/comparisons/:runId/changes/:changeId/review", async ({ request }) => {
        called++;
        const body = (await request.json()) as { status: string };
        return HttpResponse.json({
          success: true,
          data: {
            status: body.status,
            note: null,
            reviewedBy: { id: "u-1", name: "Ada Lovelace" },
            reviewedAt: "2026-12-02T12:10:00.000Z",
            updatedAt: "2026-12-02T12:10:00.000Z",
          },
          correlationId: "cid-test",
        });
      }),
    );

    renderPage();
    const first = await screen.findAllByText("#1");
    fireEvent.click(first[0]);

    fireEvent.keyDown(window, { key: "r" });
    await waitFor(() => expect(called).toBe(1));
  });

  it("hides review controls when user lacks review:update permission", async () => {
    mockWorkspace({ permissions: ["workspace:read"] });
    renderPage();
    const first = await screen.findAllByText("#1");
    fireEvent.click(first[0]);

    expect((await screen.findAllByText(/Change details/i)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Reviewed" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Status: UNREVIEWED/i).length).toBeGreaterThan(0);
  });

  it("keeps selected change, view mode, and details panel open after a review status update", async () => {
    currentParams = new URLSearchParams("view=split");
    renderPage();

    expect(await screen.findByText(/Key changes/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Side by side" })).toBeInTheDocument();

    // Open details panel.
    const detailsBtn = screen.getAllByRole("button", { name: /Details/i })[0];
    fireEvent.click(detailsBtn);
    expect(detailsBtn.getAttribute("aria-expanded")).toBe("true");

    // Select change #1.
    const ones = await screen.findAllByText("#1");
    fireEvent.click(ones[0]);
    await waitFor(() => {
      expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    });

    // Update review status.
    const reviewedBtns = await screen.findAllByRole("button", { name: "Reviewed" });
    fireEvent.click(reviewedBtns[0]);

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Review updated.");
    });

    // Context preserved: selection, details panel, and view mode remain intact.
    expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /Details/i })[0].getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Side by side" })).toBeInTheDocument();
    expect(screen.getAllByText("#1").length).toBeGreaterThan(0);
    expect(vi.mocked(toast.error)).not.toHaveBeenCalled();
  });

  it("keeps selection when saving a review note", async () => {
    renderPage();

    const ones = await screen.findAllByText("#1");
    fireEvent.click(ones[0]);
    await waitFor(() => {
      expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    });

    const noteBoxes = await screen.findAllByPlaceholderText("Add a review note");
    fireEvent.change(noteBoxes[0], { target: { value: "Looks good" } });

    const saveBtns = screen.getAllByRole("button", { name: "Save note" });
    fireEvent.click(saveBtns[0]);

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Review updated.");
    });

    expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("#1").length).toBeGreaterThan(0);
    expect(vi.mocked(toast.error)).not.toHaveBeenCalled();
  });

  it("keeps details panel stable when a review update changes filtered results", async () => {
    currentParams = new URLSearchParams("reviewStatus=UNREVIEWED");

    renderPage();

    const anyChange = await screen.findAllByText(/^#\d+$/);
    fireEvent.click(anyChange[0]);
    await waitFor(() => {
      expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    });

    const reviewedBtns = await screen.findAllByRole("button", { name: "Reviewed" });
    fireEvent.click(reviewedBtns[0]);

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Review updated.");
    });

    expect(screen.queryByText(/Select a change to see details/i)).not.toBeInTheDocument();
    expect(vi.mocked(toast.error)).not.toHaveBeenCalled();
  });
});
