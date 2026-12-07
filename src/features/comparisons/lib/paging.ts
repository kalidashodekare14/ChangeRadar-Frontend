export function getPageForIndex(index: number, pageSize: number): number {
  return Math.floor(index / pageSize) + 1;
}

export function getTotalPages(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil((total || 0) / Math.max(1, pageSize)));
}

export function clampPage(page: number, totalPages: number): number {
  return Math.min(Math.max(1, page), totalPages);
}

export type PageCacheKey = string;

export function makeChangesCacheKey(args: {
  workspaceId: string;
  runId: string;
  category?: string;
  severity?: string;
  reviewStatus?: string;
}): PageCacheKey {
  return JSON.stringify({
    workspaceId: args.workspaceId,
    runId: args.runId,
    category: args.category ?? "",
    severity: args.severity ?? "",
    reviewStatus: args.reviewStatus ?? "",
  });
}

export function getNeighborPages(page: number, totalPages: number): number[] {
  const out: number[] = [];
  for (const p of [page - 1, page, page + 1]) {
    if (p >= 1 && p <= totalPages) out.push(p);
  }
  return out;
}
