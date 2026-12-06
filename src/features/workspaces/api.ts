import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type {
  CreateWorkspacePayload,
  UpdateWorkspaceMemberRolePayload,
  UpdateWorkspacePayload,
  WorkspaceDetailDto,
  WorkspaceListItemDto,
  WorkspaceMemberDto,
} from "./types";

export const workspacesApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getWorkspaces: build.query<WorkspaceListItemDto[], void>({
      query: () => ({ url: "/workspaces", method: "GET" }),
      providesTags: [API_TAGS.Workspace],
    }),

    createWorkspace: build.mutation<WorkspaceListItemDto, CreateWorkspacePayload>({
      query: (body) => ({ url: "/workspaces", method: "POST", body }),
      invalidatesTags: [API_TAGS.Workspace],
    }),

    getWorkspace: build.query<WorkspaceDetailDto, string>({
      query: (workspaceId) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}`,
        method: "GET",
      }),
      providesTags: (_result, _error, workspaceId) => [
        { type: API_TAGS.Workspace, id: workspaceId },
        API_TAGS.Workspace,
      ],
    }),

    updateWorkspace: build.mutation<
      WorkspaceDetailDto,
      { workspaceId: string; body: UpdateWorkspacePayload }
    >({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Workspace, id: workspaceId },
        API_TAGS.Workspace,
      ],
    }),

    getWorkspaceMembers: build.query<WorkspaceMemberDto[], string>({
      query: (workspaceId) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/members`,
        method: "GET",
      }),
      providesTags: (_result, _error, workspaceId) => [
        { type: API_TAGS.Member, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Member,
      ],
    }),

    updateWorkspaceMemberRole: build.mutation<
      WorkspaceMemberDto,
      { workspaceId: string; memberId: string; body: UpdateWorkspaceMemberRolePayload }
    >({
      query: ({ workspaceId, memberId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(memberId)}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Member, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Member,
      ],
    }),

    removeWorkspaceMember: build.mutation<
      { removed: boolean },
      { workspaceId: string; memberId: string }
    >({
      query: ({ workspaceId, memberId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/members/${encodeURIComponent(memberId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Member, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Member,
        { type: API_TAGS.Workspace, id: workspaceId },
        API_TAGS.Workspace,
      ],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetWorkspacesQuery,
  useCreateWorkspaceMutation,
  useGetWorkspaceQuery,
  useUpdateWorkspaceMutation,
  useGetWorkspaceMembersQuery,
  useUpdateWorkspaceMemberRoleMutation,
  useRemoveWorkspaceMemberMutation,
} = workspacesApi;
