# BLAKTY — MVP Refinement Backlog

> Effort key: **S** = ≤ 0.5 day · **M** = 1–2 days · **L** = 3–5 days · **XL** = 1–2 weeks.
> Every item ties directly to verified gaps in [`POC_AUDIT_AND_ARCHITECTURE.md`](POC_AUDIT_AND_ARCHITECTURE.md), [`POC_TO_MVP_GATES.md`](POC_TO_MVP_GATES.md), and [`UX_UI_AUDIT.md`](UX_UI_AUDIT.md).

---

## P0 — Launch Blockers (Must Ship Before Any Live Customer Traffic)

| ID | Task | Acceptance Criteria | Dependencies | Effort | Gate(s) |
| --- | --- | --- | --- | --- | --- |
| **P0-01** | **Unify storefront with server API (kill split-brain)** | `App.tsx`, `StepCheckout.tsx`, `EshopSection.tsx`, and `TrackingPortalSection.tsx` read prices from `GET /api/pricing/public`, quote via `POST /api/pricing/quote`, and submit orders via `POST /api/orders` (with customer KYC upload). Remove `localStorage` order/pricing persistence (keep cart only). | P0-03 | **L** | C-1, C-3, Q-4 |
| **P0-02** | **Consolidate duplicate engines & schemas** | Delete legacy `computeOrderPricingSnapshot` (`src/data/pricingConfig.ts`), unify `OrderRecord`/`ServerOrderRecord` and 8-state vs 11-state workflows onto `src/lib/pricingEngine.ts`, `src/lib/orderWorkflow.ts`, and `src/types/adminPlatform.ts`. | None | **M** | C-1, C-3 |
| **P0-03** | **Fix `npm run start` & split Express/Node or port to Cloudflare Workers (Hono)** | Choose target runtime: compile Express backend with `esbuild`/`tsc` for Node container **OR** port 26 routes to Hono on Cloudflare Workers (per `GITHUB_TO_CLOUDFLARE_RUNBOOK.md`). Remove `node server.ts` breakage. | Decision: Node vs Workers | **L** | R-3 |
| **P0-04** | **Replace `.blakty-data/store.json` with managed DB + migrations** | Implement D1/SQLite (or PostgreSQL) schema + versioned migrations for `pricing_configs`, `pricing_history`, `platform_settings`, `admin_accounts`, `orders`, `order_transitions`, `kyc_documents`, `audit_logs` (append-only, **no 300-row cap**), `idempotency_keys`. Remove `seedOrders()` from prod. | P0-03 | **XL** | R-1, S-8 |
| **P0-05** | **Move KYC vault to encrypted private object storage + malware scan** | Replace local `.blakty-data/kyc-vault/` with private R2/S3 bucket (zero public access). Stream uploads directly or via presigned PUT (≤ 10 MB; drop global `15mb` JSON parser), verify magic bytes + run antivirus scan before setting `uploaded`, keep ≤ 120s signed GET + `no-store`. | P0-03, P0-04 | **L** | S-1, S-3, S-5 |
| **P0-06** | **Harden auth, sessions, rate limiting & security headers** | Hard-fail startup in prod when `SESSION_SECRET` is missing; add per-user password invite/reset flow + MFA for `admin`/`operator_kyc`; server-side session revocation list; rate limits on `/api/auth/*`, `/api/orders`, `/api/kyc/signed/*`; add CSP, HSTS, `X-Frame-Options`, CORS allowlist. | P0-04 | **L** | S-2, S-4, S-7 |
| **P0-07** | **Add `Idempotency-Key` & order/KYC transaction locking** | `POST /api/orders` requires unique `Idempotency-Key` preventing duplicate orders on retry; DB transaction guards concurrent status transitions and KYC decisions. | P0-04 | **M** | C-4, C-3 |
| **P0-08** | **Implement real customer order lookup (secure, no PII leak)** | Replace `localStorage` lookup in `TrackingPortalSection.tsx` with rate-limited server endpoint requiring **order ref (`BK-...`) + phone verification code (OTP or last-4 check)** returning minimal non-sensitive tracking data (never KYC files or full address). | P0-01, P0-06 | **M** | S-1, S-4 |
| **P0-09** | **Add React `ErrorBoundary`, structured logging & health DB check** | Wrap `App` & `AdminSettingsPage` in `ErrorBoundary` with recovery CTA; add JSON structured logger (redacting PII/tokens/passwords) + `X-Request-Id`; `/api/health` runs DB `SELECT 1`. | P0-04 | **S–M** | R-4, R-5 |
| **P0-10** | **Standardize lockfile, ESLint, strict TS & GitHub CI** | Pick ONE lockfile (`package-lock.json` or `bun.lock`), remove unused `@google/genai` & leftover template vars, add `"strict": true` in `tsconfig.json`, configure ESLint + Prettier + `gitleaks`, add GitHub Actions CI + PR previews. | None | **M** | S-6, Q-1, Q-2 |
| **P0-11** | **Automated KYC retention purge & DB backups** | Daily scheduled job deleting KYC objects older than `legal.kycRetentionDays` and logging immutable purge entries; configure automated daily encrypted backups + complete 1 restore drill. | P0-04, P0-05 | **M** | R-2, S-9 |
| **P0-12** | **Legal, CNDP (Loi 09-08) & Moroccan regulatory verification** | Populate real `ICE`, `IF`, `RC`, `RIB`, workshop address; submit CNDP F211/F112/F118 filings; formally validate Arrêté n° 640.26 `*`-flagged prefecture codes, W18, collection, moped & trailer rules; fix demo `specialKind: 'remorque'` seed bug in `server/createApp.ts`. | Founder / Legal | **L** (lead time external) | S-9 |
| **P0-13** | **True end-to-end smoke test (Storefront → DB → Admin)** | Single Playwright E2E test verifying checkout order creation, KYC upload, admin login, snapshot hash match, signed KYC access, status transition, and customer tracking reflection. | P0-01, P0-04, P0-05 | **M** | Q-4 |

---

## P1 — High-Leverage Polish (Strongly Recommended for Beta / Launch Quality)

| ID | Task | Acceptance Criteria | Dependencies | Effort |
| --- | --- | --- | --- | --- |
| **P1-01** | **Route-level code splitting & asset optimization** | `React.lazy()` `/admin/settings` and heavy modals (initial JS < 350 KB); convert 14 JPEGs (9.8 MB) to WebP/AVIF (`hero` ≤ 150 KB, e-shop ≤ 80 KB each); remove redundant raw copy of `src/assets/images` in `vite.config.ts`. | None | **M** |
| **P1-02** | **Delete 13 unused legacy components & split monoliths** | Remove dead files (`AdminDashboard.tsx`, `AdminPaymentsPanel.tsx`, `AdminPricingPanel.tsx`, `CheckoutFunnel.tsx`, `PlateConfigurator.tsx`, etc.); split `server/createApp.ts` (1,474 lines) and `AdminSettingsPage.tsx` (1,261 lines) by domain module. | P0-02 | **M** |
| **P1-03** | **Complete Arabic/RTL localization & RTL visual test sweep** | Translate `TrackingPortalSection.tsx`, `InfoLegalModal.tsx`, `HeaderModals.tsx` (and optionally admin UI) into Arabic; add `lang="ar"` RTL checks across `320px–1440px` to CI visual script. | None | **L** |
| **P1-04** | **Self-host key fonts & run WCAG AA contrast audit** | Bundle WOFF2 subsets for `Plus Jakarta Sans` / `Cairo` / `Barlow Condensed` (reduce Google CDN blocking); run axe-core on light & dark mode, fix any brass/stone contrast failures < 4.5:1. | None | **S–M** |
| **P1-05** | **Replace hardcoded hex colors with semantic design tokens** | Migrate repeated `bg-[#7A1F2B]`, `border-[#DDD2BC]`, etc. to Tailwind v4 `@theme` semantic tokens (`bg-burgundy`, `border-sand-border`), keeping zero blue enforced in lint/test. | None | **M** |
| **P1-06** | **Mobile Admin card layout & 44px touch targets** | Render order rows as compact stacked cards below `768px` instead of horizontal table scroll; enlarge secondary link/control hit areas to ≥ 44px; expand visual check to `360/375/414/1024px`. | None | **M** |
| **P1-07** | **Guided carte grise visual helper & client file UX** | Add annotated Moroccan carte grise diagram showing where to read series number, letter, and prefecture code; add drag-drop preview + rotate/crop + explicit max-size/blur guidance. | P0-05 | **M** |
| **P1-08** | **Real SPA router** | Replace manual `window.history.pushState` / `popstate` with lightweight router (e.g., React Router / TanStack Router) supporting `/admin/orders`, `/admin/pricing`, `/admin/settings/:tab`, `/track/:ref`. | P0-01 | **S–M** |
| **P1-09** | **Live payment provider integration (when contracted)** | Wire CMI / Payzone (or contracted Moroccan PSP) server checkout initiation, signed webhook routes (reusing `src/lib/payments.ts` logic), reconciliation alerts, and flip `onlineGatewayEnabled` only after live penny test. | P0-04, P0-07, merchant contract | **XL** |

---

## P2 — Post-MVP Roadmap

| ID | Task | Acceptance Criteria | Dependencies | Effort |
| --- | --- | --- | --- | --- |
| **P2-01** | **Server-side OCR for carte grise** | Replace filename regex stub in `vehicleDocumentParser.ts` with vetted private OCR pipeline (explicit user consent + CNDP compliance + zero data retention contract + manual confirmation step). | P0-05, P0-12 | **L** |
| **P2-02** | **Automated WhatsApp Business API & SMS notifications** | Replace `wa.me` manual links with official Meta WhatsApp Business API templates triggered on status transitions (opt-in tracked, delivery webhook logged). | P0-04, Meta approval | **M–L** |
| **P2-03** | **Outbound dropshipping & fulfillment webhooks** | Implement signed async queue dispatcher (Cloudflare Queues / retry + DLQ) for accessory supplier webhooks configured in `/admin/settings`. | P0-03, P0-04 | **M** |
| **P2-04** | **Carrier API integration (Cathedis / Amana)** | Auto-generate shipping labels, pull live tracking milestones into order timeline, surface SLA delay alerts in Admin. | Carrier contract | **L** |
| **P2-05** | **B2B Pro self-service portal** | Authenticated fleet accounts with negotiated volume tiers, batch CSV plate upload, monthly PDF invoicing (with verified ICE/IF/RC/TVA), and order approval workflow. | P0-04, P0-06, P0-12 | **XL** |
| **P2-06** | **Analytics & funnel observability (privacy-first)** | Cookieless conversion tracking (hero → map → eligibility/direct → KYC → order) honoring Loi 09-08 with zero third-party ad trackers. | P0-01 | **S** |

---

## Recommended Delivery Sequence (First 3 Sprints)

- **PR #1 (Immediate Hygiene & Unblocker):** Standardize lockfile, remove unused `@google/genai` & template vars, fix `seedOrders()` `specialKind: 'remorque'` bug, delete 13 dead legacy components, add `"strict": true` + ESLint + `gitleaks` CI workflow + `.env.example` `SESSION_SECRET`.
- **Sprint 1 (Core Architecture):** P0-02 (consolidate engines/schemas) → P0-03 (compile Node or scaffold Hono Worker) → P0-04 (D1/Postgres schema + migrations + durable audit log).
- **Sprint 2 (Security & Unification):** P0-05 (R2 private KYC vault + malware scan) → P0-06 (hardened auth/rate limits/headers) → P0-01 + P0-07 + P0-08 (connect storefront checkout & tracking to real API with idempotency).
- **Sprint 3 (Launch Readiness):** P0-09 (ErrorBoundary/logging) → P0-11 (retention purge + backups) → P0-13 (full E2E smoke test) → P1-01 (WebP + lazy split) → P0-12 legal/CNDP go-live sign-off.
