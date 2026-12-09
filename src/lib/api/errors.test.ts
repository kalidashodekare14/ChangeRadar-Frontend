import { describe, expect, it } from "vitest";
import { getErrorMessage, getProcessingErrorMessage, getSafeStatusMessage, getValidationFieldErrors, toApiError } from "./errors";

describe("api error mapping", () => {
  it("maps a backend error envelope to ApiError", () => {
    const err = toApiError({
      success: false,
      statusCode: 409,
      errorCode: "EMAIL_TAKEN",
      message: "Email already in use",
      correlationId: "cid-1",
      timestamp: "2026-01-01T00:00:00.000Z",
      path: "/api/v1/auth/register",
    });

    expect(err).toMatchObject({
      statusCode: 409,
      errorCode: "EMAIL_TAKEN",
      // Raw backend message is intentionally not surfaced to end users.
      message: getErrorMessage("EMAIL_TAKEN"),
      correlationId: "cid-1",
      path: "/api/v1/auth/register",
    });
  });

  it("extracts validation field errors from details", () => {
    const err = toApiError({
      success: false,
      statusCode: 422,
      errorCode: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [
        { field: "email", message: "email must be an email" },
        { field: "password", message: "password must be longer than or equal to 8 characters" },
        { nope: true },
      ],
    });

    expect(err.fieldErrors).toEqual([
      { field: "email", message: "email must be an email" },
      { field: "password", message: "password must be longer than or equal to 8 characters" },
    ]);
  });

  it("falls back to a friendly message when envelope message is missing", () => {
    const err = toApiError({
      success: false,
      statusCode: 401,
      errorCode: "INVALID_CREDENTIALS",
      message: "",
    });

    expect(err.message).toBe(getErrorMessage("INVALID_CREDENTIALS"));
  });

  it("maps unknown/network errors safely", () => {
    const err = toApiError(new Error("boom"), { statusCode: 0, errorCode: "NETWORK_ERROR" });
    expect(err.statusCode).toBe(0);
    expect(err.errorCode).toBe("NETWORK_ERROR");
    // Raw JS error messages must not leak to end users.
    expect(err.message).toBe(getErrorMessage("NETWORK_ERROR"));
  });

  it("returns an empty list for non-array validation details", () => {
    expect(getValidationFieldErrors({ field: "email" })).toEqual([]);
    expect(getValidationFieldErrors(undefined)).toEqual([]);
  });

  it("maps processing error codes to safe user messages", () => {
    expect(getProcessingErrorMessage("AI_PROVIDER_ERROR")).toMatch(/couldn't be completed/i);
    expect(getProcessingErrorMessage("UNREADABLE_FILE")).toMatch(/couldn't read this file/i);
    expect(getProcessingErrorMessage("SOMETHING_UNKNOWN", "Fallback")).toBe("Fallback");
  });

  it("maps status codes to safe fallback messages", () => {
    expect(getSafeStatusMessage(429)).toMatch(/too many requests/i);
    expect(getSafeStatusMessage(500)).toMatch(/something went wrong/i);
  });
});
