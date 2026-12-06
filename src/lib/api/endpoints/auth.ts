import { baseApi } from "../baseApi";
import { API_TAGS } from "../tags";
import type { PublicUser } from "../types";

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
    logout: build.mutation<{ revoked: boolean }, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      invalidatesTags: [API_TAGS.Me, API_TAGS.Session],
    }),
    refresh: build.mutation<PublicUser, void>({
      query: () => ({ url: "/auth/refresh", method: "POST" }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCsrfQuery,
  useGetMeQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useRefreshMutation,
} = authApi;
