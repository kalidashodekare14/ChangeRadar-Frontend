<div align="center">

# ChangeRadar

### Document change intelligence for teams that cannot afford to miss a clause.

Compare versioned documents with deterministic diffs, trace every change back to its evidence, and use AI as an assistant — never as the source of truth.

[Live application](https://changeradar1.vercel.app) · [Frontend source](https://github.com/kalidashodekare14/ChangeRadar-Frontend) · [Backend repository](https://github.com/kalidashodekare14/ChangeRadar-Backend) · [License](./LICENSE)

![Next.js](https://img.shields.io/badge/Next.js-15.1.11-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-18.3.1-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6%2B-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![RTK Query](https://img.shields.io/badge/RTK_Query-Redux_Toolkit_2-764ABC?logo=redux&logoColor=white)
![License](https://img.shields.io/badge/License-Proprietary-991B1B)

</div>

---

## Overview

Contracts, policies, SOPs, and technical specifications often change in small but high-impact ways. Reading two versions side by side is slow, difficult to audit, and easy to get wrong.

**ChangeRadar** turns that manual process into a review workflow built around three principles:

1. **Deterministic first.** The comparison engine establishes what changed before AI is involved. The frontend never recalculates or invents comparison results.
2. **Evidence over guesswork.** Every change stays connected to its source location, section path, page, and excerpt so reviewers can inspect the original context.
3. **AI is assistive, not authoritative.** AI summaries and impact signals are clearly separated from deterministic evidence. A human makes the final decision.

This repository contains the **Next.js frontend**. The REST API, diff engine, background worker, database, object storage integration, and AI provider adapters live in the [companion backend repository](https://github.com/kalidashodekare14/ChangeRadar-Backend).

> **Project status:** The MVP is feature-complete. Authentication, workspaces, document versioning, comparisons, AI analysis, review workflows, dashboard, invitations, landing page, automated tests, and CI are implemented. Deferred scope and staging/production operator checks are tracked in [`docs/TASKS.md`](./docs/TASKS.md) and [`docs/VERIFICATION_LOG.md`](./docs/VERIFICATION_LOG.md).

---

## Product Preview

![ChangeRadar comparison viewer](./public/marketing/comparison-viewer.svg)

*Illustrative comparison workspace: change list, diff stream, evidence-linked detail panel, review progress, and AI analysis controls.*

---

## Table of Contents

- [Product Preview](#product-preview)
- [Why ChangeRadar](#why-changeradar)
- [Feature Highlights](#feature-highlights)
- [Product Walkthrough](#product-walkthrough)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Application Routes](#application-routes)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Scripts](#scripts)
- [Testing and Quality Gates](#testing-and-quality-gates)
- [Engineering Decisions](#engineering-decisions)
- [Security and Privacy](#security-and-privacy)
- [Known Limitations and Deferred Scope](#known-limitations-and-deferred-scope)
- [Documentation](#documentation)
- [License](#license)

---

## Why ChangeRadar

| Manual review | With ChangeRadar |
|---|---|
| Side-by-side reading across long documents | Deterministic diff with change-by-change navigation |
| Small but risky edits are easy to miss | `ADDED`, `REMOVED`, `MODIFIED`, and `STRUCTURAL` categories with explicit markers |
| No consistent evidence trail for decisions | Section path, page, excerpt, and source location attached to every change |
| Review context is hard to share with a team | Workspaces, roles, review statuses, notes, and progress in one place |
| AI output is difficult to verify | AI insights are visually separated from deterministic evidence and labeled as assistive |

### Built for documents where precision matters

- Contracts and agreements
- Policies and compliance documents
- SOPs and operational procedures
- Technical specifications and requirement revisions

---

## Feature Highlights

### Document versioning and ingestion

- Upload and version **PDF, DOCX, TXT, and Markdown** documents inside a workspace.
- Client-side validation for supported extensions and a **10 MB** maximum file size.
- Presigned direct-to-object-storage uploads using `XMLHttpRequest` for progress reporting and cancellation.
- Upload lifecycle states: requesting URL → uploading → completing → processing → ready / failed / canceled.
- Processing status polling with clear states for `PENDING`, `PROCESSING`, `COMPLETED`, and `FAILED`.
- Friendly handling for duplicate versions, unsupported file types, signature mismatches, expired upload tokens, and inactive documents.
- Document metadata editing, title filtering, status filtering, sorting, pagination, archiving, deletion, and original-file download.
- Structured text preview with headings, list items, table rows, page markers, and section paths.

### Deterministic comparison

- Compare two completed versions of the same document.
- **Side-by-side** and **unified** views backed by the same change stream, so the two views cannot drift.
- Change categories: `ADDED`, `REMOVED`, `MODIFIED`, and `STRUCTURAL`, with text/icon markers so meaning never relies on color alone.
- Inline diff rendering for modified text.
- Filters for category, severity, and review status.
- Filters, view mode, and selected change are stored in URL parameters for shareable, reload-safe review links.
- Keyboard navigation (`j` / `k`) and review shortcuts (`r` / `a` / `i`), plus a shortcuts dialog.
- Deep links to a specific change via `?change=`, including changes not yet present in a loaded page.
- Mobile-friendly tabbed viewer for Changes, Diff, and Details.

### Evidence-linked change inspection

- Every change exposes evidence such as section path, page number, source location, and excerpt.
- The detail panel separates deterministic evidence from AI-generated interpretation.
- **Show in document** opens the relevant version preview and scrolls to the source block when a block reference is available.
- Long version previews are virtualized and rendered as safe text blocks.
- Raw HTML injection is prohibited by lint rules.

### Assistive AI impact analysis

- Workspace-level AI enable/disable setting.
- AI analysis returns a summary plus per-change insights for explanations, business impact, risk, and recommendations.
- Insights include contextual severity, confidence score, and an explicit **uncertain** flag where applicable.
- AI coverage is explicit: the panel reports how many of the total changes were analyzed.
- AI-only reruns and analysis history selection.
- Clear states for disabled, not run, queued, processing, completed, failed, cancelled, and limit-reached analysis.
- The deterministic comparison remains fully usable when AI is disabled, unavailable, or fails.
- Provider integration is backend-side and provider-agnostic. The frontend displays recorded `provider` and `model` metadata but holds **no AI API keys** and calls no AI provider directly.

### Human review workflow

- Review statuses: `UNREVIEWED`, `REVIEWED`, `NEEDS_ATTENTION`, and `IGNORED`.
- Optional review notes with a **2,000-character** limit.
- Reviewer and review timestamp shown with each change.
- Optimistic review updates across cached pages, with rollback on failure.
- Review progress derived from the comparison summary, plus a dedicated needs-attention count.
- Review controls are permission-gated and hidden from read-only viewers.
- Review actions are available from the detail panel and keyboard shortcuts.

### Multi-user workspace collaboration

- Workspace-scoped collaboration with URL-based workspace context.
- Roles: `OWNER`, `ADMIN`, `MEMBER`, and `VIEWER`.
- Role and permission values come from the API; the frontend does not re-implement the authorization matrix.
- Member management, role changes, member removal, and workspace leaving.
- Workspace invitations with role selection, expiry, status tracking, revocation, and an acceptance flow.
- Canonical invite route `/invite/:token` with a compatibility redirect from `/invitations/:token`.
- Invitation preview states for pending, expired, revoked, exhausted, and mismatched email addresses.
- Account management: profile name, password change, active session list, session revocation, and sign-out-other-devices.
- Last-used workspace persistence and safe post-login redirects.

### Dashboard and operational visibility

- Workspace summary counts for documents, completed comparisons, and changes needing attention.
- Recent documents and recent comparisons widgets.
- Active processing widget that polls and refreshes related data when jobs finish.
- Independent loading, error, and empty states per widget.
- Onboarding card for empty workspaces.

### UX, accessibility, and performance

- Light, Dark, and System themes via `next-themes`.
- Semantic design tokens for diff, status, and severity states.
- Responsive layouts with a mobile comparison viewer.
- **WCAG 2.2 AA engineering target:** landmarks, visible focus, keyboard support, labeled forms, screen-reader announcements, and non-color diff markers.
- Automated axe scans for public and authenticated routes.
- `prefers-reduced-motion` support and a global skip-to-content link.
- Route-level code splitting and virtualization for large lists and previews.
- Sparse paged virtualization for large comparisons — the test suite exercises a **5,000-change** fixture.

---

## Product Walkthrough

```text
1. Create a workspace
      ↓
2. Upload two versions of a document
      ↓
3. Wait for extraction to complete
      ↓
4. Create a deterministic comparison
      ↓
5. Inspect changes, evidence, and source context
      ↓
6. Optionally run assistive AI impact analysis
      ↓
7. Mark changes Reviewed / Needs Attention / Ignored
      ↓
8. Share the comparison URL with reviewers
```

The intended trust boundary is simple:

- **The diff engine** says *what changed*.
- **Evidence** says *where and in what context*.
- **AI** suggests *why it may matter*.
- **A human reviewer** decides *what to do*.

---

## Architecture

```mermaid
flowchart LR
    Browser["Browser"]
    Next["Next.js 15 App Router<br/>ChangeRadar frontend"]
    API["Companion REST API<br/>/api/v1"]
    DB[("PostgreSQL")]
    Queue[("Redis / job queue")]
    Worker["Background worker"]
    Storage[("S3-compatible<br/>object storage")]

    Browser -->|"same-origin /api/v1"| Next
    Next -->|"Next.js rewrite<br/>/api/:path* → BACKEND_URL/api/:path*"| API
    API --> DB
    API --> Queue
    Queue --> Worker
    API --> Storage
    Browser -.->|"presigned PUT / GET<br/>no cookies or CSRF headers"| Storage
```

### Frontend integration model

- Feature data and mutation calls go through the central RTK Query `baseApi` at `/api/v1`.
- Requests use `credentials: "include"` so HttpOnly cookies work through the same-origin rewrite.
- Non-GET requests attach `X-CSRF-Token` from the `cr_csrf` cookie; a missing token is bootstrapped once via `GET /auth/csrf`.
- A `403 CSRF_INVALID` response triggers one fresh CSRF bootstrap and one retry — never a loop.
- A `401 TOKEN_EXPIRED` response triggers a single shared refresh request; concurrent requests wait for the same refresh and retry once.
- API errors are normalized into a typed `ApiError` with `statusCode`, `errorCode`, `message`, `details`, and `correlationId`.
- Polling uses the shared `usePolling` hook: 2-second interval, backoff to 5 seconds after 30 seconds, paused while the tab is hidden, and stopped on terminal status.
- `middleware.ts` provides preliminary cookie-based route protection only. Backend authorization remains authoritative.

The full API contract is documented in [`docs/api-contract.md`](./docs/api-contract.md). Frontend architecture and the decision log are in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md).

---

## Tech Stack

### Application

| Area | Technology |
|---|---|
| Framework | **Next.js 15.1.11** (App Router) |
| Language | **TypeScript `^5.6.3`** (strict mode) |
| UI runtime | **React `^18.3.1`** |
| Styling | **Tailwind CSS `^3.4.14`** |
| Components | shadcn/ui primitives, **Radix UI**, **Lucide** icons |
| Server state | **Redux Toolkit `^2.3.0`** + **RTK Query** |
| Client state | Redux Toolkit UI slice with `localStorage` persistence for the last workspace |
| Forms and validation | **React Hook Form `^7.53.2`** + **Zod `^3.23.8`** |
| Theming | **next-themes `^0.4.3`** (Light / Dark / System) |
| Virtualization | **@tanstack/react-virtual `^3.10.8`** |
| Notifications | **sonner `^2.0.8`** |
| Typography | `next/font` with Inter |

### Testing and tooling

| Area | Technology |
|---|---|
| Unit and component tests | **Vitest `^2.1.3`**, React Testing Library `^16.0.1`, MSW `^2.6.0` |
| End-to-end tests | **Playwright `^1.48.2`** |
| Accessibility checks | **@axe-core/playwright `^4.10.0`** |
| Linting | ESLint `^8.57.1` + `eslint-config-next` 15.1.11 |
| CI | GitHub Actions on Node.js 22 |

### Companion backend

The frontend is intentionally decoupled from backend implementation details. The companion API is responsible for:

- Authentication cookies and refresh-token rotation
- Authorization and workspace permissions
- Document extraction and deterministic comparison
- AI provider integration and analysis history
- Object-storage signing and upload verification
- Background processing through a worker
- Persistence and audit data

---

## Application Routes

| Route | Purpose |
|---|---|
| `/` | Public landing page, product overview, and demo entry point |
| `/login`, `/register` | Authentication |
| `/account` | Profile, password, and active sessions |
| `/workspaces` | Workspace selection and creation |
| `/w/[workspaceId]` | Workspace dashboard |
| `/w/[workspaceId]/documents` | Document list, filtering, sorting, creation |
| `/w/[workspaceId]/documents/[documentId]` | Document detail, versions, upload, comparisons |
| `/w/[workspaceId]/documents/[documentId]/versions/[versionId]` | Structured version preview and download; `?block=` scrolls to a source block |
| `/w/[workspaceId]/comparisons` | Comparison list |
| `/w/[workspaceId]/comparisons/new` | Create a comparison; accepts an optional `?documentId=` preselection |
| `/w/[workspaceId]/comparisons/[comparisonId]` | Comparison viewer, AI panel, and review workflow |
| `/w/[workspaceId]/settings` | Workspace name and AI privacy settings |
| `/w/[workspaceId]/settings/members` | Member and role management |
| `/w/[workspaceId]/settings/invitations` | Invitation management |
| `/invite/[token]` | Canonical invitation preview and acceptance |
| `/invitations/[token]` | Compatibility alias that redirects to `/invite/[token]` |

Comparison viewer URL state uses `category`, `severity`, `reviewStatus`, `view`, and `change` query parameters.

---

## Repository Structure

```text
ChangeRadar-Frontend/
|-- .github/
|   `-- workflows/ci.yml              # Lint, typecheck, unit tests, build, E2E
|-- docs/
|   |-- ARCHITECTURE.md               # Frontend architecture and decisions
|   |-- api-contract.md               # Backend integration contract
|   |-- PLAN.md                       # Development plan
|   |-- SETUP_DECISIONS.md            # Tooling, design tokens, API patterns
|   |-- TASKS.md                      # MVP checklist and deferred scope
|   `-- VERIFICATION_LOG.md           # Release verification log
|-- e2e/
|   |-- journeys.spec.ts              # Seven critical user journeys
|   |-- accessibility.spec.ts         # axe scans for main routes
|   `-- helpers/mockApi.ts            # Deterministic Playwright API interception
|-- public/
|   |-- marketing/
|   |   `-- comparison-viewer.svg     # Illustrative comparison preview
|   `-- og-image.svg
|-- src/
|   |-- app/                          # App Router routes only
|   |   |-- (marketing)/              # Public landing page
|   |   |-- (auth)/                   # Login and registration
|   |   |-- (app)/
|   |   |   |-- (topbar)/             # Account and workspace selection
|   |   |   `-- w/[workspaceId]/      # Dashboard, documents, comparisons, settings
|   |   |-- invite/[token]/           # Canonical invitation acceptance
|   |   |-- invitations/[token]/      # Compatibility redirect
|   |   |-- layout.tsx                # Metadata, fonts, skip link, providers
|   |   |-- error.tsx
|   |   `-- not-found.tsx
|   |-- features/
|   |   |-- auth/                     # Login, register, account, sessions, demo
|   |   |-- workspaces/               # Workspaces, members, roles, invitations
|   |   |-- documents/                # Documents, versions, upload, preview
|   |   |-- comparisons/              # Viewer, diff, AI panel, review
|   |   |-- dashboard/                # Summary and activity widgets
|   |   `-- landing/                  # Landing page content and preview components
|   |-- ui/                           # shadcn/ui primitives
|   |-- shared/                       # Shared states, badges, dialogs, form fields
|   |-- layouts/                      # Marketing, authentication, and app shells
|   |-- lib/                          # API base, CSRF, errors, auth route helpers
|   |-- hooks/                        # Shared hooks such as usePolling
|   |-- store/                        # Redux store, typed hooks, UI persistence
|   |-- styles/                       # Global CSS and semantic design tokens
|   `-- test/                         # MSW server, handlers, fixtures, setup
|-- middleware.ts                     # Preliminary cookie-based route protection
|-- next.config.mjs                   # API rewrite and invitation referrer policy
|-- tailwind.config.ts
|-- vitest.config.ts
|-- playwright.config.ts
|-- package.json
`-- tsconfig.json
```

Feature code is organized by business domain. `app/` contains thin route entry points; `features/` owns domain APIs, schemas, components, and hooks; `ui/`, `shared/`, and `lib/` contain reusable, feature-agnostic code.

---

## Getting Started

### Prerequisites

- **Node.js 20+** and npm. CI uses Node.js 22.
- Git.
- A reachable ChangeRadar backend, either the hosted backend or a local backend instance.

### 1. Clone the frontend

```bash
git clone https://github.com/kalidashodekare14/ChangeRadar-Frontend.git
cd ChangeRadar-Frontend
```

### 2. Install dependencies

```bash
npm ci
```

Use `npm install` only when intentionally updating dependencies or the lockfile.

### 3. Configure the environment

Create `.env.local` from the example file:

```bash
# macOS, Linux, or Git Bash
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

For the fastest frontend-only setup, point at the hosted backend:

```env
BACKEND_URL=https://changeradar-backend.onrender.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_MOCKING=false
```

If you run the companion backend locally, use its local origin instead:

```env
BACKEND_URL=http://localhost:4000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_MOCKING=false
```

### 4. Start the development server

```bash
npm run dev
```

Open <http://localhost:3000>.

### 5. Optional: enable the demo flow

The **Try demo** button is shown only when the frontend flag is enabled and the backend supports the demo endpoint and seeded data.

```env
NEXT_PUBLIC_DEMO_ENABLED=true
```

The demo flow calls `POST /api/v1/auth/demo`, creates a demo session, and redirects to a prepared comparison. The backend must also have demo mode enabled.

### Notes

- The hosted backend may cold-start after idle periods, which can add latency to the first request.
- The browser calls `/api/*` on the frontend origin; the Next.js rewrite proxies requests to `BACKEND_URL`, keeping cookie and CSRF behavior same-origin.
- For full-stack local development, follow the setup instructions in the [backend repository](https://github.com/kalidashodekare14/ChangeRadar-Backend).

---

## Environment Variables

The `.env.example` template defines the following variables. Use `.env.local` for local development and configure equivalent values per deployment environment.

| Variable | Required | Purpose |
|---|---:|---|
| `BACKEND_URL` | Yes for a working API | Server-side backend origin used by the Next.js rewrite `/api/:path* → ${BACKEND_URL}/api/:path*`. Not exposed to the browser. |
| `NEXT_PUBLIC_APP_URL` | Recommended | Public application URL used for `metadataBase`, canonical URLs, Open Graph metadata, and deployment context. |
| `NEXT_PUBLIC_STORAGE_ORIGIN` | Optional | Reserved deployment context for the storage origin. Current upload and download flows use presigned URLs returned by the backend; no frontend runtime code reads this variable directly. |
| `NEXT_PUBLIC_GITHUB_URL` | Optional | GitHub URL shown in the marketing header and landing page when set. |
| `NEXT_PUBLIC_API_MOCKING` | Optional | Compatibility flag retained in the environment template. The development server does not auto-enable MSW; automated tests use MSW through the Vitest setup. Keep this `false` for normal development and deployment. |
| `NEXT_PUBLIC_DEMO_ENABLED` | Optional | Set to `true` to show the **Try demo** UI. The backend must also support and enable demo mode. |

Important notes:

- `NEXT_PUBLIC_*` variables are embedded in the client bundle. Never place secrets in them.
- The frontend holds no AI API keys. AI provider credentials belong to the backend.
- `BACKEND_URL` is intentionally server-side only so the browser stays same-origin and cookie/CSRF behavior remains consistent.

---

## Scripts

These are the exact scripts defined in [`package.json`](./package.json):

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

---

## Testing and Quality Gates

### Unit and component tests

The Vitest suite covers:

- API behavior, CSRF bootstrap and retry, refresh-on-401, and error mapping
- Authentication forms, account sessions, and theme toggling
- Permissions, workspace layout, workspace selection, members, and invitations
- Document lists, uploads, file validation, version previews, and permissions
- Comparison creation, viewer behavior, paging, sparse changes, polling, AI states, and review updates
- Dashboard widgets and the landing page

Tests use:

- **Vitest** for the test runner.
- **React Testing Library** for component behavior.
- **MSW** for contract-shaped API mocking, with unhandled requests treated as errors.
- Shared handlers and fixtures under `src/test/msw/`.

```bash
npm run test
```

### End-to-end and accessibility tests

The Playwright suite covers seven critical journeys:

1. Register → create a document → compare versions → review a change.
2. Try demo → open a prepared comparison → run AI → see insights.
3. Owner invites a second user → invitee accepts → sees the workspace.
4. Viewer sees no edit, upload, or review controls.
5. Logged-out visit to a protected page → login → returned to the page.
6. Access-token expiry refreshes transparently without redirecting to login.
7. A 5,000-change comparison supports deep-link jumps and review progress updates.

The suite also runs axe scans against the main public and authenticated routes. Playwright intercepts `/api/v1/**` in the browser, so the tests are deterministic and do not require a running backend.

```bash
npx playwright install chromium
npm run test:e2e
```

For interactive debugging:

```bash
npm run test:e2e:ui
```

The Playwright configuration builds and starts the app on port `3100` unless an existing server is reused.

### Recommended pre-merge gate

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
6. Run Playwright E2E tests on pull requests targeting `main`, including Chromium installation and report upload.

---

## Engineering Decisions

A few decisions shape the codebase:

- **Backend API contracts are authoritative.** The UI does not calculate comparison results, severity, or permissions.
- **RTK Query owns server state.** API data is not duplicated in Redux slices.
- **Workspace identity lives in the URL.** `/w/[workspaceId]/...` keeps links shareable and prevents global workspace state from drifting.
- **Review state lives in URL parameters where it matters.** Filters, view mode, and the selected change survive reloads and can be shared.
- **Large comparisons are paged and virtualized.** The viewer loads pages of 50 changes, prefetches neighbors, and resolves deep links by index rather than loading the full run.
- **Optimistic review updates include rollback.** Cached change pages and comparison summaries update immediately, then reconcile on failure.
- **Auth is cookie-based.** The frontend never stores access or refresh tokens in browser storage.
- **Route protection is preliminary.** `middleware.ts` checks for the presence of the `cr_access` cookie; the backend remains the authorization layer.
- **Document content is rendered as text.** `dangerouslySetInnerHTML` is banned by ESLint via `react/no-danger`.
- **AI is optional by design.** Deterministic comparison remains fully usable when AI is disabled, unavailable, or fails.

---

## Security and Privacy

- Authentication uses HttpOnly cookies issued by the backend. The frontend does not read or store access or refresh tokens.
- Every non-GET API request uses CSRF double-submit protection with `X-CSRF-Token`.
- A `cr_access` cookie presence check provides preliminary route protection only; backend authorization is authoritative.
- Presigned uploads and downloads go directly to object storage. The frontend sends no cookies or CSRF headers to the storage origin.
- The frontend stores only non-sensitive UI preferences in `localStorage` (last workspace ID and theme preference). It does not store document content or credentials there.
- Document content is rendered as text nodes. Raw HTML injection is prohibited by ESLint.
- Invitation routes set `Referrer-Policy: no-referrer` because the token is part of the URL path.
- Document content, credentials, tokens, and presigned URLs are not written to application logs.
- No client-side error-monitoring or analytics SDK is configured in this repository.
- The frontend holds no AI provider credentials and calls no AI provider directly.

---

## Known Limitations and Deferred Scope

ChangeRadar is MVP feature-complete, but the following are intentionally out of scope or operator-dependent:

- **Preview:** version preview is structured text, not original-page PDF rendering, rich DOCX rendering, or rich Markdown rendering.
- **Diff context:** the MVP diff stream shows changed blocks only. Unchanged surrounding context is available through **Show in document**.
- **Change categories:** the UI accepts all category values, but the MVP engine produces `ADDED`, `REMOVED`, `MODIFIED`, and `STRUCTURAL`; `SEMANTIC` and `FORMATTING` presentation is deferred.
- **Large comparisons:** sparse paged virtualization is implemented and tested with a 5,000-change fixture, but extremely large documents still depend on backend limits.
- **AI:** AI is assistive. Insights are not guaranteed fact, coverage may be partial, and deterministic evidence remains the source of truth.
- **Demo:** **Try demo** depends on backend demo mode, seeded data, and rate limits.
- **Hosted backend:** free-tier cold starts can add latency after idle periods.
- **Deployment:** staging and production checks such as deployed rewrite behavior, cookie/CSRF behavior over HTTPS, proxy-hop client IPs, storage CORS, and responsive device checks require operator access.
- **Monitoring:** no client error-monitoring SDK is configured by default.
- **Deferred features:** Google OAuth, email verification, password reset, workspace deletion and ownership transfer, folders, tags, retention states, PDF.js and rich preview, `SEMANTIC`/`FORMATTING` display, review history timeline, reports, notifications, SSE, activity timeline, global search, data export, billing and usage, support entry points, privacy-safe analytics, and visual regression testing.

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

**Proprietary and confidential.** Copyright © 2026 Kalidash Odekare. All rights reserved.

This repository is made available solely for portfolio review and evaluation. No license or right to use, reproduce, modify, distribute, sublicense, or create derivative works is granted. See [`LICENSE`](./LICENSE) for the full terms.
