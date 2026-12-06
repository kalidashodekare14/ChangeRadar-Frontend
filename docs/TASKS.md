# ChangeRadar Frontend â€” TASKS.md

**Application:** Frontend Web Application
**Version:** 2.1 â€” Full Roadmap with MVP Scope (development-ready)
**Architecture:** `frontend/ARCHITECTURE.md` (Â§ numbers below refer to it)
**API contract:** `backend/ARCHITECTURE.md` Â§30
**Last updated:** 2026-11-27
**Status:** Ready for development (v2.1 readiness review applied)

---

## 0. Changes in v2.1 (readiness review)

Tasks were added or sharpened to match `ARCHITECTURE.md` v2.1 and the backend v2.1 contract: route-protection file name (Phase 0), CSRF bootstrap (Phase 2), demo button, `next` handling and 404 fallback (Phase 3), API-provided permissions (Phase 4), storage CORS and `?block=` (Phase 5), sparse paged changes and selection by index (Phase 6), AI coverage and review counts (Phase 7), separate dashboard queries and invitation preview states (Phase 8), E2E journeys 1â€“7 (Phase 9), cookie lifetime and client-IP checks (Phase 10).

---

## 1. How to Use This File

- **Part 1 â€” MVP Roadmap** is the work being done now (Phases 0â€“10, grouped into milestones M0â€“M3).
- **Part 2 â€” Future Scope** keeps every remaining task from the v1 roadmap, marked `[-] Deferred`. These **will not be done now** and stay here so the product can be completed later.
- Work one phase at a time. Review the phase before moving on.
- Build against MSW mocks that follow the API contract until the backend endpoint exists.
- A task is `[x]` only after it is implemented **and** verified (tests pass; checked in light and dark mode and at mobile width).

### Core rules (from v1)

- Follow the approved frontend architecture; backend API contracts are authoritative.
- RTK Query for server state; React Hook Form + Zod for forms; shared design system.
- English-only MVP.
- No backend business rules in the frontend.
- No tokens in browser storage; no document content in logs or analytics.
- Every feature includes tests.

### Status convention

`[ ]` not started Â· `[x]` completed and verified Â· `[!]` blocked (write the reason) Â· `[-]` not applicable or **Deferred** (with reason)

---

## 2. Overview

| Milestone | Phases | Depends on backend | Status |
|---|---|---|---|
| **M0 â€” Skeleton** | 0â€“2 | Backend M0 (deployment target) | Not started |
| **M1 â€” Core** | 3â€“6 | Backend Phases 3â€“7 | Not started |
| **M2 â€” Intelligence** | 7 | Backend Phases 8â€“9 | Not started |
| **M3 â€” Portfolio release** | 8â€“10 | Backend Phases 10â€“12 | Not started |
| **Post-MVP** | F1â€“F7 | Backend F-phases | Deferred |

Estimated MVP effort: 7â€“9 weeks part-time (runs in parallel with the backend using mocks, which assumes two people). One person building both applications should plan about 16â€“20 weeks in total.

---

# PART 1 â€” MVP ROADMAP

## M0 â€” Skeleton

### Phase 0 â€” Repository Inspection and Project Setup

- [x] Inspect the existing frontend repository (if any).
- [x] Review frontend `ARCHITECTURE.md` and backend API contract (Â§30).
- [x] Confirm and pin Next.js (App Router) and TypeScript versions.
- [x] Decide the route-protection file from the pinned version (`middleware.ts` up to Next.js 15, `proxy.ts` from Next.js 16) and record it in the setup docs (ARCHITECTURE Â§5).
- [x] TypeScript strict configuration.
- [x] Environment variable conventions and `.env.example` (Â§14), including `NEXT_PUBLIC_DEMO_ENABLED`.
- [x] ESLint (incl. ban on `dangerouslySetInnerHTML`) configured (Prettier not yet configured).
- [x] `.gitignore`.
- [ ] Branch and commit conventions (not yet documented).
- [x] `/api/:path*` rewrite to `BACKEND_URL`.
- [x] GitHub Actions CI: lint â†’ typecheck â†’ build.
- [ ] Deploy the empty app to staging.
- [ ] Document local development setup (README/setup notes not yet written).

**Acceptance criteria:** project runs locally and on staging; TypeScript, lint and formatting work; no secrets committed.

### Phase 1 â€” Frontend Foundation and Design System

**Goal:** Foundation before business features. (Â§4, Â§10)

- [x] Feature + layer folder structure (Â§4) created under `src/` (`app`, `features`, `ui`, `shared`, `layouts`, `lib`, `hooks`, `store`, `types`, `styles`, `test`); dependency-boundary lint rules not yet automated (conventions to be enforced in review/CI follow-up).
- [x] Root layout, global CSS (`src/styles/globals.css`), Tailwind configuration (token mapping + content paths).
- [x] Design tokens implemented from `docs/SETUP_DECISIONS.md` A2 (Light/Dark CSS vars + Tailwind theme: surfaces/actions, `diff-*`, `status-*`, `severity-*`); A2 marked finalized in setup decisions.
- [x] shadcn/ui setup and primitives initialized (`components.json`, `src/ui/*`: Button, Input, Dialog, AlertDialog, DropdownMenu, Select, Tabs, Badge, Card, Skeleton, Table, Tooltip, Sheet); **Toast via `sonner`** wired globally (`Toaster` in `Providers`). (Form/Label omitted for now due to RHF v7.93 typegen mismatch; can be added later.)
- [x] Light, Dark and System theme support via `next-themes` (`Providers` + `suppressHydrationWarning`).
- [x] Typography and spacing conventions; fonts via `next/font` (Inter, `font-sans`).
- [x] Shared components: `EmptyState`, `ErrorState`, `LoadingSkeleton`, `ConfirmDialog`, `StatusBadge`, `SeverityBadge`, `CategoryBadge`, `PageHeader` (tokenized, non-color-only markers).
- [x] Layout components: `AuthLayout`, `MarketingLayout`, `AppShell` skeleton.
- [x] Shared types/utilities baseline (`src/lib/utils.ts`, `@/*` path alias) and import conventions established by structure.
- [x] Error and loading UI conventions (`src/app/error.tsx`, `src/app/not-found.tsx`).
- [x] Responsive layout conventions (baseline breakpoints in shells/components).
- [x] Redux store with `uiSlice` (`store/`, typed hooks, `Providers` wired).
- [x] Document frontend coding standards (concise notes in `docs/SETUP_DECISIONS.md` Â§A5).

**Acceptance criteria:** clear folder boundaries; reusable shared components; theme switching works; no circular dependencies; lint and typecheck pass.

### Phase 2 â€” API Integration Foundation

**Goal:** One consistent communication layer. (Â§7)

- [x] Central RTK Query `baseApi` with environment-based configuration (`/api/v1`, `credentials: 'include'`, envelope unwrap).
- [x] Cookie credentials and CSRF handling (Â§7.1): header on **every** non-GET request incl. login, register, refresh and demo; `GET /auth/csrf` bootstrap when the cookie is missing (one shared promise); one retry on `CSRF_INVALID`; never sent to the storage origin.
- [x] Endpoint injection conventions (`baseApi.injectEndpoints` from `src/features/*/api.ts` or `src/lib/api/endpoints/*`; example `src/lib/api/endpoints/auth.ts`).
- [x] Common response, pagination and error types (`src/lib/api/types.ts`).
- [x] Centralized error handling and `errorCode â†’ message` map (`src/lib/api/errors.ts`).
- [x] Validation error mapping to forms (`getValidationFieldErrors` / `ApiError.fieldErrors`).
- [x] Unauthorized / forbidden handling (normalized `ApiError`; `UNAUTHENTICATED` redirects via auth-failure bridge; `TOKEN_EXPIRED` refresh path).
- [x] Expired-session handling: single refresh + retry (Â§7.2) with shared mutex; reset API state + redirect on refresh failure.
- [x] Request cancellation where appropriate (RTK Query hook auto-abort on unmount; external storage requests bypass API base/CSRF; manual abort reserved for non-RTK upload flows).
- [x] Cache tags and invalidation conventions (Â§7.4) (`src/lib/api/tags.ts`).
- [x] `usePolling` hook (Â§7.5) (`src/hooks/usePolling.ts`: 2s, backoff to 5s after 30s, paused when tab hidden, stops on terminal status, announces).
- [x] MSW setup (tests + optional dev mocking) (`src/test/msw/*`, Vitest setup; `NEXT_PUBLIC_API_MOCKING` remains the mode flag).
- [x] Document API integration patterns (`docs/SETUP_DECISIONS.md` Â§A6, this phase notes).
- [x] Tests: error mapping, CSRF header, CSRF bootstrap when the cookie is missing, one retry on `CSRF_INVALID`, refresh-and-retry, redirect on failed refresh (Vitest + RTL + MSW).

**Acceptance criteria:** all requests use the central API layer; credentials handled securely; consistent errors; server state not duplicated in Redux.

---

## M1 â€” Core

### Phase 3 â€” Authentication and Account Management

- [x] Registration page.
- [x] Login page.
- [x] "Try demo" button, shown only when `NEXT_PUBLIC_DEMO_ENABLED=true`; built against the MSW mock until backend Phase 11; redirects to `/w/{workspaceId}/comparisons/{comparisonId}`.
- [x] Logout.
- [x] Session restoration (`/auth/me`).
- [x] Authenticated route protection (route-protection file: preliminary check on `cr_access`; layout check through `/auth/me`).
- [x] Guest-only route handling.
- [x] Safe `next` redirect (relative paths only), honoured by `/login` and `/register`; a last-used workspace that answers 404 falls back to `/workspaces`.
- [x] Account profile page and profile editing.
- [x] Password change.
- [x] Active sessions list, revoke one, sign out other devices.
- [x] Authentication loading and failure states.
- [x] Tests: validation, `INVALID_CREDENTIALS`, `EMAIL_TAKEN`, redirects; first login with no CSRF cookie succeeds (token bootstrap); `/register` keeps `next`.
- [-] Google OAuth entry point â€” **Deferred** (Future F1).
- [-] Email verification flow â€” **Deferred** (Future F1).
- [-] Forgot-password page and reset flow â€” **Deferred** (Future F1).

**Acceptance criteria:** auth works with backend; HttpOnly cookies used per contract; route-protection file (middleware/proxy) not treated as authorization; protected pages inaccessible when logged out.

### Phase 4 â€” Workspaces, Settings and Members

- [x] Workspace selection page.
- [x] Workspace creation flow.
- [x] Workspace switcher.
- [x] `useWorkspaceRole()` (reads `myRole` and `permissions` from `GET /workspaces/:ws`) and `<Can permission>` including the `document:delete:own` + `ownerId` rule (ARCHITECTURE Â§8).
- [x] Workspace-not-found state.
- [x] Workspace settings (name, AI privacy toggle with explanation).
- [x] Member list with role display.
- [x] Role update for authorized users.
- [x] Member removal confirmation; leave workspace; `LAST_OWNER` message.
- [x] Tests: controls per role (OWNER, ADMIN, MEMBER, VIEWER); a MEMBER sees "delete" only on documents they created.
- [-] Invitation interfaces â€” moved to Phase 8 (MVP).
- [-] Workspace deletion and ownership transfer â€” **Deferred** (Future F6).

**Acceptance criteria:** workspace context maintained in URL; users see only authorized workspaces; role-specific actions shown correctly; backend remains authoritative.

### Phase 5 â€” App Shell, Documents and Upload

- [ ] Authenticated application layout (sidebar, header, account menu).
- [ ] Responsive navigation (mobile sheet).
- [ ] Document listing: title filter, status filter, sorting, pagination.
- [ ] Create document; rename and metadata editing.
- [ ] Archive / unarchive; delete confirmation.
- [ ] Document detail page with version list and comparisons.
- [ ] Upload interface (drag-and-drop, picker) for PDF, DOCX, TXT, Markdown.
- [ ] Client-side file validation.
- [ ] Presigned upload with progress and cancel. Verify against local MinIO CORS (backend Phase 0); no cookies or CSRF header to the storage origin.
- [ ] Completion call and backend verification/processing status (polling).
- [ ] Upload failure, `DUPLICATE_VERSION` and retry states.
- [ ] Version detail and structured preview (virtualized, page markers). `?block=<blockId>` scrolls to and highlights a block.
- [ ] Download original.
- [ ] Tests: invalid file rejected; progress; failed version not selectable.
- [-] Folder and subfolder navigation â€” **Deferred** (Future F2).
- [-] Tags and categories â€” **Deferred** (Future F2).
- [-] Full-text document search â€” **Deferred** (Future F5).
- [-] Retention and deletion states â€” **Deferred** (Future F6).
- [-] PDF.js preview and rich DOCX/Markdown preview â€” **Deferred** (Future F3).

**Acceptance criteria:** only supported types accepted; upload follows backend workflow; versions navigable; failed uploads never shown as processed.

### Phase 6 â€” Comparison Experience â­

- [ ] Comparison creation flow (document, versions, options).
- [ ] Comparison list.
- [ ] Processing status display (polling).
- [ ] Comparison result page layout (Â§9.7).
- [ ] Data layer (Â§7.7): `getChanges` (page size 50), `getChange` with `indexInFilter`, page-cache helpers, MSW handlers and a 5,000-change fixture.
- [ ] Diff stream with side-by-side rows (Â§9.7).
- [ ] Unified view of the same diff stream.
- [ ] Display ADDED, REMOVED, MODIFIED, STRUCTURAL changes (generic badge for unknown categories).
- [ ] Inline diff rendering with markers.
- [ ] Change navigation panel with filters (URL params).
- [ ] Evidence and source location display. Includes the "Show in document" link to the version preview (`?block=`).
- [ ] Selection sync: clicking or `j` / `k` scrolls the diff stream and the change list to the change; `?change=` deep link resolves through `indexInFilter` (Â§7.7).
- [ ] Keyboard navigation and shortcuts help.
- [ ] Responsive (tabbed) mobile layout.
- [ ] Sparse paged virtualization (Â§7.7): `count = meta.total`, skeleton rows, neighbouring-page prefetch, one page cache shared by list and stream.
- [ ] Tests: filters update URL; keyboard navigation; 5,000-change mock responsive; `?change=` to an unloaded page jumps and loads it; a filtered-out change clears the selection; no duplicate page requests while scrolling.
- [-] Display SEMANTIC and FORMATTING changes â€” **Deferred** (Future F3).
- [-] Unchanged-context blocks in the diff â€” **Deferred** (Future F3; needs backend `context=N`).

**Acceptance criteria:** results come from backend only; evidence stays connected to changes; large comparisons usable.

**ðŸ M1 complete:** staging smoke test (register â†’ upload two versions â†’ view comparison).

---

## M2 â€” Intelligence

### Phase 7 â€” AI Intelligence and Review Workflow

- [ ] AI summary panel.
- [ ] Change explanations and potential business impact.
- [ ] Severity levels (Critical, High, Medium, Low).
- [ ] Confidence and uncertainty indicators.
- [ ] AI coverage: "Analyzed N of M changes" in the summary card and "Not analyzed by AI" in the detail panel for changes without an insight (Â§9.8).
- [ ] Verified evidence visually distinct from potential impact.
- [ ] AI disabled, unavailable, processing, failed and limit-reached states.
- [ ] AI-only rerun and analysis history.
- [ ] Review status controls (Reviewed, Needs Attention, Ignored) + shortcuts.
- [ ] Review notes.
- [ ] Reviewer and time display; review progress ("N of M reviewed" plus a needs-attention chip) from `summary.byReview`.
- [ ] Optimistic updates with rollback.
- [ ] Review actions respect permissions.
- [ ] Tests: each AI state; comparison usable when AI fails; a change without an insight shows "Not analyzed"; optimistic update and rollback also update `summary.byReview` and the progress display; an active review filter refetches after an update.
- [-] Review history display â€” **Deferred** (Future F3).

**Acceptance criteria:** AI shown as analysis, not guaranteed fact; deterministic comparison visible when AI is unavailable; reviews persisted through API.

**ðŸ M2 complete:** staging smoke test includes AI and review.

---

## M3 â€” Portfolio Release

### Phase 8 â€” Invitations and Dashboard

- [ ] Invitation form (email + role) with one-time copyable link.
- [ ] Pending invitation list with status and expiry; revoke.
- [ ] `/invite/:token` preview and acceptance (login redirect with `next`).
- [ ] Expired, revoked, exhausted and wrong-email states driven by the preview's `status` and `emailMatches` (preview always answers 200); `ALREADY_MEMBER` handled; `Referrer-Policy: no-referrer` on `/invite/*`.
- [ ] Dashboard summary section (`GET â€¦/dashboard` counts).
- [ ] Recent documents widget (documents list query, newest update first, 5 items).
- [ ] Recent comparisons widget (comparisons list query, newest first, 5 items).
- [ ] Processing status widget (`â€¦/processing?status=active`, polled while it has items).
- [ ] Widget-level loading, empty and error states; onboarding card.
- [ ] Dashboard refresh behaviour (tag invalidation + polling for active items).
- [-] Usage summary widget â€” **Deferred** (Future F5).
- [-] Activity timeline â€” **Deferred** (Future F4).

**Acceptance criteria:** a second user can join through a link; dashboard works on all breakpoints with independent widget states.

### Phase 9 â€” Quality, Accessibility and Performance

- [ ] Vitest + RTL configured (done incrementally) â€” confirm coverage of features.
- [ ] Playwright with backend Docker Compose in CI.
- [ ] E2E journeys 1â€“7 (Â§13); journey 6 runs the backend with `ACCESS_TOKEN_TTL_MINUTES=1`; journey 7 uses a seeded comparison with thousands of changes.
- [ ] Keyboard navigation pass.
- [ ] Screen reader semantics check (comparison viewer, forms).
- [ ] Color contrast check.
- [ ] Reduced-motion support.
- [ ] Axe checks; fix serious issues (target WCAG 2.2 AA).
- [ ] Bundle size budget; image and font optimization.
- [ ] Core Web Vitals review.
- [ ] Error boundaries review.
- [ ] Privacy-safe logging review (no document content in console).
- [ ] Dependency security check.
- [ ] Lint, typecheck and production build.
- [ ] Fix all release-blocking issues.

**Acceptance criteria:** critical journeys pass automated tests; no unresolved critical accessibility or security issue; production build succeeds.

### Phase 10 â€” Landing Page and Beta Release

- [ ] Landing page (Â§9.10) with screenshot/GIF and "Try demo".
- [ ] Metadata, favicon, Open Graph image.
- [ ] Verify production environment variables.
- [ ] Verify backend production integration.
- [ ] Verify cookie, refresh and CSRF behaviour in production: still signed in after the 15-minute access token expires; CSRF bootstrap works on the first visit.
- [ ] Verify the backend sees the visitor's IP behind the rewrite (backend `TRUST_PROXY_HOPS`) and that "Try demo" works from two different networks.
- [ ] Verify upload storage integration (CSP + bucket CORS).
- [ ] Verify error monitoring and privacy settings.
- [ ] Verify responsive behaviour on supported devices.
- [ ] Staging validation, then production deployment.
- [ ] Document known limitations (link to Part 2).
- [ ] README: screenshots, live link, stack, architecture summary.
- [ ] 60â€“90 second demo video/GIF.

**Acceptance criteria:** a visitor goes from landing page to a reviewed comparison in under 2 minutes; release documented.

**ðŸ M3 complete â€” Portfolio MVP released.**

---

## Definition of Done (every MVP task)

1. Follows `ARCHITECTURE.md`, `docs/PLAN.md`, and the backend API contract (`docs/api-contract.md`).
2. Loading, error, empty and success states handled.
3. Tests written and passing (MSW-based unit/component; relevant E2E where specified).
4. TypeScript and lint pass.
5. Accessible and responsive.
6. No secrets or document content exposed.
7. Documentation updated when necessary (including `docs/SETUP_DECISIONS.md` / `docs/VERIFICATION_LOG.md` when applicable).
8. **DRY (mandatory):** No duplicated fetch/retry/error/polling logic outside approved shared layers (`baseApi`/`lib/api`, shared `usePolling`). No copy-pasted feature UI flows (forms/tables/filters/badges/modals/empty-error shells/test fixtures) where a shared abstraction in `ui/`, `shared/`, `hooks/`, `lib/`, or `store/` exists; extract first or record a follow-up task.
9. **Tokens & theme:** New UI uses semantic design tokens (incl. `diff-*`, `status-*`, severity) from the approved token set recorded in `docs/SETUP_DECISIONS.md` (or `docs/ARCHITECTURE.md`); no ad-hoc raw color literals for semantic states.
10. **Live backend awareness:** When integration is touched, validate against the live Render backend (`https://changeradar-backend.onrender.com`) in the appropriate mode (`NEXT_PUBLIC_API_MOCKING`) and reconcile any contract mismatch with `docs/api-contract.md` before proceeding.
11. Marked `[x]` only after verification.

---

# PART 2 â€” FUTURE SCOPE (â¸ DEFERRED â€” NOT DONE NOW)

> Remaining tasks from the v1 frontend roadmap. They are **not part of the MVP** and **will not be done now**. Each starts only after the matching backend feature and API contract exist (frontend ARCHITECTURE Â§16).

### F1 â€” Extended Authentication
- [-] Google OAuth entry point. â€” Deferred
- [-] Email verification flow. â€” Deferred
- [-] Forgot-password page. â€” Deferred
- [-] Password reset flow. â€” Deferred

### F2 â€” Document Organization
- [-] Folder and subfolder navigation. â€” Deferred
- [-] Tags and category interfaces. â€” Deferred

### F3 â€” Advanced Preview and Comparison
- [-] PDF.js integration for PDF preview. â€” Deferred
- [-] DOCX preview using sanitized structured HTML. â€” Deferred
- [-] Sanitized Markdown preview. â€” Deferred
- [-] Display SEMANTIC changes. â€” Deferred
- [-] Display FORMATTING changes. â€” Deferred
- [-] Unchanged-context blocks in the diff view (needs backend `context=N`). â€” Deferred
- [-] Review history display. â€” Deferred

### F4 â€” Reports, Notifications and Activity
- [-] Report overview, generation interface, in-app preview. â€” Deferred
- [-] PDF report download and report history. â€” Deferred
- [-] Notification list, unread count, mark-as-read, filtering, pagination. â€” Deferred
- [-] SSE notification updates with reconnection and polling fallback. â€” Deferred
- [-] Activity timeline (distinct from security audit logs). â€” Deferred

### F5 â€” Search, Usage and Billing
- [-] Global search across documents, versions, reports and changes. â€” Deferred
- [-] Search filters and pagination. â€” Deferred
- [-] Usage and quota display; quota errors. â€” Deferred
- [-] Usage summary dashboard widget. â€” Deferred
- [-] Subscription overview and billing management entry points. â€” Deferred

### F6 â€” Privacy and Data Lifecycle
- [-] Privacy settings and retention settings. â€” Deferred
- [-] Data export interface. â€” Deferred
- [-] Document retention and deletion states. â€” Deferred
- [-] Workspace deletion and ownership transfer UI. â€” Deferred

### F7 â€” Platform
- [-] Support and feedback entry points. â€” Deferred
- [-] Privacy-safe analytics. â€” Deferred
- [-] Visual regression testing. â€” Deferred

---

**Current phase:** Phase 5 â€” next (Phase 4 workspaces/settings/members complete)
**Overall status:** In development (M1 in progress: Phases 0-4 complete)

