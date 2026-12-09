import * as React from "react";
import type { ComparisonChangeDto, PaginatedChanges } from "../types";
import { clampPage, getNeighborPages, getPageForIndex, getTotalPages } from "./paging";

export type FetchChangesPage = (page: number) => Promise<PaginatedChanges>;

export type SparseChangesState = {
  itemsByIndex: Map<number, ComparisonChangeDto>;
  total: number;
  pageSize: number;
};

export function useSparseChanges(args: {
  total: number;
  pageSize: number;
  cacheKey: string;
  fetchPage: FetchChangesPage;
  enabled?: boolean;
}) {
  const { total, pageSize, cacheKey, fetchPage, enabled = true } = args;
  const [pages, setPages] = React.useState<Map<number, ComparisonChangeDto[]>>(new Map());
  const [loadedTotal, setLoadedTotal] = React.useState<number>(total);
  const [loadError, setLoadError] = React.useState<unknown>(null);
  const [retryNonce, setRetryNonce] = React.useState(0);
  const inFlightRef = React.useRef<Set<number>>(new Set());
  const pagesRef = React.useRef<Map<number, ComparisonChangeDto[]>>(new Map());
  const fetchRef = React.useRef(fetchPage);
  fetchRef.current = fetchPage;

  // Reset cache when key changes.
  React.useEffect(() => {
    pagesRef.current = new Map();
    inFlightRef.current = new Set();
    setPages(new Map());
    setLoadedTotal(total);
    setLoadError(null);
  }, [cacheKey, total]);

  const effectiveTotal = Math.max(total || 0, loadedTotal || 0);

  const ensurePage = React.useCallback(
    async (page: number) => {
      if (!enabled) return;
      const totalPages = getTotalPages(effectiveTotal, pageSize);
      const p = clampPage(page, totalPages);
      if (pagesRef.current.has(p) || inFlightRef.current.has(p)) return;
      inFlightRef.current.add(p);
      try {
        const res = await fetchRef.current(p);
        const next = new Map(pagesRef.current);
        next.set(p, res.items);
        pagesRef.current = next;
        inFlightRef.current.delete(p);
        setPages(new Map(next));
        if (typeof res.meta.total === "number") setLoadedTotal(res.meta.total);
        setLoadError(null);
      } catch (err) {
        inFlightRef.current.delete(p);
        // Do not throw (avoids Next overlay in dev), but expose a safe error state so UI can show retry.
        setLoadError(err);
      }
    },
    [enabled, effectiveTotal, pageSize],
  );

  const ensureIndex = React.useCallback(
    (index: number) => {
      if (index < 0 || index >= effectiveTotal) return;
      const page = getPageForIndex(index, pageSize);
      void ensurePage(page);
    },
    [effectiveTotal, pageSize, ensurePage],
  );

  const prefetchAroundIndex = React.useCallback(
    (index: number) => {
      if (index < 0 || index >= effectiveTotal) return;
      const totalPages = getTotalPages(effectiveTotal, pageSize);
      const page = getPageForIndex(index, pageSize);
      for (const p of getNeighborPages(page, totalPages)) {
        void ensurePage(p);
      }
    },
    [effectiveTotal, pageSize, ensurePage],
  );

  const getItem = React.useCallback(
    (index: number): ComparisonChangeDto | undefined => {
      if (index < 0) return undefined;
      const page = getPageForIndex(index, pageSize);
      const pageItems = pages.get(page);
      if (!pageItems) return undefined;
      const offset = index - (page - 1) * pageSize;
      return pageItems[offset];
    },
    [pages, pageSize],
  );

  const patchItemById = React.useCallback((changeId: string, updater: (item: ComparisonChangeDto) => ComparisonChangeDto) => {
    const current = pagesRef.current;
    let changed = false;
    const next = new Map<number, ComparisonChangeDto[]>();
    for (const [page, items] of current.entries()) {
      let pageChanged = false;
      const nextItems = items.map((item) => {
        if (item.id !== changeId) return item;
        pageChanged = true;
        changed = true;
        return updater(item);
      });
      next.set(page, pageChanged ? nextItems : items);
    }
    if (!changed) return;
    pagesRef.current = next;
    setPages(new Map(next));
  }, []);

  const reset = React.useCallback(() => {
    pagesRef.current = new Map();
    inFlightRef.current = new Set();
    setPages(new Map());
  }, []);

  const isPageLoaded = React.useCallback((page: number) => pages.has(page), [pages]);
  const isPageLoading = React.useCallback((page: number) => inFlightRef.current.has(page), []);

  const retryFailedPages = React.useCallback(() => {
    setLoadError(null);
    // Retry by clearing in-flight markers; visible virtualized rows will request pages again.
    inFlightRef.current = new Set();
  }, []);

  return {
    getItem,
    ensureIndex,
    prefetchAroundIndex,
    ensurePage,
    patchItemById,
    reset,
    retryFailedPages,
    loadError,
    retryNonce,
    isPageLoaded,
    isPageLoading,
    total: effectiveTotal,
    loadedPageCount: pages.size,
  };
}
