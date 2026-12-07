import { baseApi } from "@/lib/api/baseApi";
import { API_TAGS } from "@/lib/api/tags";
import type {
  AcceptInvitationResponseDto,
  CreateWorkspaceInvitationPayload,
  CreateWorkspaceInvitationResponseDto,
  CreateWorkspacePayload,
  InvitationPreviewDto,
  UpdateWorkspaceMemberRolePayload,
  UpdateWorkspacePayload,
  WorkspaceDetailDto,
  WorkspaceInvitationDto,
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

    getWorkspaceInvitations: build.query<WorkspaceInvitationDto[], string>({
      query: (workspaceId) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/invitations`,
        method: "GET",
      }),
      providesTags: (_result, _error, workspaceId) => [
        { type: API_TAGS.Invitation, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Invitation,
      ],
    }),

    createWorkspaceInvitation: build.mutation<
      CreateWorkspaceInvitationResponseDto,
      { workspaceId: string; body: CreateWorkspaceInvitationPayload }
    >({
      query: ({ workspaceId, body }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/invitations`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Invitation, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Invitation,
      ],
    }),

    revokeWorkspaceInvitation: build.mutation<
      { revoked: boolean },
      { workspaceId: string; invitationId: string }
    >({
      query: ({ workspaceId, invitationId }) => ({
        url: `/workspaces/${encodeURIComponent(workspaceId)}/invitations/${encodeURIComponent(invitationId)}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { workspaceId }) => [
        { type: API_TAGS.Invitation, id: `WORKSPACE_${workspaceId}` },
        API_TAGS.Invitation,
      ],
    }),

    getInvitationPreview: build.query<InvitationPreviewDto, string>({
      query: (token) => ({
        url: `/invitations/${encodeURIComponent(token)}`,
        method: "GET",
      }),
      providesTags: (_result, _error, token) => [{ type: API_TAGS.Invitation, id: `TOKEN_${token}` }],
    }),

    acceptInvitation: build.mutation<AcceptInvitationResponseDto, string>({
      query: (token) => ({
        url: `/invitations/${encodeURIComponent(token)}/accept`,
        method: "POST",
      }),
      invalidatesTags: (_result, _error, token) => [
        { type: API_TAGS.Invitation, id: `TOKEN_${token}` },
        API_TAGS.Invitation,
        API_TAGS.Workspace,
        API_TAGS.Member,
        API_TAGS.Dashboard,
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
  useGetWorkspaceInvitationsQuery,
  useCreateWorkspaceInvitationMutation,
  useRevokeWorkspaceInvitationMutation,
  useGetInvitationPreviewQuery,
  useAcceptInvitationMutation,
} = workspacesApi;
