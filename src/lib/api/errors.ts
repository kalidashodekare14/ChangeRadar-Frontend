import type { ApiError, ApiErrorResponse, ValidationFieldError } from "./types";

export const ERROR_MESSAGES: Record<string, string> = {
  BAD_REQUEST: "The request was invalid. Please check your input and try again.",
  UNAUTHENTICATED: "Your session is missing. Please sign in to continue.",
  TOKEN_EXPIRED: "Your session expired. Please sign in again.",
  SESSION_REVOKED: "Your session is no longer active. Please sign in again.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  INVALID_REFRESH_TOKEN: "Your session expired. Please sign in again.",
  FORBIDDEN: "You do not have permission to perform this action.",
  CSRF_INVALID: "Your security token expired. Please try again.",
  AI_DISABLED: "AI analysis is disabled for this workspace.",
  INVITATION_EMAIL_MISMATCH: "This invitation was sent to a different email address.",
  ACCOUNT_INACTIVE: "This account is inactive.",
  WORKSPACE_NOT_FOUND: "Workspace not found.",
  MEMBER_NOT_FOUND: "Member not found.",
  INVITATION_NOT_FOUND: "Invitation not found.",
  DOCUMENT_NOT_FOUND: "Document not found.",
  VERSION_NOT_FOUND: "Version not found.",
  COMPARISON_NOT_FOUND: "Comparison not found.",
  CHANGE_NOT_FOUND: "Change not found.",
  AI_ANALYSIS_NOT_FOUND: "AI analysis not found.",
  EMAIL_TAKEN: "An account with this email already exists.",
  ALREADY_MEMBER: "You are already a member of this workspace.",
  LAST_OWNER: "The workspace must have at least one owner.",
  DUPLICATE_VERSION: "This file version already exists for the document.",
  INVITATION_EXPIRED: "This invitation has expired.",
  INVITATION_REVOKED: "This invitation was revoked.",
  INVITATION_EXHAUSTED: "This invitation can no longer be used.",
  VALIDATION_ERROR: "Please fix the highlighted fields.",
  RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
  AI_LIMIT_REACHED: "The AI analysis limit has been reached.",
  INTERNAL_ERROR: "Something went wrong. Please try again.",
  NETWORK_ERROR: "Network error. Please check your connection and try again.",
};

export function getErrorMessage(errorCode: string, fallback?: string): string {
  return ERROR_MESSAGES[errorCode] ?? fallback ?? ERROR_MESSAGES.INTERNAL_ERROR;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidationFieldError(value: unknown): value is ValidationFieldError {
  return (
    isRecord(value) &&
    typeof value.field === "string" &&
    typeof value.message === "string"
  );
}

export function getValidationFieldErrors(details: unknown): ValidationFieldError[] {
  if (!Array.isArray(details)) return [];
  return details.filter(isValidationFieldError);
}

export function toApiError(
  input: unknown,
  fallback?: Partial<ApiError>,
): ApiError {
  if (isRecord(input) && input.success === false && typeof input.errorCode === "string") {
    const err = input as Partial<ApiErrorResponse>;
    const details = err.details;
    const fieldErrors = getValidationFieldErrors(details);
    return {
      statusCode: typeof err.statusCode === "number" ? err.statusCode : (fallback?.statusCode ?? 500),
      errorCode: err.errorCode ?? fallback?.errorCode ?? "INTERNAL_ERROR",
      message:
        typeof err.message === "string" && err.message
          ? err.message
          : getErrorMessage(err.errorCode ?? fallback?.errorCode ?? "INTERNAL_ERROR"),
      details,
      fieldErrors: fieldErrors.length > 0 ? fieldErrors : undefined,
      correlationId: typeof err.correlationId === "string" ? err.correlationId : undefined,
      timestamp: typeof err.timestamp === "string" ? err.timestamp : undefined,
      path: typeof err.path === "string" ? err.path : undefined,
    };
  }

  if (isRecord(input) && typeof input.errorCode === "string" && typeof input.statusCode === "number") {
    // Already-normalized ApiError-like shape.
    const fieldErrors = getValidationFieldErrors(input.details);
    return {
      statusCode: input.statusCode as number,
      errorCode: input.errorCode as string,
      message:
        typeof input.message === "string" && input.message
          ? (input.message as string)
          : getErrorMessage(input.errorCode as string),
      details: input.details,
      fieldErrors: fieldErrors.length > 0 ? fieldErrors : undefined,
      correlationId: typeof input.correlationId === "string" ? input.correlationId : undefined,
      timestamp: typeof input.timestamp === "string" ? input.timestamp : undefined,
      path: typeof input.path === "string" ? input.path : undefined,
    };
  }

  if (input instanceof Error) {
    return {
      statusCode: fallback?.statusCode ?? 0,
      errorCode: fallback?.errorCode ?? "NETWORK_ERROR",
      message: input.message || getErrorMessage(fallback?.errorCode ?? "NETWORK_ERROR"),
      details: fallback?.details,
    };
  }

  return {
    statusCode: fallback?.statusCode ?? 500,
    errorCode: fallback?.errorCode ?? "INTERNAL_ERROR",
    message: fallback?.message ?? getErrorMessage(fallback?.errorCode ?? "INTERNAL_ERROR"),
    details: fallback?.details,
  };
}

export function isApiError(value: unknown): value is ApiError {
  return (
    isRecord(value) &&
    typeof value.statusCode === "number" &&
    typeof value.errorCode === "string" &&
    typeof value.message === "string"
  );
}

export function hasErrorCode(error: unknown, code: string): boolean {
  return isApiError(error) && error.errorCode === code;
}
