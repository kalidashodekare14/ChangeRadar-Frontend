# ChangeRadar Frontend — Development Plan (MVP)

**Version:** 1.0 (incorporates ARCHITECTURE.md v2.1, TASKS.md v2.1, api-contract.md)
**Last updated:** 2026-12-07
**Status:** Planning (not building yet)

This plan is the execution plan for the frontend. It complements:
- `docs/ARCHITECTURE.md` (authoritative design + decisions)
- `docs/TASKS.md` (milestone/task checklist)
- `docs/api-contract.md` (backend contract, source of truth for data)

> Rule: If backend behavior/contracts change, update `docs/api-contract.md` first, then reconcile frontend types/MSW/tests before feature work continues.

---

## 0) Summary: what the current docs cover vs what this plan adds

### Already covered (from existing docs)
- MVP scope, milestones M0–M3, and deferred Part D (TASKS/ARCHITECTURE).
- App router structure, feature+layer boundaries, route protection notes, state ownership.
- API layer design: RTK Query `baseApi`, CSRF bootstrap + header rules, refresh retry rules, tags, polling, sparse paged comparisons.
- Security, a11y targets, testing strategy, deployment notes.

### Gaps this plan explicitly closes (three requirements)
1. **Color System & Theme Tokens (Light & Dark + Diff/Status Semantics)**  
   - Concrete CSS variables + Tailwind token mapping defined in Phase 0/1 (no vague “theme later”).
   - Semantic tokens for diff states (added/removed/modified/structural) and async/AI statuses (queued/processing/completed/failed) plus surfaces/borders/text with contrast in both themes.
   - Token decisions recorded in `docs/SETUP_DECISIONS.md` (or `docs/ARCHITECTURE.md`) **before building UI components**.
2. **Strict Code Reuse & Anti-Duplication (DRY Enforcement)**  
   - No copy-pasted API calls, polling loops, error parsing, forms, tables, filters, badges, modals, or test fixtures across features.
   - Shared building blocks live in `ui/`, `shared/`, `hooks/`, `lib/`, `store/`.
   - Mandatory DoD check added to every phase: “No duplicated fetch/retry/error/polling logic or copy-pasted feature components where a shared abstraction belongs.”
3. **Live Backend Verification & Integration (`https://changeradar-backend.onrender.com`)**  
   - Treat the Render backend as **available** (not assumed absent).
   - Early verification (Phase 0–2) of health, envelope, error codes, CORS, cookie/CSRF over HTTPS, and Render cold starts.
   - `NEXT_PUBLIC_API_MOCKING` configurable to run against MSW **or** live Render (`BACKEND_URL=https://changeradar-backend.onrender.com`); reconcile any contract differences with `docs/api-contract.md` before wiring feature flows.

---

## 1) Phase A — Setup Decisions (must be completed before heavy UI work)

Create/update: `docs/SETUP_DECISIONS.md` (recommended) containing all decisions below.

### A1. Tooling & routing decisions (from TASKS Ph0)
- Pin versions: Next.js (App Router), React, TypeScript (strict), Tailwind, shadcn/ui, Redux Toolkit + RTK Query, React Hook Form + Zod, `next-themes`, `@tanstack/react-virtual`, Vitest/RTL/MSW, Playwright, axe.
- Route protection file chosen by pinned Next version:
  - Next.js ≤ 15 → `middleware.ts`
  - Next.js ≥ 16 → `proxy.ts`
  Record the choice and rationale.

### A2. Color System & Theme Tokens (REQUIRED)
Define and record **before building UI components**:

**A2.1 Theme modes**
- Support Light, Dark, System via `next-themes`.
- Token source of truth: CSS variables (e.g. in `globals.css`) mapped into Tailwind theme.

**A2.2 Required semantic token groups (minimum)**
Record concrete names/values (hex/HSL) in `docs/SETUP_DECISIONS.md`:
- **Surfaces & text**: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `muted`, `muted-foreground`, `border`, `input`, `ring`.
- **Actions**: `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `destructive`, `destructive-foreground`, `accent`, `accent-foreground`.
- **Diff/Comparison semantics** (must be distinct in Light and Dark, not color-only meaning in UI):
  - `diff-added` (+ foreground/border/background subtle)
  - `diff-removed`
  - `diff-modified` (changed)
  - `diff-structural`
- **Async/Processing/AI status semantics**:
  - `status-queued`
  - `status-processing`
  - `status-completed`
  - `status-failed`
  (Optional but recommended: `status-cancelled`, `status-neutral`.)
- **Severity semantics** (if not already standardized): `severity-low|medium|high|critical` with accessible contrast.

**A2.3 Accessibility/contrast requirements**
- Verify contrast for text on surfaces and for badge/label states in both Light and Dark.
- Diff meaning must never rely on color alone (use labels/icons/markers as per ARCHITECTURE).

**A2.4 Deliverable**
- A table in `docs/SETUP_DECISIONS.md` (or an “Approved Tokens” section in `docs/ARCHITECTURE.md`) listing:
  - token name → CSS var → Tailwind class usage → Light value → Dark value → notes (contrast/usage).

### A3. Live Backend Integration (Render) decisions
Record in `docs/SETUP_DECISIONS.md`:
- Live base URL (for direct verification): `https://changeradar-backend.onrender.com`
- Frontend integration strategy:
  - **Preferred dev/prod via app**: use same-origin `/api/v1` with Next rewrite to `BACKEND_URL`.
  - `BACKEND_URL` must be set per environment:
    - local dev against Render: `BACKEND_URL=https://changeradar-backend.onrender.com`
    - local dev against local backend: `BACKEND_URL=http://localhost:4000` (or your local port)
- Mocking mode:
  - `NEXT_PUBLIC_API_MOCKING=true|false` (document exact behavior: tests always mock; dev optional).
- Known operational note: **Render free-tier cold starts/sleep** can add latency/timeouts during first requests; testing should allow retries and avoid flakiness assumptions.

### A4. Environment variables (record exact list)
Minimum (from ARCHITECTURE/TASKS) plus confirmation:
- `BACKEND_URL`
- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_STORAGE_ORIGIN`
- `NEXT_PUBLIC_GITHUB_URL`
- `NEXT_PUBLIC_API_MOCKING`
- `NEXT_PUBLIC_DEMO_ENABLED`

Add a short note in `docs/SETUP_DECISIONS.md` about any additional vars discovered in Ph0.

---

## 2) Phase 0 — Repository/Project Setup (TASKS Ph0) + Live Backend Verification

### 2.1 Standard Ph0 tasks (must)
- Inspect repo, confirm Next/TS strict, lint/prettier (+ ban `dangerouslySetInnerHTML`), `.gitignore`, branch/commit conventions.
- Create `.env.example` with vars from A4.
- Configure `/api/:path*` rewrite to `BACKEND_URL`.
- CI: lint → typecheck → build.
- Deploy empty app to staging (or document staging strategy).

### 2.2 Add: Live backend verification checklist (Render)
Perform and record results in `docs/SETUP_DECISIONS.md` (or a `docs/VERIFICATION_LOG.md` if preferred):

**V0.1 Health & readiness (no auth)**
- `GET https://changeradar-backend.onrender.com/api/v1/health`
- `GET https://changeradar-backend.onrender.com/api/v1/health/ready`
  - Confirm HTTP status and JSON shape matches `api-contract.md`.
  - Note cold-start timing (first call after idle).

**V0.2 Envelope verification**
- Confirm success envelope: `{ success: true, data, correlationId, ...meta? }` where applicable.
- Confirm error envelope: `{ success: false, statusCode, errorCode, message, details?, correlationId, timestamp, path }`.

**V0.3 CORS (browser context)**
- From the planned frontend origin(s) (local dev origin + staging origin), verify:
  - Preflight/requests behave correctly for:
    - `GET /api/v1/auth/csrf` (credentials)
    - a protected `GET /api/v1/auth/me` without cookies (expect `401 UNAUTHENTICATED` envelope)
  - Record allowed origin behavior and whether CORS is configured at backend or must be handled via same-origin rewrite (contract notes “no app.enableCors in code”; validate in practice).

**V0.4 Cookies & CSRF over HTTPS (critical)**
- Verify cookie attributes in responses from Render (HTTPS):
  - `cr_csrf` is set (HttpOnly false per contract), `Secure` expected in production/HTTPS, `SameSite=Lax`, `Path=/`.
  - `cr_access`/`cr_refresh` attributes per contract (`HttpOnly`, `Secure` on HTTPS, `SameSite=Lax`, correct paths).
- Verify CSRF flow:
  - `GET /api/v1/auth/csrf` sets/returns token.
  - A mutating request without `X-CSRF-Token` returns `403 CSRF_INVALID` with correct envelope.
  - With correct header+cookie, request proceeds past CSRF (may still 401 if unauthenticated—acceptable for this check).
- Record any deviations vs `docs/api-contract.md` and open a reconciliation task before feature wiring.

**V0.5 Auth smoke (safe, minimal)**
- Attempt `POST /api/v1/auth/login` with invalid credentials → confirm `401 INVALID_CREDENTIALS`.
- Do **not** create persistent test accounts against production unless explicitly approved; prefer a dedicated test strategy later.

**Exit criteria for V0***
- A written verification note exists (in SETUP_DECISIONS or VERIFICATION_LOG) with: dates, endpoints checked, observed status codes/envelopes, cookie attributes summary, CORS outcome, and any blockers.

---

## 3) Phase 1 — Foundation & Design System (TASKS Ph1) + Token Implementation

### 3.1 Standard Ph1 tasks (must)
- Folder structure + dependency-boundary lint rules.
- Root layout, Tailwind config, shared primitives/layouts, store `uiSlice`, conventions, error/not-found pages.

### 3.2 Add: Implement tokens from A2 (no UI component work that ignores tokens)
- Implement CSS variables for Light/Dark in global styles.
- Map tokens into Tailwind theme (e.g. via CSS variables) so components use semantic classes (e.g. `bg-diff-added`, or project naming convention recorded in SETUP_DECISIONS).
- Create/standardize status + diff + severity badge utilities that:
  - use semantic tokens,
  - include non-color affordances (text/icon) per ARCHITECTURE.

### 3.3 DRY rules established in Ph1
- All shared UI primitives go in `ui/` (shadcn-generated) and composed/shared patterns in `shared/`.
- No feature may copy-paste: badges, empty/error/loading shells, confirm dialogs, page headers—compose from `shared/` + tokens.

---

## 4) Phase 2 — API Integration Foundation (TASKS Ph2) + Mock vs Live Modes

### 4.1 Standard Ph2 tasks (must)
- `baseApi` with `/api/v1`, credentials, CSRF bootstrap + header on every non-GET (incl. auth/demo/refresh), refresh concurrency, error mapping, tags, `usePolling`, MSW setup, tests.

### 4.2 Add: Dual-mode operation (MSW vs Live Render)
- Support:
  - `NEXT_PUBLIC_API_MOCKING=true`: MSW handlers active (tests always; dev optional).
  - `NEXT_PUBLIC_API_MOCKING=false`: requests go through Next rewrite to `BACKEND_URL`.
- Document the dev workflow:
  - “Mock mode” for offline UI work.
  - “Live mode” with `BACKEND_URL=https://changeradar-backend.onrender.com` for integration verification (expect cold starts).
- Add a small developer note (README or SETUP_DECISIONS): how to switch modes and what to do when live responses differ from `api-contract.md` (stop wiring feature flow; reconcile contract/docs first).

### 4.3 Add: Live integration sanity tests (manual + optional automated)
- Manual checklist against Render (with `API_MOCKING=false`, correct rewrite/env):
  - `GET /auth/csrf` works, cookie set.
  - Login invalid creds returns mapped `INVALID_CREDENTIALS`.
  - `GET /auth/me` without session returns `UNAUTHENTICATED` (and app redirects as designed).
  - CSRF missing on POST returns `403 CSRF_INVALID`, then bootstrap+retry succeeds per client rules (where applicable).
- Record outcomes in VERIFICATION_LOG/SETUP_DECISIONS.

---

## 5) Phases 3–10 — Apply the three requirements in every phase

### 5.1 Color tokens usage (ongoing)
- Every new screen/component must use semantic tokens (no ad-hoc hex in feature code except token definitions).
- Diff viewer must use `diff-*` tokens + markers/icons.
- Status chips/progress indicators must use `status-*` (and severity tokens where applicable).
- PR/review checklist item: “No new raw color literals for semantic states.”

### 5.2 DRY enforcement (mandatory DoD addition for **every phase**)
Add to Definition of Done (and enforce in reviews):
- **No duplicated fetch/retry/error/polling logic** outside approved shared layers:
  - API calls/endpoints via RTK Query (`features/*/api.ts` injecting into `baseApi`) — no ad-hoc `fetch` wrappers in components except the single base layer.
  - Refresh-on-401 + CSRF bootstrap logic only in `baseApi`/`lib/api` layer.
  - Polling only via shared `usePolling` (or explicitly approved extension) — no feature-specific polling loops.
- **No copy-pasted UI flows** where a shared abstraction exists:
  - Forms: use RHF+Zod patterns and shared form field components.
  - Tables/lists with filters/pagination: prefer shared list/table utilities/components when introduced; if a new shared need appears, extract before duplicating a second time.
  - Badges/modals/confirm dialogs/empty/error states: use `shared/` + tokenized variants.
  - Test fixtures/MSW handlers: shared in `test/` and feature modules compose them; no duplicated mock JSON blobs across test files.
- If duplication is temporarily unavoidable, it must be recorded as a follow-up task to extract (and not silently accepted).

### 5.3 Live backend usage during feature work (ongoing)
- For each milestone integration pass, run a “live smoke” against Render (or the target `BACKEND_URL`) for the flows touched:
  - Auth/session/CSRF/refresh behavior,
  - Workspace/document/upload/comparison/AI/review endpoints as applicable.
- If Render cold start causes timeouts in manual testing, document and adjust test waits/timeouts intentionally (do not “fix” by hiding real errors).
- Any mismatch vs `api-contract.md`:
  1) capture request/response (sanitized, no secrets/tokens in logs),
  2) update `docs/api-contract.md` if backend is correct and intended,
  3) update types/MSW/tests,
  4) then continue implementation.

---

## 6) Milestone reminders (short)
- **M0 (Ph0–2)**: scaffolding + tokens recorded + live backend verified (health/envelope/CORS/cookies/CSRF) + dual-mode mocking working.
- **M1 (Ph3–6)**: core flows against mocks first, then live smoke; comparisons performance with 5k fixture remains mandatory.
- **M2 (Ph7)**: AI states + review counts/coverage; live smoke for AI endpoints and limits.
- **M3 (Ph8–10)**: invitations/dashboard + E2E (incl. TTL=1 and 5k), prod verification (rewrite, cookies/CSRF, `TRUST_PROXY_HOPS`, storage CORS/CSP), release docs.

---

## 7) Immediate next actions (concrete)
1. Create `docs/SETUP_DECISIONS.md` with A1–A4 filled (including the token table skeleton and Render verification placeholders).
2. Run Phase 0 live verification (V0.1–V0.5) against `https://changeradar-backend.onrender.com` and record results.
3. Scaffold Next app per ARCHITECTURE paths, implement Ph0/Ph1 including token CSS vars + Tailwind mapping, enforce `dangerouslySetInnerHTML` ban.
4. Implement Ph2 baseApi (CSRF+refresh+errors+tags+polling) with MSW; validate the same flow in live mode against Render.
5. Before starting each new feature phase, restate the DRY DoD check in the PR/implementation notes (short checklist).