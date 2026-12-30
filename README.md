# BLAKTY — Proof of Concept (POC)

> **DISCLAIMER — POC / NON-PRODUCTION**
>
> This repository is a **Proof of Concept (POC) prototyped ("vibed") in Google AI Studio**.
> It is **NOT cleared for live customer PII/KYC (carte grise / CNI), real monetary payments, or public commercial launch**.
>
> Specifically:
> - The **customer storefront** (`src/App.tsx`, `src/components/journey/*`, `src/components/TrackingPortalSection.tsx`) still reads/writes **`localStorage` only** and is **disconnected** from the Express backend API (`/api/*`).
> - The **admin console** (`/admin/settings`, `src/components/admin/*`) persists to a **local single-process JSON file** (`.blakty-data/store.json`) and a **local filesystem folder** (`.blakty-data/kyc-vault/`), not a managed database or encrypted private object store.
> - **Online card payment**, **server OCR**, **automated WhatsApp sending**, **antivirus scanning**, **rate limiting**, **CNDP filings (Loi n° 09-08)**, and **several Moroccan regulatory annexes** are `UNVERIFIED / TODO`.
> - **Regulatory caution:** BLAKTY is an independent private workshop concept, **not** an official NARSA or government portal. Details referenced under *Arrêté n° 640.26* (BO n° 7531), special plates (W18, collection, remorque), and prefecture codes flagged with `*` must be formally confirmed against primary official texts before production use.

---

## Documentation Suite (POC → MVP Transition)

| Document | Purpose |
| --- | --- |
| [`docs/POC_AUDIT_AND_ARCHITECTURE.md`](docs/POC_AUDIT_AND_ARCHITECTURE.md) | Forensic architecture audit, runtime split-brain analysis, routes, mocks/stubs, debt, and Mermaid state/data diagrams |
| [`docs/POC_TO_MVP_GATES.md`](docs/POC_TO_MVP_GATES.md) | Mandatory Pass/Fail release gates (Security & Privacy, Commerce & Integrity, Reliability & Data, Quality) |
| [`docs/GITHUB_TO_CLOUDFLARE_RUNBOOK.md`](docs/GITHUB_TO_CLOUDFLARE_RUNBOOK.md) | GitHub readiness, Cloudflare target architecture (Pages / Workers / D1 / R2 / KV), CI/CD, DNS/TLS cutover, and rollback |
| [`docs/UX_UI_AUDIT.md`](docs/UX_UI_AUDIT.md) | Mobile-first audit (320px–1440px), RTL/Arabic legibility, zero-blue design token discipline, cognitive load, KYC UX, and LCP/bundle bottlenecks |
| [`docs/MVP_REFINEMENT_BACKLOG.md`](docs/MVP_REFINEMENT_BACKLOG.md) | Prioritized P0 (launch blockers) / P1 (high-leverage polish) / P2 (post-MVP) backlog with acceptance criteria & effort |
| [`docs/mvp/POC_TO_MVP_GAP_ANALYSIS.md`](docs/mvp/POC_TO_MVP_GAP_ANALYSIS.md) | Gap analysis POC → MVP : architecture, sécurité, data, conformité, tests |
| [`docs/mvp/MVP_SCOPE.md`](docs/mvp/MVP_SCOPE.md) | Périmètre MVP, critères d’acceptation et KPIs |
| [`docs/mvp/ROADMAP.md`](docs/mvp/ROADMAP.md) | Feuille de route M0 → M4 avec dépendances |
| [`docs/ops/CLOUDFLARE_PREP.md`](docs/ops/CLOUDFLARE_PREP.md) | Architecture cible Cloudflare, secrets, CORS, rollback et checklist |
| [`docs/business/THREE_ENGINES_AND_GUARDRAILS.md`](docs/business/THREE_ENGINES_AND_GUARDRAILS.md) | Structuration Blakty Commerce, Business et Services et garde-fous NARSA/CNDP/catalogue |
| [`docs/architecture/API_FRONTEND_BOUNDARIES.md`](docs/architecture/API_FRONTEND_BOUNDARIES.md) | Ownership et règles de dépendance entre frontend, API et contrats |
| [`docs/LOCAL_DEV_HANDOFF.md`](docs/LOCAL_DEV_HANDOFF.md) | Reprise locale, état validé de `dev` et ordre des prochains travaux |

Prior AI Studio working reports have been archived under [`docs/archive/`](docs/archive/) and [`docs/ARCHIVE.md`](docs/ARCHIVE.md).

---

## From POC (Google AI Studio) to MVP

BLAKTY started as a rapid prototype built with vibe coding in Google AI Studio. The POC is now being refactored incrementally toward a maintainable MVP foundation; it is still **not production-ready**.

- API/frontend ownership is documented and guarded through `packages/contracts` and `npm run check:boundaries`.
- OpenAPI 3.1 documents all **68 backend method/path operations**; `npm run check:openapi` checks route parity, references, and standard error responses. Swagger UI is local-only and disabled in production.
- NARSA is not accessed without authorization. CNDP / Loi n° 09-08 obligations and regulatory references still require formal validation; do not use real customer PII/KYC.
- Verified at technical baseline `4596616` / Phase 2 cleanup: **78 tests pass** and the frontend/server build succeeds.

Run the local review checks:

```bash
npm run lint
npm run check:boundaries
npm run check:openapi
npm test
npm run build
```

## Architecture API agnostique (options gratuites)

Keep the API contract independent of the runtime. Cloudflare Workers Free is a candidate for lightweight edge routes; its Free plan has a **10 ms CPU limit per invocation** (`TODO_VERIFY` against current plan docs before choosing it). The current Express server uses Node filesystem APIs and is not directly deployable to Workers.

For heavier Node workloads such as PDF/CSV processing, evaluate a Node/container runtime such as Render Free, or Fly.io only after confirming current free/trial eligibility (`TODO_VERIFY`). Pairing a runtime with managed PostgreSQL free tiers such as Neon Free or Supabase Free is another candidate. These runtimes avoid the Workers-specific 10 ms CPU cap, but have their own CPU, sleep, storage, quota, and retention limits; free-plan availability and suitability for private KYC must be verified before adoption. No provider or production deployment is selected by this POC.

---

## Actual Tech Stack (Verified from `package.json`)

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| Frontend UI | React + TypeScript | `react` `^19.0.1`, `typescript` `^7.0.2`, JSX transform `react-jsx` |
| Bundler | Vite | `vite` `^8.3.0`, `@vitejs/plugin-react` `^6.1.1` |
| Styling | Tailwind CSS v4 | `tailwindcss` `^4.3.3`, `@tailwindcss/vite` `^4.3.3` (BLAKTY burgundy/ivory/sand/charcoal/olive palette — **no blue in UI**) |
| Icons | Lucide React | `lucide-react` `^0.546.0` |
| Dev/POC Backend | Express | `express` `^4.21.2`, `dotenv` `^17.2.3`, `tsx` `^4.21.0` |
| Persistence (POC) | Browser `localStorage` (storefront) + local JSON file `.blakty-data/store.json` (admin API) | **No database driver or ORM installed** |
| Tests | Node native test runner via `tsx --test` + custom CDP/Chromium scripts | `tests/*.test.ts`, `tests/*.mjs` |
| Lockfile | `bun.lock` present | **No `package-lock.json` present** (`UNVERIFIED / TODO` lockfile standardization) |

---

## Repository Folder Map

```text
.
├── server.ts                         # Express entry point (mounts Vite middleware in dev, dist/ in prod)
├── server/
│   └── createApp.ts                  # 1,474-line modular Express API (auth, pricing, orders, KYC vault, exports)
├── src/
│   ├── main.tsx                      # React root mount (no ErrorBoundary)
│   ├── index.css                     # Tailwind v4 @theme tokens (strict NO-BLUE palette)
│   ├── App.tsx                       # Shell, routing (pushState /admin), storefront localStorage state
│   ├── assets/images/                # 14 JPEGs (9.8 MB uncompressed total)
│   ├── components/
│   │   ├── admin/                    # ACTIVE API-backed admin (/admin/settings): AdminAuthGate, AdminSettingsPage, AdminOrderOpsPanel
│   │   ├── journey/                  # ACTIVE guided flow: StepUnifiedConfigurator, GuidedOrderJourney, StepVehicle, StepEligibility, StepCheckout
│   │   ├── MoroccoInteractiveMap.tsx # Single authoritative 12-region SVG map (geoBoundaries ADM1)
│   │   ├── PlateSvgRenderer.tsx      # Deterministic SVG renderer (520×110, 300×210, 180×200 mm)
│   │   ├── EshopSection.tsx          # Accessories catalogue
│   │   ├── CartDrawer.tsx            # Cart drawer
│   │   ├── TrackingPortalSection.tsx # Order tracking & client portal (localStorage-only)
│   │   ├── HeaderModals.tsx          # B2B & contact modals
│   │   ├── InfoLegalModal.tsx        # Regulatory/FAQ/legal modal
│   │   ├── BlaktyFooter.tsx          # Footer with admin entry link
│   │   └── *.tsx                     # 13 UNUSED/LEGACY components (AdminDashboard, CheckoutFunnel, PlateConfigurator, etc.)
│   ├── data/                         # Morocco regions, geo paths, regulatory specs, legacy pricingConfig, eligibilityRules
│   ├── lib/                          # adminApiClient, pricingEngine, orderWorkflow, documentWorkflow, eligibilityEngine, payments, vehicleDocumentParser
│   └── types/                        # Parallel schemas: order.ts (storefront) & adminPlatform.ts (server/admin)
├── tests/                            # 5 unit/integration test suites + 4 headless Chromium visual/acceptance scripts
├── docs/                             # New CTO/architect transition docs + legacy docs/quality/ reports & screenshots
├── metadata.json                     # AI Studio metadata (still contains placeholder name & unused Gemini capability flag)
├── vite.config.ts                    # Vite config (copies raw src/assets into dist/src/assets on build)
├── tsconfig.json                     # TypeScript config (bundler resolution, allowImportingTsExtensions, noEmit)
└── .env.example                      # Env var template (no secrets)
```

---

## Local Setup

> **Requires:** Node.js 20+ (or Bun matching `bun.lock`) and `tsx` (included in `devDependencies`).

1. Install dependencies using the committed Bun lockfile:
   ```bash
   bun install --frozen-lockfile
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env
   ```
3. Set local development values in `.env` (never commit `.env`):
   - `ADMIN_PASSCODE` — optional strong local passcode overriding the one-time first-run setup screen.
   - `SESSION_SECRET` — set a local value from the template; never commit the value.
4. Start dev server (Express API + Vite middleware on port `3000`):
   ```bash
   npm run dev
   ```
5. Open:
   - Storefront: `http://localhost:3000/`
   - Client tracking section: `http://localhost:3000/#suivi-portal`
   - Admin governance & Order Ops: `http://localhost:3000/admin/settings`
   - API reference (development only): `http://localhost:3000/api-docs` (Swagger UI) or `http://localhost:3000/api-docs/openapi.json`

---

## Environment Variables

| Variable | Read By | Required in Prod? | Status in `.env.example` | Notes |
| --- | --- | --- | --- | --- |
| `PORT` | `server.ts` | Optional (default `3000`) | Present | TCP listen port |
| `NODE_ENV` | `server.ts`, `server/createApp.ts` | Yes (`production`) | Present | Enables fail-fast guards, HSTS, static `dist/` |
| `LOG_LEVEL` | `server/security.ts` | Optional (`info`) | Present | Pino log verbosity (`silent` in tests) |
| `SESSION_SECRET` | `server/createApp.ts` | **Yes (fail-fast)** | Present | Min 16 chars; HS256 JWT signing key (`jose`) |
| `ADMIN_PASSCODE` | `server/createApp.ts` | Conditional | Present | Compared via salted `scrypt` |
| `ENABLE_BOOTSTRAP` | `server/createApp.ts` | Optional (`false`) | Present | Allows `/api/auth/setup` in prod only if `ADMIN_PASSCODE` empty |
| `ENABLE_PILOT_DEMO_AUTH` | `server/createApp.ts` | Optional (`false`) | Present | Non-prod only; enables pilot partner demo session |
| `VITE_DEMO_OTP` | `TrackingPortalSection.tsx` | Optional (`false`) | Present | Non-prod demo OTP banner (no hardcoded PIN) |
| `CORS_ORIGINS` | `server/createApp.ts` | Optional | Present | Comma-separated allowlist (empty = same-origin) |
| `WEBHOOK_ALLOWLIST_HOSTS` | `server/security.ts` | Optional | Present | Optional SSRF hostname allowlist |
| `RETENTION_KYC_DAYS` | `server/security.ts` | **Yes (fail-fast)** | Present | `TODO_LEGAL` (integer `7..365`, pending CNDP ruling) |
| `DATABASE_URL` | Target Phase 2 | Not wired yet | Present | Reserved for PostgreSQL migration (`AUD-01`) |
| `GOOGLE_MAPS_API_KEY` | `server/workshopDiscoveryRoutes.ts` | Required for `/discover` | Present | Server-side Places key; returns `500` if unset |
| `VITE_GOOGLE_MAPS_API_KEY` | Client map component | Optional | Present | Browser-restricted Maps JS key |
| `VITE_GOOGLE_MAPS_MAP_ID` | Client map component | Optional (`DEMO_MAP_ID`) | Present | Cloud-styled Map ID |
| `GEMINI_API_KEY` | **Unused** | No | Present (legacy note) | `@google/genai` removed (`S0-08`) |
| `APP_URL` | Deployment metadata | Optional | Present | External URL reference |

---

## npm Scripts (`package.json`)

| Script | Command | Actual Status |
| --- | --- | --- |
| `npm run dev` | `tsx server.ts` | Working — serves Express `/api/*` + Vite SPA middleware on port 3000 |
| `npm run build:server` | `esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=dist-server/server.js` | Bundles Express server for production Node runtime |
| `npm run build` | `vite build && npm run build:server` | Builds frontend (`dist/`) and backend (`dist-server/server.js`) |
| `npm run start` | `node dist-server/server.js` | Production entrypoint (requires prior `npm run build`) |
| `npm run lint` | boundaries + OpenAPI check + `tsc --noEmit` | Architecture, HTTP route coverage, and TypeScript checks |
| `npm run check:boundaries` | `node scripts/check-architecture-boundaries.mjs` | API/frontend/contracts import guard |
| `npm run check:openapi` | `node scripts/check-openapi.mjs` | Validates OpenAPI 3.1 references and exact method/path coverage against `server/**` |
| `npm test` | `tsx --test tests/*.test.ts` | Unit and Express HTTP integration tests |
| `npm run preview` | `vite preview` | Static frontend only (no `/api/*` proxy) |
| `npm run clean` | `rm -rf dist dist-server server.js` | Utility cleanup |

Run automated unit + Express HTTP integration tests:
```bash
npm test
```

The Swagger UI and raw OpenAPI document are mounted only when `NODE_ENV` is not
`production`. Swagger UI assets load from jsDelivr; the raw JSON document is
served by the local API and has no external runtime dependency.

Run headless Chromium acceptance checks (requires Chromium/Playwright binary installed locally and prior `npm run build`):
```bash
node tests/e2e/flagshipMapAcceptance.mjs
npx tsx tests/e2e/adminSettingsVisualCheck.ts
```

---

## Known Critical Limitations (Summary)

1. **Split-brain persistence:** Storefront checkout & tracking use `localStorage`; admin uses `.blakty-data/store.json`. They do not share orders or pricing.
2. **Dual pricing engines, dual workflows, dual order schemas:** `src/data/pricingConfig.ts` vs `src/lib/pricingEngine.ts`; `src/lib/documentWorkflow.ts` vs `src/lib/orderWorkflow.ts`; `src/types/order.ts` vs `src/types/adminPlatform.ts`.
3. **No real database, object store, or backups:** Synchronous `fs.writeFileSync` and local disk vault cannot run safely on Cloudflare Workers/Pages or multi-instance containers.
4. **No live payment gateway, OCR, antivirus, rate limiting, or automated WhatsApp webhook:** All are `UNVERIFIED / TODO`.
5. **Broken `npm run start`:** Raw TypeScript entrypoint requires bundling/compiling before production execution.
6. **12 MB build / 1.1 MB JS bundle:** No route-level code splitting and 9.8 MB of uncompressed JPEGs duplicated by `vite.config.ts`.

---

## Documentation Index

- [`docs/POC_AUDIT_AND_ARCHITECTURE.md`](docs/POC_AUDIT_AND_ARCHITECTURE.md) — Forensic architecture audit & technical debt
- [`docs/architecture/API_FRONTEND_BOUNDARIES.md`](docs/architecture/API_FRONTEND_BOUNDARIES.md) — API / frontend / contracts dependency rules
- [`docs/LOCAL_DEV_HANDOFF.md`](docs/LOCAL_DEV_HANDOFF.md) — Local setup & next steps
- [`docs/ops/CLOUDFLARE_PREP.md`](docs/ops/CLOUDFLARE_PREP.md) — Target Cloudflare architecture & checklist
- [`docs/privacy/KYC_RETENTION.md`](docs/privacy/KYC_RETENTION.md) — KYC retention & CNDP tracking (`TODO_LEGAL`)
- [`packages/contracts/README.md`](packages/contracts/README.md) — Shared contracts & OpenAPI 3.1 boundary
