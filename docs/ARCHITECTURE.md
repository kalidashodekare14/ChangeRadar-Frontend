# ChangeRadar Frontend — ARCHITECTURE.md

**Product:** ChangeRadar — AI-Powered Document Change Intelligence Platform
**Application:** Frontend Web Application
**Version:** 2.1 — Full Architecture with MVP Scope (development-ready)
**Last updated:** 2026-11-27
**Status:** Ready for development (v2.1 readiness review applied)
**Companion files:** `docs/TASKS.md`, `docs/PLAN.md`, `backend/ARCHITECTURE.md` (system overview, database, API contract). The live backend base for integration verification is `https://changeradar-backend.onrender.com` (see `docs/PLAN.md`).

> Every frontend decision from v1 is kept. Parts A–C describe the design and what is built in the **MVP**. Features that are designed but **not built now** are marked **⏸ Deferred** and specified in **Part D — Future Scope**.
>
> The backend API contract (`backend/ARCHITECTURE.md` §30) is authoritative for all server data.

---

## Changes in v2.1 (readiness review)

No v2.0 decision was reversed. v2.1 aligns the frontend with the backend v2.1 contract and closes gaps found before development started:

| § | Change |
|---|---|
| 5 | Route-protection file name follows the pinned Next.js version (`middleware.ts` / `proxy.ts`); `/register` keeps `next`; `?block=` on version preview |
| 7.1 / 7.2 | CSRF bootstrap via `GET /auth/csrf`, header on every non-GET request; `UNAUTHENTICATED` vs `TOKEN_EXPIRED` explained |
| 7.4 / 7.7 | New §7.7 sparse paged list for changes (max page 100 vs 5,000 changes), selection by index, optimistic review across cached pages |
| 8 | Permissions come from the API (`myRole`, `permissions`); `Referrer-Policy` for invitation links |
| 9.2 – 9.9 | Invitation preview states; dashboard widgets use separate queries; diff stream design (changed blocks only, "Show in document"); AI coverage state; review progress from `summary.byReview` |
| 13 / 14 | E2E journeys 6–7; `NEXT_PUBLIC_DEMO_ENABLED`; proxy-hop note |
| 15 / 17 | Decisions F-13 … F-18; deferred item 17.22 |

---

## Table of Contents

**Part A — Overview**
1. Purpose and Principles
2. MVP Scope and Milestones
3. Technology Stack

**Part B — Design**
4. Architecture Pattern and Folder Structure
5. Routes and Pages
6. State Management
7. API Integration
8. Authentication and Security
9. Feature Design
10. Design System and UI
11. Accessibility
12. Performance
13. Testing Strategy
14. Deployment

**Part C — Decision Log**
15. Decisions

**Part D — Future Scope (⏸ Deferred)**
16. Rules for Adding Deferred Features
17. Deferred Features

---

# PART A — OVERVIEW

# 1. Purpose and Principles

The frontend presents documents, comparisons, AI analysis and review workflows to workspace members.

Principles (v1):

1. **Backend API contracts are authoritative.** The UI never calculates or invents comparison results, severity or permissions.
2. **RTK Query owns server state.** API data is not duplicated in Redux slices.
3. **React Hook Form + Zod** for forms; Zod validation is UX, the backend validates authoritatively.
4. **Shared design system** (Tailwind + shadcn/ui).
5. **English-only** MVP.
6. **No business rules** that belong to the backend.
7. **No sensitive tokens in browser storage**; authentication uses HttpOnly cookies.
8. **No document content** in logs or analytics.
9. **Every async view** handles loading, error, empty and success states.
10. **(MVP rule)** Features are deferred by leaving pages/features out, never by changing the structure below.

# 2. MVP Scope and Milestones

| Area | MVP (built now) | ⏸ Deferred (Part D) |
|---|---|---|
| Auth | Register, login, logout, session restore, refresh handling, account profile, password change, active sessions | Google OAuth, email verification, forgot/reset password |
| Workspaces | Selection, creation, switching, settings, member list, role change, removal, invitation create/list/revoke, invitation acceptance | Workspace deletion, ownership transfer |
| Dashboard | Summary, recent documents, recent comparisons, processing status | Usage widget, activity timeline |
| Documents | List, detail, upload (presigned), versions, metadata edit, archive, delete, title filter, sort, pagination | Folders, tags, full-text search, retention states |
| Preview | Structured text preview of extracted content (all four formats) | PDF.js original-page preview, rich DOCX/Markdown rendering |
| Comparison | Create, status, side-by-side and unified views of a diff stream (changed blocks), ADDED / REMOVED / MODIFIED / STRUCTURAL, change navigation, filters, evidence and locations, selection sync, sparse paged virtualization | SEMANTIC and FORMATTING display, unchanged-context blocks |
| AI + Review | AI summary, explanations, impact, severity, confidence/uncertainty, AI-only rerun, history, review controls and notes | Review history timeline |
| Status | Polling | SSE, notification center |
| Reports / Billing / Search | — | Reports, usage & subscription pages, global search |
| Portfolio | Landing page, "Try demo" | — |

**Milestones** (aligned with backend):

| Milestone | Frontend phases | Result |
|---|---|---|
| M0 — Skeleton | 0–2 | Deployed shell, API layer with mocks |
| M1 — Core | 3–6 | Auth, workspaces, documents, upload, comparison viewer |
| M2 — Intelligence | 7 | AI panel and review |
| M3 — Portfolio release | 8–10 | Invitations, dashboard, quality, landing page, release |

# 3. Technology Stack

| Category | Technology |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Global client state | Redux Toolkit |
| API / server state | RTK Query |
| Forms | React Hook Form |
| Validation | Zod |
| Document preview | Structured renderers (MVP) + PDF.js ⏸ |
| Real-time | Polling (MVP); SSE client ⏸ |
| Theme | `next-themes` (Light / Dark / System) |
| Virtualization | `@tanstack/react-virtual` |
| Testing | Vitest, React Testing Library, Playwright, MSW, `@axe-core/playwright` |

Versions are confirmed and pinned in Phase 0.

---

# PART B — DESIGN

# 4. Architecture Pattern and Folder Structure

**Decision (v1): Hybrid Feature + Layer-Based Architecture.** Organized primarily by business feature; shared infrastructure in separate layers.

```text
src/
├── app/                        # Routes only (thin pages)
├── features/
│   ├── auth/
│   ├── workspaces/             # workspaces, members, invitations, settings
│   ├── dashboard/
│   ├── documents/              # documents, versions, upload, preview
│   ├── comparisons/            # creation, viewer, change list, filters, AI panel/analysis, review controls
│   ├── reports/                # ⏸ created when Reports are built
│   └── billing/                # ⏸ created when Billing is built
│       (each feature)
│       ├── api.ts              # RTK Query endpoints (injectEndpoints)
│       ├── components/
│       ├── hooks/
│       ├── schemas.ts          # Zod
│       ├── types.ts
│       └── index.ts            # public exports
├── ui/                         # shadcn/ui generated primitives
├── shared/                     # EmptyState, ErrorState, ConfirmDialog, badges, PageHeader
├── layouts/                    # AppShell, Sidebar, Header, AuthLayout, MarketingLayout
├── lib/                        # api base, error mapping, utils, constants
├── hooks/                      # cross-feature hooks (useDebounce, useMediaQuery, usePolling)
├── store/                      # store, typed hooks, uiSlice
├── types/                      # shared API types and enums
├── styles/
└── test/                       # MSW handlers, fixtures, render helpers
```

> Implementation note (reconciled): AI analysis and review UI/state are colocated in `features/comparisons/` for MVP because they are tightly coupled to the comparison viewer. They can be split into separate feature folders later if they become cross-screen concerns.

**Dependency rules** (enforced by lint):

- `app` → `features`, `layouts`, `shared`, `ui`, `lib`.
- `features/x` → `ui`, `shared`, `lib`, `hooks`, `store`, `types`; other features **only via `index.ts`**.
- `ui`, `shared`, `lib`, `hooks`, `types` never import from `features`.
- No circular feature dependencies.

# 5. Routes and Pages

```text
app/
├── (marketing)/page.tsx                          /                     Landing, "Try demo"
├── (auth)/login/page.tsx                         /login
├── (auth)/register/page.tsx                      /register
├── invite/[token]/page.tsx                       /invite/:token        Invitation preview + accept (canonical)
├── invitations/[token]/page.tsx                  /invitations/:token   Compatibility alias -> /invite/:token
├── (app)/
│   ├── layout.tsx                                Session restore, authenticated shell
│   ├── workspaces/page.tsx                       /workspaces           Select / create
│   ├── account/page.tsx                          /account              Profile, password, sessions
│   └── w/[workspaceId]/
│       ├── layout.tsx                            Sidebar, header, workspace switcher
│       ├── page.tsx                              Dashboard
│       ├── documents/page.tsx                    Document list
│       ├── documents/[documentId]/page.tsx       Detail: versions, upload, comparisons
│       ├── documents/[documentId]/versions/[versionId]/page.tsx   Version preview (`?block=` scrolls to a block)
│       ├── comparisons/page.tsx                  Comparison list
│       ├── comparisons/new/page.tsx              Create comparison
│       ├── comparisons/[comparisonId]/page.tsx   Viewer + AI + review
│       └── settings/
│           ├── page.tsx                          General + AI privacy
│           ├── members/page.tsx                  Members
│           └── invitations/page.tsx              Invitations
├── not-found.tsx
└── error.tsx
```

⏸ Deferred routes: `/forgot-password`, `/reset-password`, `/verify-email`, `/w/[id]/reports`, `/w/[id]/search`, `/w/[id]/notifications`, `/w/[id]/settings/billing`, `/w/[id]/settings/usage`, `/w/[id]/settings/privacy` (export/retention), `/w/[id]/activity`.

Routing rules:

- **Workspace ID in the URL.** Shareable links; no global "current workspace" state that can drift.
- The route-protection file (`middleware.ts` up to Next.js 15, `proxy.ts` from Next.js 16 — confirmed in Phase 0 when versions are pinned) performs **preliminary** protection: no `cr_access` cookie → redirect to `/login?next=…`. The cookie outlives the 15-minute JWT (backend §9.1), so an expired JWT still passes and is refreshed by the first API call. It is not the authorization layer.
- A 404 for a workspace shows "Workspace not found".
- After login: `next` parameter (relative paths only) → last-used workspace → `/workspaces`. If the last-used workspace answers 404, go to `/workspaces`. `/register` honours `next` too (invited new users). The last-used workspace ID is stored in `uiSlice` and persisted to `localStorage` (client-side) and cleared when the workspace is not found.

# 6. State Management

**Decision (v1): Redux Toolkit + RTK Query + React hooks.**

| State | Owner |
|---|---|
| Server data | RTK Query |
| Current workspace | URL parameter |
| Filters, view mode, selected change (comparison page) | URL search params |
| UI preferences (sidebar, last workspace) | Redux `uiSlice` persisted to `localStorage` |
| Local component state | React hooks |
| Form state | React Hook Form + Zod |
| Theme | `next-themes` |

# 7. API Integration

## 7.1 Central API base

- One `baseApi` (`createApi`) with feature endpoints added via `injectEndpoints`.
- `baseUrl: '/api/v1'` (same-origin; Next.js rewrite to `BACKEND_URL`), `credentials: 'include'`.
- **Every** non-GET request sends `X-CSRF-Token` from the `cr_csrf` cookie — including login, register, refresh and demo (backend §9.1). If the cookie is missing, `baseQuery` first calls `GET /auth/csrf` (one shared promise) and then sends the request. `403 CSRF_INVALID` triggers one `GET /auth/csrf` and one retry. The header and cookies are never sent to the storage origin.
- Unwraps `{ success, data, meta }`; errors mapped to a typed `ApiError { statusCode, errorCode, message, details, correlationId }`.

## 7.2 Expired session handling

```text
Request → 401 TOKEN_EXPIRED
  → single shared POST /auth/refresh (mutex, concurrent requests wait)
  → success: retry original request once
  → failure (INVALID_REFRESH_TOKEN / SESSION_REVOKED): reset API state → /login?next=…
```

`UNAUTHENTICATED` (no session) redirects to login directly. Because `cr_access` outlives the JWT, a signed-in user normally gets `TOKEN_EXPIRED` (not `UNAUTHENTICATED`) after 15 minutes; `UNAUTHENTICATED` therefore means "no session at all".

## 7.3 Error display

| Error | UI |
|---|---|
| `VALIDATION_ERROR` | Field errors via `setError` |
| Action errors (4xx) | Toast from `errorCode → message` map (`lib/api/errors.ts`) |
| 404 on a page | Resource not-found state |
| 403 | Permission state (`CSRF_INVALID`: token refresh + one retry, §7.1) |
| 429 | Toast; `AI_LIMIT_REACHED` inline in AI panel |
| 5xx / network | Error state with retry |

## 7.4 Cache tags

| Tag | Invalidated by |
|---|---|
| `Me`, `Session` | profile update, password change, session revoke, logout |
| `Workspace` | create, update |
| `Member` | role change, removal, invitation acceptance |
| `Invitation` | create, revoke |
| `Document` | create, update, archive, delete, version completed |
| `Version` | upload completion, processing finished |
| `Comparison` | create, processing finished; a review update patches `summary.byReview` optimistically |
| `Change` | review update (optimistic patch of every cached changes page of the run; refetch when a review filter is active, §7.7) |
| `AiAnalysis` | create, processing finished |
| `Dashboard`, `Processing` | any create/finish above (the recent-documents and recent-comparisons widgets are `Document` / `Comparison` list queries and refresh through those tags) |

## 7.5 Processing status (polling)

| Resource | Endpoint | Stop at |
|---|---|---|
| Version extraction | `…/versions/:vId` | COMPLETED / FAILED |
| Comparison | `…/comparisons/:id` | COMPLETED / FAILED |
| AI analysis | `…/ai-analyses/:id` | COMPLETED / FAILED |

`usePolling`: 2 s interval, backing off to 5 s after 30 s; paused when the tab is hidden; on completion invalidates related tags and announces via `aria-live`. When SSE is added (⏸), the same hook switches source without changing components.

## 7.6 Mocks

MSW handlers implement the backend contract exactly, so features can be built before endpoints exist. Mocks are used in tests and optionally in development (`NEXT_PUBLIC_API_MOCKING=true`).

## 7.7 Comparison changes: sparse paged list

The changes endpoint is paged (max 100) but a run can hold 5,000 changes, so the viewer never loads them all.

- `getChanges({ runId, filters, page })` uses a fixed `pageSize` of 50; the cache key is `runId + filters + page`.
- The virtual list has `count = meta.total` rows. A row whose page is not cached renders a skeleton and requests its page (`floor(index / 50) + 1`); neighbouring pages in the scroll direction are prefetched. The change list and the diff stream read the same cache, so scrolling one never duplicates requests.
- Order is always `sequenceNumber` ascending (backend §30.3), so index ↔ page is stable.
- **Selection** lives in `?change=<changeId>`. On load, if that change is not in a cached page, `GET …/changes/:changeId` (with the active filters) returns `indexInFilter`; the list scrolls to that index and loads its page. `null` (filtered out) clears the selection and shows a notice.
- `j` / `k` move the selected index by one; the target row is fetched if needed (skeleton in the detail panel meanwhile).
- **Review update:** optimistic patch of the change in every cached page of the run and of `summary.byReview`; roll back on error. When a `reviewStatus` filter is active, the run's changes pages are invalidated after the request settles (the item may leave the filtered set).
- **Review progress** = `total − byReview.UNREVIEWED` of `total` ("18 of 42 reviewed"); a separate chip shows `byReview.NEEDS_ATTENTION`.

# 8. Authentication and Security

- HttpOnly cookies set by the backend; the frontend never reads or stores tokens.
- `GET /auth/me` restores the session in the `(app)` layout; full-page skeleton while loading.
- The route-protection file (§5) is preliminary protection only; backend authorization is authoritative.
- Role-aware UI: `useWorkspaceRole()` returns `myRole` and `permissions` from `GET /workspaces/:ws`; `<Can permission="document:write">` hides actions the caller lacks (permission keys: backend §9.2). `<Can permission="document:delete" ownerId={doc.createdBy.id}>` also allows `document:delete:own` when the caller created the document. The frontend never re-implements the matrix; the backend enforces.
- **Safe rendering:** document content is rendered as text nodes only; `dangerouslySetInnerHTML` is forbidden by lint. (Rich HTML/Markdown preview ⏸ will require sanitization per v1.)
- Content-Security-Policy (self + storage origin for uploads).
- CSRF header on every mutation, including login, register and demo (§7.1).
- `Referrer-Policy: strict-origin-when-cross-origin` globally and `no-referrer` on `/invite/*` (the token is in the URL path).
- No analytics in the MVP; error tracking scrubs bodies and token-bearing URLs.
- Dependency vulnerability scanning in CI.

# 9. Feature Design

## 9.1 Authentication and account

Login, register, "Try demo", logout. Account page: name, password change, active sessions list with "revoke" and "sign out other devices". "Try demo" is shown only when `NEXT_PUBLIC_DEMO_ENABLED=true`; it calls `POST /auth/demo` and redirects to `/w/{workspaceId}/comparisons/{comparisonId}`.

## 9.2 Workspaces, members and invitations

- Workspace list with role badges, create dialog, header switcher.
- Settings (OWNER/ADMIN): name, AI toggle with an explanation of what is sent to the AI provider.
- Members: table, role select (never OWNER), remove, leave; `LAST_OWNER` handled.
- Invitations: create (email + role) → show link once with copy button; list with status/expiry; revoke.
- `/invite/:token`: requires login (redirect to `/login?next=/invite/…`; `/register` keeps `next`). The preview endpoint always answers 200: its `status` (`EXPIRED` / `REVOKED` / `EXHAUSTED`) and `emailMatches=false` select the matching message and disable Accept; workspace, role and expiry are shown when `PENDING`. `ALREADY_MEMBER` on accept links to the workspace.

## 9.3 Dashboard

Four independent widgets, each with its own query and its own loading/error/empty state: summary counts (`GET …/dashboard`), recent documents (`GET …/documents?status=ACTIVE&sort=updatedAt&order=desc&pageSize=5`), recent comparisons (`GET …/comparisons?pageSize=5`), processing status (`GET …/processing?status=active`, polled while it has items). Empty workspace shows an onboarding card. ⏸ Usage widget and activity timeline.

## 9.4 Documents and upload

Upload flow (backend contract):

```text
Select file → client validation (.pdf .docx .txt .md, ≤ 10 MB)
→ POST upload-url → PUT to storage (XMLHttpRequest for progress, cancellable)
→ POST versions { uploadToken } → version PENDING
→ poll until COMPLETED / FAILED
```

- Upload states: uploading (progress) → verifying → processing → ready / failed (with error message and retry).
- The direct `PUT` to the storage origin needs bucket CORS (local MinIO: backend compose init script; production: Phase 10). The upload client sends no cookies and no `X-CSRF-Token` to the storage origin.
- `DUPLICATE_VERSION` explained ("identical to the latest version").
- Failed uploads and failed extractions never appear as usable versions.
- Document list: title filter (debounced), status filter (active/archived), sort, pagination.
- Detail page: versions table, upload area, comparisons for this document, edit, archive, delete.

## 9.5 Version preview

Renders `…/content` blocks with structured renderers: headings, paragraphs, list items, table rows, page markers for PDFs. Virtualized for long documents. "Download original" uses a presigned URL. `?block=<blockId>` scrolls to and highlights a block (target of "Show in document" in the comparison detail panel). ⏸ PDF.js page rendering and rich DOCX/Markdown rendering.

## 9.6 Comparison creation

Choose document → source and target versions (only extracted, must differ) → options (ignore whitespace / case) → create → redirect to viewer with processing state.

## 9.7 Comparison viewer (core screen)

```text
┌──────────────────────────────────────────────────────────────────┐
│ Header: document · v2 → v5 · status · counts · review progress   │
├──────────────┬───────────────────────────────────┬───────────────┤
│ Change list  │ Diff view [Side by side|Unified]  │ Detail panel  │
│ filters      │ old            │ new              │ signals       │
│ (category,   │                │                  │ evidence      │
│  severity,   │                │                  │ review        │
│  review)     │                │                  │ AI insights   │
└──────────────┴───────────────────────────────────┴───────────────┘
```

- Displays only backend results; nothing is recalculated.
- Side-by-side and unified views of the **diff stream**: the centre pane is a virtualized list of change rows in document order (`sequenceNumber`). Side by side: old and new text are two columns of the same row, so the sides can never drift; unified: one column with `−` / `+` lines. Unchanged text is not shown in the MVP (⏸ 17.22); the detail panel offers "Show in document" (version preview with `?block=`) for context.
- Categories ADDED, REMOVED, MODIFIED, STRUCTURAL with labels and icons (⏸ SEMANTIC, FORMATTING — the component accepts all six enum values and shows a generic badge for unknown ones).
- MODIFIED renders `inlineDiff` with `<del>` / `<ins>` plus `−` / `+` markers (not color alone).
- Evidence: section path, page, excerpt for each side; source location linked to the change.
- Selecting a change (click in the change list, `j` / `k`) scrolls the diff stream and the change list to it and sets `?change=`. List and stream share one paged data source (§7.7).
- Keyboard: `j` / `k` navigate, `r` / `a` / `i` review, `?` help.
- Filters and view mode in URL params.
- Sparse paged virtualization for list and stream (§7.7), tested with a 5,000-change mock.
- Mobile: tabs (Changes / Diff / Details), unified view only.

## 9.8 AI panel

- States: AI disabled (link to settings for admins), not run, queued/processing, completed, failed (retry), limit reached.
- Coverage: the analysis covers the `analyzedChangeCount` highest-severity changes of `totalChangeCount`. The summary card says so ("Analyzed 50 of 312 changes"); a change without an insight shows "Not analyzed by AI" in the detail panel — never an error or an empty box.
- Summary card; per-change insights in the detail panel with type, contextual severity (CRITICAL / HIGH / MEDIUM / LOW), confidence and "Uncertain" label.
- Verified evidence (deterministic changes) is visually separate from potential impact (AI).
- Disclaimer: AI analysis is not guaranteed fact.
- Evidence references link to changes.
- AI-only rerun and history selector.
- Deterministic comparison remains fully usable whatever the AI state.

## 9.9 Review

Status buttons + shortcuts, optional note (≤ 2,000 chars), reviewer and time shown, optimistic update with rollback, hidden for VIEWER, progress "18 of 42 reviewed" plus a needs-attention chip, both from `summary.byReview` (§7.7), filter by review status. ⏸ Review history timeline.

## 9.10 Landing page

Problem statement, feature highlights, screenshot/GIF of the comparison viewer, "Try demo", "Sign up", GitHub link.

# 10. Design System and UI

- Tailwind + shadcn/ui; design tokens as CSS variables.
- Light, Dark and System themes.
- Semantic tokens: `added`, `removed`, `modified`, `structural` and severity `critical`, `high`, `medium`, `low` — contrast checked in both themes.
- Typography: UI sans font + mono font for diff text via `next/font`; consistent spacing scale.
- Responsive breakpoints: mobile < 768, tablet 768–1279, desktop ≥ 1280.
- Shared loading (skeleton), error, empty and confirmation conventions.

# 11. Accessibility

**Target: WCAG 2.2 AA** (engineering target, not a certification claim).

- Semantic HTML and landmarks.
- Full keyboard navigation with visible focus; focus management in dialogs (Radix).
- Labeled forms with described errors.
- Screen reader announcements for status changes (`aria-live`).
- Color contrast checked; diff meaning never by color alone.
- `prefers-reduced-motion` respected.
- Responsive layouts.

# 12. Performance

- Route-level code splitting; the comparison viewer is the only heavy page.
- Virtualized lists and previews.
- `next/font`, `next/image` for the landing screenshot.
- Budget: ≤ 250 KB gzipped first-load JS on authenticated pages; Lighthouse performance ≥ 90 on landing.
- Core Web Vitals reviewed before release.

# 13. Testing Strategy

| Layer | Tools | Focus |
|---|---|---|
| Unit | Vitest | Utilities, error mapping, permission helpers, inline diff renderer |
| Component / feature | Vitest + RTL + MSW | Forms, upload state machine, filters, review optimistic update, AI states, refresh-retry flow |
| E2E | Playwright (backend via Docker Compose) | Critical journeys |
| Accessibility | `@axe-core/playwright` | Main pages |

Critical journeys:

1. Register → create document → upload two versions → compare → review a change.
2. Try demo → open prepared comparison → run AI (fake provider) → see insights.
3. Owner invites a second user → second user accepts → sees the workspace with the correct role.
4. VIEWER sees no edit, upload or review controls.
5. Logged-out visit to `/w/...` → login → returned to the page.
6. Access token expires while the user works (backend started with `ACCESS_TOKEN_TTL_MINUTES=1`) → the next request is refreshed transparently, no redirect to login.
7. A seeded comparison with thousands of changes: scroll, jump with `?change=` to an unloaded page, review a change, progress and needs-attention count update.

# 14. Deployment

- Any Next.js-capable host (chosen with backend in M0).
- Rewrite `/api/:path*` → `${BACKEND_URL}/api/:path*` (same-origin cookies, no CORS). The backend setting `TRUST_PROXY_HOPS` must count this hop (backend §18).
- Environment variables: `BACKEND_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_STORAGE_ORIGIN`, `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_API_MOCKING`, `NEXT_PUBLIC_DEMO_ENABLED`.
- CI: lint → typecheck → unit/component tests → build; E2E on PRs to `main`.
- Environments: local, staging, production.

---

# PART C — DECISION LOG

# 15. Decisions

| ID | Decision | Origin |
|---|---|---|
| F-01 | Hybrid feature + layer architecture | v1 |
| F-02 | Redux Toolkit + RTK Query + React Hook Form + Zod | v1 |
| F-03 | shadcn/ui + Tailwind, Light/Dark/System | v1 |
| F-04 | HttpOnly cookie auth; the route-protection file (middleware / proxy) is preliminary only | v1 |
| F-05 | WCAG 2.2 AA target | v1 |
| F-06 | Workspace ID in URL | MVP (compatible) |
| F-07 | Polling as status mechanism; SSE later via the same hook | MVP (v1 fallback) |
| F-08 | Structured-text preview; PDF.js later | MVP (v1 structured renderers) |
| F-09 | No `dangerouslySetInnerHTML` in MVP | MVP |
| F-10 | Same-origin via rewrites | MVP (v1 preferred option) |
| F-11 | Filters and selected change in URL | MVP |
| F-12 | Refresh-and-retry once on `TOKEN_EXPIRED` | MVP |
| F-13 | CSRF header on every non-GET request; token bootstrapped by `GET /auth/csrf` | MVP |
| F-14 | Permissions come from the API (`myRole`, `permissions`); the UI never re-implements the matrix | MVP |
| F-15 | Sparse paged virtualization for changes; selection resolved by index via the single-change endpoint | MVP |
| F-16 | Diff stream shows changed blocks only; context through "Show in document" | MVP |
| F-17 | Dashboard widgets use separate queries (no single aggregate call) | MVP |
| F-18 | Route-protection file name follows the pinned Next.js version | MVP |

---

# PART D — FUTURE SCOPE (⏸ DEFERRED — NOT BUILT IN THE MVP)

> These features are part of the approved design but **will not be built now**. The MVP structure lets each be added as a new feature folder, route or component without restructuring.

# 16. Rules for Adding Deferred Features

1. Add the backend feature and API contract first (backend ARCHITECTURE §32).
2. Create a new folder under `features/` or extend the owning feature; keep dependency rules.
3. Add MSW handlers and tests together with the feature.
4. Update this file (move the item from Part D into Part B) before implementing.

# 17. Deferred Features

| # | Feature | Frontend design (v1) |
|---|---|---|
| 17.1 | Google OAuth | "Continue with Google" entry point on login/register |
| 17.2 | Email verification | `/verify-email` flow, banner for unverified accounts |
| 17.3 | Forgot / reset password | `/forgot-password`, `/reset-password` pages |
| 17.4 | Workspace deletion, ownership transfer | Danger zone in settings |
| 17.5 | Folders and subfolders | Folder tree / breadcrumb navigation on documents page |
| 17.6 | Tags and categories | Tag picker, tag filters |
| 17.7 | Retention and deletion states | Deletion pending states, retention settings |
| 17.8 | PDF.js preview | Original-page PDF rendering beside structured view |
| 17.9 | Rich DOCX / Markdown preview | Sanitized structured HTML and sanitized Markdown rendering |
| 17.10 | SEMANTIC and FORMATTING changes | Dedicated badges, filters and explanations |
| 17.11 | Review history | Timeline in detail panel |
| 17.12 | Reports | Report overview, generation, in-app preview, PDF download, history (`features/reports`) |
| 17.13 | Notifications | Notification list, unread count, mark-as-read, filtering, pagination |
| 17.14 | SSE | SSE client with reconnection and polling fallback inside `usePolling` |
| 17.15 | Activity timeline | Dashboard widget + page; distinct from security audit logs |
| 17.16 | Global search | Search documents, versions, reports and changes; filters and pagination |
| 17.17 | Privacy and data export | Privacy settings, data export interface, retention settings |
| 17.18 | Usage, quotas and billing | Usage widget, quota display, quota errors, subscription overview, billing entry points (`features/billing`) |
| 17.19 | Support and feedback | Entry points in account menu |
| 17.20 | Privacy-safe analytics | Opt-in, no document content |
| 17.21 | Visual regression testing | Snapshot testing where appropriate |
| 17.22 | Unchanged-context diff | Full-document diff with unchanged blocks between changes (needs backend `context=N`, backend §33.30) |
