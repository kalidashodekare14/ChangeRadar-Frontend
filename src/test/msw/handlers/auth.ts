import { http, HttpResponse } from "msw";
import type { PublicUser } from "@/lib/api/types";

const API = "*/api/v1";

export const mockUser: PublicUser = {
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
};

export function ok<T>(data: T, correlationId = "cid-test") {
  return HttpResponse.json({
    success: true,
    data,
    correlationId,
  });
}

export function err(options: {
  status: number;
  errorCode: string;
  message: string;
  details?: unknown;
  correlationId?: string;
  path?: string;
}) {
  return HttpResponse.json(
    {
      success: false,
      statusCode: options.status,
      errorCode: options.errorCode,
      message: options.message,
      ...(options.details !== undefined ? { details: options.details } : {}),
      correlationId: options.correlationId ?? "cid-test",
      timestamp: "2026-01-01T00:00:00.000Z",
      path: options.path ?? "/api/v1/test",
    },
    { status: options.status },
  );
}

export const authHandlers = [
  http.get(`${API}/auth/csrf`, () => {
    return ok({ csrfToken: "csrf-test-token" });
  }),

  http.get(`${API}/auth/me`, () => {
    return ok(mockUser);
  }),

  http.post(`${API}/auth/login`, () => {
    return ok(mockUser);
  }),

  http.post(`${API}/auth/register`, () => {
    return ok(mockUser);
  }),

  http.post(`${API}/auth/refresh`, () => {
    return ok(mockUser);
  }),

  http.post(`${API}/auth/logout`, () => {
    return ok({ revoked: true });
  }),
];
