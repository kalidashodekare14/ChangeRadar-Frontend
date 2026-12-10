# ChangeRadar

**AI-assisted Document Change Intelligence Platform**

ChangeRadar helps teams review versioned documents with confidence. It combines a deterministic diff engine, evidence-linked change inspection, and assistive AI impact analysis in one workspace. The diff establishes what changed; AI adds context; humans make the decision.

**Live application:** <https://changeradar1.vercel.app>

This repository contains the Next.js frontend. The REST API, diff engine, background worker, database, and AI provider integration live in the companion backend repository:

- Live frontend: <https://changeradar1.vercel.app>
- Frontend source: <https://github.com/kalidashodekare14/ChangeRadar-Frontend>
- Backend source: <https://github.com/kalidashodekare14/ChangeRadar-Backend>

> **Status:** The MVP is feature-complete. Authentication, workspaces, document versioning, comparisons, AI analysis, review workflows, dashboard, invitations, landing page, automated tests, and CI are implemented. Deferred scope and staging/production operator checks are tracked in [`docs/TASKS.md`](./docs/TASKS.md) and [`docs/VERIFICATION_LOG.md`](./docs/VERIFICATION_LOG.md).

---

## Table of Contents

- [Why ChangeRadar](#why-changeradar)
- [Core Features](#core-features)
- [Architecture and Tech Stack](#architecture-and-tech-stack)
- [Repository Structure](#repository-structure)
- [Application Routes](#application-routes)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Scripts, Testing, and Quality Gates](#scripts-testing-and-quality-gates)
- [Screenshots and Preview](#screenshots-and-preview)
- [Security and Privacy Notes](#security-and-privacy-notes)
- [Known Limitations and Deferred Scope](#known-limitations-and-deferred-scope)
- [Documentation](#documentation)

---

## Why ChangeRadar

Documents such as contracts, policies, SOPs, and technical specifications often change in small but high-impact ways. Reading two versions side by side is slow, difficult to audit, and easy to get wrong.

ChangeRadar is built around three principles:

1. **Deterministic first.** The comparison engine establishes what changed before AI is involved. Comparison results are not recalculated or invented by the frontend.
2. **Evidence over guesswork.** Every change remains connected to its source location, section path, page, and excerpt so reviewers can inspect the original context.
3. **AI is assistive, not authoritative.** AI summaries, explanations, and impact signals are clearly separated from deterministic evidence. Human review stays in control.

---

## Core Features

### Document versioning and ingestion

- Upload and version **PDF, DOCX, TXT, and Markdown** documents inside a workspace.
- Presigned direct-to-object-storage uploads with progress reporting and cancellation.
- Server-side file type, size, signature, checksum, and duplicate-version validation before a version becomes usable.
- Processing status polling for extraction jobs, with clear states for pending, processing, completed, and failed versions.
- Structured text preview with page markers and section paths.
- Document metadata editing, title filtering, status filtering, sorting, archiving, deletion, and download of the original file.

### Deterministic comparison

- Compare two extracted versions of the same document.
- **Side-by-side** and **unified** diff views of the same change stream, so the two views cannot drift.
- Change categories: `ADDED`, `REMOVED`, `MODIFIED`, and `STRUCTURAL`, with text/icon markers so meaning never relies on color alone.
- Inline diff rendering for modified text.
- Filter by category, severity, and review status, with filters, view mode, and selected change stored in URL parameters.
- Keyboard navigation (`j` / `k`) and review shortcuts (`r` / `a` / `i`), plus a shortcuts dialog.
- Sparse paged virtualization for large comparisons. A comparison can contain thousands of changes without loading them all at once; the test suite exercises a 5,000-change fixture.
- Deep links to a specific change via `?change=`, including changes that are not yet in a loaded page.
- Mobile-friendly tabbed viewer for changes, diff, and details.

### Evidence-linked change inspection

- Every change exposes evidence such as section path, page number, source location, and excerpt.
- The detail panel separates deterministic evidence from AI-generated interpretation.
- "Show in document" opens the relevant version preview and scrolls to the source block when a block reference is available.
- Long version previews are virtualized and rendered as safe text blocks; raw HTML injection is prohibited by lint rules.

### Assistive AI impact analysis

- Workspace-level AI enable/disable setting.
- AI analysis returns a summary plus per-change insights for explanations, business impact, risk, and recommendations.
- Insights include contextual severity, confidence score, and an explicit "uncertain" flag where applicable.
- AI coverage is explicit: the panel reports how many of the total changes were analyzed.
- AI-only reruns and analysis history selection.
- Clear states for disabled, not run, queued, processing, completed, failed, cancelled, and limit-reached analysis.
- The deterministic comparison remains fully usable when AI is disabled, unavailable, or fails.
- Provider integration is backend-side and provider-agnostic. The frontend displays the recorded `provider` and `model` metadata but holds no AI API keys and calls no AI provider directly.
- Local and test runs default to the backend's keyless `fake` provider. Real providers are selected entirely by backend environment configuration (`AI_PROVIDER`, `AI_MODEL`, `AI_API_KEY`, and optional `AI_BASE_URL`).

### Human review workflow

- Review statuses: `UNREVIEWED`, `REVIEWED`, `NEEDS_ATTENTION`, and `IGNORED`.
- Optional review notes with a 2,000-character limit.
- Reviewer and review timestamp are shown with each change.
- Optimistic review updates across cached pages, with rollback on failure.
- Review progress derived from the comparison summary (`total` minus `UNREVIEWED`) plus a dedicated needs-attention count.
- Review controls are permission-gated and hidden from read-only viewers.
- Review actions are available from the detail panel and keyboard shortcuts.

### Multi-user workspace collaboration

- Workspace-scoped collaboration with URL-based workspace context.
- Roles: `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER`.
- Role and permission values come from the API; the frontend does not re-implement the authorization matrix.
- Member management, role changes, member removal, and workspace leaving.
- Workspace invitations with role selection, expiry, status tracking, revocation, and an acceptance flow.
- Canonical invite route `/invite/:token` with a compatibility redirect from `/invitations/:token`.
- Account management: profile name, password change, active session list, session revocation, and sign-out-other-devices.
- Last-used workspace persistence and safe post-login redirects.

### Dashboard and operational visibility

- Workspace summary counts for documents, completed comparisons, and changes needing attention.
- Recent documents and recent comparisons widgets.
- Active processing widget that polls and refreshes related data when jobs finish.
- Independent loading, error, and empty states per widget.

### UX, accessibility, and performance

- Light, Dark, and System themes via `next-themes`.
- Semantic design tokens for diff, status, and severity states.
- Responsive layouts with a mobile comparison viewer.
- WCAG 2.2 AA engineering target: landmarks, visible focus, keyboard support, labeled forms, screen-reader announcements, and non-color diff markers.
- `prefers-reduced-motion` support and a global skip-to-content link.
- Route-level code splitting and virtualization for large lists and previews.

---

## Architecture and Tech Stack

ChangeRadar is split into two repositories and two backend runtime processes:

```text
Browser
  |
  |  same-origin requests to /api/v1
  v
Next.js 15 frontend (this repository)
  |
  |  Next.js rewrite: /api/:path* -> BACKEND_URL/api/:path*
  v
NestJS REST API (companion backend, /api/v1)
  |-- PostgreSQL 17 + Prisma 7 + row-level security
  |-- Redis 7.4 + BullMQ
  |     `-- Worker process: extraction, comparison, AI analysis, maintenance
  |-- S3-compatible object storage (presigned PUT/GET)
  `-- AI provider adapter (fake, Gemini, OpenAI, Groq, OpenRouter, OpenAI-compatible)

Browser --presigned PUT/GET--> object storage
```

The frontend never sends authentication cookies or CSRF headers to the storage origin. Uploads go directly to storage with a short-lived presigned URL, and the backend verifies the uploaded object before creating a version.

### Frontend stack

| Area | Technology |
|---|---|
| Framework | Next.js 15.1.11, App Router |
| Language | TypeScript 5.6, strict mode |
| UI runtime | React 18.3 |
| Styling | Tailwind CSS 3.4 |
| Components | shadcn/ui primitives, Radix UI, Lucide icons |
| Server state | Redux Toolkit 2 + RTK Query |
| Client state | Redux Toolkit UI slice with localStorage persistence for the last workspace |
| Forms and validation | React Hook Form 7 + Zod 3 |
| Theming | `next-themes` (Light / Dark / System) |
| Virtualization | `@tanstack/react-virtual` |
| Notifications | `sonner` |
| Unit and component tests | Vitest, React Testing Library, MSW |
| End-to-end tests | Playwright, `@axe-core/playwright` |
| CI | GitHub Actions |

### Backend and platform stack

| Area | Technology |
|---|---|
| API | NestJS 12 REST API under `/api/v1` |
| Runtime | Node.js 26.13.x for the backend |
| Database | PostgreSQL 17, Prisma 7, manual RLS and SQL policies |
| Queue and background work | Redis 7.4, BullMQ 6 |
| Worker | Separate `dist/worker.js` process using the same codebase and configuration |
| Queues | `document-extraction`, `comparison`, `ai-analysis`, `maintenance` |
| Object storage | S3-compatible storage; RustFS 1.0.7 for local development; AWS SDK v3 |
| AI integration | Provider-agnostic adapter configured by environment (`fake`, `gemini`, `openai`, `groq`, `openrouter`, `openai-compatible`) |
| Auth | HttpOnly cookie sessions, opaque refresh tokens, CSRF double-submit |
| Observability | Structured Pino logs and correlation IDs |

### Frontend integration model

- Feature data and mutation calls go through the central RTK Query `baseApi` at `/api/v1`; CSRF bootstrap uses the shared API utility.
- Requests use `credentials: "include"` so HttpOnly cookies work through the same-origin rewrite.
- Non-GET requests attach `X-CSRF-Token`; a missing token is bootstrapped once via `GET /auth/csrf`.
- A `403 CSRF_INVALID` response triggers one fresh CSRF bootstrap and one retry, never a loop.
- A `401 TOKEN_EXPIRED` response triggers a single shared refresh request; concurrent requests wait for the same refresh and retry once.
- API errors are normalized into a typed `ApiError` with `statusCode`, `errorCode`, `message`, `details`, and `correlationId`.
- Polling uses the shared `usePolling` hook: 2-second interval, backoff to 5 seconds after 30 seconds, paused while the tab is hidden, and stopped on terminal status.
- `middleware.ts` provides preliminary route protection only. Backend authorization remains authoritative.

The full API contract is documented in [`docs/api-contract.md`](./docs/api-contract.md). The frontend architecture and decision log are in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## Repository Structure

This repository contains the frontend application, tests, and product/architecture documentation.

```text
ChangeRadar-Frontend/
|-- .github/
|   `-- workflows/ci.yml          # Lint, typecheck, test, build, and E2E jobs
|-- docs/
|   |-- ARCHITECTURE.md           # Frontend architecture and decisions
|   |-- PLAN.md                   # Development plan
|   |-- SETUP_DECISIONS.md        # Tooling, tokens, API patterns, verification notes
|   |-- TASKS.md                  # MVP checklist and deferred scope
|   |-- VERIFICATION_LOG.md       # Phase 10 release verification log
|   `-- api-contract.md           # Backend integration contract
|-- e2e/
|   |-- journeys.spec.ts          # Critical user journeys
|   |-- accessibility.spec.ts     # axe scans for main routes
|   `-- helpers/mockApi.ts        # Deterministic Playwright API interception
|-- public/
|   |-- marketing/
|   |   `-- comparison-viewer.svg # Illustrative comparison preview
|   `-- og-image.svg
|-- src/
|   |-- app/
|   |   |-- (marketing)/          # Public landing page
|   |   |-- (auth)/               # Login and registration
|   |   |-- (app)/
|   |   |   |-- (topbar)/         # Account and workspace selection
|   |   |   `-- w/[workspaceId]/  # Dashboard, documents, comparisons, settings
|   |   |-- invite/[token]/       # Canonical invitation acceptance page
|   |   |-- invitations/[token]/  # Compatibility redirect to /invite/:token
|   |   |-- layout.tsx            # Root metadata, fonts, skip link, providers
|   |   |-- error.tsx
|   |   `-- not-found.tsx
|   |-- features/
|   |   |-- auth/                 # Login, register, account, sessions, demo
|   |   |-- workspaces/           # Workspaces, members, roles, invitations
|   |   |-- documents/            # Documents, versions, upload, preview
|   |   |-- comparisons/          # Viewer, diff, AI panel, review
|   |   |-- dashboard/            # Summary and activity widgets
|   |   `-- landing/              # Landing page content and preview components
|   |-- ui/                       # shadcn/ui primitives
|   |-- shared/                   # Shared states, badges, dialogs, form fields
|   |-- layouts/                  # Marketing, authentication, and app shells
|   |-- lib/                      # API base, CSRF, errors, auth route helpers
|   |-- hooks/                    # Shared hooks such as usePolling
|   |-- store/                    # Redux store, typed hooks, UI persistence
|   |-- styles/                   # Global CSS and semantic design tokens
|   `-- test/                     # MSW server, handlers, fixtures, setup
|-- middleware.ts                 # Preliminary cookie-based route protection
|-- next.config.mjs               # API rewrite and invitation referrer policy
|-- tailwind.config.ts
|-- vitest.config.ts
|-- playwright.config.ts
|-- package.json
`-- tsconfig.json
```

The companion backend repository follows a modular NestJS structure with `src/main.ts` (API), `src/worker.ts` (worker), `src/modules/*` (auth, workspaces, documents, versions, comparisons, AI, and related domains), `prisma/schema.prisma`, `prisma/migrations`, and `prisma/manual` for RLS and SQL policies.

---

## Application Routes

| Route | Purpose |
|---|---|
| `/` | Landing page, product overview, and demo entry point |
| `/login`, `/register` | Authentication |
| `/account` | Profile, password, and active sessions |
| `/workspaces` | Workspace selection and creation |
| `/w/[workspaceId]` | Workspace dashboard |
| `/w/[workspaceId]/documents` | Document list, filtering, sorting, creation |
| `/w/[workspaceId]/documents/[documentId]` | Document detail, versions, upload, comparisons |
| `/w/[workspaceId]/documents/[documentId]/versions/[versionId]` | Structured version preview and download |
| `/w/[workspaceId]/comparisons` | Comparison list |
| `/w/[workspaceId]/comparisons/new` | Create a comparison |
| `/w/[workspaceId]/comparisons/[comparisonId]` | Comparison viewer, AI panel, and review |
| `/w/[workspaceId]/settings` | Workspace settings and AI privacy toggle |
| `/w/[workspaceId]/settings/members` | Member and role management |
| `/w/[workspaceId]/settings/invitations` | Invitation management |
| `/invite/[token]` | Invitation preview and acceptance |
| `/invitations/[token]` | Compatibility alias that redirects to `/invite/[token]` |

---

## Local Development Setup

### 1. Prerequisites

For frontend-only development:

- **Node.js 20+** and npm. The CI workflow uses Node.js 22.
- Git.
- A reachable ChangeRadar backend, either the hosted backend or a local backend.

For full-stack local development, you also need:

- **Node.js 26.13.x and npm 11.20.x** for the backend repository, as required by its `package.json` and `.nvmrc`.
- **Docker Desktop with Compose v2/v5** to run PostgreSQL, Redis, and RustFS locally.

### 2. Clone the repositories

```bash
git clone https://github.com/kalidashodekare14/ChangeRadar-Frontend.git
cd ChangeRadar-Frontend
```

If you want to run the backend locally, clone it alongside the frontend:

```bash
cd ..
git clone https://github.com/kalidashodekare14/ChangeRadar-Backend.git
```

### 3. Install frontend dependencies

```bash
npm ci
```

Use `npm install` only when you intentionally need to update dependencies or the lockfile.

### 4. Configure the frontend environment

Create `.env.local` from `.env.example`:

```bash
# macOS, Linux, or Git Bash
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

At minimum, set `BACKEND_URL` and `NEXT_PUBLIC_APP_URL`. See [Environment Variables](#environment-variables) for the full list.

### 5. Start the backend

#### Option A: Use the hosted backend (fastest)

This is the quickest path for frontend work. No local Docker services are required.

```env
BACKEND_URL=https://changeradar-backend.onrender.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_MOCKING=false
```

Notes:

- The hosted backend may cold-start after idle periods, which can add latency to the first request.
- The frontend proxies `/api/*` through the Next.js rewrite, so the browser does not call the backend cross-origin.

#### Option B: Run the full stack locally

Run these commands in the companion `ChangeRadar-Backend` repository.

1. Install backend dependencies and create its environment file:

   ```bash
   npm ci
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`.

2. Start PostgreSQL, Redis, and RustFS:

   ```bash
   docker compose up -d postgres redis storage storage-init
   ```

   Local service ports:

   | Service | Port |
   |---|---|
   | Frontend | 3000 |
   | API | 4000 |
   | PostgreSQL (host) | 5433 |
   | Redis | 6379 |
   | RustFS S3 API | 9000 |
   | RustFS console | 9001 |

3. Prepare the database and seed development data:

   ```bash
   npm run db:generate
   npm run db:roles
   npm run db:migrate:deploy
   npm run db:manual
   npm run db:seed
   ```

   These are backend commands. `db:roles` creates the migrator and runtime database roles, `db:migrate:deploy` applies Prisma migrations, and `db:manual` applies RLS, helper functions, checks, and grants. Database migrations are never run automatically by the API or worker at startup.

4. Start the API and worker in separate terminals:

   ```bash
   # Terminal 1
   npm run start:api:dev
   ```

   ```bash
   # Terminal 2
   npm run start:worker:dev
   ```

   The API listens on `http://localhost:4000`. Check readiness with:

   ```bash
   curl http://localhost:4000/api/v1/health/ready
   ```

5. Point the frontend at the local API in `.env.local`:

   ```env
   BACKEND_URL=http://localhost:4000
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   NEXT_PUBLIC_API_MOCKING=false
   ```

   For presigned uploads, the backend must expose a browser-reachable storage endpoint. In the backend `.env`, set `APP_URL=http://localhost:3000` and `S3_PUBLIC_ENDPOINT=http://localhost:9000`.

6. Optional: if you ran `db:seed`, the backend development seed user is:

   ```text
   Email:    dev@example.com
   Password: Changeradar-dev-only
   ```

   This account is for local development only.

### 6. Start the frontend

```bash
npm run dev
```

Open <http://localhost:3000>.

### 7. Optional: enable the demo flow

The "Try demo" button is shown only when the frontend flag is enabled and the backend supports the demo endpoint and seeded data.

Frontend `.env.local`:

```env
NEXT_PUBLIC_DEMO_ENABLED=true
```

Backend `.env`:

```env
DEMO_ENABLED=true
```

The demo flow calls `POST /api/v1/auth/demo`, creates a demo session and seeded workspace data, and redirects to a prepared comparison.

---

## Environment Variables

The `.env.example` template defines the following variables. Use `.env.local` for local development and configure the same values per deployment environment.

| Variable | Required | Example | Purpose |
|---|---:|---|---|
| `BACKEND_URL` | Yes for a working API | `https://changeradar-backend.onrender.com` or `http://localhost:4000` | Server-side origin used by the Next.js rewrite `/api/:path* -> ${BACKEND_URL}/api/:path*`. Not exposed as a public variable. |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` | Public app URL used for metadata, canonical URLs, Open Graph, and deployment context. |
| `NEXT_PUBLIC_STORAGE_ORIGIN` | Optional | `http://localhost:9000` | Present in the environment template for deployment context. Current upload and download flows use presigned URLs returned by the backend; no frontend code reads this variable directly. |
| `NEXT_PUBLIC_GITHUB_URL` | Optional | `https://github.com/your-org/your-repo` | Shows a GitHub link in the marketing header and landing page when set. |
| `NEXT_PUBLIC_API_MOCKING` | Optional | `false` | Present in the environment template for compatibility. The current development server does not auto-enable MSW; automated tests use MSW through the Vitest setup. Keep this `false` for normal development and deployment. |
| `NEXT_PUBLIC_DEMO_ENABLED` | Optional | `false` | Shows the "Try demo" UI when set to `true`. The backend must also have demo mode enabled. |

Important notes:

- `NEXT_PUBLIC_*` variables are embedded in the client bundle. Never place secrets in them.
- The frontend holds no AI API keys. AI provider credentials belong to the backend.
- `BACKEND_URL` is intentionally server-side only so the browser stays same-origin and cookie/CSRF behavior remains consistent.

---

## Scripts, Testing, and Quality Gates

### Available scripts

These are the exact scripts defined in `package.json`.

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js development server on <http://localhost:3000>. |
| `npm run build` | Create a production build. |
| `npm run start` | Start the production server after a build. |
| `npm run lint` | Run ESLint via `next lint`. |
| `npm run typecheck` | Run TypeScript without emitting output (`tsc --noEmit`). |
| `npm run test` | Run the Vitest suite once (`vitest run`). |
| `npm run test:watch` | Run Vitest in watch mode. |
| `npm run test:e2e` | Run the Playwright end-to-end suite. |
| `npm run test:e2e:ui` | Open the Playwright UI mode. |

### Unit and component tests

The Vitest suite covers API behavior, CSRF bootstrap and retry, refresh-on-401, error mapping, permissions, forms, uploads, document lists, version preview, comparisons, pagination, AI states, review updates, invitations, dashboard widgets, and the landing page.

Tests use:

- Vitest for the test runner.
- React Testing Library for component behavior.
- MSW for contract-shaped API mocking, with unhandled requests treated as errors.
- Shared fixtures and handlers under `src/test/msw/`.

Run:

```bash
npm run test
```

### End-to-end and accessibility tests

The Playwright suite covers seven critical journeys plus axe scans of the main public and authenticated routes. By default, the E2E harness intercepts `/api/v1/**` in the browser, so the suite is deterministic and does not depend on a running backend.

Run:

```bash
npx playwright install chromium
npm run test:e2e
```

For interactive debugging:

```bash
npm run test:e2e:ui
```

The Playwright configuration builds and starts the app on port `3100` unless an existing server is reused.

### Release quality gate

Run the same checks used by CI before merging or releasing:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### CI pipeline

GitHub Actions runs on pushes and pull requests to `main` and `development`:

1. Install dependencies with `npm ci`.
2. Run `npm run lint`.
3. Run `npm run typecheck`.
4. Run `npm test`.
5. Run `npm run build`.
6. Run Playwright E2E tests on pull requests targeting `main`, including browser installation and report upload.

---

## Screenshots and Preview

> This section is ready for sanitized product screenshots. Add images under `docs/assets/` and replace the placeholder paths. Do not include real customer documents, credentials, tokens, or personal data.

| View | Suggested file | Status |
|---|---|---|
| Landing page | `docs/assets/landing-page.png` | Placeholder |
| Comparison viewer with diff and details | `docs/assets/comparison-viewer.png` | Placeholder |
| AI panel and review controls | `docs/assets/review-ai-panel.png` | Optional |
| Document version preview | `docs/assets/version-preview.png` | Optional |

Add the images with:

```markdown
![ChangeRadar landing page](docs/assets/landing-page.png)

![ChangeRadar comparison viewer](docs/assets/comparison-viewer.png)
```

The repository includes an illustrative, sanitized comparison preview asset at [`public/marketing/comparison-viewer.svg`](./public/marketing/comparison-viewer.svg). The visible landing-page preview is rendered by the `ComparisonPreview` component with illustrative data.

For a short demo video or GIF, a useful capture flow is:

```text
Landing page -> Try demo -> Comparison viewer -> Filter and navigate changes
-> Open AI insight -> Mark a change reviewed -> Show updated review progress
```

Keep large media files out of the repository or compress them appropriately. Link externally when a full demo video is too heavy for Git.

---

## Security and Privacy Notes

- Authentication uses HttpOnly cookies issued by the backend. The frontend does not read or store access or refresh tokens.
- Every non-GET API request uses CSRF double-submit protection with `X-CSRF-Token`.
- The frontend stores only non-sensitive UI preferences in `localStorage` (last workspace ID and theme preference); it does not store document content or credentials there.
- Document content is rendered as text nodes. `dangerouslySetInnerHTML` is prohibited by ESLint (`react/no-danger`), and raw HTML is not injected.
- The frontend never sends cookies or CSRF headers to the object storage origin during presigned uploads.
- Document content, credentials, tokens, and presigned URLs are not written to application logs.
- Invitation routes set `Referrer-Policy: no-referrer` because the token is part of the URL path.
- No client-side error monitoring or analytics SDK is configured in this repository.
- Backend authorization is authoritative. The frontend's `middleware.ts` performs a preliminary cookie-presence check only.

---

## Known Limitations and Deferred Scope

ChangeRadar is MVP feature-complete, but the following are intentionally out of scope or still operator-dependent:

- **Preview:** version preview is structured text, not original-page PDF rendering, rich DOCX rendering, or rich Markdown rendering.
- **Diff context:** the MVP diff stream shows changed blocks only. Unchanged surrounding context is available through "Show in document".
- **Change categories:** the UI accepts all category values, but the MVP engine produces `ADDED`, `REMOVED`, `MODIFIED`, and `STRUCTURAL`; `SEMANTIC` and `FORMATTING` presentation is deferred.
- **Large comparisons:** sparse paged virtualization is implemented and tested with a 5,000-change fixture, but extremely large documents still depend on backend limits.
- **AI:** AI is assistive. Insights are not guaranteed fact, coverage may be partial, and deterministic evidence remains the source of truth.
- **Demo:** "Try demo" depends on backend demo mode, seeded data, and rate limits.
- **Hosted backend:** Render free-tier cold starts can add latency after idle periods.
- **Deployment:** staging and production checks such as deployed rewrite behavior, cookie/CSRF behavior over HTTPS, proxy-hop client IPs, storage CORS, and responsive device checks require operator access.
- **Monitoring:** no client error-monitoring SDK is configured by default.
- **Deferred features:** Google OAuth, email verification, password reset, workspace deletion and ownership transfer, folders, tags, retention states, PDF.js and rich preview, SEMANTIC/FORMATTING display, review history timeline, reports, notifications, SSE, activity timeline, global search, data export, billing and usage, support entry points, privacy-safe analytics, and visual regression testing.

The authoritative deferred list is in [`docs/TASKS.md` Part 2](./docs/TASKS.md).

---

## Documentation

| Document | Contents |
|---|---|
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Frontend architecture, routes, state ownership, API rules, security, accessibility, testing, and decision log |
| [`docs/api-contract.md`](./docs/api-contract.md) | Backend integration contract derived from the backend implementation |
| [`docs/SETUP_DECISIONS.md`](./docs/SETUP_DECISIONS.md) | Tooling decisions, design tokens, API integration patterns, and verification notes |
| [`docs/PLAN.md`](./docs/PLAN.md) | Development plan and phase guidance |
| [`docs/TASKS.md`](./docs/TASKS.md) | MVP task checklist and deferred future scope |
| [`docs/VERIFICATION_LOG.md`](./docs/VERIFICATION_LOG.md) | Phase 10 release verification and operator checklist |
| [Backend README](https://github.com/kalidashodekare14/ChangeRadar-Backend) | Backend setup, database roles, migrations, worker, storage, AI provider configuration, and deployment |

---

## License

This repository is private and does not currently declare an open-source license. The companion backend repository is marked `UNLICENSED`. Add an explicit license before distributing or accepting external contributions.
