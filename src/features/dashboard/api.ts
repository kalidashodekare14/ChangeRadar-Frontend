import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type { ProcessingItemDto, WorkspaceDashboardDto } from "./types";

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getWorkspaceDashboard: build.query<WorkspaceDashboardDto, string>({
      query: (workspaceId) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/dashboard`,
        method: "GET",
      }),
      providesTags: (_result, _error, workspaceId) => [
        { type: API_TAGS.Dashboard, id: workspaceId },
        API_TAGS.Dashboard,
      ],
    }),

    getWorkspaceProcessing: build.query<ProcessingItemDto[], { workspaceId: string; status: "active" }>({
      query: ({ workspaceId, status }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/processing`,
        method: "GET",
        params: { status },
      }),
      providesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Processing, id: `WORKSPACE_${workspaceId}_ACTIVE` },
        API_TAGS.Processing,
      ],
    }),
  }),
  overrideExisting: false,
});

export const { useGetWorkspaceDashboardQuery, useGetWorkspaceProcessingQuery } = dashboardApi;

