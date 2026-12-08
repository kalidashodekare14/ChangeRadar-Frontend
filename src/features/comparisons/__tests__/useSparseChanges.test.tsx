// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useSparseChanges } from "../lib/useSparseChanges";
import type { ComparisonChangeDto } from "../types";

function makeChange(id: string, sequenceNumber: number): ComparisonChangeDto {
  return {
    id,
    comparisonRunId: "run-1",
    sequenceNumber,
    category: "MODIFIED",
    severity: "LOW",
    oldText: "old",
    newText: "new",
    oldLocation: null,
    newLocation: null,
    metadata: null,
    review: { status: "UNREVIEWED", note: null, reviewedBy: null, reviewedAt: null, updatedAt: null },
    evidence: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  } as ComparisonChangeDto;
}

describe("useSparseChanges", () => {
  it("patches loaded items by id and resets cached pages", async () => {
    const fetchPage = vi.fn(async (page: number) => ({
      items: page === 1 ? [makeChange("c1", 1), makeChange("c2", 2)] : [],
      meta: { page, pageSize: 50, total: 2 },
    }));

    const { result } = renderHook(() =>
      useSparseChanges({
        total: 2,
        pageSize: 50,
        cacheKey: "k1",
        fetchPage,
        enabled: true,
      }),
    );

    await act(async () => {
      await result.current.ensurePage(1);
    });

    expect(result.current.getItem(0)?.review?.status).toBe("UNREVIEWED");

    act(() => {
      result.current.patchItemById("c1", (item) => ({
        ...item,
        review: { ...item.review!, status: "REVIEWED", note: "done" },
      }));
    });

    expect(result.current.getItem(0)?.review?.status).toBe("REVIEWED");
    expect(result.current.getItem(0)?.review?.note).toBe("done");
    expect(result.current.getItem(1)?.review?.status).toBe("UNREVIEWED");

    act(() => {
      result.current.reset();
    });

    expect(result.current.getItem(0)).toBeUndefined();
    expect(result.current.loadedPageCount).toBe(0);
  });
});

