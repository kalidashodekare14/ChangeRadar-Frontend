import type { ApiError, ApiErrorResponse, ValidationFieldError } from "./types";

export const ERROR_MESSAGES: Record<string, string> = {
  BAD_REQUEST: "The request was invalid. Please check your input and try again.",
  INVALID_UPLOAD_TOKEN: "The upload session expired or is invalid. Please try again.",
  UNSUPPORTED_FILE_TYPE: "Unsupported file type. Please upload a supported document format.",
  FILE_TOO_LARGE: "This file is too large to upload.",
  UPLOAD_NOT_FOUND: "The uploaded file could not be found. Please try again.",
  FILE_SIGNATURE_MISMATCH: "The file content does not match its type. Please check the file and try again.",
  VERSION_NOT_READY: "This version is not ready yet. Please wait for processing to finish.",
  SAME_VERSION: "Select two different versions to compare.",
  DOCUMENT_NOT_ACTIVE: "This document is not active. Restore it before continuing.",
  COMPARISON_NOT_COMPLETED: "The comparison is not ready yet. Please try again when it completes.",
  UNAUTHENTICATED: "Your session is missing. Please sign in to continue.",
  TOKEN_EXPIRED: "Your session expired. Please sign in again.",
  SESSION_REVOKED: "Your session is no longer active. Please sign in again.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  INVALID_REFRESH_TOKEN: "Your session expired. Please sign in again.",
  FORBIDDEN: "You do not have permission to perform this action.",
  CSRF_INVALID: "Your security token expired. Please refresh the page and try again.",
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

export const PROCESSING_ERROR_MESSAGES: Record<string, string> = {
  UNREADABLE_FILE: "We couldn't read this file. Please check the file and try uploading again.",
  NO_TEXT_LAYER: "No readable text was found in this document. Try a file with selectable text.",
  TOO_MANY_PAGES: "This document has too many pages to process.",
  TOO_MANY_BLOCKS: "This document is too complex to process.",
  TOO_MUCH_TEXT: "This document contains too much text to process.",
  TOO_MANY_CHANGES: "This comparison found too many changes to process.",
  AI_PROVIDER_ERROR: "AI analysis couldn't be completed right now. Please try again.",
  AI_TIMEOUT: "AI analysis took too long. Please try again.",
  AI_INVALID_OUTPUT: "AI analysis returned an invalid result. Please try again.",
};

export function getErrorMessage(errorCode: string, fallback?: string): string {
  return ERROR_MESSAGES[errorCode] ?? fallback ?? ERROR_MESSAGES.INTERNAL_ERROR;
}

export function getProcessingErrorMessage(errorCode: string | null | undefined, fallback?: string): string {
  if (!errorCode) return fallback ?? "Something went wrong while processing. Please try again.";
  return PROCESSING_ERROR_MESSAGES[errorCode] ?? fallback ?? "Something went wrong while processing. Please try again.";
}

export function getSafeStatusMessage(statusCode: number, fallback?: string): string {
  if (statusCode === 0) return ERROR_MESSAGES.NETWORK_ERROR;
  if (statusCode === 400) return ERROR_MESSAGES.BAD_REQUEST;
  if (statusCode === 401) return ERROR_MESSAGES.UNAUTHENTICATED;
  if (statusCode === 403) return ERROR_MESSAGES.FORBIDDEN;
  if (statusCode === 404) return "The requested item could not be found.";
  if (statusCode === 409) return "This action conflicts with the current state. Please refresh and try again.";
  if (statusCode === 410) return "This item is no longer available.";
  if (statusCode === 422) return ERROR_MESSAGES.VALIDATION_ERROR;
  if (statusCode === 429) return ERROR_MESSAGES.RATE_LIMITED;
  if (statusCode >= 500) return ERROR_MESSAGES.INTERNAL_ERROR;
  return fallback ?? ERROR_MESSAGES.INTERNAL_ERROR;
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
    const statusCode = typeof err.statusCode === "number" ? err.statusCode : (fallback?.statusCode ?? 500);
    const errorCode = err.errorCode ?? fallback?.errorCode ?? "INTERNAL_ERROR";
    return {
      statusCode,
      errorCode,
      // Never surface raw backend messages/codes to end users; map to safe copy.
      message: getErrorMessage(errorCode, getSafeStatusMessage(statusCode)),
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
    const statusCode = input.statusCode as number;
    const errorCode = input.errorCode as string;
    return {
      statusCode,
      errorCode,
      message: getErrorMessage(errorCode, getSafeStatusMessage(statusCode)),
      details: input.details,
      fieldErrors: fieldErrors.length > 0 ? fieldErrors : undefined,
      correlationId: typeof input.correlationId === "string" ? input.correlationId : undefined,
      timestamp: typeof input.timestamp === "string" ? input.timestamp : undefined,
      path: typeof input.path === "string" ? input.path : undefined,
    };
  }

  if (input instanceof Error) {
    const statusCode = fallback?.statusCode ?? 0;
    const errorCode = fallback?.errorCode ?? (statusCode === 0 ? "NETWORK_ERROR" : "INTERNAL_ERROR");
    return {
      statusCode,
      errorCode,
      message: getErrorMessage(errorCode, getSafeStatusMessage(statusCode)),
      details: fallback?.details,
    };
  }

  const statusCode = fallback?.statusCode ?? 500;
  const errorCode = fallback?.errorCode ?? "INTERNAL_ERROR";
  return {
    statusCode,
    errorCode,
    message: fallback?.message ?? getErrorMessage(errorCode, getSafeStatusMessage(statusCode)),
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
