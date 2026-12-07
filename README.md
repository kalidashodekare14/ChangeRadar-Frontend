# ChangeRadar Frontend

ChangeRadar is an AI-powered document change intelligence web app. It helps teams upload document versions, compare deterministic differences, inspect evidence, and review AI-assisted impact insights before approval.

## Live / Demo

- **Live app:** _Add production URL here_
- **Demo:** Use the **Try demo** button on the landing page when `NEXT_PUBLIC_DEMO_ENABLED=true` and the backend demo endpoint is available.
- **Demo media (60–90s):** _Add demo video/GIF link here_  
  Suggested capture flow: landing -> Try demo -> comparison viewer -> navigate/filter changes -> view AI insight -> mark a change reviewed.

## MVP Scope

Implemented MVP flow:
- Auth: register, login, logout, session restore/refresh handling, account/profile/password/sessions.
- Workspaces: create/select/switch, settings, members/roles, invitations.
- Documents: list/create/edit/archive/delete, version upload (presigned), processing status, structured preview.
- Comparisons: create/list/view, side-by-side/unified diff, filters, evidence, keyboard navigation, deep links, sparse-paged large result handling.
- AI + review: AI summary/insights, rerun/history, review status/notes, optimistic updates.
- Dashboard: summary/recent docs/recent comparisons/processing widgets.
- Quality: Vitest/RTL/MSW coverage, Playwright+axe E2E journeys.

Deferred features are tracked in [`docs/TASKS.md`](./docs/TASKS.md) (Part 2 — Future Scope).

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 18, TypeScript (strict)
- **Styling/UI:** Tailwind CSS, shadcn/ui, Radix UI primitives, Lucide icons, `next-themes`
- **State/data:** Redux Toolkit + RTK Query
- **Forms/validation:** React Hook Form + Zod
- **Performance:** `@tanstack/react-virtual` for large comparison/preview rendering
- **Testing:** Vitest, React Testing Library, MSW, Playwright, `@axe-core/playwright`

## Architecture Summary

The frontend follows a hybrid feature + layer structure:

```text
src/
  app/        # App Router routes (thin)
  features/   # Domain features (auth, workspaces, documents, comparisons [incl. AI/review UI], dashboard)
  ui/         # shadcn/ui primitives
  shared/     # Shared UI patterns (empty/error/loading/badges/dialogs)
  layouts/    # Marketing/Auth/App shells
  lib/        # API client, env, utilities, route helpers
  hooks/      # Shared hooks (polling, etc.)
  store/      # Redux store + UI slice
  types/      # Shared types
  styles/     # Global styles/tokens
  test/       # MSW handlers/fixtures/test setup
```

Key integration rules:
- Backend API contract is authoritative (`docs/api-contract.md`).
- All API calls go through the central RTK Query `baseApi` (`/api/v1`, credentials included).
- CSRF bootstrap/header and refresh-on-401 retry are handled in the shared API layer (not duplicated in features).
- Polling uses the shared `usePolling` hook.
- UI uses semantic design tokens (including diff/status/severity tokens); no ad-hoc semantic color literals.
- Same-origin frontend requests use Next rewrite `/api/:path* -> ${BACKEND_URL}/api/:path*` (`next.config.mjs`).
- `/invitations/:token` is a compatibility alias that redirects to canonical `/invite/:token`.

## Local Setup

### Prerequisites

- Node.js 20+ (recommended)
- npm
- A running ChangeRadar backend, or MSW mocking for local UI development

### Install

```bash
npm install
```

### Configure environment

Copy `.env.example` to `.env.local` and set values:

```bash
# Windows PowerShell
Copy-Item .env.example .env.local
```

Environment variables:

| Variable | Purpose |
|---|---|
| `BACKEND_URL` | Server-side backend origin for Next rewrite (`/api/* -> BACKEND_URL/api/*`) |
| `NEXT_PUBLIC_APP_URL` | Public app URL (used for metadata base/canonical) |
| `NEXT_PUBLIC_STORAGE_ORIGIN` | Storage origin used for upload/download integration context |
| `NEXT_PUBLIC_GITHUB_URL` | Optional GitHub link shown on landing page |
| `NEXT_PUBLIC_API_MOCKING` | `true` to enable MSW in supported dev/test flows; `false` for live backend |
| `NEXT_PUBLIC_DEMO_ENABLED` | `true` to show "Try demo" button (requires backend demo support) |

### Run

```bash
npm run dev
```

App: http://localhost:3000

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript typecheck (`tsc --noEmit`) |
| `npm run test` | Vitest run |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:e2e` | Playwright E2E tests |
| `npm run test:e2e:ui` | Playwright UI mode |

## Quality Checks

Before release, run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

E2E (when environment is configured):

```bash
npm run test:e2e
```

## Known Limitations

- MVP scope only. Deferred features (OAuth, email verification/reset, folders/tags, rich PDF/DOCX preview, semantic/formatting diff categories, reports, notifications/SSE, search, billing/usage, retention/export, etc.) are listed in [`docs/TASKS.md` — Part 2](./docs/TASKS.md#part-2--future-scope---deferred--not-done-now).
- AI insights are assistive and not guaranteed fact; deterministic comparison evidence is the source of truth.
- "Try demo" depends on backend demo endpoint availability and seeded data.
- Live backend on Render may have cold-start latency after idle periods.
- No client error-monitoring SDK is configured in this repo by default; add only with an explicit privacy-safe decision.
- Phase 10 staging/production deployment checks require operator access (env vars, backend/proxy/storage/CORS, real-network demo verification). See [`docs/VERIFICATION_LOG.md`](./docs/VERIFICATION_LOG.md).

## Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- [`docs/PLAN.md`](./docs/PLAN.md)
- [`docs/TASKS.md`](./docs/TASKS.md)
- [`docs/api-contract.md`](./docs/api-contract.md)
- [`docs/SETUP_DECISIONS.md`](./docs/SETUP_DECISIONS.md)
- [`docs/VERIFICATION_LOG.md`](./docs/VERIFICATION_LOG.md)
