import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { isApiError } from "./errors";
import type { ApiError } from "./types";

/**
 * Maps backend validation field errors (422 details) onto RHF field errors.
 * Returns true when at least one field error was applied.
 */
export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  knownFields?: Array<Path<TFieldValues>>,
): boolean {
  if (!isApiError(error)) return false;
  const fieldErrors = error.fieldErrors;
  if (!fieldErrors || fieldErrors.length === 0) return false;

  const known = knownFields ? new Set<string>(knownFields) : null;
  let applied = false;

  for (const item of fieldErrors) {
    if (!item.field || !item.message) continue;
    if (known && !known.has(item.field)) continue;
    setError(item.field as Path<TFieldValues>, {
      type: "server",
      message: item.message,
    });
    applied = true;
  }

  return applied;
}

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isApiError(error)) return error.message || fallback;
  // Do not leak raw Error messages to end users.
  if (error instanceof Error) return fallback;
  return fallback;
}

export function isApiErrorCode(error: unknown, code: ApiError["errorCode"]): boolean {
  return isApiError(error) && error.errorCode === code;
}
