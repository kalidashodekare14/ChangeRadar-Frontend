import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type { PaginationMeta } from "@/lib/api/types";
import type {
  ComparisonChangeDetailDto,
  ComparisonChangeDto,
  ComparisonRunDto,
  CreateComparisonPayload,
  GetComparisonChangeParams,
  GetComparisonChangesParams,
  GetComparisonsParams,
  PaginatedChanges,
  PaginatedComparisons,
} from "./types";

type PaginatedApiShape<T> = {
  data: T[];
  meta: PaginationMeta & { totalPages?: number; hasNext?: boolean; hasPrev?: boolean };
};

function normalizePaginated<T>(response: PaginatedApiShape<T> | T[]): {
  items: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
} {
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

function normalizeChanges(response: PaginatedApiShape<ComparisonChangeDto> | ComparisonChangeDto[]): PaginatedChanges {
  if (Array.isArray(response)) {
    return { items: response, meta: { page: 1, pageSize: response.length || 50, total: response.length } };
  }
  return {
    items: response.data,
    meta: {
      page: response.meta.page ?? 1,
      pageSize: response.meta.pageSize ?? 50,
      total: response.meta.total ?? response.data.length,
    },
  };
}

function cleanParams<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== "") (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

export const comparisonsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getComparisons: build.query<PaginatedComparisons, GetComparisonsParams>({
      query: ({ workspaceId, ...params }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons`,
        method: "GET",
        params: cleanParams({
          documentId: params.documentId,
          status: params.status,
          page: params.page,
          pageSize: params.pageSize,
        }),
      }),
      transformResponse: (response: PaginatedApiShape<ComparisonRunDto> | ComparisonRunDto[]) =>
        normalizePaginated(response),
      providesTags: (result) => [
        ...(result?.items.map((c) => ({ type: API_TAGS.Comparison, id: c.id })) ?? []),
        { type: API_TAGS.Comparison, id: "LIST" },
      ],
    }),

    getComparison: build.query<ComparisonRunDto, { workspaceId: string; runId: string }>({
      query: ({ workspaceId, runId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}`,
        method: "GET",
      }),
      providesTags: (_r, _e, { runId }) => [{ type: API_TAGS.Comparison, id: runId }],
    }),

    createComparison: build.mutation<ComparisonRunDto, { workspaceId: string; body: CreateComparisonPayload }>({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons`,
        method: "POST",
        body,
      }),
      invalidatesTags: [
        { type: API_TAGS.Comparison, id: "LIST" },
        API_TAGS.Comparison,
        API_TAGS.Processing,
        API_TAGS.Dashboard,
      ],
    }),

    getComparisonChanges: build.query<PaginatedChanges, GetComparisonChangesParams>({
      query: ({ workspaceId, runId, ...params }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}/changes`,
        method: "GET",
        params: cleanParams({
          page: params.page,
          pageSize: params.pageSize,
          category: params.category,
          severity: params.severity,
          reviewStatus: params.reviewStatus,
        }),
      }),
      transformResponse: (response: PaginatedApiShape<ComparisonChangeDto> | ComparisonChangeDto[]) =>
        normalizeChanges(response),
      providesTags: (_result, _error, args) => [
        { type: API_TAGS.Change, id: `RUN_${args.runId}_LIST` },
        { type: API_TAGS.Comparison, id: args.runId },
      ],
    }),

    getComparisonChange: build.query<ComparisonChangeDetailDto, GetComparisonChangeParams>({
      query: ({ workspaceId, runId, changeId, ...params }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}/changes/${encodeURIComponent(changeId)}`,
        method: "GET",
        params: cleanParams({
          category: params.category,
          severity: params.severity,
          reviewStatus: params.reviewStatus,
        }),
      }),
      providesTags: (_r, _e, { changeId, runId }) => [
        { type: API_TAGS.Change, id: changeId },
        { type: API_TAGS.Change, id: `RUN_${runId}_LIST` },
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetComparisonsQuery,
  useGetComparisonQuery,
  useLazyGetComparisonQuery,
  useCreateComparisonMutation,
  useGetComparisonChangesQuery,
  useLazyGetComparisonChangesQuery,
  useGetComparisonChangeQuery,
  useLazyGetComparisonChangeQuery,
} = comparisonsApi;
