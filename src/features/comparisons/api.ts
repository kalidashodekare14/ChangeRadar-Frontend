import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type { PaginationMeta } from "@/lib/api/types";
import type { ComparisonRunDto, PaginatedComparisons } from "./types";

type PaginatedApiShape<T> = {
  data: T[];
  meta: PaginationMeta & { totalPages?: number; hasNext?: boolean; hasPrev?: boolean };
};

function normalizePaginated(response: PaginatedApiShape<ComparisonRunDto> | ComparisonRunDto[]): PaginatedComparisons {
  if (Array.isArray(response)) {
    const items = response;
    return {
      items,
      meta: { page: 1, pageSize: items.length, total: items.length, totalPages: 1, hasNext: false, hasPrev: false },
    };
  }
  const totalPages =
    response.meta.totalPages ??
    Math.max(1, Math.ceil((response.meta.total || 0) / (response.meta.pageSize || 1)));
  const page = response.meta.page ?? 1;
  return {
    items: response.data,
    meta: {
      page,
      pageSize: response.meta.pageSize,
      total: response.meta.total,
      totalPages,
      hasNext: response.meta.hasNext ?? page < totalPages,
      hasPrev: response.meta.hasPrev ?? page > 1,
    },
  };
}

export const comparisonsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getComparisons: build.query<
      PaginatedComparisons,
      { workspaceId: string; documentId?: string; page?: number; pageSize?: number }
    >({
      query: ({ workspaceId, ...params }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons`,
        method: "GET",
        params: {
          documentId: params.documentId,
          page: params.page,
          pageSize: params.pageSize,
        },
      }),
      transformResponse: (response: PaginatedApiShape<ComparisonRunDto> | ComparisonRunDto[]) =>
        normalizePaginated(response),
      providesTags: (result) => [
        ...(result?.items.map((c) => ({ type: API_TAGS.Comparison, id: c.id })) ?? []),
        API_TAGS.Comparison,
      ],
    }),
  }),
  overrideExisting: false,
});

export const { useGetComparisonsQuery } = comparisonsApi;
