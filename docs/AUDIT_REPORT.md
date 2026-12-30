# BLAKTY POC — Deep Read-Only Architecture & Production Readiness Audit

**Repository root:** `/home/alkindilabs/Projects/blakty-poc`  
**Branch / Commit audited:** `dev` @ `459661666ab7a33c63a77680ff42bc961f02a588`  
**Declared stack (verified):** React `^19.0.1` + TypeScript `^7.0.2` (tsgo) + Vite `^8.3.0` + Tailwind CSS `^4.3.3` + Express `^4.21.2` + `jose` + `pino` + `tsx --test` + `bun.lock`  
**Overall Verdict:** **NOT PRODUCTION-READY** (Strong POC & recent contract/security hardening, but critical persistence, auth/session, payment, regulatory/CNDP, and dead-code blockers remain).

---

## 1. Repo Inventory & Hygiene

### Top-Level Tree (2–3 levels, excluding `node_modules`, `.git`, `dist`, `.blakty-data`)

```text
.
├── .github/workflows/ci.yml
├── .ui-audit/                 # 7 UI audit logs
├── docs/                      # 68 markdown files (architecture, mvp, ops, privacy, quality/, sprints/, ui/)
├── packages/contracts/        # Shared API/domain contracts, OpenAPI 3.1, compliance, types/
├── public/                    # favicon.svg, assets/aistudio/
├── scripts/                   # check-architecture-boundaries.mjs, check-openapi.mjs, optimize-images.mjs, screenshot.mjs
├── server/                    # createApp.ts, carteGriseRoutes.ts, partnerNetworkRoutes.ts, workshopDiscoveryRoutes.ts, security.ts, openapiDocs.ts, migrations/
├── src/                       # App.tsx, main.tsx, index.css, assets/, components/ (admin, carteGrise, journey, layout, network, ui), data/, hooks/, lib/, types/
├── tests/                     # 16 *.test.ts suites + 4 Playwright/CDP scripts
├── Dockerfile / .dockerignore / wrangler.jsonc / vite.config.ts / tsconfig.json / package.json / bun.lock
└── 10 root *.md files
```

### File Counts & LOC by Extension (304 total files)

| Extension | Files | LOC | Notes |
| --- | ---: | ---: | --- |
| `.tsx` | 52 | 23,267 | React UI & legacy components |
| `.ts` | 70 | 18,913 | Server, contracts, domain logic, tests |
| `.md` | 85 | 3,965 | Root + `docs/` + `.ui-audit/` + `packages/contracts/` |
| `.mjs` | 7 | 1,828 | Scripts + Playwright/CDP acceptance scripts |
| `.json` | 4 | 654 | `package.json`, `tsconfig.json`, `metadata.json`, `openapi.json` |
| `.css` | 1 | 208 | `src/index.css` |
| `.sql` | 1 | 172 | `server/migrations/001_partner_network.sql` (unwired DDL) |
| `.yml` | 1 | 39 | `.github/workflows/ci.yml` |
| `.html` | 1 | 20 | `index.html` |
| Assets (`.png`, `.jpg`, `.avif`, `.webp`, `.svg`) | 75 | — | Includes 55 PNGs (largely `docs/quality/screenshots/`) |

*Tooling note:* `cloc` / `tokei` were not used; counts were computed directly from the workspace tree.

### Markdown & Documentation Inventory (85 files)

- **Core / Active (KEEP / UPDATE):**
  - `README.md` (15,440 B, 207 L, `2026-12-29 ceb7a95`) — Main entry doc (**UPDATE**: contains drift, see below).
  - `docs/LOCAL_DEV_HANDOFF.md` (2,424 B, 34 L, `2026-12-29 ceb7a95`) — Active dev handoff (**KEEP / UPDATE**).
  - `docs/architecture/API_FRONTEND_BOUNDARIES.md` (2,492 B, 43 L, `2026-12-29 1cdb4dd`) — Boundary spec (**UPDATE**: #10 allowlist is now empty).
  - `packages/contracts/README.md` (808 B, 15 L, `2026-12-29 1cdb4dd`) — Contracts README (**UPDATE**: #10 allowlist is now empty).
  - `docs/POC_AUDIT_AND_ARCHITECTURE.md` (15,690 B, 222 L, `2026-12-29 a85f7f4`), `docs/POC_TO_MVP_GATES.md` (12,414 B), `docs/GITHUB_TO_CLOUDFLARE_RUNBOOK.md` (12,462 B), `docs/MVP_REFINEMENT_BACKLOG.md` (10,436 B), `docs/UX_UI_AUDIT.md` (8,359 B), `docs/business/THREE_ENGINES_AND_GUARDRAILS.md` (3,817 B), `docs/mvp/*` (3 files), `docs/ops/CLOUDFLARE_PREP.md` (6,277 B), `docs/privacy/KYC_RETENTION.md` (1,190 B), `OPEN_REGULATORY_QUESTIONS.md` (4,693 B), `REGULATORY_SOURCES.md` (3,933 B).
- **Historical AI Studio / Sprint / Quality Logs (ARCHIVE or DELETE — 66 files):**
  - 9 root-level historical reports (`ACCESSORY_RESEARCH.md`, `COMPETITIVE_BENCHMARK.md`, `FEATURE_GAP_ANALYSIS.md`, `IMPLEMENTATION_REPORT.md`, `PARTNER_NETWORK_NOTES.md`, `PRODUCT_ROADMAP.md`, `TECHNICAL_AUDIT.md`, `TEST_REPORT.md`).
  - 31 files in `docs/quality/*.md` (`2026-12-29 a85f7f4`) + screenshots.
  - 15 files in `docs/sprints/*.md` (`ROADMAP.md`, `S0-02.md`..`S0-15.md`).
  - 5 files in `docs/ui/*.md`, 1 in `docs/mobile/fix-log.md`, 7 in `.ui-audit/*.md`.

### Dead Weight & Drift

- **Committed build artifact:** `dist-server/server.js` (252 KB) is tracked in git (`git ls-files dist-server/server.js`) and changes on every `npm run build`.
- **Unignored / local env:** `.env` exists locally (2,709 B) and is properly gitignored (`.gitignore:7`). `.blakty-data/` and `dist/` are gitignored. No `*.bak` or `*~` files found.
- **README / Doc Drift:**
  - `README.md:97` claims `@google/genai ^2.4.0` is installed in `package.json`; it has already been removed (`package.json:19-49`).
  - `README.md:84` and `docs/LOCAL_DEV_HANDOFF.md:7` cite `71 tests`; `npm test` now has **78 tests** (including `tests/complianceFailClosed.test.ts`).
  - `docs/architecture/API_FRONTEND_BOUNDARIES.md:27` and `packages/contracts/README.md:11-15` still describe the `server/** -> src/**` legacy allowlist, which was emptied in commit `47918cd`.
  - `package.json:2` still uses `"name": "react-example"`.
  - `TODO` / `FIXME` density: **57** occurrences across `src/`, `server/`, `packages/`, `tests/`.

---

## 2. Architecture & Code Quality

### Module Boundaries & Dependency Direction

- **Enforced by `scripts/check-architecture-boundaries.mjs`:**
  - `packages/contracts/**` has **0** external dependencies and **0** imports from `src/` or `server/`.
  - `server/**` imports shared types/domain logic exclusively from `packages/contracts/**` (`legacyApiImports` allowlist is empty as of `47918cd`).
  - `src/**` never imports from `server/**`; `src/lib/*` and `src/types/*` keep thin re-export shims to `packages/contracts/*` for backward compatibility.
- **Runtime Split-Brain (Core Architectural Defect):**
  - Storefront (`src/App.tsx:118-243`, `src/components/TrackingPortalSection.tsx`) persists orders, cart, pricing, and transactions exclusively in browser `localStorage` (`blakty_orders_v3`, `blakty_pricing_v1`, etc.).
  - Express API (`server/createApp.ts:415-450`, `server/partnerNetworkRoutes.ts:280-315`) persists to `.blakty-data/store.json` and `.blakty-data/network-store.json` (in-memory + JSON file). They do **not** share orders or pricing.

### Main User Path End-to-End

1. `src/main.tsx:17` mounts `src/App.tsx` (no `ErrorBoundary`).
2. `src/App.tsx:83-90` routes via `window.location.pathname` (`/`, `/admin`, `/graveur`, `/partenaires`, `/trouver-un-graveur`) using `pushState`.
3. Storefront customer configures a plate (`StepUnifiedConfigurator` / `GuidedOrderJourney`), checks eligibility (`src/lib/eligibilityEngine.ts`), optionally runs `CarteGriseWizard` (which *does* talk to `/api/carte-grise/*`), and checks out into `localStorage` (`src/App.tsx:144-227`).
4. Admin (`/admin/settings`) authenticates against `POST /api/auth/login` (`server/createApp.ts:878`) and manages `ServerOrderRecord`s in `.blakty-data/store.json` (`server/createApp.ts:1296`).

### Duplication & Dead Code Hotspots

- **Dual engines & schemas:**
  - Pricing: `src/data/pricingConfig.ts` (storefront) vs `packages/contracts/pricingEngine.ts` (server).
  - Order workflows: `src/lib/documentWorkflow.ts` (8-state) vs `packages/contracts/orderWorkflow.ts` (11-state `OrderOpsStatus`).
- **7 unused top-level components** in `src/components/`: `AdminDashboard.tsx` (2,172 LOC), `CheckoutFunnel.tsx` (1,163 LOC), `AccessoriesSection.tsx`, `CodeExportSection.tsx`, `ColorPaletteSection.tsx`, `ComplianceAuditSection.tsx`, `TypographySection.tsx`.

### God Files (>500 LOC) & God Functions (>80 LOC)

- **27 files >500 LOC** and **62 functions >80 LOC**. Top offenders:
  - `src/components/AdminDashboard.tsx` (2,172 LOC; `AdminDashboard` at `:247`, 1,925 LOC — **unused**)
  - `server/partnerNetworkRoutes.ts` (1,876 LOC; `mountPartnerNetworkRoutes` at `:267`, 1,609 LOC)
  - `server/createApp.ts` (1,734 LOC; `createBlaktyApp` at `:329`, 1,405 LOC)
  - `src/components/admin/AdminSettingsPage.tsx` (1,283 LOC; `:52`, 1,231 LOC)
  - `src/components/CheckoutFunnel.tsx` (1,163 LOC; `:72`, 1,091 LOC — **unused**)
  - `src/components/MoroccoInteractiveMap.tsx` (1,018 LOC; `:205`, 813 LOC)
  - `src/App.tsx` (975 LOC)
  - `server/carteGriseRoutes.ts` (935 LOC; `mountCarteGriseRoutes` at `:318`, 617 LOC)

### Type Safety & Static Analysis

- `tsconfig.json` has **no `"strict": true`** (relies on loose defaults).
- **23** occurrences of `any` / `@ts-ignore` / `@ts-expect-error` across `src/`, `server/`, `packages/`, `tests/`.
- **No ESLint, Biome, or Prettier** installed; `npm run lint` runs `check-architecture-boundaries.mjs && check-openapi.mjs && tsc --noEmit` (`package.json:13`).

---

## 3. Security

- **Secrets & `.env`:** `.env` is gitignored (`.gitignore:7`). `SESSION_SECRET` and `ADMIN_PASSCODE` are read from env; passwords/PINs use salted `scrypt` (`server/security.ts:31-47`) and HS256 JWTs (`jose`).
- **Production Fail-Fast Bypass (`server.ts:13-29`):** When `NODE_ENV=production` and `STRICT_PROD_CONFIG !== 'true'`, `server.ts` generates a **random ephemeral `SESSION_SECRET`** per process and passes `retentionKycDays: 0`, bypassing the fail-fast guards in `server/createApp.ts:335-346` and `server/security.ts:98-100`.
- **AuthN / AuthZ:**
  - Admin endpoints (`/api/admin/*`) enforce `requireAuth` + `requireRoles`.
  - Partner network endpoints enforce `requireNetworkAuth` except intentionally public routes (`/api/network/config`, `/api/network/partners`, `/api/network/workshops/discover`, `/api/network/orders` creation, `/api/network/orders/:id/status`, `/api/network/orders/:id/advance-cascade`).
  - `POST /api/orders` (`server/createApp.ts:694`) is public (customer checkout) and enforces server-side pricing (`calculateAuthoritativePriceSnapshot`), server-side KYC (`computeServerKycRequired`), and fail-closed plate compliance (`evaluatePlateCompliance`).
  - `POST /api/network/auth/pilot-partner-session` (`server/partnerNetworkRoutes.ts:820`) is gated by `ENABLE_PILOT_DEMO_AUTH` and non-prod.
- **Input Validation & OWASP Top 10:**
  - **SSRF:** `server/security.ts:106+` validates webhook URLs with DNS resolution & private IP blocking.
  - **XSS / CSV Injection:** `src/lib/escapeHtml.ts` and `sanitizeCsvCell` (`packages/contracts/orderWorkflow.ts:210`) mitigate HTML and formula injection.
  - **Rate Limiting:** `express-rate-limit` and `helmet` are wired in `server/createApp.ts:5-7`.
  - **Missing AV / Real KYC Storage:** KYC files are written to local disk (`.blakty-data/kyc-vault/`) without antivirus scanning or encrypted object storage.
- **Dependency CVEs:** `npm audit --json` failed with `ENOLOCK` because only `bun.lock` exists (no `package-lock.json`). **Tooling gap:** no automated CVE scan is running in CI.

---

## 4. Tests & Quality Gates

- **Test Inventory:**
  - **16** `tests/*.test.ts` files + **4** `tests/*.mjs`/`*.ts` Playwright/CDP visual/acceptance scripts (**8,630 total LOC** across `tests/`).
  - Runner: Node native test runner via `tsx --test tests/*.test.ts` (`package.json:16`), **78 tests** passing in last local run (from `#12` verification).
  - No coverage tool (`c8` / `--experimental-test-coverage`) configured in `package.json`.
- **CI (`.github/workflows/ci.yml`):**
  - Triggers on `push` / `pull_request` to `main` and `dev`.
  - Runs `bun install --frozen-lockfile`, `bun run lint`, `bun run test`, `bun run build`.
  - Missing: secret scanning (Gitleaks), dependency audit, Playwright E2E, and `strict` TypeScript.
- **Hooks:** No `.husky/` or pre-commit hooks present.

---

## 5. Dependencies & Build

- **Dependency Hygiene (`package.json`):**
  - **19** `dependencies`, **8** `devDependencies`.
  - Build/type tools (`vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@types/cors`) are misplaced in `dependencies` instead of `devDependencies` (`package.json:22-37`).
- **Lockfile & Runtime Pinning:**
  - `bun.lock` is present; no `package-lock.json`, no `.nvmrc` / `engines` field in `package.json`.
- **Build & Bundle Size:**
  - `npm run build` (`vite build && npm run build:server`) succeeds: `dist/` is **3.1 MB** (main JS chunk `1,084.16 kB` / `273.83 kB` gzip — triggers Vite >500 kB chunk warning), `dist-server/server.js` is **285.3 KB** (tracked in git).
  - `vite.config.ts:15-26` copies raw `src/assets/` into `dist/src/assets/` on every build.

---

## 6. Product / UX (PM Hat)

- **Target User & JTBD:** Moroccan vehicle owners (B2C) and fleet/garages (B2B) ordering replacement/compliant license plates and accessories, plus independent engraver workshops joining the BLAKTY partner network, managed by an internal ops/KYC admin team.
- **Feature Maturity:**
  - **SHIPPED (POC-grade):** Plate configurator + deterministic SVG renderer (`PlateSvgRenderer.tsx`), 12-region interactive map (`MoroccoInteractiveMap.tsx`), vehicle eligibility advisor (`eligibilityEngine.ts`), Carte Grise upload/review wizard (`CarteGriseWizard.tsx`), Admin Governance & Order Ops (`/admin/settings`), Partner Network & Workshop Discovery (`/graveur`, `/partenaires`, `/trouver-un-graveur`), OpenAPI 3.1 + local Swagger UI (`/api-docs`).
  - **HALF-BUILT:** Storefront checkout & tracking (`App.tsx`, `TrackingPortalSection.tsx` — `localStorage`-only, disconnected from `/api/orders`); Partner KYC/payout ledger (JSON file persistence, no real payouts).
  - **STUB:** Online card payment (`src/lib/payments.ts` — CMI/gateway disabled), server OCR (`carteGriseWorkflow.ts` — specimen/filename hints only), WhatsApp notifications (click-to-chat URLs only), antivirus scanning.
  - **DEAD:** 7 unreferenced legacy components (`AdminDashboard.tsx`, `CheckoutFunnel.tsx`, etc.).
- **Friction & Telemetry:**
  - No `ErrorBoundary` in `src/main.tsx` (uncaught render error = white screen).
  - Zero product analytics / error telemetry (no Sentry, PostHog, or metrics endpoint).

---

## 7. Performance & Scalability

- **Blocking Sync I/O in Request Path:**
  - `server/createApp.ts:443`, `:768`, `:1423`; `server/partnerNetworkRoutes.ts:257`, `:308`; `server/carteGriseRoutes.ts:365` call `fs.writeFileSync` / `fs.readFileSync` synchronously inside Express handlers, blocking the Node event loop and rewriting the entire `store.json` / `network-store.json` on mutations.
- **Scalability:** Single-process in-memory + local JSON files cannot scale horizontally or run on stateless/edge runtimes (Cloudflare Workers).
- **Frontend Bundle:** 1.08 MB single JS bundle without route-level `React.lazy()` code splitting across `/`, `/admin`, `/graveur`, `/partenaires`, `/trouver-un-graveur`.

---

## 8. Legacy Files & Markdown Cleanup Plan

| File / Group | Type | Size / Count | Last Touched | Verdict | Reason | Merge Target |
| --- | --- | --- | --- | --- | --- | --- |
| `src/components/AdminDashboard.tsx` | TSX | 2,172 LOC | `2026-12-29` | **SAFE-DELETE** | Replaced by `src/components/admin/*`; 0 imports | — |
| `src/components/CheckoutFunnel.tsx` | TSX | 1,163 LOC | `2026-12-29` | **SAFE-DELETE** | Replaced by `src/components/journey/*`; 0 imports | — |
| 5 other unused `src/components/*.tsx` | TSX | ~1,200+ LOC | `2026-12-29` | **SAFE-DELETE** | `AccessoriesSection`, `CodeExportSection`, `ColorPaletteSection`, `ComplianceAuditSection`, `TypographySection` (0 imports) | — |
| `dist-server/server.js` | Build | 252 KB | `2026-12-29` | **SAFE-DELETE** | Generated build artifact; add `dist-server/` to `.gitignore` | — |
| `docs/sprints/*.md` | MD | 15 files | `2026-12-29` | **SAFE-DELETE** (or archive) | Historical Sprint 0 logs | — |
| `docs/quality/*.md` + screenshots | MD/PNG | 31 MD + PNGs | `2026-12-29` | **SAFE-DELETE** (or archive) | Historical AI Studio QA snapshots | — |
| Root audit/report MDs (8 files) | MD | ~38 KB | `2026-12-29` | **MERGE / ARCHIVE** | `TECHNICAL_AUDIT.md`, `TEST_REPORT.md`, `IMPLEMENTATION_REPORT.md`, `FEATURE_GAP_ANALYSIS.md`, etc. | `docs/POC_AUDIT_AND_ARCHITECTURE.md` |
| `README.md`, `docs/architecture/API_FRONTEND_BOUNDARIES.md`, `packages/contracts/README.md` | MD | 3 files | `2026-12-29` | **UPDATE-IN-PLACE** | Remove `@google/genai` ref, update test count (78), note empty #10 allowlist | — |

- **3-Bucket Summary:**
  - **SAFE-DELETE:** 7 unused TSX components (~4,500+ LOC), `dist-server/server.js`, and 46 historical sprint/quality docs (+ ~50 PNG screenshots).
  - **UPDATE-IN-PLACE:** `README.md`, `docs/LOCAL_DEV_HANDOFF.md`, `docs/architecture/API_FRONTEND_BOUNDARIES.md`, `packages/contracts/README.md`.
  - **MERGE-INTO-DOCS:** 8 root historical MDs into `docs/POC_AUDIT_AND_ARCHITECTURE.md` / `docs/mvp/ROADMAP.md`.
  - **Estimated reduction:** ~55 files and **>6,000 LOC** of dead code/docs removed.

---

## 9. Refactor Candidates — Ranked (Top 15)

1. **[BLOCKER / Stop-the-line] Replace JSON/localStorage persistence with PostgreSQL + Private Object Storage** — *Why:* Eliminates storefront/admin split-brain, multi-instance data loss, and sync `fs.writeFileSync` blocking. *Files:* `server/createApp.ts`, `server/partnerNetworkRoutes.ts`, `server/carteGriseRoutes.ts`, `server/migrations/001_partner_network.sql`, `src/App.tsx`. *Effort:* XL. *Risk:* High. *Prereqs:* #2 DB provisioning.
2. **[BLOCKER / Stop-the-line] Remove `server.ts` production guard bypass** — *Why:* `server.ts:13-29` allows prod boot with ephemeral `SESSION_SECRET` and `retentionKycDays: 0`. *Files:* `server.ts`, `server/createApp.ts`. *Effort:* S. *Risk:* Low. *Prereqs:* Env secrets configured.
3. **[BLOCKER / Stop-the-line] Complete CNDP / Loi 09-08 legal validation & KYC vault encryption/AV** — *Why:* Real customer CNI/Carte Grise cannot be collected legally without CNDP filing and encrypted private storage. *Files:* `server/carteGriseRoutes.ts`, `server/security.ts`, `docs/privacy/KYC_RETENTION.md`. *Effort:* L. *Risk:* High. *Prereqs:* Legal counsel (`TODO_LEGAL`).
4. **[HIGH] Wire storefront checkout & tracking (`src/App.tsx`, `TrackingPortalSection.tsx`) to `/api/orders`** — *Why:* Customer orders currently live only in `localStorage`. *Files:* `src/App.tsx`, `src/components/TrackingPortalSection.tsx`, `src/components/journey/StepCheckout.tsx`. *Effort:* L. *Risk:* Medium. *Prereqs:* Candidate #1.
5. **[HIGH] Split God-files in `server/` (`createApp.ts`, `partnerNetworkRoutes.ts`, `carteGriseRoutes.ts`)** — *Why:* 1,734 + 1,876 + 935 LOC files mix routing, auth, validation, and persistence. *Files:* `server/*.ts`. *Effort:* L. *Risk:* Medium. *Prereqs:* Existing HTTP integration tests.
6. **[HIGH] Enable TypeScript `"strict": true` incrementally & add ESLint + Gitleaks in CI** — *Why:* `tsconfig.json` lacks `strict`; no linter or secret scanner runs in CI. *Files:* `tsconfig.json`, `package.json`, `.github/workflows/ci.yml`. *Effort:* M. *Risk:* Medium. *Prereqs:* None.
7. **[HIGH] Add dependency vulnerability scanning (`bun` audit or `package-lock.json` + `npm audit`)** — *Why:* `npm audit` currently fails with `ENOLOCK`. *Files:* `package.json`, `.github/workflows/ci.yml`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
8. **[MEDIUM] Delete 7 dead legacy components & untrack `dist-server/server.js`** — *Why:* Removes ~4,500 LOC of dead UI code and noisy build diffs. *Files:* `src/components/AdminDashboard.tsx`, `CheckoutFunnel.tsx`, `.gitignore`, `dist-server/server.js`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
9. **[MEDIUM] Unify dual pricing & workflow engines** — *Why:* Eliminate drift between `src/data/pricingConfig.ts` and `packages/contracts/pricingEngine.ts`, and between `documentWorkflow.ts` and `orderWorkflow.ts`. *Files:* `src/data/pricingConfig.ts`, `packages/contracts/pricingEngine.ts`, `src/lib/documentWorkflow.ts`, `packages/contracts/orderWorkflow.ts`. *Effort:* M. *Risk:* Medium. *Prereqs:* Candidate #4.
10. **[MEDIUM] Add React `ErrorBoundary` and route-level `React.lazy()` code splitting** — *Why:* Prevents blank-screen crashes and shrinks the 1.08 MB initial JS bundle. *Files:* `src/main.tsx`, `src/App.tsx`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
11. **[MEDIUM] Move build-time packages out of `dependencies` into `devDependencies` & rename `package.json`** — *Why:* `vite`, `@tailwindcss/vite`, `@types/cors` are in `dependencies`; name is `react-example`. *Files:* `package.json`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
12. **[MEDIUM] Refactor oversized active UI components (`AdminSettingsPage.tsx`, `MoroccoInteractiveMap.tsx`, `StepVehicle.tsx`)** — *Why:* 700–1,283 LOC components are hard to maintain and test. *Files:* `src/components/**`. *Effort:* M. *Risk:* Medium. *Prereqs:* Visual acceptance scripts.
13. **[LOW] Consolidate 85 Markdown files & fix README/docs drift** — *Why:* Reduces onboarding confusion and stale claims (`@google/genai`, `71 tests`, #10 allowlist). *Files:* `README.md`, `docs/**`, root `*.md`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
14. **[LOW] Add structured test coverage reporting & pin Node/Bun engines** — *Why:* No visibility into untested branches; runtime version unpinned. *Files:* `package.json`, `.github/workflows/ci.yml`. *Effort:* S. *Risk:* Low. *Prereqs:* None.
15. **[LOW] Add lightweight observability (health metrics, client error reporting)** — *Why:* Zero visibility into production frontend/API errors. *Files:* `src/main.tsx`, `server/createApp.ts`. *Effort:* M. *Risk:* Low. *Prereqs:* Candidate #1.

---

## 10. Phased Plan Proposal

| Phase | Goal | Exit Criteria | Rough Effort |
| --- | --- | --- | --- |
| **Phase 0: Safety Net** | Enforce strict quality gates before refactoring (#6). | `tsconfig.json` `strict: true` (or per-package), ESLint + secret scan + CVE audit in CI, `engines` pinned, backup git tag created. | **2–3 days** |
| **Phase 1: Stop-the-Line Security & Correctness** | Eliminate prod config bypass and prepare real KYC/data compliance (#1, #2, #4). | `server.ts` fails fast on missing prod secrets; `STRICT_PROD_CONFIG` bypass removed; PostgreSQL + private object store wired; CNDP `RETENTION_KYC_DAYS` confirmed. | **1–2 weeks** |
| **Phase 2: Legacy File & Markdown Cleanup** | Remove dead code, tracked build outputs, and doc drift. | 7 unused TSX components & `dist-server/server.js` removed; historical docs archived/pruned; `README.md` & boundary docs accurate. | **1–2 days** |
| **Phase 3: Structural Refactors** | Unify storefront/API and split server/UI monoliths (#3, #9). | Storefront checkout/tracking backed by `/api/orders`; single pricing/workflow engine; `createApp.ts` & `partnerNetworkRoutes.ts` split into domain routers/services. | **1.5–2 weeks** |
| **Phase 4: Product Polish & DX** | Improve resilience, bundle size, and observability. | `ErrorBoundary` in `src/main.tsx`; route-level `React.lazy` splitting (<500 kB initial chunk); coverage threshold in CI; basic error telemetry. | **3–5 days** |
