import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type { PaginationMeta } from "@/lib/api/types";
import type {
  AiAnalysisDto,
  ChangeReviewDto,
  ComparisonChangeDetailDto,
  ComparisonChangeDto,
  ComparisonRunDto,
  CreateComparisonPayload,
  GetComparisonChangeParams,
  GetComparisonChangesParams,
  GetComparisonsParams,
  PaginatedChanges,
  PaginatedComparisons,
  UpdateChangeReviewPayload,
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

    updateChangeReview: build.mutation<
      ChangeReviewDto,
      {
        workspaceId: string;
        runId: string;
        changeId: string;
        body: UpdateChangeReviewPayload;
        hasActiveReviewFilter?: boolean;
      }
    >({
      query: ({ workspaceId, runId, changeId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}/changes/${encodeURIComponent(changeId)}/review`,
        method: "PUT",
        body,
      }),
      async onQueryStarted({ workspaceId, runId, changeId, body, hasActiveReviewFilter }, { dispatch, getState, queryFulfilled }) {
        const patches: Array<{ undo: () => void }> = [];

        // Patch comparison summary.byReview
        patches.push(
          dispatch(
            comparisonsApi.util.updateQueryData("getComparison", { workspaceId, runId }, (draft) => {
              if (!draft.summary) return;
              const byReview = (draft.summary.byReview ?? {}) as Record<string, number>;
              // Find previous status from any cached changes page.
              const state = getState() as { api?: { queries?: Record<string, { endpointName?: string; originalArgs?: unknown; data?: unknown }> } };
              let previousStatus: string | null = null;
              const queries = state.api?.queries ?? {};
              for (const q of Object.values(queries)) {
                if (q?.endpointName !== "getComparisonChanges") continue;
                const args = q.originalArgs as GetComparisonChangesParams | undefined;
                if (!args || args.runId !== runId) continue;
                const data = q.data as PaginatedChanges | undefined;
                const found = data?.items?.find((c) => c.id === changeId);
                if (found?.review?.status) {
                  previousStatus = String(found.review.status);
                  break;
                }
              }
              if (previousStatus && previousStatus !== body.status) {
                byReview[previousStatus] = Math.max(0, (Number(byReview[previousStatus]) || 0) - 1);
                byReview[body.status] = (Number(byReview[body.status]) || 0) + 1;
                draft.summary.byReview = byReview;
              }
            }),
          ),
        );

        // Patch all cached change pages for this run.
        const state = getState() as { api?: { queries?: Record<string, { endpointName?: string; originalArgs?: unknown; data?: unknown }> } };
        const queries = state.api?.queries ?? {};
        for (const q of Object.values(queries)) {
          if (q?.endpointName !== "getComparisonChanges") continue;
          const args = q.originalArgs as GetComparisonChangesParams | undefined;
          if (!args || args.runId !== runId || args.workspaceId !== workspaceId) continue;
          patches.push(
            dispatch(
              comparisonsApi.util.updateQueryData("getComparisonChanges", args, (draft) => {
                const item = draft.items.find((c) => c.id === changeId);
                if (!item) return;
                const prev = item.review ?? { status: "UNREVIEWED", note: null, reviewedBy: null, reviewedAt: null, updatedAt: null };
                item.review = {
                  ...prev,
                  status: body.status,
                  note: body.note !== undefined ? body.note : (prev.note ?? null),
                  updatedAt: new Date().toISOString(),
                };
              }),
            ),
          );
        }

        // Patch change detail cache if present.
        const detailArgs: GetComparisonChangeParams = { workspaceId, runId, changeId };
        patches.push(
          dispatch(
            comparisonsApi.util.updateQueryData("getComparisonChange", detailArgs, (draft) => {
              const prev = draft.review ?? { status: "UNREVIEWED", note: null, reviewedBy: null, reviewedAt: null, updatedAt: null };
              draft.review = {
                ...prev,
                status: body.status,
                note: body.note !== undefined ? body.note : (prev.note ?? null),
                updatedAt: new Date().toISOString(),
              };
            }),
          ),
        );

        try {
          const { data } = await queryFulfilled;
          // Reconcile with server response.
          dispatch(
            comparisonsApi.util.updateQueryData("getComparisonChange", detailArgs, (draft) => {
              draft.review = data;
            }),
          );
          // Update pages with server response too.
          const state2 = getState() as { api?: { queries?: Record<string, { endpointName?: string; originalArgs?: unknown; data?: unknown }> } };
          for (const q of Object.values(state2.api?.queries ?? {})) {
            if (q?.endpointName !== "getComparisonChanges") continue;
            const args = q.originalArgs as GetComparisonChangesParams | undefined;
            if (!args || args.runId !== runId || args.workspaceId !== workspaceId) continue;
            dispatch(
              comparisonsApi.util.updateQueryData("getComparisonChanges", args, (draft) => {
                const item = draft.items.find((c) => c.id === changeId);
                if (item) item.review = data;
              }),
            );
          }

          if (hasActiveReviewFilter) {
            dispatch(comparisonsApi.util.invalidateTags([{ type: API_TAGS.Change, id: `RUN_${runId}_LIST` }]));
          }
        } catch {
          for (const p of patches) p.undo();
        }
      },
      invalidatesTags: (_result, _error, { workspaceId, runId, changeId }) => [
        { type: API_TAGS.Comparison, id: runId },
        { type: API_TAGS.Change, id: changeId },
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Dashboard,
      ],
    }),

    getAiAnalyses: build.query<AiAnalysisDto[], { workspaceId: string; runId: string }>({
      query: ({ workspaceId, runId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}/ai-analyses`,
        method: "GET",
      }),
      providesTags: (_result, _error, { runId }) => [
        { type: API_TAGS.AiAnalysis, id: `RUN_${runId}_LIST` },
      ],
    }),

    getAiAnalysis: build.query<AiAnalysisDto, { workspaceId: string; analysisId: string }>({
      query: ({ workspaceId, analysisId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/ai-analyses/${encodeURIComponent(analysisId)}`,
        method: "GET",
      }),
      providesTags: (_r, _e, { analysisId }) => [{ type: API_TAGS.AiAnalysis, id: analysisId }],
    }),

    createAiAnalysis: build.mutation<AiAnalysisDto, { workspaceId: string; runId: string }>({
      query: ({ workspaceId, runId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/comparisons/${encodeURIComponent(runId)}/ai-analyses`,
        method: "POST",
      }),
      invalidatesTags: (_r, _e, { runId }) => [
        { type: API_TAGS.AiAnalysis, id: `RUN_${runId}_LIST` },
        API_TAGS.Processing,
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
  useUpdateChangeReviewMutation,
  useGetAiAnalysesQuery,
  useGetAiAnalysisQuery,
  useCreateAiAnalysisMutation,
} = comparisonsApi;
