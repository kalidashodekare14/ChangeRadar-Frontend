export type ApiSuccessResponse<T> = {
  success: true;
  data: T;
  correlationId: string;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
};

export type ApiPaginatedResponse<T> = {
  success: true;
  data: T[];
  meta: PaginationMeta;
  correlationId: string;
};

export type ValidationFieldError = {
  field: string;
  message: string;
};

export type ApiErrorResponse = {
  success: false;
  statusCode: number;
  errorCode: string;
  message: string;
  details?: unknown;
  correlationId?: string;
  timestamp?: string;
  path?: string;
};

export type ApiError = {
  statusCode: number;
  errorCode: string;
  message: string;
  details?: unknown;
  fieldErrors?: ValidationFieldError[];
  correlationId?: string;
  timestamp?: string;
  path?: string;
};

export type ApiResult<T> = ApiSuccessResponse<T> | ApiPaginatedResponse<T>;

export type ErrorCode =
  | "BAD_REQUEST"
  | "INVALID_UPLOAD_TOKEN"
  | "UNSUPPORTED_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "UPLOAD_NOT_FOUND"
  | "FILE_SIGNATURE_MISMATCH"
  | "VERSION_NOT_READY"
  | "SAME_VERSION"
  | "DOCUMENT_NOT_ACTIVE"
  | "COMPARISON_NOT_COMPLETED"
  | "UNAUTHENTICATED"
  | "TOKEN_EXPIRED"
  | "SESSION_REVOKED"
  | "INVALID_CREDENTIALS"
  | "INVALID_REFRESH_TOKEN"
  | "FORBIDDEN"
  | "CSRF_INVALID"
  | "AI_DISABLED"
  | "INVITATION_EMAIL_MISMATCH"
  | "ACCOUNT_INACTIVE"
  | "WORKSPACE_NOT_FOUND"
  | "MEMBER_NOT_FOUND"
  | "INVITATION_NOT_FOUND"
  | "DOCUMENT_NOT_FOUND"
  | "VERSION_NOT_FOUND"
  | "COMPARISON_NOT_FOUND"
  | "CHANGE_NOT_FOUND"
  | "AI_ANALYSIS_NOT_FOUND"
  | "EMAIL_TAKEN"
  | "ALREADY_MEMBER"
  | "LAST_OWNER"
  | "DUPLICATE_VERSION"
  | "INVITATION_EXPIRED"
  | "INVITATION_REVOKED"
  | "INVITATION_EXHAUSTED"
  | "VALIDATION_ERROR"
  | "RATE_LIMITED"
  | "AI_LIMIT_REACHED"
  | "INTERNAL_ERROR";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
};

export type AuthSession = {
  id: string;
  userAgent: string | null;
  expiresAt: string;
  lastUsedAt: string | null;
  createdAt: string;
};

export type DemoAuthResponse = {
  user: PublicUser;
  workspaceId: string;
  comparisonId: string;
};

export type UpdateProfilePayload = {
  name: string;
};

export type ChangePasswordPayload = {
  currentPassword: string;
  newPassword: string;
};
