# ChangeRadar Frontend — Setup Decisions

**Last updated:** 2026-12-07  
**Source plan:** `docs/PLAN.md` (Phase A)  
**Backend contract:** `docs/api-contract.md` (authoritative for API behavior)

This file records decisions that must be made/confirmed **before** heavy UI implementation. Update it as Phase 0 pins versions and as verification continues.

---

## A1. Tooling & routing decisions

### Confirmed stack (target)
The following stack is confirmed for the frontend (versions pinned in `package.json` for Phase 0 scaffold):

- **Framework:** Next.js (App Router) — pinned `next@15.1.11`
- **Language:** TypeScript (strict) — pinned `typescript@^5.6.3`
- **Styling:** Tailwind CSS — pinned `tailwindcss@^3.4.14`
- **UI components:** shadcn/ui (to be initialized in Phase 1)
- **Global client state:** Redux Toolkit — pinned `@reduxjs/toolkit@^2.3.0`, `react-redux@^9.1.2`
- **Server/API state:** RTK Query (included in Redux Toolkit)
- **Forms:** React Hook Form — pinned `react-hook-form@^7.53.0`
- **Validation:** Zod — pinned `zod@^3.23.8`, `@hookform/resolvers@^3.9.0`
- **Theming:** `next-themes` — pinned `next-themes@^0.4.3`
- **Virtualization:** `@tanstack/react-virtual` — pinned `@tanstack/react-virtual@^3.10.8`
- **Testing:** Vitest `^2.1.3`, React Testing Library `^16.0.1`, MSW `^2.6.0`, Playwright `@playwright/test@^1.48.2`, axe `@axe-core/playwright@^4.10.0`

### Pinned versions (package.json)
See `package.json` for the full list. Key pins: Next.js 15.1.11, React 18.3.1, TypeScript 5.6.3, Tailwind 3.4.14, ESLint 8.57.1 + `eslint-config-next@15.1.11` (with `overrides.es-abstract@^1.23.3` to resolve ESLint plugin load issues).

### Route protection file (middleware vs proxy)
Route protection is **preliminary only** (backend authorization is authoritative). The file name depends on the pinned Next.js version:

- If **Next.js ≤ 15** → use **`middleware.ts`**
- If **Next.js ≥ 16** → use **`proxy.ts`**

**Decision (2026-12-07):** Pinned **Next.js 15.1.11** (≤15) ⇒ use **`middleware.ts`**.

| Item | Value |
|---|---|
| Pinned Next.js version | `15.1.11` |
| Chosen route-protection file | `middleware.ts` (stub created; full logic in Phase 1/3 per `docs/ARCHITECTURE.md`) |
| Notes | Preliminary check only (e.g. presence of `cr_access` cookie) + redirect with safe `next`; do not treat as authz. |

---

## A2. Color System & Theme Tokens (record before building UI)

### Theme modes
- Use `next-themes` with modes: **Light**, **Dark**, **System**.
- Token source of truth: **CSS variables** (e.g. in global styles) mapped into Tailwind theme.

### Required semantic token groups (minimum)
Implement and use these semantic tokens (names below are the intended API; final naming can be adjusted consistently in code but must be recorded here if changed).

#### Surfaces, text, borders, inputs
| Token (semantic) | CSS variable (suggested) | Tailwind usage (suggested) | Light | Dark | Notes |
|---|---|---|---|---|---|
| background | `--background` | `bg-background` | `#FFFFFF` | `#0B1220` | App/page background (high contrast) |
| foreground | `--foreground` | `text-foreground` | `#0F172A` | `#E5E7EB` | Primary text |
| card | `--card` | `bg-card` | `#FFFFFF` | `#111827` | Cards/panels |
| card-foreground | `--card-foreground` | `text-card-foreground` | `#0F172A` | `#E5E7EB` | Text on cards |
| popover | `--popover` | `bg-popover` | `#FFFFFF` | `#0F172A` | Menus/popovers |
| popover-foreground | `--popover-foreground` | `text-popover-foreground` | `#0F172A` | `#E5E7EB` | Text on popovers |
| muted | `--muted` | `bg-muted` | `#F1F5F9` | `#1F2937` | Subtle surfaces |
| muted-foreground | `--muted-foreground` | `text-muted-foreground` | `#475569` | `#9CA3AF` | Secondary text |
| border | `--border` | `border-border` | `#CBD5E1` | `#334155` | Default borders |
| input | `--input` | `border-input` | `#CBD5E1` | `#334155` | Input borders |
| ring | `--ring` | `ring-ring` | `#2563EB` | `#60A5FA` | Focus ring |

#### Actions
| Token (semantic) | CSS variable (suggested) | Tailwind usage (suggested) | Light | Dark | Notes |
|---|---|---|---|---|---|
| primary | `--primary` | `bg-primary text-primary-foreground` | `#1D4ED8` | `#60A5FA` | Primary actions |
| primary-foreground | `--primary-foreground` | — | `#FFFFFF` | `#0B1220` | Text on primary |
| primary-hover | `--primary-hover` | hover bg (e.g. `hover:bg-primary-hover`) | `#1E40AF` | `#3B82F6` | Button/link hover for primary |
| secondary | `--secondary` | `bg-secondary text-secondary-foreground` | `#E2E8F0` | `#1F2937` | Secondary actions |
| secondary-foreground | `--secondary-foreground` | — | `#0F172A` | `#E5E7EB` | Text on secondary |
| secondary-hover | `--secondary-hover` | hover bg | `#CBD5E1` | `#334155` | Hover for secondary |
| destructive | `--destructive` | `bg-destructive text-destructive-foreground` | `#DC2626` | `#F87171` | Destructive actions |
| destructive-foreground | `--destructive-foreground` | — | `#FFFFFF` | `#0B1220` | Text on destructive |
| destructive-hover | `--destructive-hover` | hover bg | `#B91C1C` | `#EF4444` | Hover for destructive |
| accent | `--accent` | `bg-accent text-accent-foreground` | `#DBEAFE` | `#1E3A8A` | Accent surfaces |
| accent-foreground | `--accent-foreground` | — | `#1E3A8A` | `#DBEAFE` | Text on accent |
| accent-hover | `--accent-hover` | hover bg | `#BFDBFE` | `#1E3A8A` (use subtle overlay in practice) | Hover for accent (tune if needed) |

#### Diff / comparison semantics (must be clear in both themes; never color-only meaning)
| Token (semantic) | CSS variable (suggested) | Suggested usage | Light | Dark | Notes |
|---|---|---|---|---|---|
| diff-added | `--diff-added` | bg/border/text accents for added | `#166534` (fg/strong) / bg `#DCFCE7` | `#86EFAC` (fg/strong) / bg `#0B2A17` | Use with `+`/labels/icons |
| diff-removed | `--diff-removed` | bg/border/text accents for removed | `#991B1B` / bg `#FEE2E2` | `#FCA5A5` / bg `#2A0B0B` | Use with `-`/labels/icons |
| diff-modified | `--diff-modified` | bg/border/text accents for modified | `#92400E` / bg `#FEF3C7` | `#FCD34D` / bg `#2A1F05` | “Changed”; use markers |
| diff-structural | `--diff-structural` | bg/border/text accents for structural | `#1E40AF` / bg `#DBEAFE` | `#93C5FD` / bg `#0B1F3A` | Structural changes |

Implementation note: you may define separate vars like `--diff-added-bg`, `--diff-added-fg`, `--diff-added-border` if helpful; record the final scheme here when implemented.

#### Async / Processing / AI status semantics
| Token (semantic) | CSS variable (suggested) | Suggested usage | Light | Dark | Notes |
|---|---|---|---|---|---|
| status-queued | `--status-queued` | badges/chips | fg `#334155` / bg `#E2E8F0` | fg `#CBD5E1` / bg `#1F2937` | Queued |
| status-processing | `--status-processing` | badges/chips/spinners | fg `#1D4ED8` / bg `#DBEAFE` | fg `#93C5FD` / bg `#0B1F3A` | Processing/running |
| status-completed | `--status-completed` | badges/chips | fg `#166534` / bg `#DCFCE7` | fg `#86EFAC` / bg `#0B2A17` | Completed/success |
| status-failed | `--status-failed` | badges/chips | fg `#991B1B` / bg `#FEE2E2` | fg `#FCA5A5` / bg `#2A0B0B` | Failed/error |
| status-cancelled | `--status-cancelled` | badges/chips | fg `#475569` / bg `#F1F5F9` | fg `#9CA3AF` / bg `#1F2937` | Cancelled/stopped |

#### Severity semantics (align with product labels)
| Token (semantic) | Suggested usage | Light (fg/bg idea) | Dark (fg/bg idea) | Notes |
|---|---|---|---|---|
| severity-low | badges | `#334155` / `#E2E8F0` | `#CBD5E1` / `#1F2937` | Low |
| severity-medium | badges | `#92400E` / `#FEF3C7` | `#FCD34D` / `#2A1F05` | Medium |
| severity-high | badges | `#9A3412` / `#FFEDD5` | `#FDBA74` / `#2A1608` | High |
| severity-critical | badges | `#991B1B` / `#FEE2E2` | `#FCA5A5` / `#2A0B0B` | Critical |

### Accessibility/contrast requirements
- Verify contrast for text on surfaces and for badge/label states in both Light and Dark.
- Diff meaning must never rely on color alone (use labels/icons/markers per `docs/ARCHITECTURE.md`).

### Approved tokens (final)
- **Status:** **Finalized (implemented in Phase 1, 2026-12-07).** Implemented in `src/styles/globals.css` and mapped in `tailwind.config.ts` (CSS-variable based). This table remains the reference; update here if values change.

---

## A5. Frontend coding standards (Phase 1, concise)

- **Structure:** Follow `src/` layers (`app`, `features`, `ui`, `shared`, `layouts`, `lib`, `hooks`, `store`, `types`, `styles`, `test`) per `docs/ARCHITECTURE.md` §4.
- **Imports:** Use `@/*` alias. Do not import from `@/features/*` inside `ui/`, `shared/`, `lib/`, `hooks/`, or `types/` (enforced by ESLint `no-restricted-imports` override). Features may import from shared layers and other features only via a feature’s public `index.ts` when introduced.
- **Tokens:** Use semantic CSS/Tailwind tokens (`bg-background`, `text-foreground`, `diff-*`, `status-*`, `severity-*`) — no ad-hoc hex for semantic states in app code. Diff/status meaning must not rely on color alone (use labels/icons/symbols).
- **UI primitives:** Prefer generated `src/ui/*` (shadcn/ui) for base primitives; compose reusable patterns in `src/shared/*`.
- **Toasts:** Use `sonner` via the global `Toaster` (wired in `Providers`). Call `toast.*` from client code as needed.
- **State:** Server state via RTK Query (Phase 2+); client/UI prefs in Redux `uiSlice` where appropriate; forms via RHF + Zod later.
- **A11y/responsive:** Keep semantic HTML, visible focus, and mobile-first responsive patterns consistent with ARCHITECTURE §11/§10.

---

## A3. Live Backend Integration (Render) decisions

| Item | Value |
|---|---|
| Live backend (verification/direct) | `https://changeradar-backend.onrender.com` |
| API prefix (backend) | `/api/v1` (see `docs/api-contract.md`) |
| Frontend app calls | Prefer same-origin `/api/v1` via Next.js rewrite to `BACKEND_URL` (avoids CORS/cookie issues) |
| `BACKEND_URL` (local dev, live Render) | `https://changeradar-backend.onrender.com` |
| `BACKEND_URL` (local dev, local backend) | e.g. `http://localhost:4000` (set to your local API origin) |
| `BACKEND_URL` (staging/prod) | Set per deployment environment (same-origin rewrite target) |

### Mocking mode
- `NEXT_PUBLIC_API_MOCKING=true|false`
  - Tests: always mock (MSW) unless explicitly stated otherwise.
  - Dev: optional MSW; can also run against live Render by setting `BACKEND_URL=https://changeradar-backend.onrender.com` and `NEXT_PUBLIC_API_MOCKING=false` (recommended path via rewrite/same-origin behavior as designed).

### Operational notes (Render)
- Free-tier/service sleep can cause **cold starts** and added latency on first requests. Testing should allow retries/timeouts appropriately and must not hide real errors.
- If live responses differ from `docs/api-contract.md`, **stop wiring feature flows**: capture sanitized evidence, reconcile `docs/api-contract.md` (if backend intended), then update types/MSW/tests.

---

## A4. Environment variables

Record the required variables (minimum). Add others discovered in Phase 0.

| Variable | Required | Example / notes |
|---|---:|---|
| `BACKEND_URL` | Yes | `https://changeradar-backend.onrender.com` (live) or local backend URL |
| `NEXT_PUBLIC_APP_URL` | Yes | e.g. `http://localhost:3000` (dev), staging/prod URL |
| `NEXT_PUBLIC_STORAGE_ORIGIN` | Yes | Origin used for direct uploads/downloads context (per `docs/ARCHITECTURE.md`) |
| `NEXT_PUBLIC_GITHUB_URL` | Yes (if used) | Repo/link for UI |
| `NEXT_PUBLIC_API_MOCKING` | Yes | `true` or `false` |
| `NEXT_PUBLIC_DEMO_ENABLED` | Yes | `true` or `false` (controls “Try demo” UI) |

Additional variables discovered in Phase 0 (fill in):
- _None recorded yet._

---

## Phase 0 — Live Backend Verification Log (Render)

**Target:** `https://changeradar-backend.onrender.com` (API base `/api/v1`)

### V0.1 Health & readiness (no auth)
- **GET** `/api/v1/health`  
  - Result (2026-12-07, observed): **HTTP 200**  
  - Body: `{ "success": true, "data": { "status": "ok" }, "correlationId": "..." }`  
  - Notes: Matches `docs/api-contract.md` §5.11 (`data.status === "ok"`).
- **GET** `/api/v1/health/ready`  
  - Result (2026-12-07, observed): **HTTP 200**  
  - Body: `{ "success": true, "data": { "status": "ok", "checks": { "database": "up", "redis": "up", "storage": "up" } }, "correlationId": "..." }`  
  - Notes: Matches `docs/api-contract.md` §5.11. Cold-start latency possible on Render (not measured precisely here).

### V0.2 Envelope verification
- **Success envelope (observed):** `{ success: true, data, correlationId }` (and `meta` when paginated per contract). ✅ Matches contract.
- **Error envelope (observed via `GET /api/v1/auth/me` with no cookies):** **HTTP 401**  
  - Body: `{ "success": false, "statusCode": 401, "errorCode": "UNAUTHENTICATED", "message": "unauthenticated", "correlationId": "...", "timestamp": "...", "path": "/api/v1/auth/me" }`  
  - ✅ Matches `docs/api-contract.md` §3.2/§2.4 (`UNAUTHENTICATED`).

### V0.3 CORS (browser context)
Checked with `Origin: http://localhost:3000` using `curl` (representative):

- **GET** `/api/v1/health` with `Origin: http://localhost:3000` → **HTTP 200**, **no `Access-Control-Allow-*` headers observed** in response.
- **OPTIONS** `/api/v1/auth/csrf` with `Origin` and `Access-Control-Request-Method: GET` → **HTTP 404** with JSON error body (non-CORS preflight success), **no `Access-Control-Allow-*` headers observed**.

**Assessment:** No CORS allowances observed from the backend for the tested cross-origin requests. This is consistent with `docs/api-contract.md` note that no `app.enableCors(...)` is configured in backend code.  
**Implication:** Direct browser calls from arbitrary origins to `https://changeradar-backend.onrender.com` are likely blocked by CORS. **Prefer same-origin via Next.js rewrite** (`/api/*` → `BACKEND_URL`) as specified in `docs/ARCHITECTURE.md`/`docs/PLAN.md`.

### V0.4 Cookies & CSRF over HTTPS
- **GET** `/api/v1/auth/csrf` (2026-12-07, observed): **HTTP 200**  
  - Response body: `{ "success": true, "data": { "csrfToken": "<token>" }, "correlationId": "..." }`
  - **Set-Cookie:** `cr_csrf=<token>; Max-Age=2592000; Path=/; Expires=...; Secure; SameSite=Lax`  
  - **HttpOnly:** not set (present as a non-HttpOnly cookie) ✅ matches contract (`cr_csrf` HttpOnly false).
  - **Secure:** set (HTTPS) ✅ expected.
  - **SameSite:** `Lax` ✅ matches contract.
  - **Path:** `/` ✅ matches contract.
  - Token in body matches cookie value in the observed response ✅.

### V0.5 Auth smoke (safe, minimal)
- Not executed against live Render in this session beyond V0.2 (`/auth/me` unauthenticated).  
- **Recommended next checks (manual, safe):**
  - `POST /api/v1/auth/login` with invalid credentials (include CSRF flow) → expect `401 INVALID_CREDENTIALS` with standard error envelope. Do **not** create/commit real credentials; avoid creating persistent test users on production unless approved.

### Discrepancies vs `docs/api-contract.md`
- **None observed** for checked endpoints:
  - Health/readiness shapes and success envelope match.
  - `/auth/me` unauthenticated error envelope and `errorCode: "UNAUTHENTICATED"` match.
  - `/auth/csrf` response shape and `cr_csrf` cookie attributes (HttpOnly false, Secure, SameSite=Lax, Path=/, ~30 days) match.
- **Operational note (not a contract discrepancy):** CORS headers are not present on tested cross-origin requests; contract already notes absence of backend CORS config. Reinforces using same-origin rewrites.

### Open items / follow-ups
- Pin Next.js version in Phase 0 and fill A1 “Pinned versions” + chosen route-protection file.
- Implement token CSS vars in Phase 1 from A2 table and then update A2 “Approved tokens (final)” to the implemented values.
- Perform V0.5 invalid-login CSRF+POST check during Phase 2 integration hardening (document results here).
- If any future live call differs from `docs/api-contract.md`, record it here and reconcile contract first.

## Phase 2 — API Integration Foundation (implemented)

### A6. API integration patterns (Phase 2)

**Central layer (only API entry point):**
- `src/lib/api/baseApi.ts` — RTK Query `createApi` (`reducerPath: "api"`, `baseUrl: "/api/v1"`, `credentials: "include"`). Feature endpoints extend via `injectEndpoints` only.
- `src/lib/api/types.ts` — API envelope/error/pagination types (`ApiSuccessResponse`, `ApiPaginatedResponse`, `ApiErrorResponse`/`ApiError`, `ValidationFieldError`).
- `src/lib/api/errors.ts` — `errorCode -> message` map + `toApiError` normalization + `getValidationFieldErrors`.
- `src/lib/api/csrf.ts` — reads `cr_csrf` cookie; `ensureCsrfToken()` (bootstrap when missing) and `forceBootstrapCsrfToken()` (after `CSRF_INVALID`), both single-flight/shared promise. Bootstrap uses plain `fetch('/api/v1/auth/csrf')` (no RTK circular dep).
- `src/lib/api/auth-events.ts` — auth-failure event/callback (`setOnAuthFailure`) + safe `next` path helper. Wired once in `src/app/providers.tsx` (`AuthFailureBridge`) to `router.replace('/login?next=...')`; avoids navigation inside non-React base code.
- `src/lib/api/tags.ts` — cache tag constants (`Me`, `Session`, `Workspace`, `Member`, `Invitation`, `Document`, `Version`, `Comparison`, `Change`, `AiAnalysis`, `Dashboard`, `Processing`).
- `src/lib/api/endpoints/auth.ts` — example endpoint-injection pattern (Phase 3 will extend; no auth UI in Phase 2).

**CSRF / refresh behavior (matches contract §7.1/§7.2):**
- Non-GET/HEAD/OPTIONS API requests attach `X-CSRF-Token` from `cr_csrf`. Missing cookie => one shared `GET /auth/csrf` bootstrap before request.
- `403 CSRF_INVALID` => force fresh bootstrap + retry once (no loop). Bootstrap request itself is not retried by the CSRF-invalid branch.
- `401 TOKEN_EXPIRED` (non-refresh request) => single shared refresh mutex (`POST /auth/refresh`, CSRF-protected) + retry original request once. Concurrent 401s share one refresh.
- Refresh failure / `INVALID_REFRESH_TOKEN` / `SESSION_REVOKED` / refresh-endpoint 401 / `UNAUTHENTICATED` => reset RTK Query API state and emit auth-failure redirect (`/login?next=<safe relative path>`; no next for auth/invite routes).
- Absolute non-API URLs (e.g. storage presigned uploads) bypass API CSRF/credentials handling (`credentials: "omit"`, no CSRF header). Storage uploads remain outside RTK Query for progress/cancel.

**Polling:**
- `src/hooks/usePolling.ts` — shared hook: 2s interval, backs off to 5s after 30s elapsed, pauses on hidden tab (`visibilitychange`), resumes on visible, stops on terminal status (`COMPLETED`/`FAILED` by default), optional `onTerminal` + aria-live announcement. No per-feature polling loops.

**Mock vs live mode:**
- `NEXT_PUBLIC_API_MOCKING=true|false` (default false). Tests always use MSW (`src/test/msw/server.ts`, `onUnhandledRequest: 'error'`).
- Live mode: keep Next rewrite `/api/:path* -> BACKEND_URL` (`BACKEND_URL=https://changeradar-backend.onrender.com` for Render). Do not call backend cross-origin directly from browser.
- Contract mismatch rule: capture sanitized request/response, update `docs/api-contract.md` first if backend is correct/intended, then update types/MSW/tests.

### V2 — Phase 2 live verification (Render) (2026-12-06)

Target: `https://changeradar-backend.onrender.com` (HTTPS). No tokens/cookies logged; no persistent test users created.

- **V2.1 `GET /api/v1/auth/csrf`** — **PASS** (HTTP 200). Envelope: `{success:true,data:{csrfToken:"<redacted>"},correlationId:"..."}`. `Set-Cookie`: `cr_csrf=<redacted>; Max-Age=2592000; Path=/; Expires=Tue, 05 Jan 2027 ... GMT; Secure; SameSite=Lax` (not HttpOnly). Matches contract.
- **V2.2 POST mutating without CSRF header** (`POST /api/v1/auth/login`, no `X-CSRF-Token`) — **PASS** (HTTP 403). Error envelope: `CSRF_INVALID`, message "csrf invalid", includes `correlationId`, `timestamp`, `path`.
- **V2.3 Invalid login with valid CSRF** (`POST /api/v1/auth/login` wrong creds + valid `cr_csrf` cookie/header) — **PASS** (HTTP 401). Error envelope: `INVALID_CREDENTIALS`.
- **V2.4 `GET /api/v1/auth/me` without session** — **PASS** (HTTP 401). Error envelope: `UNAUTHENTICATED`.

**Assessment:** Live backend CSRF/auth error behavior matches the contract shapes used by Phase 2 baseApi (envelope fields, errorCode/status, cookie attributes). No contract discrepancies observed. Cold-start latency was tolerated by 60s request timeout during verification.
## Phase 3  Authentication and Account Management (implemented)

### A7. Phase 3 implementation notes
- **Routes added:** /login, /register (guest-only, (auth) layout), /account and /workspaces placeholder (authenticated (app) layout guarded by /auth/me).
- **Route protection:** src/middleware.ts performs preliminary cookie-presence checks only (cr_access) via pure helpers in src/lib/auth/routeProtection.ts; redirects unauthenticated protected routes to /login?next=<safe relative path> and guest-only routes to safe 
ext or /workspaces. Backend auth remains authoritative.
- **Auth API/endpoints:** Extended RTK Query endpoint injection (src/lib/api/endpoints/auth.ts, re-exported via src/features/auth/api.ts) with demo, getSessions, 
evokeSession, 
evokeOtherSessions, updateProfile (PATCH /users/me), and changePassword (POST /users/me/password).
- **Forms:** RHF + Zod schemas in src/features/auth/schemas.ts; reusable src/shared/FormField.tsx + FormRootError; server 422 field errors mapped via src/lib/api/formErrors.ts.
- **Safe next:** reused getSafeNextPath / 
esolvePostAuthRedirect (relative paths only; rejects auth/invite loops and external URLs).
- **Demo:** DemoButton renders only when NEXT_PUBLIC_DEMO_ENABLED=true; calls POST /auth/demo and redirects to /w/{workspaceId}/comparisons/{comparisonId}.
- **Account:** profile name update, password change (clears fields on success), active sessions list, revoke one session (ConfirmDialog), sign out other devices (ConfirmDialog), logout via account menu.
- **Dependency note:** 
eact-hook-form pinned to installed 7.53.2 and @hookform/resolvers to 3.9.1 during Phase 3 to resolve broken 7.93.0 type package in this environment; @testing-library/dom added for RTL 16 peer compatibility.

### V3  Phase 3 live verification (Render) (2026-12-06)
Target: https://changeradar-backend.onrender.com (HTTPS). No persistent test users created; no demo/register mutation executed.

- **V3.1 GET /api/v1/health**  PASS (HTTP 200), envelope success:true, data.status:"ok".
- **V3.2 GET /api/v1/auth/csrf**  PASS (HTTP 200). Returned csrfToken; Set-Cookie included cr_csrf=...; Secure; SameSite=Lax; Path=/ (not HttpOnly).
- **V3.3 POST /api/v1/auth/login invalid credentials with valid CSRF**  PASS (HTTP 401). Error envelope: INVALID_CREDENTIALS, includes correlationId, 	imestamp, path.
- **V3.4 GET /api/v1/auth/me without session**  PASS (HTTP 401). Error envelope: UNAUTHENTICATED.
- **V3.5 GET /api/v1/auth/sessions without session**  PASS (HTTP 401). Error envelope: UNAUTHENTICATED.

**Assessment:** Live backend auth/CSRF/error-envelope behavior matches the contract shapes used by Phase 3 UI. No contract discrepancies observed. Demo endpoint was not invoked during live verification (safe/no-data-creation check).
## Phase 4 - Workspaces, Settings and Members (implemented)

### A8. Phase 4 implementation notes
- **Feature module:** `src/features/workspaces/` added with `types.ts`, `schemas.ts`, `api.ts` (RTK Query `injectEndpoints` only), `hooks/useWorkspaceRole.ts`, components `Can`, `WorkspaceSwitcher`, `WorkspaceSettingsForm`, `MembersTable`, and `index.ts` public exports.
- **Routes/layout:** replaced placeholder `/workspaces` with real selection/create UI; added workspace area routes `/w/[workspaceId]` (overview), `/w/[workspaceId]/settings`, `/w/[workspaceId]/settings/members` and `src/app/(app)/w/[workspaceId]/layout.tsx` workspace shell (sidebar/header/switcher/mobile sheet). `(app)` topbar chrome moved to `src/app/(app)/(topbar)/layout.tsx`; `AuthGuard` kept as auth gate (no duplicated auth logic).
- **Permission model:** `useWorkspaceRole()` reads `myRole` + `permissions` from `GET /workspaces/:workspaceId` (RTK Query cache). `<Can>` checks API-returned permissions (no frontend role matrix) and applies the explicit UI rule: allow `document:delete` when `document:delete:own` is present and `ownerId === currentUser.id` (A8 / TASKS Phase 4). Backend remains authoritative.
- **Workspace not found / last workspace:** `WORKSPACE_NOT_FOUND` (404) renders a dedicated not-found state with link to `/workspaces`; stored `lastWorkspaceId` is cleared when the missing workspace matches the stored id. Successful workspace load updates `lastWorkspaceId`.
- **Members:** role update uses workspace member id (`workspace_members.id`), role options limited to ADMIN/MEMBER/VIEWER; remove-member and leave-workspace use confirmation (`ConfirmDialog`) and handle `LAST_OWNER` with explicit user-facing message. Self is identified by matching `/auth/me` user id to member `user.id`.
- **Forms/UI:** RHF+Zod for create/settings; server validation mapped via `applyApiFieldErrors`; toasts via Sonner; shared primitives reused (`PageHeader`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `ConfirmDialog`, `FormField`, shadcn UI). Semantic tokens only.
- **Invitations:** intentionally not implemented (Phase 8).

### V4 - Phase 4 live verification (Render) (2026-12-06)
Target: `https://changeradar-backend.onrender.com` (HTTPS). No tokens/cookies logged; no persistent test users/workspaces created.

- **V4.1 `GET /api/v1/health`** - PASS (HTTP 200), `{"success":true,"data":{"status":"ok"},...}`.
- **V4.2 `GET /api/v1/auth/csrf`** - PASS (HTTP 200). Returned `csrfToken`; `Set-Cookie` included `cr_csrf=<redacted>; Max-Age=2592000; Path=/; Expires=Tue, 05 Jan 2027 ... GMT; Secure; SameSite=Lax` (not HttpOnly). Matches contract.
- **V4.3 `GET /api/v1/workspaces` without session** - PASS (HTTP 401). Error envelope: `UNAUTHENTICATED`, includes `correlationId`, `timestamp`, `path`.
- **V4.4 `GET /api/v1/workspaces/missing-id` without session** - PASS (HTTP 401). Error envelope: `UNAUTHENTICATED` (cannot safely confirm authenticated `WORKSPACE_NOT_FOUND` without credentials; 404 mapping is covered by MSW/component tests).

**Assessment:** Live backend is reachable and CSRF/auth/error envelope shapes for workspace endpoints match the contract used by Phase 4. Authenticated workspace CRUD/member mutation smoke was not executed to avoid creating persistent production data (no approved test credentials). No contract discrepancies observed.

## Phase 5 - App Shell, Documents & Upload (implemented)

### A9. Phase 5 implementation notes
- **Shell:** Extended existing workspace layout (src/app/(app)/w/[workspaceId]/layout.tsx) with a Documents nav item and account menu in the workspace header (fallback Account link when user is unavailable). No refactor of generic src/layouts/AppShell.tsx.
- **Feature module:** Added src/features/documents/ (	ypes.ts, schemas.ts, pi.ts, hooks/useVersionUpload.ts, components, tests, index.ts). Added minimal read-only src/features/comparisons/ query (GET /workspaces/:workspaceId/comparisons?documentId=...) for the document-detail comparisons list (no comparison creation flow).
- **Routes:** /w/[workspaceId]/documents (list/filter/sort/pagination/create/row actions), /w/[workspaceId]/documents/[documentId] (metadata, versions, upload, read-only comparisons), /w/[workspaceId]/documents/[documentId]/versions/[versionId] (structured preview + download).
- **Upload flow:** Presigned flow only (upload-url -> direct storage PUT via XMLHttpRequest for progress/cancel -> complete upload -> poll version status). Storage PUT uses no cookies/CSRF and sets only file content type. Failed/canceled/duplicate uploads never produce a ready UI state; DUPLICATE_VERSION maps to a friendly message.
- **Preview:** Version content rendered as sanitized text blocks (no raw HTML). Large content uses @tanstack/react-virtual; ?block=<blockId> scrolls to and highlights the target block with a safe "not found" message.
- **Permissions:** Reused <Can>; extended it to accept permission: string | string[] for OR checks (used for delete: document:delete / document:delete:own while keeping owner-id rule support).
- **Tests (Vitest + RTL + MSW):** document list/filter/create, permission gating, file validation, upload presign+PUT progress+complete+polling ready, duplicate-version error, cancel, version preview virtualized render + ?block= highlight/scroll.

### V5 - Phase 5 verification (local) (2026-12-06)
- 
pm run lint - PASS
- 
pm run typecheck - PASS
- 
pm run test - PASS (16 files, 68 tests)
- 
pm run build - PASS (Next.js production build; document routes present)

**Notes / follow-ups:** Local MinIO CORS for direct browser PUT was not verified in this environment (no local MinIO/backend stack running here). Live backend mutation smoke was not run to avoid creating persistent production data; MSW covers contract-shaped flows.

## Phase 6 - Comparison Experience (implemented)

### A10. Phase 6 implementation notes
- **Feature module:** Extended `src/features/comparisons/` with contract-aligned types (`types.ts`), RHF+Zod create schema (`schemas.ts`), RTK Query endpoint injection (`api.ts`: list/get/create/getChanges/getChange), sparse paging helpers (`lib/paging.ts`, `lib/useSparseChanges.ts`), and UI components (`CreateComparisonForm`, `ComparisonViewer`).
- **Routes:** Added `/w/[workspaceId]/comparisons` (list + status filter + polling for active runs), `/w/[workspaceId]/comparisons/new?documentId=` (document + version selection + options), `/w/[workspaceId]/comparisons/[comparisonId]` (viewer). Wired "Comparisons" into workspace shell nav and added "Compare versions" CTA on document detail.
- **Viewer behavior:** Uses shared `usePolling` for non-terminal comparison statuses (QUEUED/PROCESSING; terminal COMPLETED/FAILED/CANCELLED). URL-synced state: `category`, `severity`, `reviewStatus`, `view=split|unified`, `change`. Filters reset selection; deep link `?change=` resolves via `GET /changes/:changeId` with active filters and uses `indexInFilter` (0-based) to jump/prefetch; filtered-out selection is cleared with a visible notice.
- **Diff/rendering:** Side-by-side and unified views share the same paged change data. ADDED/REMOVED/MODIFIED/STRUCTURAL rendered with semantic `diff-*` token badges/markers (`+ - ~ #`); unknown categories fall back to a generic badge (no crash). Inline diff renders safe text spans only (no raw HTML). Evidence/locations shown in details panel; "Show in document" links to version preview and includes `?block=` when a block id is available from location metadata.
- **Performance:** Sparse paged virtualization via `@tanstack/react-virtual` with `count=meta.total`, skeleton rows for unloaded items, page cache keyed by workspace/run/filters, and neighbor prefetch with in-flight dedupe (no duplicate page fetches).
- **A11y/responsive:** Keyboard navigation `j/k` + `?` shortcuts dialog (Esc closes); focusable rows; non-color markers/labels; mobile tabbed layout (Diff/Changes/Details).
- **Shared reuse/DRY:** No ad-hoc fetches; all comparison API calls via RTK Query `baseApi` injection. Polling uses shared `usePolling`. Status/category/severity badges reused/extended defensively for unknown values. No duplicated polling/retry/error logic.

### V6 - Phase 6 live verification (Render) (2026-12-06)
Target: `https://changeradar-backend.onrender.com` (HTTPS). No tokens/cookies logged; no persistent test users/comparisons created.

- **V6.1 `GET /api/v1/health`** - PASS (HTTP 200), `{"success":true,"data":{"status":"ok"},...}`.
- **V6.2 `GET /api/v1/auth/csrf`** - PASS (HTTP 200). Returned `csrfToken`; `Set-Cookie` included `cr_csrf=<redacted>; Max-Age=2592000; Path=/; Expires=Tue, 05 Jan 2027 ... GMT; Secure; SameSite=Lax` (not HttpOnly). Matches contract.
- **V6.3 `GET /api/v1/workspaces/ws-missing/comparisons` without session** - PASS (HTTP 401). Error envelope: `UNAUTHENTICATED`, includes `correlationId`, `timestamp`, `path`.

**Assessment:** Live backend is reachable; comparison endpoint auth/error envelope matches contract expectations used by Phase 6. Authenticated comparison creation/list/changes smoke was not executed to avoid creating persistent production data (no approved test credentials). MSW handlers cover contract-shaped comparison flows including 5,000-change pagination. No contract discrepancies observed.


## A7 Phase 7 notes (AI intelligence and review workflow)

- **API surface (frontend):** comparisonsApi extended with getAiAnalyses (GET /comparisons/:runId/ai-analyses), getAiAnalysis (GET /ai-analyses/:analysisId), createAiAnalysis (POST /comparisons/:runId/ai-analyses), and updateChangeReview (PUT /comparisons/:runId/changes/:changeId/review). Types/schemas added in src/features/comparisons/types.ts and schemas.ts (AiAnalysisDto/insights, ChangeReviewDto, note max 2000).
- **AI panel:** src/features/comparisons/components/AiAnalysisPanel.tsx renders states (disabled/not run/queued/processing/completed/failed/cancelled + AI_DISABLED/AI_LIMIT_REACHED handling), coverage (Analyzed N of M changes), summary, per-change insights, rerun, and history selector. Polling uses usePolling while analysis is non-terminal. Diff viewer remains usable in all AI states.
- **Per-change AI:** Comparison detail panel shows insights for the selected change from the selected completed analysis; when completed analysis exists but no insight matches the change, it shows Not analyzed by AI.
- **Review workflow:** Detail panel shows review status/note/reviewer/time. Editable controls are gated by 
eview:update (useWorkspaceRole / workspace permissions). Keyboard shortcuts 
//i update the selected change when permitted and focus is not in an input/dialog.
- **Optimistic review update:** updateChangeReview patches cached getComparisonChanges pages for the run and patches getComparison.summary.byReview optimistically; reconciles with server response; rolls back on error. When a 
eviewStatus filter is active, the run changes list is invalidated after settle so filtered results refetch.
- **MSW/tests:** src/test/msw/handlers/comparisons.ts extended with AI analyses and review handlers (in-memory review overlay + byReview recompute). Tests added in src/features/comparisons/__tests__/comparison-review-ai.test.tsx; existing comparison viewer test adjusted for the added AI coverage text.
- **Verification:** 
pm run lint, 
pm run typecheck, 
pm test -- --run (21 files, 86 tests), and 
pm run build passed on 2026-12-06. Live Render backend contract reconciliation remains required before production integration (per project DoD).

## A7. Phase 8 notes (Invitations + Dashboard)

- **Invite URL reconciliation (contract vs frontend route):** docs/api-contract.md states backend-generated inviteUrl is ${APP_URL}/invitations/ (plural), while ARCHITECTURE/TASKS name the frontend route /invite/[token] (singular). Frontend now supports both: canonical page at src/app/invite/[token]/page.tsx and a server redirect at src/app/invitations/[token]/page.tsx -> /invite/[token] (token URI-encoded). This keeps backend-generated links working without duplicating UI logic.
- **Referrer policy:** 
ext.config.mjs sets Referrer-Policy: no-referrer for /invite/:path* and /invitations/:path* (Phase 8 requirement). Verify in deployed/staging response headers.
- **Live Render verification (safe, unauthenticated; 2026-12-06, https://changeradar-backend.onrender.com, NEXT_PUBLIC_API_MOCKING=false mode intended):**
  - GET /api/v1/health -> 200 with { success:true, data:{status:"ok"}, correlationId }.
  - GET /api/v1/invitations/some-test-token (no auth) -> 401 UNAUTHENTICATED envelope (confirms route exists / auth-required preview).
  - GET /api/v1/workspaces/00000000-0000-0000-0000-000000000000/dashboard (no auth) -> 401 UNAUTHENTICATED envelope (confirms route exists).
  - Authenticated invitation create/accept and dashboard/processing live smokes still require valid test credentials and should be recorded during staging/manual QA.
- **Implementation choices:** invitations/workspaces endpoints injected via existing workspacesApi (aseApi RTK Query); dashboard/processing injected via new eatures/dashboard/api.ts; dashboard widgets use separate queries (summary/documents/comparisons/processing) with independent loading/error/empty states; processing widget polls via shared usePolling (mapped active/idle status) to satisfy DRY polling rule; all new UI uses existing semantic tokens/components (no ad-hoc raw color literals).


## A8. Phase 9 notes (Quality, Accessibility, Performance)

- **Baseline (2026-12-06, local):** `npm run lint` PASS, `npm run typecheck` PASS, `npm test` PASS (24 files / 102 tests), `npm run build` PASS. CI updated to run lint + typecheck + test + build.
- **E2E/axe harness:** Added `playwright.config.ts`, `e2e/helpers/mockApi.ts`, `e2e/journeys.spec.ts` (journeys 1-7), and `e2e/accessibility.spec.ts` (axe serious/critical scan on main routes). Default harness is deterministic (Playwright browser route interception of `/api/v1/**`) so CI does not depend on flaky external services. Config is compose-ready/real-backend-capable via env (`BACKEND_URL`, `PLAYWRIGHT_BASE_URL`, disabling mock routes when pointing at a real backend). CI e2e job runs on PRs to `main` and installs Chromium.
- **Journey mapping:** J1 register/create doc/compare existing ready versions/review; J2 demo -> comparison -> run AI -> insights; J3 owner invite -> accept -> workspace; J4 VIEWER has no edit/upload/review controls; J5 logged-out /w redirect -> login -> returns to page; J6 simulated `TOKEN_EXPIRED` on `/auth/me` then refresh succeeds (transparent, no login redirect); J7 seeded 5000-change comparison + `?change=4200` deep-link jump + review update.
- **Accessibility fixes/checks:** added global skip-to-content link and `main` landmarks/ids in layouts; added `prefers-reduced-motion: reduce` global rule; existing focus-visible/radix primitives retained; comparison viewer retains keyboard shortcuts and aria labels/live status. Axe automated scan excludes `color-contrast` in headless mode (manual token contrast review performed against approved light/dark semantic tokens).
- **Performance/bundle:** production build reviewed (no new heavy deps; largest app route remains comparison viewer). Existing 5k-change virtualization/paging path unchanged. `next/font` used for Inter.
- **Privacy/logging:** removed error-object console logging in `src/features/comparisons/lib/useSparseChanges.ts` (no document content/token logging). No new document-content logging added.
- **Dependency security:** `npm audit --omit=dev` (2026-12-06) reported 4 vulnerabilities (3 high, 1 critical) in transitive chains (`sharp` via Next image toolchain; `zod` fix requires breaking major upgrade). No force-upgrade applied; requires planned dependency upgrade.

## A9. Phase 10 notes (Landing Page and Beta Release — local implementation)

- **W0 (release inventory):** Created `docs/VERIFICATION_LOG.md` as the Phase 10 checklist/evidence log. Confirmed env contract in `.env.example` + rewrite in `next.config.mjs`. Confirmed demo code path is env-gated/reusable (`DemoButton`, `NEXT_PUBLIC_DEMO_ENABLED`, `POST /auth/demo` -> redirect to comparison). Confirmed no client error-monitoring SDK/config in code (`package.json`/`src`); monitoring remains an explicit decision.
- **W1/W2 (landing):** Replaced scaffold landing page (`src/app/(marketing)/page.tsx`) with MVP marketing content (problem, highlights, proof, CTAs, AI-assistive disclaimer). Updated `src/layouts/MarketingLayout.tsx` with branded header/footer nav (GitHub env-gated). Reused existing `DemoButton` (no demo logic duplication) and semantic token/shared UI patterns. Added sanitized visual proof asset `public/marketing/comparison-viewer.svg` (illustrative, no real customer data).
- **W3 (metadata):** Upgraded `src/app/layout.tsx` metadata (`metadataBase` from `NEXT_PUBLIC_APP_URL` fallback, title template, description, OG/Twitter, robots, icon). Added `src/app/icon.svg` and static `public/og-image.svg`. Replaced an initial `src/app/opengraph-image.tsx` experiment with static OG asset after a local Next build prerender error in `next/og`.
- **W6 (docs):** Added `README.md` (product summary, stack, architecture, setup/env/scripts, quality commands, demo media guidance, known limitations linked to `docs/TASKS.md` Part 2). Known limitations documented.
- **W4/W5 (operator/live):** Staging/production env, rewrite/CSRF/cookie refresh, proxy IP (`TRUST_PROXY_HOPS`), two-network demo check, storage CORS/CSP upload check, responsive device sanity, and deployment/smoke remain pending operator execution. Track in `docs/VERIFICATION_LOG.md`; do not mark TASKS items complete until verified.
- **Local quality gates (2026-12-07):** `npm run lint` PASS; `npm run typecheck` PASS; `npm run test` PASS (24 files, 102 tests); `npm run build` PASS.
- **Live Render safe verification (2026-12-06, https://changeradar-backend.onrender.com, no secrets/tokens logged):** `GET /api/v1/health` 200 success; `GET /api/v1/health/ready` 200 success (db/redis/storage up); `GET /api/v1/auth/csrf` 200 success with CSRF cookie set; unauthenticated `GET /api/v1/auth/me` 401 `UNAUTHENTICATED` envelope; invalid `POST /api/v1/auth/login` (with CSRF) 401 `INVALID_CREDENTIALS`; `POST /api/v1/auth/login` without CSRF 403 `CSRF_INVALID`. No contract mismatch observed.
