# ChangeRadar Frontend — Phase 10 Verification Log

**Phase:** 10 — Landing Page and Beta Release  
**Last updated:** 2026-12-07  
**Status:** In progress (local implementation + local verification complete; staging/production operator checks pending)

This log records Phase 10 release checks. Do not paste secrets, tokens, cookies, or document content. Record only sanitized evidence (URLs, status codes, timestamps, correlation IDs when safe, screenshots).

## W0 — Release inventory (local confirmation)

| Item | Status | Evidence / notes |
|---|---|---|
| Release checklist created | PASS | This file created (`docs/VERIFICATION_LOG.md`). |
| Environment variables contract confirmed | PASS (local) | `.env.example` defines `BACKEND_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_STORAGE_ORIGIN`, `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_API_MOCKING`, `NEXT_PUBLIC_DEMO_ENABLED`. `next.config.mjs` rewrites `/api/:path*` to `BACKEND_URL` when set. |
| Demo readiness (code path) | PASS (local) | `DemoButton` (`src/features/auth/components/DemoButton.tsx`) is env-gated by `NEXT_PUBLIC_DEMO_ENABLED=true`, calls `POST /auth/demo` via RTK Query, handles 404/403/429/errors, and redirects to `/w/{workspaceId}/comparisons/{comparisonId}` on success. Login already uses it. |
| Demo readiness (target env/backend) | PENDING (operator) | Confirm `POST /api/v1/auth/demo` is enabled on staging/production backend and seeded demo comparison exists. Confirm `NEXT_PUBLIC_DEMO_ENABLED` value per environment. |
| Error monitoring status | CONFIRMED NONE (code) | No Sentry/PostHog/Plausible/Datadog/LogRocket SDK or config found in `package.json`/`src`. Privacy-safe logging review remains required. Add monitoring only via explicit decision. |
| Deploy owner / target hosts | PENDING (operator) | Confirm staging + production Next host, deploy owner, and where env vars are managed. |
| Backend target(s) | KNOWN / PENDING CONFIRM | Known live backend: `https://changeradar-backend.onrender.com` (per docs). Confirm staging/production `BACKEND_URL` actually used by deployed frontend. |

## W1–W3 — Local implementation verification

| Item | Status | Evidence / notes |
|---|---|---|
| Landing page implemented (`/`) | PASS (local) | `src/app/(marketing)/page.tsx` replaced scaffold with real MVP landing content: problem statement, feature highlights, comparison visual proof, Try demo CTA (reused `DemoButton`), Sign up/Sign in CTAs, GitHub link (env-gated), AI-assistive disclaimer. |
| Marketing layout updated | PASS (local) | `src/layouts/MarketingLayout.tsx` updated with branded header/nav CTAs (GitHub when configured, Sign in, Get started); reuses shared UI button patterns and semantic tokens. |
| Visual proof asset | PASS (local) | Added `public/marketing/comparison-viewer.svg` (sanitized illustrative comparison-viewer preview; no real customer data/secrets). Landing renders it via `next/image`. Replace with real sanitized product screenshot/GIF before/after public release when available. |
| Metadata / favicon / OG | PASS (local) | `src/app/layout.tsx` metadata upgraded: `metadataBase` (from `NEXT_PUBLIC_APP_URL` fallback), title template, description, OG, Twitter card, robots, icon. Added `src/app/icon.svg` and static `public/og-image.svg` (referenced by metadata). Initial `opengraph-image.tsx` route was replaced with static asset after local build prerender failure in `next/og`. |
| README created | PASS (local) | `README.md` added with product summary, stack, architecture summary, setup/env/scripts, demo media guidance, quality checks, and known limitations linked to `docs/TASKS.md` Part 2. |

## W4 — Production/staging integration checks (operator required)

Record each check with date, environment, tester, and sanitized evidence.

| Check | Status | Evidence / notes |
|---|---|---|
| Env vars verified (staging/prod) | PENDING | Verify `BACKEND_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_STORAGE_ORIGIN`, `NEXT_PUBLIC_GITHUB_URL`, `NEXT_PUBLIC_API_MOCKING=false` (prod), `NEXT_PUBLIC_DEMO_ENABLED`. |
| Backend integration via same-origin rewrite | PENDING | Verify `/api/v1/health` and `/api/v1/health/ready` through deployed frontend origin; verify auth flows through rewrite. |
| Cookie/refresh/CSRF in production HTTPS | PENDING | Confirm `cr_csrf`/`cr_access`/`cr_refresh` attributes; first-visit CSRF bootstrap works; user stays signed in after access-token expiry (transparent refresh); mutating request CSRF behavior correct. |
| Backend sees visitor IP behind rewrite (`TRUST_PROXY_HOPS`) | PENDING | Coordinate with backend config; verify real client IP observed. |
| Try demo works from two different networks | PENDING | Run demo CTA from two networks/IPs; record result. |
| Upload/storage integration (CSP + bucket CORS) | PENDING | Verify presigned upload PUT to storage origin succeeds in deployed env; no cookies/CSRF sent to storage origin; download works. |
| Error monitoring/privacy settings | PENDING | Confirm no document content/tokens/auth headers captured by monitoring (or document "no monitoring configured"). |
| Responsive/device sanity | PENDING | Check landing/auth/dashboard/comparison key flows on mobile + desktop browsers. |

## W5 — Staging/production deploy & smoke (operator required)

| Check | Status | Evidence / notes |
|---|---|---|
| Staging deploy completed | PENDING |  |
| Staging smoke (landing -> demo/login -> comparison -> review -> upload/sign out/in) | PENDING |  |
| Production deploy completed | PENDING |  |
| Post-deploy production smoke | PENDING |  |
| Rollback note recorded | PENDING | Record previous deployment/version and rollback procedure. |

## W6 — Docs/media/release

| Item | Status | Evidence / notes |
|---|---|---|
| Known limitations documented | PASS (local) | `README.md` includes known limitations and links to `docs/TASKS.md` Part 2 (Deferred). |
| Demo video/GIF (60–90s) | PENDING (operator/content) | Capture after staging/prod has real seeded demo data. Suggested flow: landing -> Try demo -> comparison viewer -> change navigation/filter -> AI insight + review action -> reviewed state. Keep repo light; link externally and optionally add small GIF under `public/marketing/`. |

## Local quality gates (2026-12-07)

| Command | Result | Notes |
|---|---|---|
| `npm run lint` | PASS | `next lint` — no ESLint warnings or errors. |
| `npm run typecheck` | PASS | `tsc --noEmit` completed cleanly. |
| `npm run test` | PASS | Vitest: 24 files passed, 102 tests passed. |
| `npm run build` | PASS | Next.js production build succeeded; `/` prerendered as static. `opengraph-image.tsx` was replaced with static `public/og-image.svg` after a local `next/og` prerender `Invalid URL` build error. |
