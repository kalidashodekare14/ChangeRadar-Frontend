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

export const mockSession = {
  id: "sess-1",
  userAgent: "Vitest",
  expiresAt: "2026-12-31T00:00:00.000Z",
  lastUsedAt: "2026-12-06T00:00:00.000Z",
  createdAt: "2026-12-01T00:00:00.000Z",
};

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

  http.post(`${API}/auth/demo`, () => {
    return ok({ user: mockUser, workspaceId: "ws-demo", comparisonId: "cmp-demo" });
  }),

  http.post(`${API}/auth/refresh`, () => {
    return ok(mockUser);
  }),

  http.post(`${API}/auth/logout`, () => {
    return ok({ revoked: true });
  }),

  http.get(`${API}/auth/sessions`, () => {
    return ok([mockSession]);
  }),

  http.delete(`${API}/auth/sessions/:sessionId`, () => {
    return ok({ revoked: true });
  }),

  http.post(`${API}/auth/sessions/revoke-others`, () => {
    return ok({ revokedCount: 1 });
  }),

  http.patch(`${API}/users/me`, async ({ request }) => {
    const body = (await request.json()) as { name?: string };
    return ok({ ...mockUser, name: body.name ?? mockUser.name });
  }),

  http.post(`${API}/users/me/password`, () => {
    return ok({ changed: true });
  }),
];
