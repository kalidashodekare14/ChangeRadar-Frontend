// @vitest-environment jsdom
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
let currentComparisonId = "cmp-1";

vi.mock("next/navigation", () => ({
  useParams: () => ({ workspaceId: "ws-1", comparisonId: currentComparisonId }),
  useRouter: () => ({ push: pushMock, replace: replaceMock, back: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/w/ws-1/comparisons/cmp-1",
  useSearchParams: () => currentParams,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

// Deterministic virtualizer for jsdom (no layout). Renders a window of rows.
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

describe("Comparison viewer", () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    currentParams = new URLSearchParams("");
    currentComparisonId = "cmp-1";
  });
  afterEach(() => cleanup());

  it("loads a completed comparison and renders changes (paged)", async () => {
    renderPage();
    expect(await screen.findByText(/Comparison: Supplier Agreement/i)).toBeInTheDocument();
    expect(await screen.findByText(/120 changes \(paged\)/i)).toBeInTheDocument();
    // first page items from default 120-change fixture
    expect((await screen.findAllByText('#1')).length).toBeGreaterThan(0);
  });

  it("defaults to unified view and closed details panel on first load", async () => {
    renderPage();
    await screen.findByText(/Comparison: Supplier Agreement/i);
    expect((await screen.findAllByText("#1")).length).toBeGreaterThan(0);

    // Details panel is closed by default (desktop control).
    const detailsButtons = screen.getAllByRole("button", { name: /Details/i });
    const desktopDetails = detailsButtons.find((b) => b.getAttribute("aria-controls") === "change-details-panel");
    expect(desktopDetails).toBeTruthy();
    expect(desktopDetails).toHaveAttribute("aria-expanded", "false");

    // Default diff mode is unified: split-only density toggle is absent, unified label is present.
    expect(screen.queryByRole("button", { name: "Focus diff" })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Unified diff/i).length).toBeGreaterThan(0);

    // Manual toggle still works.
    fireEvent.click(screen.getByRole("button", { name: "Side by side" }));
    await waitFor(() => expect(replaceMock).toHaveBeenCalled());
    const last = String(replaceMock.mock.calls.at(-1)?.[0] ?? "");
    expect(last).toContain("view=split");
  });

  it("respects explicit view query param over the default", async () => {
    currentParams = new URLSearchParams("view=split");
    renderPage();
    await screen.findByText(/Comparison: Supplier Agreement/i);
    expect((await screen.findAllByText("#1")).length).toBeGreaterThan(0);

    // Explicit split param should be respected.
    expect(screen.getAllByRole("button", { name: "Focus diff" }).length).toBeGreaterThan(0);
    expect(screen.queryByText("Unified diff")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Unified" }));
    await waitFor(() => expect(replaceMock).toHaveBeenCalled());
    const last = String(replaceMock.mock.calls.at(-1)?.[0] ?? "");
    expect(last).toContain("view=unified");
  });

  it("updates URL when filter changes and clears selected change", async () => {
    currentParams = new URLSearchParams("change=chg-1&category=ADDED");
    renderPage();
    await screen.findByText(/Comparison: Supplier Agreement/i);

    const categorySelect = await screen.findByLabelText("Category");
    fireEvent.change(categorySelect, { target: { value: "REMOVED" } });

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
    const last = String(replaceMock.mock.calls.at(-1)?.[0] ?? "");
    expect(last).toContain("category=REMOVED");
    expect(last).not.toContain("change=");
  });

  it("supports j/k keyboard navigation", async () => {
    renderPage();
    const ones = await screen.findAllByText('#1');
    expect(ones.length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { key: "j" });
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
    // should select second item (chg-2)
    const calls = replaceMock.mock.calls.map((c) => String(c[0]));
    expect(calls.some((c) => c.includes("change=chg-2"))).toBe(true);

    fireEvent.keyDown(window, { key: "k" });
    await waitFor(() => {
      const calls2 = replaceMock.mock.calls.map((c) => String(c[0]));
      expect(calls2.some((c) => c.includes("change=chg-1"))).toBe(true);
    });
  });

  it("resolves ?change= deep link via detail endpoint and clears invalid filtered selection", async () => {
    // change-2 is REMOVED (index 1 in default fixture) but we filter to ADDED -> indexInFilter null
    let detailCalls = 0;
    server.use(
      http.get("*/api/v1/workspaces/:workspaceId/comparisons/:runId/changes/:changeId", async ({ request, params }) => {
        detailCalls++;
        const url = new URL(request.url);
        const category = url.searchParams.get("category");
        // simulate filtered out when category=ADDED but change is REMOVED
        const isFilteredOut = category === "ADDED" && params.changeId === "chg-2";
        return HttpResponse.json({
          success: true,
          data: {
            id: String(params.changeId),
            sequenceNumber: 2,
            category: "REMOVED",
            severity: "MEDIUM",
            oldText: "Old text 2",
            newText: null,
            oldLocation: null,
            newLocation: null,
            metadata: null,
            evidence: [],
            review: { status: "UNREVIEWED", note: null, reviewedBy: null, reviewedAt: null, updatedAt: null },
            indexInFilter: isFilteredOut ? null : 1,
          },
          correlationId: "cid-test",
        });
      }),
    );

    currentParams = new URLSearchParams("change=chg-2&category=ADDED");
    renderPage();
    await screen.findByText(/Comparison: Supplier Agreement/i);

    await waitFor(() => {
      expect(detailCalls).toBeGreaterThan(0);
    });
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
    const last = String(replaceMock.mock.calls.at(-1)?.[0] ?? "");
    expect(last).not.toContain("change=chg-2");
    expect(await screen.findByText(/not in the current filter results/i)).toBeInTheDocument();
  });
});




