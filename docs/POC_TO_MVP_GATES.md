# BLAKTY — POC → MVP Release Gates

> **Rule:** **No production traffic, real customer carte grise / CNI uploads, or live monetary payments** until **100% of P0 gates** below report **PASS**.
> Status column reflects verified codebase state as of **2026-12-28** (`PASS (POC)` means verified in unit/integration tests for POC scope only, not yet cleared for production).

---

## Gate Summary

| Domain | Gates | Current Status |
| --- | --- | --- |
| 1. Security & Privacy (incl. Loi n° 09-08 / KYC) | 9 gates | **1 PASS (POC), 4 PARTIAL, 4 FAIL** |
| 2. Commerce & Integrity | 5 gates | **1 PASS (POC), 2 PARTIAL, 2 FAIL** |
| 3. Reliability & Data | 5 gates | **0 PASS, 1 PARTIAL, 4 FAIL** |
| 4. Quality & Release Verification | 5 gates | **2 PASS (POC), 2 PARTIAL, 1 FAIL** |

---

## 1. Security & Privacy Gates

| ID | Gate | Pass/Fail Criteria | Current Status | Owner | Verification Method |
| --- | --- | --- | --- | --- | --- |
| S-1 | **Private object storage (no public buckets)** | All KYC/carte grise files stored in encrypted private object storage (e.g., Cloudflare R2 private bucket / S3 SSE-KMS). Zero public URLs; served solely via short-lived signed URLs (≤ 120s) with `Cache-Control: private, no-store`. | **PARTIAL** (local disk vault + 120s HMAC URL implemented in `server/createApp.ts`; no cloud R2/S3 encryption at rest) | Platform / Infra | Bucket policy audit (`publicAccessBlock`), unsigned `GET` returns `403`, verify `no-store` header |
| S-2 | **Auth, password hashing & RBAC** | Per-user salted `scrypt`/`Argon2id` credentials, server-side RBAC enforced on every `/api/admin/*` route, password invite/reset flow, session revocation stored server-side, mandatory MFA for `admin` & `operator_kyc`. Fail startup if `SESSION_SECRET` is unset in prod. | **PARTIAL** (`scrypt`, `timingSafeEqual`, RBAC exist; missing per-user password setup/reset, MFA, session revocation list, and hard-fail on missing `SESSION_SECRET`) | Backend Lead | Auth integration suite + verify boot crashes without `SESSION_SECRET` in `NODE_ENV=production` |
| S-3 | **MIME, size, magic-byte & antivirus validation** | Upload endpoint rejects empty, oversized (> 10 MB), spoofed extension/MIME, and malformed magic bytes; streams file through antivirus/malware scanner (e.g., ClamAV worker or cloud scanning API) before marking `uploaded`. | **PARTIAL** (MIME + size + magic bytes verified in `orderWorkflow.ts`; **no antivirus scanner** — `UNVERIFIED / TODO`) | Security / Backend | EICAR test file rejected; oversized & disguised `.exe`/`.html` rejected with `400`/`415` |
| S-4 | **Rate limiting & brute-force protection** | Strict sliding-window limits on `/api/auth/login`, `/api/auth/setup`, `/api/orders`, `/api/kyc/signed/:token`, and global API IP limits; account lockout/backoff after failed logins. | **FAIL** (zero rate limiting in `server/createApp.ts`) | Platform / Security | Automated burst test returns `429 Too Many Requests` with `Retry-After` |
| S-5 | **Request size & parser hardening** | Default JSON body limit ≤ `100 KB`; KYC uploads use multipart streaming or presigned direct-to-R2 PUT (remove global `express.json({ limit: '15mb' })` at `server/createApp.ts:496`). | **FAIL** (global 15 MB JSON parser active on all routes) | Backend Lead | Send 2 MB JSON to `/api/pricing/quote` and assert `413 Payload Too Large` |
| S-6 | **Secret hygiene & repo scanning** | Zero hardcoded secrets or default passwords in repo; `.env*` ignored except `.env.example`; GitHub secret scanning + push protection enabled; remove unused `GEMINI_API_KEY` if not needed. | **PASS (POC)** (no hardcoded secrets found; `.gitignore` covers `.env*` & `.blakty-data/`; GitHub scanning `UNVERIFIED / TODO`) | Security / DevOps | `gitleaks` CI step + GitHub Push Protection active |
| S-7 | **HTTP security headers & CORS** | Explicit CSP, HSTS (prod), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options` / `frame-ancestors`, strict origin allowlist for API CORS. | **PARTIAL** (only `nosniff` and `Referrer-Policy` set at `server/createApp.ts:499–502`) | Platform / Security | `curl -I` header check + automated header assertion test |
| S-8 | **Durable, tamper-evident audit logs** | Every admin login, role change, pricing edit, order transition, KYC view/decision/purge recorded in append-only DB table with actor, role, IP/requestId, timestamp, and before/after diff. **Zero silent truncation.** | **FAIL** (`server/createApp.ts:417` truncates `auditLogs` at **300 entries** in `store.json`) | Backend / Compliance | Insert 500 events and verify all 500 persist and are queryable |
| S-9 | **CNDP / Loi n° 09-08 & regulatory sign-off** | Formal CNDP filings completed (F211 / F112 if CNI / F118 if hosted outside Morocco), published privacy notice & CGV with real ICE/IF/RC/address, automated KYC retention purge job running daily, legal sign-off on Arrêté n° 640.26 plate rules & `*`-flagged prefecture codes. | **FAIL / UNVERIFIED / TODO** (`defaultPlatformSettings()` holds placeholder legal IDs and pending CNDP note) | Legal / Founder | Signed compliance dossier & automated purge test verified |

---

## 2. Commerce & Integrity Gates

| ID | Gate | Pass/Fail Criteria | Current Status | Owner | Verification Method |
| --- | --- | --- | --- | --- | --- |
| C-1 | **Single server-authoritative pricing engine** | Delete duplicate `src/data/pricingConfig.ts` calculation path; storefront quotes exclusively via `/api/pricing/public` and `/api/pricing/quote`; client-submitted totals are always ignored on `POST /api/orders`. | **FAIL** (two separate engines exist; storefront never calls server API) | Full-Stack Lead | Tamper payload `totalDh: 1` from real checkout UI; verify DB order records authoritative total |
| C-2 | **Immutable order price snapshots** | Every order stores a frozen, hashed `priceSnapshot` (line items, zone, VAT, promo, discount, tariff version, effective window, `lockedAt`). Subsequent pricing updates never mutate historical orders. | **PASS (POC)** (verified in `tests/orderOpsAndPricingServer.test.ts` on backend; DB trigger/immutability constraint still `TODO`) | Backend Lead | Edit tariff after order creation; re-read order from DB and assert hash & total identical |
| C-3 | **Deterministic order & KYC state machine** | Single unified state machine across API, admin, and customer tracking portal (remove legacy `OrderTrackingStatus` & 8-state mismatch). Enforce KYC gate and mandatory reason on reject/cancel inside DB transactions. | **PARTIAL** (11-state machine tested in `src/lib/orderWorkflow.ts`; storefront still uses legacy `OrderTrackingStatus` enum) | Full-Stack Lead | Transition matrix unit test + API concurrency test with parallel transitions |
| C-4 | **Idempotency & duplicate order protection** | `POST /api/orders` and payment webhooks require `Idempotency-Key` (stored with unique DB constraint) so network retries never create duplicate orders, charges, or stock decrements. | **FAIL** (no idempotency key support on `POST /api/orders`; payment webhooks not mounted) | Backend Lead | Replay identical `POST /api/orders` twice with same key; assert single order ID returned |
| C-5 | **Live payment provider & webhook security** | Merchant contract active (e.g., CMI / Payzone / Stripe-equivalent), server-side HMAC webhook signature verification, reconciliation job, online card remains hidden until verified live. | **FAIL / UNVERIFIED / TODO** (`onlineGatewayEnabled: false`; pure helpers in `src/lib/payments.ts` have no Express routes) | Founder / Payments | Sandbox + live penny-test webhook verification (success, decline, 3DS fail, duplicate, mismatch) |

---

## 3. Reliability & Data Gates

| ID | Gate | Pass/Fail Criteria | Current Status | Owner | Verification Method |
| --- | --- | --- | --- | --- | --- |
| R-1 | **Real database & versioned migrations** | Replace `.blakty-data/store.json` (`fs.writeFileSync`) with managed relational DB (Cloudflare D1 / PostgreSQL) with Drizzle/Prisma versioned migrations, foreign keys, and transactional writes. Remove demo `seedOrders()` from production builds. | **FAIL** (single-file JSON storage; demo orders auto-seeded) | Backend / Infra | Migration dry-run on clean DB + concurrent write stress test |
| R-2 | **Backup, restore & retention policy** | Automated daily encrypted DB backups + point-in-time recovery (PITR) + scheduled KYC object expiration (aligned with `kycRetentionDays`). Quarterly restore drill verified. | **FAIL** (no backups or automated retention cron) | Platform / Infra | Restore backup to staging DB and confirm row counts + checksums |
| R-3 | **Production build & start script** | `npm run build` outputs optimized frontend + compiled backend (or Worker bundle); `npm run start` works on clean runtime with zero raw `.ts` execution errors. | **FAIL** (`package.json` `"start": "node server.ts"` fails on standard Node) | DevOps / Backend | Clean container/preview boot check + `GET /api/health` returns `200` |
| R-4 | **Error boundaries & graceful degradation** | Top-level and route-level React `ErrorBoundary` wrapping `App` & `AdminSettingsPage` with recovery UI; clear API offline/error banners on storefront & admin (never silently fall back to `localStorage` in prod). | **FAIL** (`src/main.tsx` has no `ErrorBoundary`) | Frontend Lead | Throw forced render error & kill API; verify fallback UI renders cleanly |
| R-5 | **Structured logging, request IDs & health checks** | JSON structured logs (no PII/KYC/tokens/passwords logged), `X-Request-Id` propagation, `/api/health` verifies DB connectivity, uptime alerting configured. | **PARTIAL** (`/api/health` exists without DB check; only `console.log`/`console.error`) | Platform / SRE | Log inspection confirming zero PII + synthetic uptime monitor active |

---

## 4. Quality & Release Verification Gates

| ID | Gate | Pass/Fail Criteria | Current Status | Owner | Verification Method |
| --- | --- | --- | --- | --- | --- |
| Q-1 | **TypeScript strict typecheck** | `tsc --noEmit` passes with zero errors; enable `"strict": true` (currently omitted in `tsconfig.json`). | **PARTIAL** (`tsc --noEmit` passes, `"strict"` not explicitly enabled) | Frontend / Backend | CI job `npm run lint` (`tsc --noEmit`) |
| Q-2 | **Linting & formatting** | ESLint (React hooks, a11y, TypeScript rules) + Prettier enforced on PRs; CI rejects unformatted or dead-code violations. | **FAIL** (no ESLint/Prettier config installed) | Frontend Lead | CI job running `eslint . && prettier --check .` |
| Q-3 | **Unit & integration tests (pricing + workflow)** | Automated CI suite covers pricing calculation, date windows, immutable snapshots, 11-state transitions, RBAC, magic-byte validation, CSV formula safety, and DB persistence. | **PASS (POC)** (35/35 tests pass via `npx tsx --test`; needs DB-backed integration tests for MVP) | QA / Backend | CI step running full test suite with coverage report |
| Q-4 | **Smoke E2E test (Storefront → DB → Admin)** | Real headless Playwright/Chromium test submits a customer order from `/` UI, uploads a sample KYC PNG, logs into `/admin/settings`, verifies the order appears with matching locked price snapshot, verifies KYC signed URL returns `200`, transitions status, checks customer tracking updates. | **PARTIAL** (separate storefront & admin visual scripts exist, **but cannot connect end-to-end until split-brain is fixed**) | QA Lead | CI E2E job passing against staging preview URL |
| Q-5 | **Performance & zero-blue visual guard** | Initial JS bundle ≤ 300 KB gzipped (route-split `/admin/settings`), hero image ≤ 150 KB WebP/AVIF, `0 px` horizontal overflow (`320`–`1440px`), zero blue UI tokens in automated check. | **PARTIAL** (`0 px` overflow & `blueCount: 0` verified; **JS bundle is 1.1 MB raw and hero JPEG is 691 KB raw**) | Frontend Lead | Vite build budget check + Lighthouse/Playwright visual script |

---

## Sign-off Checklist (Before Going Live)

- [ ] Every **FAIL** and **PARTIAL** gate above promoted to **PASS** with linked CI/evidence artifact.
- [ ] All `seedOrders()` demo dossiers removed from production seed.
- [ ] Real company legal identifiers (`ICE`, `IF`, `RC`, RIB, address) populated and reviewed.
- [ ] CNDP / Loi n° 09-08 filings submitted and documented.
- [ ] Restore drill completed from encrypted backup.
- [ ] CTO + Founder written go-live approval recorded in release PR.
