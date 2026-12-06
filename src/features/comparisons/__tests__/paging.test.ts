import { describe, expect, it } from "vitest";
import { getNeighborPages, getPageForIndex, getTotalPages, makeChangesCacheKey } from "../lib/paging";

describe("comparison paging helpers", () => {
  it("computes page for index with page size 50", () => {
    expect(getPageForIndex(0, 50)).toBe(1);
    expect(getPageForIndex(49, 50)).toBe(1);
    expect(getPageForIndex(50, 50)).toBe(2);
    expect(getPageForIndex(4999, 50)).toBe(100);
  });

  it("computes total pages", () => {
    expect(getTotalPages(0, 50)).toBe(1);
    expect(getTotalPages(1, 50)).toBe(1);
    expect(getTotalPages(5000, 50)).toBe(100);
  });

  it("returns neighbor pages within bounds", () => {
    expect(getNeighborPages(1, 100)).toEqual([1, 2]);
    expect(getNeighborPages(50, 100)).toEqual([49, 50, 51]);
    expect(getNeighborPages(100, 100)).toEqual([99, 100]);
  });

  it("builds stable cache keys by filters", () => {
    expect(makeChangesCacheKey({ workspaceId: "w1", runId: "r1", category: "ADDED" })).toBe(
      makeChangesCacheKey({ workspaceId: "w1", runId: "r1", category: "ADDED" }),
    );
    expect(makeChangesCacheKey({ workspaceId: "w1", runId: "r1", category: "ADDED" })).not.toBe(
      makeChangesCacheKey({ workspaceId: "w1", runId: "r1", category: "REMOVED" }),
    );
  });
});
