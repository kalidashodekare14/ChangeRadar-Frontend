export {
  authApi,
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
} from "@/lib/api/endpoints/auth";
export type { AuthCredentials, RegisterPayload } from "@/lib/api/endpoints/auth";
