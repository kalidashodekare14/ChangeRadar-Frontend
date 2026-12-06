# ChangeRadar Backend — Frontend Integration Contract

> **Source of truth:** this document is derived from the current backend code (controllers, DTOs, guards, filters, interceptors, config, services). It does **not** invent endpoints or fields.
> 
> **Last verified against code:** 2026-12-06 (workspace code inspection).

## 1. Base URLs, prefix, and transport rules

### 1.1 Base URL / port (from config)

| Item | Value (code) | Source |
|---|---|---|
| API listen port | `PORT` env, default `4000` | `src/config/env.schema.ts` (`PORT` default 4000), `src/main.ts` (`app.listen(config.get('PORT'))`) |
| Local base URL (default) | `http://localhost:4000` | Derived from default `PORT=4000`; actual host depends on where you run it |
| Production base URL | **Not hardcoded in backend code**. Configured by deployment. | `APP_URL` exists as an env var (validated URL) but is used for invitation link generation, not as an API server bind address. |
| Global API prefix | `/api/v1` | `src/setup-app.ts` → `app.setGlobalPrefix('api/v1')` |
| Swagger UI (when enabled) | `/api/docs` | `src/setup-app.ts` (`SWAGGER_ENABLED` controls setup) |
| Health controller route | `health` under global prefix => `/api/v1/health`, `/api/v1/health/ready` | `src/modules/health/health.controller.ts`, global prefix applies |

**API prefix rule:** All application endpoints below are under `/api/v1` unless explicitly noted. Example: controller `@Controller('auth')` + `@Post('login')` = `POST /api/v1/auth/login`.

### 1.2 Common request/response transport

- **Request body format (JSON endpoints):** `Content-Type: application/json`.
- **Validation pipe (global):** `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
  - Unknown/non-whitelisted body/query properties cause validation failure.
  - Transform is enabled (e.g., some DTOs trim/lowercase email, pagination/query numbers are transformed).
- **CORS:** no `app.enableCors(...)` is configured in `src/setup-app.ts`. Cross-origin browser calls will depend on deployment/proxy setup. (See “Needs Verification”.)
- **Security middleware:** `helmet()` is enabled; `cookie-parser()` is enabled; `trust proxy` is set from `TRUST_PROXY_HOPS`.

## 2. Auth mechanism, CSRF, refresh, 401/redirect rules

### 2.1 Auth mechanism (actual)

**Authentication is cookie-based (HttpOnly cookies), not Bearer-token based.**

| Cookie | HttpOnly | Secure | SameSite | Path | Max-Age / lifetime | Purpose |
|---|---:|---:|---|---|---|---|
| `cr_access` | Yes | `true` in production, else `false` | `Lax` | `/` | Same as session expiry (`SESSION_TTL_DAYS`) | Access JWT (contains `sub` userId, `sid` sessionId). Read by `AuthGuard`. |
| `cr_refresh` | Yes | `true` in production, else `false` | `Lax` | `/api/v1/auth` | Same as session expiry (`SESSION_TTL_DAYS`) | Refresh token (opaque random, stored as SHA-256 hash server-side). |
| `cr_csrf` | No (JS-readable) | `true` in production, else `false` | `Lax` | `/` | 30 days (`CSRF_MAX_AGE_MS`) | Double-submit CSRF token value. |

Source: `src/modules/auth/auth.constants.ts`, `src/modules/auth/services/cookie.service.ts`.

**No Bearer authorization header support is implemented.** `AuthGuard` reads `request.cookies.cr_access` only.

### 2.2 CSRF (double-submit, no exemptions)

- `CsrfGuard` is global (`APP_GUARD`) and runs before auth.
- **Every non-GET/HEAD/OPTIONS request requires CSRF**, including login, register, refresh, demo.
- Validation rule: header `X-CSRF-Token` must exactly match cookie `cr_csrf` (timing-safe compare). Missing/mismatch => `403 CSRF_INVALID`.
- Bootstrap: call `GET /api/v1/auth/csrf` to get/set `cr_csrf` cookie and receive token in response body.
- `GET /api/v1/auth/csrf` returns existing cookie token if present; otherwise generates and sets one.

Source: `src/modules/auth/guards/csrf.guard.ts`, `src/modules/auth/auth.controller.ts`, `src/modules/auth/services/cookie.service.ts`.

### 2.3 Token/session lifecycle

- Access JWT is signed with `JWT_ACCESS_SECRET` (HS256), expiry = `ACCESS_TOKEN_TTL_MINUTES` minutes. Payload: `{ sub, sid }`.
- Refresh token is random (`32 bytes base64url`), stored server-side as SHA-256 hash in `sessions.refresh_token_hash`; rotated on refresh.
- Session TTL = `SESSION_TTL_DAYS` days (`expiresAt`).
- Login/register/demo create a session and set auth cookies (`cr_access`, `cr_refresh`) and rotate/set CSRF cookie.
- Refresh reads `cr_refresh` cookie (not body), rotates refresh hash, issues new access token + new refresh cookie.
- Logout revokes current session and clears all auth cookies.
- Revoke-one-session clears cookies only when revoking the current session.
- Change password revokes other sessions (current stays valid).
- `cr_access` outlives JWT so expired JWT can be detected as `TOKEN_EXPIRED` (per code/architecture intent).

Source: `src/modules/auth/services/token.service.ts`, `src/modules/auth/auth.service.ts`, `src/modules/auth/guards/auth.guard.ts`.

### 2.4 401 / auth error handling & frontend redirect rules (backend behavior)

Backend returns structured errors (see §3). Frontend should handle by `errorCode`:

| Situation | Status | `errorCode` | Backend behavior | Frontend rule (recommended, based on backend behavior) |
|---|---:|---|---|---|
| No access cookie / malformed/invalid signature | 401 | `UNAUTHENTICATED` | Thrown by `AuthGuard` / token verification | Treat as logged-out. Redirect to login (frontend route). |
| Access JWT expired but was validly signed | 401 | `TOKEN_EXPIRED` | Thrown by `AuthGuard`/token service | Attempt **one** refresh flow (`POST /api/v1/auth/refresh` with CSRF). If refresh succeeds, retry original request once. If refresh fails, redirect to login. |
| Session missing/revoked/expired | 401 | `SESSION_REVOKED` | `AuthGuard` clears auth cookies and throws | Do not retry refresh except optionally once; treat as logged-out and redirect to login. |
| Refresh token missing/invalid/not found/rotation race | 401 | `INVALID_REFRESH_TOKEN` | Refresh endpoint clears auth cookies on this error | Treat as logged-out and redirect to login. |
| User inactive during auth/refresh | 403 | `ACCOUNT_INACTIVE` | Guard/service throws | Show blocked-account state; do not retry. |
| CSRF missing/mismatch | 403 | `CSRF_INVALID` | `CsrfGuard` throws | Fetch `GET /api/v1/auth/csrf`, then retry the write request once with new `X-CSRF-Token`. Do not loop. |

**Concurrency handling on 401 (recommended):** when multiple requests get `401 TOKEN_EXPIRED`, run a single-flight refresh (one refresh request shared by all waiters). On refresh success, replay queued requests once. On refresh failure (`INVALID_REFRESH_TOKEN` / `SESSION_REVOKED` / `UNAUTHENTICATED`), clear local auth state and redirect to login once.

> Backend does not implement redirect responses; it only returns JSON errors and sets/clears cookies.

## 3. Exact success & error JSON envelopes

### 3.1 Success envelope (global)

All successful HTTP responses are wrapped by `ResponseEnvelopeInterceptor` (`src/common/interceptors/response-envelope.interceptor.ts`).

**Non-paginated success:**
```json
{
  "success": true,
  "data": "<endpoint-specific payload>",
  "correlationId": "<request id>"
}
```

**Paginated success:**
```json
{
  "success": true,
  "data": [/* items */],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 123
  },
  "correlationId": "<request id>"
}
```

Notes:
- `meta.total` is total item count (integer). There is **no `totalPages`** field in code.
- `correlationId` comes from request correlation id (`x-request-id` / middleware / pino-http request id fallback).

### 3.2 Error envelope (global)

All HTTP exceptions are normalized by `AllExceptionsFilter` (`src/common/errors/all-exceptions.filter.ts`).

```json
{
  "success": false,
  "statusCode": 422,
  "errorCode": "VALIDATION_ERROR",
  "message": "Validation failed",
  "details": [
    { "field": "email", "message": "email must be an email" }
  ],
  "correlationId": "<request id>",
  "timestamp": "2026-12-06T12:34:56.789Z",
  "path": "/api/v1/auth/register"
}
```

- `details` is optional (omitted when not present).
- `timestamp` is ISO string.
- `path` is `request.originalUrl ?? request.url ?? ''`.
- For unexpected/unhandled errors: status 500, `errorCode: "INTERNAL_ERROR"`, message `"Internal server error."` (no internal details leaked).

### 3.3 Validation error shape

- Nest `ValidationPipe` errors are transformed by the filter:
  - status becomes `422` (not 400)
  - `errorCode` becomes `VALIDATION_ERROR`
  - `details` becomes `Array<{ field: string; message: string }>`
- Field/message parsing is derived by splitting each validation message on the first space (`"field rest..."`). This is the actual implementation behavior.

### 3.4 Error code catalog (HTTP)

Source: `src/common/errors/error-codes.ts`.

| errorCode | HTTP status |
|---|---:|
| `BAD_REQUEST` | 400 |
| `INVALID_UPLOAD_TOKEN` | 400 |
| `UNSUPPORTED_FILE_TYPE` | 400 |
| `FILE_TOO_LARGE` | 400 |
| `UPLOAD_NOT_FOUND` | 400 |
| `FILE_SIGNATURE_MISMATCH` | 400 |
| `VERSION_NOT_READY` | 400 |
| `SAME_VERSION` | 400 |
| `DOCUMENT_NOT_ACTIVE` | 400 |
| `COMPARISON_NOT_COMPLETED` | 400 |
| `UNAUTHENTICATED` | 401 |
| `TOKEN_EXPIRED` | 401 |
| `SESSION_REVOKED` | 401 |
| `INVALID_CREDENTIALS` | 401 |
| `INVALID_REFRESH_TOKEN` | 401 |
| `FORBIDDEN` | 403 |
| `CSRF_INVALID` | 403 |
| `AI_DISABLED` | 403 |
| `INVITATION_EMAIL_MISMATCH` | 403 |
| `ACCOUNT_INACTIVE` | 403 |
| `WORKSPACE_NOT_FOUND` | 404 |
| `MEMBER_NOT_FOUND` | 404 |
| `INVITATION_NOT_FOUND` | 404 |
| `DOCUMENT_NOT_FOUND` | 404 |
| `VERSION_NOT_FOUND` | 404 |
| `COMPARISON_NOT_FOUND` | 404 |
| `CHANGE_NOT_FOUND` | 404 |
| `AI_ANALYSIS_NOT_FOUND` | 404 |
| `EMAIL_TAKEN` | 409 |
| `ALREADY_MEMBER` | 409 |
| `LAST_OWNER` | 409 |
| `DUPLICATE_VERSION` | 409 |
| `INVITATION_EXPIRED` | 410 |
| `INVITATION_REVOKED` | 410 |
| `INVITATION_EXHAUSTED` | 410 |
| `VALIDATION_ERROR` | 422 |
| `RATE_LIMITED` | 429 |
| `AI_LIMIT_REACHED` | 429 |
| `INTERNAL_ERROR` | 500 |

**Processing/stored error codes (not HTTP response envelopes; appear in internal processing/resource records):** `UNREADABLE_FILE`, `NO_TEXT_LAYER`, `TOO_MANY_PAGES`, `TOO_MANY_BLOCKS`, `TOO_MUCH_TEXT`, `TOO_MANY_CHANGES`, `AI_PROVIDER_ERROR`, `AI_TIMEOUT`, `AI_INVALID_OUTPUT`.

## 4. Pagination, sorting, filtering, search

### 4.1 Pagination (common)

`PaginationQueryDto` (`src/common/pagination/pagination.dto.ts`):

| Query param | Type | Required | Default | Constraints |
|---|---|---:|---:|---|
| `page` | integer | No | `1` | `>= 1` |
| `pageSize` | integer | No | `20` | `>= 1`, `<= 100` |

Paginated response uses:
```json
"meta": { "page": <number>, "pageSize": <number>, "total": <number> }
```

### 4.2 Comparison-changes pagination override

`ChangePaginationQueryDto` extends pagination with default `pageSize = 50` (max 100).

### 4.3 Endpoint-specific query conventions

| Endpoint | Query params | Notes |
|---|---|---|
| `GET /workspaces/:workspaceId/documents` | `page`, `pageSize`, `search?`, `status?`, `sort?`, `order?` | `search`: string, max 255, case-insensitive title contains (trimmed; empty becomes ignored). `status`: `ACTIVE` \| `ARCHIVED` (default `ACTIVE`). `sort`: `createdAt` \| `updatedAt` \| `title` (default `updatedAt`). `order`: `asc` \| `desc` (default `desc`). |
| `GET /workspaces/:workspaceId/comparisons` | `page`, `pageSize`, `documentId?`, `status?` | `documentId` UUID. `status`: `QUEUED` \| `PROCESSING` \| `COMPLETED` \| `FAILED`. Newest first (service behavior). |
| `GET /workspaces/:workspaceId/comparisons/:runId/changes` | `page`, `pageSize` (default 50), `category?`, `severity?`, `reviewStatus?` | `category`: `ADDED` \| `REMOVED` \| `MODIFIED` \| `STRUCTURAL` \| `SEMANTIC` \| `FORMATTING`. `severity`: `LOW` \| `MEDIUM` \| `HIGH`. `reviewStatus`: `UNREVIEWED` \| `REVIEWED` \| `NEEDS_ATTENTION` \| `IGNORED`. Ordered by `sequenceNumber` ASC. |
| `GET /workspaces/:workspaceId/comparisons/:runId/changes/:changeId` | `category?`, `severity?`, `reviewStatus?` | Same filter enums as changes list; used to compute `indexInFilter` (0-based in filtered ordered list, or `null` if filtered out). |
| `GET /workspaces/:workspaceId/processing` | `status` (required) | Must be exactly `active` (`status=active`). Any other value fails validation. |

Endpoints that return plain arrays (no `meta`): workspace list, members list, invitations list, versions list, AI analyses list, auth sessions list, processing list.

## 5. Endpoint reference (by module)

### Common conventions used below

- **Auth:** unless marked `Public`, endpoint requires valid `cr_access` cookie session (global `AuthGuard`) and CSRF for non-GET/HEAD/OPTIONS.
- **Workspace-scoped routes (`/workspaces/:workspaceId/...`):** `WorkspaceGuard` resolves membership from URL `:workspaceId`. Non-member or malformed workspace ID => `404 WORKSPACE_NOT_FOUND` (anti-probing). Then `PermissionGuard` enforces required permission.
- **Response envelope:** all successful responses are wrapped as in §3.1.
- **Error envelope:** all errors as in §3.2.

### 5.1 Auth

#### `GET /api/v1/auth/csrf`
- **Auth:** Public (no session required)
- **CSRF:** No (GET)
- **Request:** none
- **Success 200 `data`:** `{ "csrfToken": string }`
- **Errors:** none specific beyond unexpected 500

#### `POST /api/v1/auth/register`
- **Auth:** Public
- **CSRF:** Required (`X-CSRF-Token` + `cr_csrf` cookie)
- **Rate limit:** 3 requests / 60s (throttler, global guard)
- **Body:**
  | Field | Type | Required | Constraints / notes |
  |---|---|---:|---|
  | `name` | string | Yes | min 1, max 150 |
  | `email` | string | Yes | valid email, max 255; trimmed + lowercased |
  | `password` | string | Yes | min 8, max 200 |
- **Success 201/200 `data` (PublicUser):** `{ "id": string, "name": string, "email": string }`
- **Side effects:** creates user + personal workspace + OWNER membership + session; sets `cr_access`, `cr_refresh`, `cr_csrf` cookies.
- **Errors:** `400 BAD_REQUEST` (shape issues), `403 CSRF_INVALID`, `409 EMAIL_TAKEN`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`

#### `POST /api/v1/auth/login`
- **Auth:** Public
- **CSRF:** Required
- **Rate limit:** 5 requests / 60s
- **Body:**
  | Field | Type | Required | Constraints / notes |
  |---|---|---:|---|
  | `email` | string | Yes | valid email, max 255; trimmed + lowercased |
  | `password` | string | Yes | string, max 200 (length not min-validated; wrong short password => invalid credentials) |
- **Success `data` (PublicUser):** `{ id, name, email }`
- **Side effects:** creates session; sets auth cookies.
- **Errors:** `401 INVALID_CREDENTIALS`, `403 CSRF_INVALID`, `403 ACCOUNT_INACTIVE`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`

#### `POST /api/v1/auth/refresh`
- **Auth:** Public (uses `cr_refresh` cookie)
- **CSRF:** Required
- **Rate limit:** 30 requests / 60s
- **Body:** none (refresh token is read from `cr_refresh` cookie)
- **Success `data` (PublicUser):** `{ id, name, email }`
- **Side effects:** rotates refresh token hash; sets new auth cookies. On `INVALID_REFRESH_TOKEN` / `SESSION_REVOKED`, clears auth cookies.
- **Errors:** `401 INVALID_REFRESH_TOKEN`, `401 SESSION_REVOKED`, `401 UNAUTHENTICATED` (user missing), `403 CSRF_INVALID`, `403 ACCOUNT_INACTIVE`, `429 RATE_LIMITED`

#### `POST /api/v1/auth/logout`
- **Auth:** Required
- **CSRF:** Required
- **Body:** none
- **Success `data`:** `{ "revoked": true }`
- **Side effects:** revokes current session; clears auth cookies.
- **Errors:** `401 UNAUTHENTICATED|TOKEN_EXPIRED|SESSION_REVOKED`, `403 CSRF_INVALID|ACCOUNT_INACTIVE`

#### `GET /api/v1/auth/me`
- **Auth:** Required
- **CSRF:** No
- **Success `data` (PublicUser):** `{ id, name, email }`
- **Errors:** `401 UNAUTHENTICATED|TOKEN_EXPIRED|SESSION_REVOKED`, `403 ACCOUNT_INACTIVE`

#### `GET /api/v1/auth/sessions`
- **Auth:** Required
- **CSRF:** No
- **Success `data`:** array of sessions (active, non-revoked, non-expired), ordered by `createdAt desc`.
  ```ts
  Array<{
    id: string;
    userAgent: string | null;
    expiresAt: string;   // ISO datetime (Date serialized)
    lastUsedAt: string | null;
    createdAt: string;
  }>
  ```
- **Errors:** `401/403` auth errors

#### `DELETE /api/v1/auth/sessions/:sessionId`
- **Auth:** Required
- **CSRF:** Required
- **Path params:** `sessionId` (string; session id)
- **Success `data`:** `{ "revoked": true }`
- **Side effects:** revokes target session if owned by current user; clears auth cookies if revoking current session.
- **Errors:** `403 FORBIDDEN` (`"Session not found"` when not owned/found for user), plus auth/CSRF errors

#### `POST /api/v1/auth/sessions/revoke-others`
- **Auth:** Required
- **CSRF:** Required
- **Body:** none
- **Success `data`:** `{ "revokedCount": number }`
- **Errors:** auth/CSRF errors

#### `POST /api/v1/auth/demo`
- **Auth:** Public
- **CSRF:** Required
- **Body:** none
- **Success `data`:**
  ```ts
  {
    user: { id: string; name: string; email: string };
    workspaceId: string;
    comparisonId: string;
  }
  ```
- **Side effects:** creates demo user/workspace/document/versions/comparison/AI analysis/processing records, stores demo files, creates session and sets auth cookies.
- **Errors:** `403 CSRF_INVALID`, `404 WORKSPACE_NOT_FOUND` with message `"Demo mode is not available"` when demo disabled (`DEMO_ENABLED` is false), `429 RATE_LIMITED` (`"Demo rate limit exceeded"` or `"Demo capacity reached"`), `500 INTERNAL_ERROR`

### 5.2 Users

#### `PATCH /api/v1/users/me`
- **Auth:** Required
- **CSRF:** Required
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `name` | string | Yes | min 1, max 150 |
- **Success `data` (PublicUser):** `{ id, name, email }`
- **Errors:** `401/403` auth/csrf, `422 VALIDATION_ERROR`

#### `POST /api/v1/users/me/password`
- **Auth:** Required
- **CSRF:** Required
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `currentPassword` | string | Yes | max 200 |
  | `newPassword` | string | Yes | min 8, max 200 |
- **Success `data`:** `{ "changed": true }`
- **Side effects:** updates password hash; revokes other sessions (current session remains).
- **Errors:** `401 INVALID_CREDENTIALS` (wrong current password), auth/csrf errors, `422 VALIDATION_ERROR`

### 5.3 Workspaces

#### `GET /api/v1/workspaces`
- **Auth:** Required
- **CSRF:** No
- **Success `data`:** `WorkspaceListItemDto[]`
  ```ts
  Array<{ id: string; name: string; role: 'OWNER'|'ADMIN'|'MEMBER'|'VIEWER' }>
  ```
- **Errors:** auth errors

#### `POST /api/v1/workspaces`
- **Auth:** Required
- **CSRF:** Required
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `name` | string | Yes | trimmed, min 1, max 150 |
- **Success `data`:** `WorkspaceListItemDto` (created workspace; role is `OWNER`)
- **Errors:** `401/403` auth/csrf, `422 VALIDATION_ERROR`, `500 INTERNAL_ERROR` (slug allocation failure after retries)

#### `GET /api/v1/workspaces/:workspaceId`
- **Auth:** Required + workspace membership
- **Permission:** `workspace:read`
- **Success `data`:** `WorkspaceDetailDto`
  ```ts
  {
    id: string;
    name: string;
    settings: { aiEnabled?: boolean };
    myRole: 'OWNER'|'ADMIN'|'MEMBER'|'VIEWER';
    permissions: string[]; // PermissionKey values
  }
  ```
- **Errors:** `401/403` auth/csrf/authz, `404 WORKSPACE_NOT_FOUND` (non-member/malformed/not found)

#### `PATCH /api/v1/workspaces/:workspaceId`
- **Auth:** Required + workspace membership
- **Permission:** `workspace:update`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `name` | string | No | trimmed, min 1, max 150 |
  | `settings` | object | No | nested object |
  | `settings.aiEnabled` | boolean | No | boolean |
- **Success `data`:** `WorkspaceDetailDto`
- **Errors:** `401/403`, `404 WORKSPACE_NOT_FOUND`, `422 VALIDATION_ERROR`

#### `GET /api/v1/workspaces/:workspaceId/members`
- **Permission:** `workspace:read`
- **Success `data`:** `MemberDto[]`
  ```ts
  Array<{
    id: string; // workspace_members.id (NOT user id)
    user: { id: string; name: string; email: string };
    role: 'OWNER'|'ADMIN'|'MEMBER'|'VIEWER';
    joinedAt: string; // ISO datetime
  }>
  ```

#### `PATCH /api/v1/workspaces/:workspaceId/members/:memberId`
- **Permission:** `member:manage`
- **Path params:** `memberId` = workspace member ID
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `role` | enum | Yes | one of `ADMIN`, `MEMBER`, `VIEWER` (OWNER not assignable) |
- **Success `data`:** `MemberDto`
- **Errors:** `403 FORBIDDEN` (e.g. admin changing/removing owner), `404 MEMBER_NOT_FOUND` / `WORKSPACE_NOT_FOUND`, `409 LAST_OWNER` (demoting last owner), `422 VALIDATION_ERROR`

#### `DELETE /api/v1/workspaces/:workspaceId/members/:memberId`
- **Permission:** `member:manage` OR `workspace:leave` when deleting self (`memberId == current memberId`)
- **Success `data`:** `{ "removed": true }`
- **Errors:** `403 FORBIDDEN`, `404 MEMBER_NOT_FOUND` / `WORKSPACE_NOT_FOUND`, `409 LAST_OWNER`

### 5.4 Invitations

#### `GET /api/v1/workspaces/:workspaceId/invitations`
- **Permission:** `invitation:manage`
- **Success `data`:** `InvitationDto[]`
  ```ts
  Array<{
    id: string;
    email: string;
    role: 'OWNER'|'ADMIN'|'MEMBER'|'VIEWER'; // create accepts only ADMIN/MEMBER/VIEWER
    status: 'PENDING'|'ACCEPTED'|'EXPIRED'|'REVOKED';
    expiresAt: string; // ISO datetime
    invitedBy: { id: string; name: string };
    usedCount: number;
    maxUses: number;
  }>
  ```

#### `POST /api/v1/workspaces/:workspaceId/invitations`
- **Permission:** `invitation:manage`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `email` | string | Yes | valid email; trimmed + lowercased |
  | `role` | enum | Yes | `ADMIN` \| `MEMBER` \| `VIEWER` |
  | `expiresInDays` | integer | No | min 1, max 30, default 7 |
- **Success `data`:** `CreateInvitationResponseDto` = `InvitationDto & { inviteUrl: string }`
  - `inviteUrl` is generated as `${APP_URL (trailing slash removed)}/invitations/${token}`.
- **Errors:** `401/403/404/422`

#### `DELETE /api/v1/workspaces/:workspaceId/invitations/:invitationId`
- **Permission:** `invitation:manage`
- **Success `data`:** `{ "revoked": true }`
- **Errors:** `404 INVITATION_NOT_FOUND`, `410 INVITATION_REVOKED|INVITATION_EXPIRED|INVITATION_EXHAUSTED` (depending on current state), auth/permission errors

#### `GET /api/v1/invitations/:token`
- **Auth:** Required (global auth guard applies; controller is not `@Public()`)
- **CSRF:** No
- **Path param:** `token` (invitation token string)
- **Success `data`:** `InvitationPreviewDto`
  ```ts
  {
    workspaceName: string;
    role: 'OWNER'|'ADMIN'|'MEMBER'|'VIEWER';
    status: 'PENDING'|'EXPIRED'|'REVOKED'|'EXHAUSTED';
    expiresAt: string; // ISO datetime
    emailMatches: boolean;
  }
  ```
- **Notes:** For a known invitation, service returns preview payload with computed status (including exhausted/expired) rather than throwing for those states; unknown token => 404.
- **Errors:** `401/403` auth, `404 INVITATION_NOT_FOUND`

#### `POST /api/v1/invitations/:token/accept`
- **Auth:** Required
- **CSRF:** Required
- **Success `data`:** `{ "workspaceId": string, "role": "OWNER"|"ADMIN"|"MEMBER"|"VIEWER" }`
- **Errors:** `403 INVITATION_EMAIL_MISMATCH`, `404 INVITATION_NOT_FOUND`, `409 ALREADY_MEMBER`, `410 INVITATION_REVOKED|INVITATION_EXPIRED|INVITATION_EXHAUSTED`, auth/csrf errors

### 5.5 Documents

#### `GET /api/v1/workspaces/:workspaceId/documents`
- **Permission:** `workspace:read`
- **Query:** see §4.3
- **Success (paginated):** `data` is `DocumentResponseDto[]`, with `meta`.
  ```ts
  type DocumentResponseDto = {
    id: string;
    title: string;
    description: string | null;
    status: string; // DocumentStatus: ACTIVE|ARCHIVED|DELETED in schema
    createdBy: { id: string; name: string };
    createdAt: string; // ISO
    updatedAt: string; // ISO
    latestVersion: {
      id: string;
      versionNumber: number;
      processingStatus: string; // PENDING|PROCESSING|COMPLETED|FAILED
    } | null;
  }
  ```

#### `POST /api/v1/workspaces/:workspaceId/documents`
- **Permission:** `document:write`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `title` | string | Yes | trimmed, min 1, max 255 |
  | `description` | string | No | trimmed, max 10000 |
- **Success `data`:** `DocumentResponseDto`

#### `GET /api/v1/workspaces/:workspaceId/documents/:documentId`
- **Permission:** `workspace:read`
- **Success `data`:** `DocumentResponseDto`
- **Errors:** `404 DOCUMENT_NOT_FOUND`

#### `PATCH /api/v1/workspaces/:workspaceId/documents/:documentId`
- **Permission:** `document:write`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `title` | string | No | trimmed, min 1, max 255 |
  | `description` | string \| null | No | trimmed, max 10000; nullable |
- **Success `data`:** `DocumentResponseDto`
- **Errors:** `404 DOCUMENT_NOT_FOUND` (also when doc is deleted)

#### `POST /api/v1/workspaces/:workspaceId/documents/:documentId/archive`
- **Permission:** `document:write`
- **Success `data`:** `DocumentResponseDto`
- **Behavior:** if already archived returns current doc; only ACTIVE can be archived.
- **Errors:** `400 DOCUMENT_NOT_ACTIVE` when status is not ACTIVE (and not already ARCHIVED), `404 DOCUMENT_NOT_FOUND`

#### `POST /api/v1/workspaces/:workspaceId/documents/:documentId/unarchive`
- **Permission:** `document:write`
- **Success `data`:** `DocumentResponseDto`
- **Errors:** `400 BAD_REQUEST` (`"Only archived documents can be unarchived"`) when not archived/active, `404 DOCUMENT_NOT_FOUND`

#### `DELETE /api/v1/workspaces/:workspaceId/documents/:documentId`
- **Permission:** `document:delete:own` (guard-level). Service additionally allows OWNER/ADMIN to delete any; MEMBER can delete only own document.
- **Success `data`:** `{ "deleted": true }`
- **Behavior:** soft-delete (status set to `DELETED`); deleting an already-deleted doc returns `{deleted:true}`.
- **Errors:** `403 FORBIDDEN` (member deleting someone else's doc), `404 DOCUMENT_NOT_FOUND`

### 5.6 Document Versions / Uploads

#### `POST /api/v1/workspaces/:workspaceId/documents/:documentId/versions/upload-url`
- **Permission:** `document:write`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `filename` | string | Yes | trimmed, non-empty, max 255 |
  | `mimeType` | string | Yes | trimmed, non-empty, max 150; must match allowed type for extension |
  | `size` | integer | Yes | `>= 1`; must be `<= MAX_UPLOAD_BYTES` (env) |
- **Success `data`:** `{ "uploadUrl": string, "uploadToken": string }`
- **Notes:** `uploadUrl` is a presigned PUT URL (S3). Token is a signed JWT-like upload token (HS256, `UPLOAD_TOKEN_SECRET`) containing workspace/document/user/temp key/filename/mime/size; TTL 10 minutes.
- **Errors:** `400 UNSUPPORTED_FILE_TYPE|FILE_TOO_LARGE|BAD_REQUEST`, `404 DOCUMENT_NOT_FOUND`, `400/409?` no, `400 DOCUMENT_NOT_ACTIVE` if document not ACTIVE, `422 VALIDATION_ERROR`

#### `POST /api/v1/workspaces/:workspaceId/documents/:documentId/versions`
- **Permission:** `document:write`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `uploadToken` | string | Yes | non-empty string; must be valid signed upload token for same workspace/document/user |
- **Success `data`:** `VersionResponseDto`
  ```ts
  {
    id: string;
    versionNumber: number;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    processingStatus: string; // PENDING|PROCESSING|COMPLETED|FAILED
    errorCode: string | null;
    uploadedBy: { id: string; name: string };
    createdAt: string; // ISO
  }
  ```
- **Errors:** `400 INVALID_UPLOAD_TOKEN|UPLOAD_NOT_FOUND|FILE_TOO_LARGE|FILE_SIGNATURE_MISMATCH|BAD_REQUEST`, `404 DOCUMENT_NOT_FOUND`, `409 DUPLICATE_VERSION`, `422 VALIDATION_ERROR`

#### `GET /api/v1/workspaces/:workspaceId/documents/:documentId/versions`
- **Permission:** `workspace:read`
- **Success `data`:** `VersionResponseDto[]`

#### `GET /api/v1/workspaces/:workspaceId/documents/:documentId/versions/:versionId`
- **Permission:** `workspace:read`
- **Success `data`:** `VersionResponseDto`
- **Errors:** `404 DOCUMENT_NOT_FOUND|VERSION_NOT_FOUND`

#### `GET /api/v1/workspaces/:workspaceId/documents/:documentId/versions/:versionId/content`
- **Permission:** `workspace:read`
- **Success `data`:**
  ```ts
  {
    blocks: Array<{
      id: string;
      type: string;
      level: number | null;
      text: string;
      sectionPath: string[] | null;
      page: number | null;
    }>;
  }
  ```
- **Errors:** `400 VERSION_NOT_READY` (if version processingStatus != COMPLETED), `404 DOCUMENT_NOT_FOUND|VERSION_NOT_FOUND`

#### `GET /api/v1/workspaces/:workspaceId/documents/:documentId/versions/:versionId/download-url`
- **Permission:** `workspace:read`
- **Success `data`:** `{ "downloadUrl": string }` (presigned GET URL; TTL 5 minutes)
- **Errors:** `404 DOCUMENT_NOT_FOUND|VERSION_NOT_FOUND`

### 5.7 Comparisons

#### `POST /api/v1/workspaces/:workspaceId/comparisons`
- **Permission:** `comparison:create`
- **Body:**
  | Field | Type | Required | Constraints / default |
  |---|---|---:|---|
  | `documentId` | UUID string | Yes | UUID |
  | `sourceVersionId` | UUID string | Yes | UUID |
  | `targetVersionId` | UUID string | Yes | UUID |
  | `configuration` | object | No | |
  | `configuration.ignoreWhitespace` | boolean | No | default `false` |
  | `configuration.ignoreCase` | boolean | No | default `false` |
- **Success `data`:** `ComparisonRunResponseDto`
  ```ts
  {
    id: string;
    status: string; // QUEUED|PROCESSING|COMPLETED|FAILED|CANCELLED
    errorCode: string | null;
    document: { id: string; title: string };
    sourceVersion: { id: string; versionNumber: number };
    targetVersion: { id: string; versionNumber: number };
    configuration: { ignoreWhitespace: boolean; ignoreCase: boolean } | null;
    createdBy: { id: string; name: string };
    createdAt: string; // ISO
    completedAt: string | null;
    summary: null | {
      total: number;
      byCategory: { ADDED:number; REMOVED:number; MODIFIED:number; STRUCTURAL:number; SEMANTIC:number; FORMATTING:number };
      bySeverity: { HIGH:number; MEDIUM:number; LOW:number };
      byReview: { UNREVIEWED:number; REVIEWED:number; NEEDS_ATTENTION:number; IGNORED:number };
    };
  }
  ```
- **Notes:** on create, summary is returned as `null` (run is queued). Processing is async.
- **Errors:** `400 SAME_VERSION|VERSION_NOT_READY|DOCUMENT_NOT_ACTIVE`, `404 DOCUMENT_NOT_FOUND|VERSION_NOT_FOUND`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`

#### `GET /api/v1/workspaces/:workspaceId/comparisons`
- **Permission:** `workspace:read`
- **Query:** `page,pageSize,documentId?,status?` (see §4.3)
- **Success:** paginated `ComparisonRunResponseDto[]` (summary included when run status is COMPLETED, else null)

#### `GET /api/v1/workspaces/:workspaceId/comparisons/:runId`
- **Permission:** `workspace:read`
- **Success `data`:** `ComparisonRunResponseDto`
- **Errors:** `404 COMPARISON_NOT_FOUND`

#### `GET /api/v1/workspaces/:workspaceId/comparisons/:runId/changes`
- **Permission:** `workspace:read`
- **Query:** see §4.3
- **Success:** paginated `ComparisonChangeResponseDto[]`
  ```ts
  type ComparisonChangeResponseDto = {
    id: string;
    sequenceNumber: number;
    category: string; // ADDED|REMOVED|MODIFIED|STRUCTURAL|SEMANTIC|FORMATTING
    severity: string | null; // LOW|MEDIUM|HIGH (CRITICAL exists in schema enum but engine/service behavior not guaranteed here)
    oldText: string | null;
    newText: string | null;
    oldLocation: unknown | null;
    newLocation: unknown | null;
    metadata: {
      signals?: string[];
      inlineDiff?: Array<{ op: string; text: string }>;
      blockType?: string;
      structuralKind?: string;
    } | null;
    evidence: Array<{
      id: string;
      evidenceType: string;
      sectionPath: string[] | null;
      page: number | null;
      excerpt: string | null;
    }>;
    review: {
      status: string; // UNREVIEWED|REVIEWED|NEEDS_ATTENTION|IGNORED
      note: string | null;
      reviewedBy: { id: string; name: string } | null;
      reviewedAt: string | null;
      updatedAt: string | null;
    };
  }
  ```
- **Errors:** `400 COMPARISON_NOT_COMPLETED`, `404 COMPARISON_NOT_FOUND`

#### `GET /api/v1/workspaces/:workspaceId/comparisons/:runId/changes/:changeId`
- **Permission:** `workspace:read`
- **Query:** optional `category,severity,reviewStatus` (same as list) for `indexInFilter` computation
- **Success `data`:** `ComparisonChangeDetailResponseDto` = `ComparisonChangeResponseDto & { indexInFilter: number | null }`
- **Errors:** `400 COMPARISON_NOT_COMPLETED`, `404 COMPARISON_NOT_FOUND|CHANGE_NOT_FOUND`

#### `PUT /api/v1/workspaces/:workspaceId/comparisons/:runId/changes/:changeId/review`
- **Permission:** `review:update`
- **Body:**
  | Field | Type | Required | Constraints |
  |---|---|---:|---|
  | `status` | enum | Yes | `UNREVIEWED` \| `REVIEWED` \| `NEEDS_ATTENTION` \| `IGNORED` |
  | `note` | string \| null | No | max 2000 |
- **Success `data`:** `ChangeReviewDto`
  ```ts
  { status: string; note: string | null; reviewedBy: {id:string;name:string} | null; reviewedAt: string | null; updatedAt: string | null }
  ```
- **Errors:** `400 COMPARISON_NOT_COMPLETED`, `404 COMPARISON_NOT_FOUND|CHANGE_NOT_FOUND`, `403 FORBIDDEN`, `422 VALIDATION_ERROR`

### 5.8 AI

#### `POST /api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses`
- **Permission:** `ai:run`
- **Body:** none
- **Success `data`:** `AiAnalysisResponseDto` (queued/created record; async processing)
  ```ts
  {
    id: string;
    status: string; // QUEUED|PROCESSING|COMPLETED|FAILED|CANCELLED
    errorCode: string | null;
    provider: string;
    model: string;
    createdAt: string;
    analyzedChangeCount: number | null;
    totalChangeCount: number;
    summary: { title: string; content: string } | null;
    insights: Array<{
      id: string;
      changeId: string | null;
      type: 'EXPLANATION'|'BUSINESS_IMPACT'|'RISK'|'RECOMMENDATION'|'SUMMARY';
      title: string | null;
      content: string;
      severity: 'CRITICAL'|'HIGH'|'MEDIUM'|'LOW' | null;
      confidenceScore: number | null;
      isUncertain: boolean;
      evidenceReferences: { changeIds: string[]; evidenceIds: string[] } | null;
    }>;
  }
  ```
- **Notes:** response `insights` excludes SUMMARY type (summary is surfaced separately as `summary`). `evidenceReferences` is normalized to arrays when present.
- **Errors:** `400 COMPARISON_NOT_COMPLETED`, `403 AI_DISABLED` (workspace AI disabled), `404 COMPARISON_NOT_FOUND|WORKSPACE_NOT_FOUND`, `429 AI_LIMIT_REACHED`

#### `GET /api/v1/workspaces/:workspaceId/comparisons/:runId/ai-analyses`
- **Permission:** `workspace:read`
- **Success `data`:** `AiAnalysisResponseDto[]`
- **Errors:** `404 COMPARISON_NOT_FOUND`

#### `GET /api/v1/workspaces/:workspaceId/ai-analyses/:analysisId`
- **Permission:** `workspace:read`
- **Success `data`:** `AiAnalysisResponseDto`
- **Errors:** `404 AI_ANALYSIS_NOT_FOUND`

### 5.9 Dashboard

#### `GET /api/v1/workspaces/:workspaceId/dashboard`
- **Permission:** `workspace:read`
- **Success `data`:**
  ```ts
  {
    documentCount: number;      // non-deleted workspace documents
    comparisonCount: number;    // completed comparison runs
    needsAttentionCount: number; // changes marked NEEDS_ATTENTION in completed comparison runs
  }
  ```

### 5.10 Processing

#### `GET /api/v1/workspaces/:workspaceId/processing?status=active`
- **Permission:** `workspace:read`
- **Query:** `status` is required and must equal `active`.
- **Success `data`:** `ProcessingItemResponseDto[]`
  ```ts
  Array<{
    id: string;
    type: 'DOCUMENT_EXTRACTION'|'COMPARISON'|'AI_ANALYSIS'|'REPORT_GENERATION'; // ProcessingType enum
    status: 'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED'|'CANCELLED'; // ProcessingStatus enum
    resourceType: string; // e.g. 'document_version' | 'comparison_run' | 'ai_analysis'
    resourceId: string;
    label: string;
    documentId: string;
    comparisonId: string | null;
    startedAt: string | null; // ISO datetime
  }>
  ```
- **Errors:** `422 VALIDATION_ERROR` if `status` missing/not `active`; auth/permission errors.

### 5.11 Health

#### `GET /api/v1/health`
- **Auth:** Public
- **CSRF:** No
- **Throttle:** skipped
- **Success `data`:** `{ "status": "ok" }`

#### `GET /api/v1/health/ready`
- **Auth:** Public
- **CSRF:** No
- **Throttle:** skipped
- **Success `data` (when healthy):**
  ```ts
  {
    status: 'ok';
    checks: { database: 'up'|'down'; redis: 'up'|'down'; storage: 'up'|'down' };
  }
  ```
- **Failure:** throws `AppException('INTERNAL_ERROR', 'One or more dependencies are unavailable', checks, 503)` => HTTP 503 with standard error envelope; `details` contains the `checks` object.

## 6. File upload flow, limits, and async job lifecycle

### 6.1 Upload flow (actual: presigned direct-to-storage, then complete)

There is **no multipart upload endpoint** in the API. Upload is a 3-step presigned flow:

1. **Request upload URL** (authenticated, CSRF-protected)
   - `POST /api/v1/workspaces/:workspaceId/documents/:documentId/versions/upload-url`
   - Backend validates filename/mime/size, checks document exists and is ACTIVE, creates temp storage key (`uploads/{workspaceId}/{uuid}`), signs upload token (10 min), returns presigned PUT URL (10 min).
2. **Upload bytes directly to storage using presigned URL**
   - Client performs HTTP `PUT` to `uploadUrl` with file bytes.
   - `Content-Type` should match the declared mime type; content length must match declared size (presign is created with contentType/contentLength). (Exact S3 header enforcement is storage-provider behavior; backend enforces on completion.)
3. **Complete upload** (authenticated, CSRF-protected)
   - `POST /api/v1/workspaces/:workspaceId/documents/:documentId/versions` with `{ uploadToken }`.
   - Backend verifies token (signature, route/user match), performs idempotency lookup by `upload_token_id` (`jti`) before storage calls, HEADs temp object, validates size, streams object to verify signature + SHA-256 checksum, rejects duplicates against latest non-FAILED version checksum, copies to final key, creates stored_file + document_version + processing_record in transaction, enqueues extraction job, deletes temp object (best effort).

**Important constraints:**
- Never trust client MIME/size alone; backend verifies.
- Upload token is bound to `workspaceId`, `documentId`, `userId`, `tempKey`, `originalFilename`, `mimeType`, `size`, and `jti`.
- Completing the same upload token again returns the existing version (idempotent path).

### 6.2 Allowed file types / size

Allowed by extension + MIME (from `src/modules/versions/upload-validation.ts`):

| Kind | Allowed extensions | Allowed MIME types |
|---|---|---|
| PDF | `.pdf` | `application/pdf` |
| DOCX | `.docx` | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` |
| TXT | `.txt` | `text/plain` |
| MD | `.md`, `.markdown` | `text/markdown`, `text/plain`, `text/x-markdown` |

Additional checks:
- `size` must be a positive integer and `<= MAX_UPLOAD_BYTES` (`MAX_UPLOAD_BYTES` env, positive int; default not set in code).
- File signature is verified from uploaded content:
  - PDF: starts with `%PDF-`
  - DOCX: ZIP magic (`PK\x03\x04`)
  - TXT/MD: sampled bytes must look like UTF-8 text (no NUL bytes, valid UTF-8)
- Duplicate version content (same SHA-256 checksum as latest version whose processingStatus != FAILED) is rejected with `409 DUPLICATE_VERSION`.

### 6.3 Async job lifecycle

Jobs are tracked as processing records / resource statuses.

**Processing status enum (Prisma):** `QUEUED | PROCESSING | COMPLETED | FAILED | CANCELLED`.

**Processing type enum:** `DOCUMENT_EXTRACTION | COMPARISON | AI_ANALYSIS | REPORT_GENERATION`.

**Resource-specific statuses:**
- `document_versions.processingStatus`: `PENDING | PROCESSING | COMPLETED | FAILED`.
- `comparison_runs.status`: `QUEUED | PROCESSING | COMPLETED | FAILED | CANCELLED`.
- `ai_analyses.status`: `QUEUED | PROCESSING | COMPLETED | FAILED | CANCELLED`.

**Typical lifecycles:**
- **Version extraction:** upload completes => version created with `processingStatus=PENDING` and extraction enqueued; worker updates processing/version status; content endpoint returns `400 VERSION_NOT_READY` until `COMPLETED`.
- **Comparison:** create comparison => run created `QUEUED`, job enqueued; becomes `PROCESSING/COMPLETED/FAILED`; changes endpoints return `400 COMPARISON_NOT_COMPLETED` until run is `COMPLETED`.
- **AI analysis:** create analysis => `QUEUED`, job enqueued; becomes `PROCESSING/COMPLETED/FAILED`; analysis can be polled via list/get endpoints.

**Polling endpoints available:**
- Version: `GET /api/v1/workspaces/:workspaceId/documents/:documentId/versions/:versionId`
- Comparison run: `GET /api/v1/workspaces/:workspaceId/comparisons/:runId`
- AI analysis: `GET /api/v1/workspaces/:workspaceId/ai-analyses/:analysisId` or list by run
- Workspace processing dashboard: `GET /api/v1/workspaces/:workspaceId/processing?status=active`

## 7. RBAC / permission rules and 403 handling

### 7.1 Roles

`OWNER | ADMIN | MEMBER | VIEWER` (from `src/modules/authorization/permissions.ts`).

### 7.2 Permission matrix (server source of truth)

| Permission key | OWNER | ADMIN | MEMBER | VIEWER |
|---|:---:|:---:|:---:|:---:|
| `workspace:read` | ✅ | ✅ | ✅ | ✅ |
| `document:write` | ✅ | ✅ | ✅ | ❌ |
| `document:delete` | ✅ | ✅ | ❌ | ❌ |
| `document:delete:own` | ✅ | ✅ | ✅ | ❌ |
| `comparison:create` | ✅ | ✅ | ✅ | ❌ |
| `ai:run` | ✅ | ✅ | ✅ | ❌ |
| `review:update` | ✅ | ✅ | ✅ | ❌ |
| `workspace:update` | ✅ | ✅ | ❌ | ❌ |
| `invitation:manage` | ✅ | ✅ | ❌ | ❌ |
| `member:manage` | ✅ | ✅ | ❌ | ❌ |
| `workspace:leave` | ✅ | ✅ | ✅ | ✅ |

Source: `src/modules/authorization/permission-matrix.ts`.

### 7.3 Endpoint permission mapping

| Endpoint(s) | Required permission / rule |
|---|---|
| Workspace read/get/list members/dashboard/processing/comparisons list/get/changes/AI list/get | `workspace:read` |
| Create/update/archive/unarchive document, create upload URL, complete upload | `document:write` |
| Delete document | Guard requires `document:delete:own`; service allows OWNER/ADMIN any doc, MEMBER only own doc (otherwise 403) |
| Create comparison | `comparison:create` |
| Update change review | `review:update` |
| Update workspace | `workspace:update` |
| Invitation list/create/revoke | `invitation:manage` |
| Change member role | `member:manage` |
| Remove member | `member:manage`, with self-fallback `workspace:leave` when `:memberId` is current member |

### 7.4 403 behavior

- `403 FORBIDDEN`: permission denied by `PermissionGuard`, or specific business rule (e.g., admin cannot change/remove OWNER; session revoke target not owned).
- `403 CSRF_INVALID`: CSRF header/cookie missing or mismatch.
- `403 ACCOUNT_INACTIVE`: authenticated identity is inactive.
- `403 AI_DISABLED`: workspace settings disable AI.
- `403 INVITATION_EMAIL_MISMATCH`: accepting invitation with different email.

**Important anti-probing rule:** non-membership/malformed workspace ID on workspace-scoped routes returns `404 WORKSPACE_NOT_FOUND`, not 403.

## 8. Recommended TypeScript types, date formats, and strict integration rules

### 8.1 Date / number formats

- All timestamps in JSON responses are ISO-8601 strings (e.g. `"2026-12-06T12:34:56.789Z"`), produced by `Date` serialization / explicit `.toISOString()`.
- IDs are UUID strings where indicated by DTO/schema.
- `fileSize` in version responses is a number.
- `confidenceScore` is number or null.

### 8.2 Recommended frontend TypeScript types (derived from backend)

```ts
export type ErrorCode =
  | 'BAD_REQUEST' | 'INVALID_UPLOAD_TOKEN' | 'UNSUPPORTED_FILE_TYPE' | 'FILE_TOO_LARGE'
  | 'UPLOAD_NOT_FOUND' | 'FILE_SIGNATURE_MISMATCH' | 'VERSION_NOT_READY' | 'SAME_VERSION'
  | 'DOCUMENT_NOT_ACTIVE' | 'COMPARISON_NOT_COMPLETED'
  | 'UNAUTHENTICATED' | 'TOKEN_EXPIRED' | 'SESSION_REVOKED' | 'INVALID_CREDENTIALS' | 'INVALID_REFRESH_TOKEN'
  | 'FORBIDDEN' | 'CSRF_INVALID' | 'AI_DISABLED' | 'INVITATION_EMAIL_MISMATCH' | 'ACCOUNT_INACTIVE'
  | 'WORKSPACE_NOT_FOUND' | 'MEMBER_NOT_FOUND' | 'INVITATION_NOT_FOUND' | 'DOCUMENT_NOT_FOUND'
  | 'VERSION_NOT_FOUND' | 'COMPARISON_NOT_FOUND' | 'CHANGE_NOT_FOUND' | 'AI_ANALYSIS_NOT_FOUND'
  | 'EMAIL_TAKEN' | 'ALREADY_MEMBER' | 'LAST_OWNER' | 'DUPLICATE_VERSION'
  | 'INVITATION_EXPIRED' | 'INVITATION_REVOKED' | 'INVITATION_EXHAUSTED'
  | 'VALIDATION_ERROR' | 'RATE_LIMITED' | 'AI_LIMIT_REACHED' | 'INTERNAL_ERROR';

export interface ApiSuccess<T> { success: true; data: T; correlationId: string; }
export interface ApiPageMeta { page: number; pageSize: number; total: number; }
export interface ApiSuccessPage<T> { success: true; data: T[]; meta: ApiPageMeta; correlationId: string; }
export interface ApiError {
  success: false;
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  details?: Array<{ field: string; message: string }> | unknown;
  correlationId: string;
  timestamp: string;
  path: string;
}

export interface PublicUser { id: string; name: string; email: string; }
export interface SessionItem { id: string; userAgent: string | null; expiresAt: string; lastUsedAt: string | null; createdAt: string; }

export type WorkspaceRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'VIEWER';
export type PermissionKey =
  | 'workspace:read' | 'document:write' | 'document:delete' | 'document:delete:own'
  | 'comparison:create' | 'ai:run' | 'review:update' | 'workspace:update'
  | 'invitation:manage' | 'member:manage' | 'workspace:leave';

export interface WorkspaceListItem { id: string; name: string; role: WorkspaceRole; }
export interface WorkspaceDetail { id: string; name: string; settings: { aiEnabled?: boolean }; myRole: WorkspaceRole; permissions: PermissionKey[]; }
export interface MemberDto { id: string; user: PublicUser; role: WorkspaceRole; joinedAt: string; }

export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
export type InvitationPreviewStatus = 'PENDING' | 'EXPIRED' | 'REVOKED' | 'EXHAUSTED';
export interface InvitationDto { id: string; email: string; role: WorkspaceRole; status: InvitationStatus; expiresAt: string; invitedBy: { id: string; name: string }; usedCount: number; maxUses: number; }
export interface CreateInvitationResponse extends InvitationDto { inviteUrl: string; }
export interface InvitationPreview { workspaceName: string; role: WorkspaceRole; status: InvitationPreviewStatus; expiresAt: string; emailMatches: boolean; }

export interface DocumentResponseDto {
  id: string; title: string; description: string | null; status: 'ACTIVE'|'ARCHIVED'|'DELETED' | string;
  createdBy: { id: string; name: string }; createdAt: string; updatedAt: string;
  latestVersion: { id: string; versionNumber: number; processingStatus: 'PENDING'|'PROCESSING'|'COMPLETED'|'FAILED' | string } | null;
}

export interface VersionResponseDto {
  id: string; versionNumber: number; originalFilename: string; mimeType: string; fileSize: number;
  processingStatus: 'PENDING'|'PROCESSING'|'COMPLETED'|'FAILED' | string;
  errorCode: string | null; uploadedBy: { id: string; name: string }; createdAt: string;
}

export interface VersionContentResponse {
  blocks: Array<{ id: string; type: string; level: number | null; text: string; sectionPath: string[] | null; page: number | null }>;
}

export type ComparisonStatus = 'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED'|'CANCELLED';
export interface ComparisonRunResponseDto {
  id: string; status: ComparisonStatus | string; errorCode: string | null;
  document: { id: string; title: string };
  sourceVersion: { id: string; versionNumber: number };
  targetVersion: { id: string; versionNumber: number };
  configuration: { ignoreWhitespace: boolean; ignoreCase: boolean } | null;
  createdBy: { id: string; name: string }; createdAt: string; completedAt: string | null;
  summary: null | {
    total: number;
    byCategory: { ADDED:number; REMOVED:number; MODIFIED:number; STRUCTURAL:number; SEMANTIC:number; FORMATTING:number };
    bySeverity: { HIGH:number; MEDIUM:number; LOW:number };
    byReview: { UNREVIEWED:number; REVIEWED:number; NEEDS_ATTENTION:number; IGNORED:number };
  };
}

export type ReviewStatus = 'UNREVIEWED'|'REVIEWED'|'NEEDS_ATTENTION'|'IGNORED';
export interface ComparisonChangeDto {
  id: string; sequenceNumber: number; category: string; severity: string | null;
  oldText: string | null; newText: string | null; oldLocation: unknown | null; newLocation: unknown | null;
  metadata: { signals?: string[]; inlineDiff?: Array<{ op: string; text: string }>; blockType?: string; structuralKind?: string } | null;
  evidence: Array<{ id: string; evidenceType: string; sectionPath: string[] | null; page: number | null; excerpt: string | null }>;
  review: { status: ReviewStatus | string; note: string | null; reviewedBy: { id: string; name: string } | null; reviewedAt: string | null; updatedAt: string | null };
}
export interface ComparisonChangeDetailDto extends ComparisonChangeDto { indexInFilter: number | null; }

export interface AiAnalysisResponseDto {
  id: string; status: 'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED'|'CANCELLED' | string; errorCode: string | null;
  provider: string; model: string; createdAt: string; analyzedChangeCount: number | null; totalChangeCount: number;
  summary: { title: string; content: string } | null;
  insights: Array<{
    id: string; changeId: string | null;
    type: 'EXPLANATION'|'BUSINESS_IMPACT'|'RISK'|'RECOMMENDATION'|'SUMMARY';
    title: string | null; content: string;
    severity: 'CRITICAL'|'HIGH'|'MEDIUM'|'LOW' | null;
    confidenceScore: number | null; isUncertain: boolean;
    evidenceReferences: { changeIds: string[]; evidenceIds: string[] } | null;
  }>;
}

export interface DashboardDto { documentCount: number; comparisonCount: number; needsAttentionCount: number; }
export interface ProcessingItemDto {
  id: string; type: 'DOCUMENT_EXTRACTION'|'COMPARISON'|'AI_ANALYSIS'|'REPORT_GENERATION';
  status: 'QUEUED'|'PROCESSING'|'COMPLETED'|'FAILED'|'CANCELLED';
  resourceType: string; resourceId: string; label: string; documentId: string; comparisonId: string | null; startedAt: string | null;
}
```

> Note: some DTO fields are typed as `string` (not narrow enum) in backend response classes even where DB enums exist; frontend may safely narrow when values are known, but should tolerate unknown string values defensively.

### 8.3 Strict integration rules (must follow)

1. **Do not invent endpoints/fields.** Use only endpoints and payloads documented above.
2. **Always send CSRF for non-GET/HEAD/OPTIONS requests.** Fetch `GET /api/v1/auth/csrf` first when `cr_csrf` cookie is missing. Send header `X-CSRF-Token`.
3. **Use cookie auth with credentials enabled.** Frontend HTTP client must send cookies (`withCredentials` / `credentials: 'include'`). Do not expect Bearer token auth.
4. **Do not send workspace IDs from body for workspace selection.** Workspace scope comes from URL path.
5. **Handle envelopes, not raw payloads.** Success: read `response.data.data` (and `meta` for paginated). Errors: read `errorCode`, `message`, `details`, `statusCode`.
6. **Handle 401 by `errorCode`.** `TOKEN_EXPIRED` => single-flight refresh then retry once; `UNAUTHENTICATED/INVALID_REFRESH_TOKEN/SESSION_REVOKED` => logout/redirect to login.
7. **Respect validation contract.** Do not send unknown fields (will fail due to `forbidNonWhitelisted: true`). Expect 422 `VALIDATION_ERROR` with `details[]`.
8. **Upload flow is presigned, not multipart.** Do not POST file bytes to API. Use upload-url -> PUT to storage -> complete.
9. **Do not trust async completion.** Poll resource status endpoints after upload/comparison/AI creation.
10. **Treat 404 on workspace-scoped routes as “not found or no access”.** Backend intentionally returns 404 for non-members.
11. **Use documented enums/limits.** e.g. doc list status only `ACTIVE|ARCHIVED`; processing query requires `status=active`; change pageSize defaults to 50.

## 9. Needs Verification Before Frontend Coding

The following items are unclear, environment-dependent, or not fully specified by backend code and must be verified before frontend implementation is finalized:

1. **Production API base URL / domain** — not present in code. `APP_URL` exists but is an env URL used for invite-link generation; confirm actual frontend-to-API base URL(s) per environment.
2. **CORS policy** — no `enableCors`/origin configuration in `src/setup-app.ts`. Confirm whether browser cross-origin requests are allowed by reverse proxy or whether backend CORS must be added.
3. **Cookie domain/ cross-site deployment behavior** — cookies are `SameSite=Lax`, `Secure` in production, no explicit `Domain` set. Confirm frontend/API domain topology (same-site vs cross-site) for staging/prod.
4. **Rate-limit response headers / retry semantics** — global throttler is configured (300/min global; specific auth/demo limits exist), but header behavior (`Retry-After`, etc.) is not explicitly customized in code. Confirm actual runtime headers.
5. **`GET /api/v1/auth/demo` availability in target environments** — depends on `DEMO_ENABLED` and demo cap/rate envs; returns 404 `WORKSPACE_NOT_FOUND` when disabled.
6. **`MAX_UPLOAD_BYTES` actual value** — env-required positive int, no default in schema; frontend needs the real configured limit for UX validation.
7. **Invite link frontend route** — backend generates invite URL as `${APP_URL}/invitations/${token}`. Confirm frontend route that should consume this link.
8. **Redirect targets after login/logout/session-expired** — backend does not redirect; frontend routes must be decided by product/frontend.
9. **Document `status`/version `processingStatus` string typing** — response DTOs type them as `string` (not narrowed TS enums), though Prisma enums exist (`ACTIVE/ARCHIVED/DELETED`, `PENDING/PROCESSING/COMPLETED/FAILED`). Backend currently emits those enum values.
10. **Comparison/AI `errorCode` field semantics** — exposed as nullable string in responses; values may include processing error codes (see §3.4 processing codes) but exact runtime set is not exhaustively enumerated in controllers.
11. **`POST /auth/demo` and other public POSTs under browser CSRF bootstrap order** — CSRF is required; confirm frontend always calls `/auth/csrf` before first POST in a fresh browser context.
12. **Session `expiresAt/lastUsedAt/createdAt` serialization** — returned as `Date` objects from service and serialized by JSON; expected ISO strings, but no explicit DTO transform class is used.
13. **`/api/v1/health/*` inclusion in public API surface** — implemented and public, but outside the documented product endpoint catalog in architecture notes; confirm whether frontend should use it.
14. **Processing list `label`/fallback fields for unknown resource types** — service has fallback behavior (`'Processing job'`, fallback documentId/comparisonId). This is defensive code; normal resource types are `document_version`, `comparison_run`, `ai_analysis`.
15. **Swagger as contract reference** — Swagger is enabled only when `SWAGGER_ENABLED=true`; schema details may be incomplete for some responses because decorators/types are partially explicit. Use this markdown + code as primary contract.
