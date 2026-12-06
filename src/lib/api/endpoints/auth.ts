import { baseApi } from "../baseApi";
import { API_TAGS } from "../tags";
import type { PublicUser } from "../types";
import type {
  AuthSession,
  ChangePasswordPayload,
  DemoAuthResponse,
  UpdateProfilePayload,
} from "../types";

export type AuthCredentials = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

export type CsrfTokenResponse = {
  csrfToken: string;
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCsrf: build.query<CsrfTokenResponse, void>({
      query: () => ({ url: "/auth/csrf", method: "GET" }),
    }),
    getMe: build.query<PublicUser, void>({
      query: () => ({ url: "/auth/me", method: "GET" }),
      providesTags: [API_TAGS.Me],
    }),
    login: build.mutation<PublicUser, AuthCredentials>({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      invalidatesTags: [API_TAGS.Me, API_TAGS.Session],
    }),
    register: build.mutation<PublicUser, RegisterPayload>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      invalidatesTags: [API_TAGS.Me, API_TAGS.Session],
    }),
    demo: build.mutation<DemoAuthResponse, void>({
      query: () => ({ url: "/auth/demo", method: "POST" }),
      invalidatesTags: [API_TAGS.Me, API_TAGS.Session],
    }),
    logout: build.mutation<{ revoked: boolean }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      invalidatesTags: [API_TAGS.Me, API_TAGS.Session],
    }),
    refresh: build.mutation<PublicUser, void>({
      query: () => ({ url: "/auth/refresh", method: "POST" }),
    }),
    getSessions: build.query<AuthSession[], void>({
      query: () => ({ url: "/auth/sessions", method: "GET" }),
      providesTags: [API_TAGS.Session],
    }),
    revokeSession: build.mutation<{ revoked: boolean }, string>({
      query: (sessionId) => ({
        url: `/auth/sessions/${encodeURIComponent(sessionId)}`,
        method: "DELETE",
      }),
      invalidatesTags: [API_TAGS.Session, API_TAGS.Me],
    }),
    revokeOtherSessions: build.mutation<{ revokedCount: number }, void>({
      query: () => ({ url: "/auth/sessions/revoke-others", method: "POST" }),
      invalidatesTags: [API_TAGS.Session],
    }),
    updateProfile: build.mutation<PublicUser, UpdateProfilePayload>({
      query: (body) => ({ url: "/users/me", method: "PATCH", body }),
      invalidatesTags: [API_TAGS.Me],
    }),
    changePassword: build.mutation<{ changed: boolean }, ChangePasswordPayload>({
      query: (body) => ({ url: "/users/me/password", method: "POST", body }),
      invalidatesTags: [API_TAGS.Session, API_TAGS.Me],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCsrfQuery,
  useGetMeQuery,
  useLoginMutation,
  useRegisterMutation,
  useDemoMutation,
  useLogoutMutation,
  useRefreshMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useRevokeOtherSessionsMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
} = authApi;
