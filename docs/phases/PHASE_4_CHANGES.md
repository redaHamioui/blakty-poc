# Phase 4 Changes — Product Polish & DX

## Per-Task Summary

- **Backup tag:** Created `pre-phase-4` at commit `edbf340`. All 5 tags exist (`pre-refactor`, `pre-phase-1`, `pre-phase-2`, `pre-phase-3`, `pre-phase-4`).
- **T1 — ErrorBoundary:** Added `src/components/ErrorBoundary.tsx` (Moroccan-plate fallback UI, logs to console and reports to `/api/errors` in prod) and wrapped `<App />` in `src/main.tsx`. Added `tests/errorBoundary.test.ts` (2 tests).
- **T2 — Route-level code splitting:** Converted `/admin`, `/graveur`, `/partenaires`, `/trouver-un-graveur`, and heavy below-the-fold sections (`CarteGriseWizard`, `MoroccoReferenceExplorer`, `EshopSection`, `TrackingPortalSection`) to `React.lazy` with `<RouteFallback />` in `src/App.tsx`, plus `manualChunks` (`react-vendor`, `maps-vendor`) in `vite.config.ts`.
  - **Bundle size (before → after):** main JS chunk `index-*.js` dropped from **1,088.65 kB** (275.01 kB gzip) to **155.90 kB** (45.57 kB gzip), with `react-vendor-*.js` at **424.61 kB** (129.14 kB gzip) — all chunks **< 500 kB**.
- **T3 — Coverage in CI:** Added `test:coverage` using Node 22 native `--experimental-test-coverage` in `package.json` and wired it into `.github/workflows/ci.yml` (plus `continue-on-error: true` artifact upload).
  - **Coverage baseline (`npm run test:coverage`):** **89.09%** lines, **72.01%** branches, **86.31%** functions. Thresholds set at **84% lines / 67% branches / 80% functions** (baseline − 5%).
- **T4 — Health & metrics endpoints:** Added `GET /health` (`status`, `uptime`, `version`, `commit`, `timestamp`), `GET /health/ready` (`200` ready / `503` not-ready checking repository & prod env readiness), and `GET /health/metrics` (Prometheus text format with `blakty_http_requests_total`, `blakty_http_errors_total`, `blakty_process_uptime_seconds`) in `server/routes/health.ts` + `server/middleware/securityMiddleware.ts`. Documented in `packages/contracts/openapi.json` (72 operations). Added `tests/health.test.ts`.
- **T5 — Client error telemetry:** Added global `window` `error` and `unhandledrejection` handlers in `src/main.tsx` posting to `POST /api/errors`. Added `server/routes/errors.ts` (rate-limited at 30 req/min, payload sanitized to drop headers/cookies and bound field lengths, logged via `pino`, returns `204`). Added `tests/errorsEndpoint.test.ts`.
- **T6 — Split remaining god UI files:**
  - `src/components/admin/AdminSettingsPage.tsx` (1,282 → **336 LOC**) → `src/components/admin/sections/{OrdersSection.tsx (23 LOC), KycSection.tsx (23 LOC), PricingSection.tsx (468 LOC), SettingsSection.tsx (610 LOC)}`.
  - `src/components/MoroccoInteractiveMap.tsx` (1,017 → **203 LOC**) → `src/components/map/{mapData.ts (175 LOC), MapCanvas.tsx (310 LOC), RegionHover.tsx (35 LOC), RegionPanel.tsx (400 LOC)}`.
  - `src/components/journey/StepVehicle.tsx` (765 → **281 LOC**) → `src/components/journey/vehicle/{VehicleDocumentDropzone.tsx (215 LOC), VehicleDetailsForm.tsx (358 LOC)}`.
- **T7 — `CONTRIBUTING.md` & handoff:** Created `CONTRIBUTING.md` and updated `docs/LOCAL_DEV_HANDOFF.md` to link to it.
- **T8 — CI guardrails:** Added `scripts/check-suppressions.mjs` (blocks unlinked `@ts-ignore`/`@ts-expect-error`, bare `any` in `src/` & `server/`, and new unlinked `TODO`/`FIXME`) and `scripts/check-docs.mjs` (blocks orphan markdown files under `docs/`), wired into `npm run lint` and `.github/workflows/ci.yml`.
- **T9 — Fresh-clone Definition of Done verification:** Cloned repo to `/tmp/blakty-fresh` and verified `bun install --frozen-lockfile`, `npm run lint`, `npm test` (**92/92 passing**), `npm run test:coverage`, and `npm run build` all pass end-to-end.

## CI Checks Status

| Check | Status |
| --- | --- |
| `check-architecture-boundaries.mjs` | **PASS** |
| `check-openapi.mjs` (72 operations, 14 DTOs) | **PASS** |
| `check-suppressions.mjs` | **PASS** |
| `check-docs.mjs` (16 docs, 0 orphans) | **PASS** |
| `tsc --noEmit` (`strict: true`) | **PASS** |
| `eslint .` | **PASS** (0 errors, 5 pre-existing `react-refresh` warnings) |
| `markdownlint-cli2` | **PASS** (configured in CI) |
| `lychee` link check | **CONFIGURED IN CI** (`lychee.toml` + `lycheeverse/lychee-action@v2`) |
| `bun audit --audit-level=high` | **PASS** (0 vulnerabilities across 345 packages) |
| `npm test` / `npm run test:coverage` | **PASS** (92/92 tests; 89.09% lines / 72.01% branches / 86.31% functions) |
| `npm run build` | **PASS** (all JS chunks < 500 kB) |
