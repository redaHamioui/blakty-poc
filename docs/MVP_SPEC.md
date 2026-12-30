# BLAKTY — POC-to-MVP Engineering Specification

> **Scope and relationship to other docs:**
> This spec is the actionable engineering contract for the MVP build.
> It does not duplicate [`docs/POC_TO_MVP_GATES.md`](./POC_TO_MVP_GATES.md) (pass/fail acceptance criteria) or [`docs/TECHNICAL_DEBT.md`](./TECHNICAL_DEBT.md) (TODO/FIXME inventory).
> It adds: a verified current-state snapshot, concrete architecture requirements, an in/out/deferred scope table, and an ordered delivery plan with explicit dependencies.

---

## 1. Current State Snapshot (Verified in Repo)

### 1.1 What is wired and working (POC-grade)

| Area | Status | Key files |
| --- | --- | --- |
| Plate configurator + SVG renderer | ✅ Wired, tested | `src/components/PlateSvgRenderer.tsx`, `packages/contracts/compliance.ts` |
| Interactive map (12 regions, prefecture codes) | ✅ Wired, tested | `src/components/MoroccoInteractiveMap.tsx`, `src/components/map/` |
| Server-side pricing engine | ✅ Wired, tested | `packages/contracts/pricingEngine.ts`, `/api/pricing/public`, `/api/pricing/quote` |
| `POST /api/orders` with server-recalculated `priceSnapshot` | ✅ Wired, tested | `server/routes/orders.ts`, `tests/orderOpsAndPricingServer.test.ts` |
| Storefront dual-write to `/api/orders` + `localStorage` fallback | ✅ Wired | `src/App.tsx:351` — fire-and-forget; `localStorage` remains source of truth on failure |
| 11-state order workflow | ✅ Wired, tested | `packages/contracts/orderWorkflow.ts`, `tests/workflowParity.test.ts` |
| Admin auth (scrypt, JWT HS256, RBAC) | ✅ Wired, tested | `server/security.ts`, `server/routes/auth.ts`, `tests/p0Security.test.ts` |
| Admin order ops, KYC review, pricing/settings CRUD | ✅ Wired | `server/routes/admin.ts` |
| CarteGrise wizard (upload → review → map confirm → preview) | ✅ Wired | `server/carteGrise/router.ts`, `src/components/carteGrise/` |
| Magic-byte MIME/size validation on KYC uploads | ✅ Wired | `packages/contracts/orderWorkflow.ts:verifyMagicBytes` |
| Short-lived signed KYC URLs (120s HMAC, `Cache-Control: private, no-store`) | ✅ Wired | `server/carteGrise/router.ts`, `server/routes/admin.ts` |
| Partner network (registration, dispatch cascade, ledger) | ✅ Wired | `server/partnerNetwork/router.ts` |
| Idempotency key on `POST /api/network/orders` | ✅ Wired | `server/partnerNetwork/router.ts:396–397` |
| Persistence abstraction (`PersistenceRepositories` interface) | ✅ Interface defined | `server/persistence/types.ts` — JSON adapter only |
| SQL schema draft | ✅ Written, not executed | `server/migrations/001_partner_network.sql` |
| Health endpoints `/health`, `/health/ready`, `/health/metrics` | ✅ Wired, tested | `server/routes/health.ts`, `tests/health.test.ts` |
| `ErrorBoundary` + client error telemetry (`POST /api/errors`) | ✅ Wired, tested | `src/components/ErrorBoundary.tsx`, `server/routes/errors.ts` |
| Rate limiting on auth, order creation, discovery | ✅ Wired | `server/middleware/securityMiddleware.ts:167–194` |
| Helmet, CORS, SSRF webhook guard | ✅ Wired | `server/middleware/securityMiddleware.ts`, `server/security.ts` |
| `SESSION_SECRET` prod fail-fast | ✅ Wired | `server.ts:validateProdEnv`, `server/services/storeService.ts:293–297` |
| CI: lint, type-check, test (92), build, secret scan, audit | ✅ Passing | `.github/workflows/ci.yml` |

### 1.2 Stubbed / POC-only — blocked for real customers

| Area | Status | Evidence in repo |
| --- | --- | --- |
| **Persistence** | JSON file only | `server/persistence/jsonFileAdapter.ts:61,103` — `fs.writeFileSync` (sync, event-loop blocking); `TODO(Phase-4)` comments on both write paths |
| **KYC vault** | Local disk only | `server/services/storeService.ts` `vaultDir` = `.blakty-data/kyc-vault/`; no R2/S3 encryption at rest |
| **Antivirus scanning** | Absent | Zero AV call in `server/carteGrise/router.ts`; `src/data/regulatoryData.ts:487` documents the requirement; `src/components/journey/vehicle/VehicleDocumentDropzone.tsx:209` shows the UI disclaimer |
| **OCR (carte grise extraction)** | Heuristic filename hints only | `packages/contracts/carteGriseWorkflow.ts:153,249,254` — `'OCR serveur non actif'` messages; `engine: 'FILENAME_HINT_NO_OCR'` |
| **Online card payment (CMI / Payzone)** | Disabled | `src/lib/payments.ts:70` `operational: false`; `server/services/storeService.ts:88` `onlineGatewayEnabled: false`; no payment webhook route exists |
| **WhatsApp / email / SMS notifications** | Click-to-chat link only | `server/routes/admin.ts:233` `whatsappAutoSendWired: false`; `server/services/storeService.ts:96` same |
| **Idempotency on `POST /api/orders`** | Absent | `server/routes/orders.ts` has no `Idempotency-Key` header check; contrast with `server/partnerNetwork/router.ts:396` which does |
| **Audit log durability** | In-memory, capped at 300 | `server/services/storeService.ts` `store.auditLogs.slice(0, 300)` — silent truncation, lost on restart |
| **CNDP / Loi n° 09-08 filings** | Placeholder text | `server/services/storeService.ts:84` `'Dossiers CNDP (F211 / F112 / F118) à déposer avant mise en service commerciale.'` |
| **Legal identifiers (ICE/IF/RC/RIB)** | Placeholder strings | `server/services/storeService.ts:72–76` `'À renseigner'` on all four fields |
| **`RETENTION_KYC_DAYS` legal value** | `TODO_LEGAL` | `server/security.ts:89,101,105,108`; `packages/contracts/carteGriseWorkflow.ts:37` |
| **Demo seed orders removed from prod** | Still ships | `server/services/storeService.ts:seedOrders()` called unconditionally from `createInitialStore()` |
| **`POST /api/orders` storefront is source of truth** | `localStorage` wins | `src/App.tsx:351` — API write is fire-and-forget; order list is read from `localStorage`, not API |
| **Partner payout settlement** | In-memory ledger only | `server/partnerNetwork/router.ts` ledger persists to `network-store.json`; no real payout mechanism |
| **MFA for admin/operator_kyc roles** | Absent | No TOTP or second-factor anywhere in `server/routes/auth.ts` |
| **Session revocation list** | Absent | JWT is stateless; no revocation store; logout just clears the client cookie |
| **`npm run start` reliability** | `dist-server/server.js` required | `package.json` `"start": "node dist-server/server.js"` — requires prior build; `server.ts` is TypeScript and cannot be run with plain `node` |

---

## 2. Hard MVP Blockers

These are the gates a real customer order touches before the merchant sees money and before CNDP exposure begins. All are **FAIL** or **PARTIAL** per `docs/POC_TO_MVP_GATES.md` as of the current HEAD.

### BLOCKER-1 — Replace JSON persistence with a managed relational database

**What is broken:** `server/persistence/jsonFileAdapter.ts:61,103` calls `fs.writeFileSync` on every mutation, blocking the Node event loop and rewriting the entire file. Single-process only; a container restart discards in-flight writes. Demo seed orders appear on every cold boot.

**What exists:** `server/persistence/types.ts` defines `PersistenceRepositories` with `AdminRepository`, `OrderRepository`, `PartnerRepository`, `CarteGriseRepository`, `VaultStorageRepository`. The factory at `server/persistence/index.ts` already has a commented branch: `// Future Phase 5+: if (adapter === 'postgres') return createPostgresAdapter(options);`. `server/migrations/001_partner_network.sql` is a full SQL schema draft (SQLite/PostgreSQL dual-compatible) covering `partners`, `orders`, `kyc_documents`, `dispatch_offers`, `commission_ledger`, `partner_reviews`, `network_order_transitions`.

**What is required:**
- Implement `createPostgresAdapter(options)` satisfying the existing `PersistenceRepositories` interface.
- Wire via `ADAPTER=postgres` env var in `server/persistence/index.ts`.
- Write migration runner (`server/migrations/`) for the existing DDL + any admin/storefront tables missing from the draft (the SQL covers partner-network; `store.json` tables — pricing, admin accounts, audit log, cart-orders — need a second migration).
- Remove `seedOrders()` call from the production path; seed only when `NODE_ENV !== 'production'`.
- Replace the two `fs.writeFileSync` TODO markers with async writes (`fsp.writeFile`) or remove them once the postgres adapter takes over.

### BLOCKER-2 — KYC vault encryption + antivirus scanning

**What is broken:** KYC files land on local disk at `.blakty-data/kyc-vault/` with no encryption at rest and no AV scan. Processing a real CNI or carte grise on this stack violates Loi n° 09-08.

**What exists:** `VaultStorageRepository` interface (`server/persistence/types.ts`) with `writeFile`, `exists`, `deleteFile`. Short-lived signed URLs are already implemented and tested. `verifyMagicBytes` (`packages/contracts/orderWorkflow.ts:299`) runs before any write. The UI disclaimer is in place (`src/components/journey/vehicle/VehicleDocumentDropzone.tsx:209`).

**What is required:**
- Implement a `VaultStorageRepository` backed by Cloudflare R2 or S3 (SSE-KMS, all-private bucket, `s3:GetObject` gated to presigned URLs only).
- Add an AV scan step (ClamAV sidecar, AWS Malware Protection, or cloud scanning API) in `server/carteGrise/router.ts` and `server/routes/orders.ts` **before** writing to vault and setting `status: 'uploaded'`. Reject with `422` on positive scan.
- Automate KYC purge: a cron job (or Cloudflare Scheduled Worker) deletes vault objects where `uploadedAt + RETENTION_KYC_DAYS < now` and updates `status` to `'purged'`.

### BLOCKER-3 — CNDP / Loi n° 09-08 legal sign-off + real legal identifiers

**What is broken:** `server/services/storeService.ts:72–76` has `'À renseigner'` for ICE, IF, RC, and RIB. `server/services/storeService.ts:84` holds a placeholder CNDP note. `server/security.ts:89,101,105,108` marks `RETENTION_KYC_DAYS` as `TODO_LEGAL` — the value used for real customer data purge has no legally confirmed number.

**What is required:**
- Formal CNDP declaration filed (F211 for data processing; F112 if CNI collected; F118 if data hosted outside Morocco) — owner: Legal / Founder.
- `RETENTION_KYC_DAYS` value confirmed in writing by counsel and set as a named constant in `packages/contracts/carteGriseWorkflow.ts`, removing the `TODO_LEGAL` status once confirmed.
- Real ICE / IF / RC / RIB / full workshop address populated in settings before first production order.
- Legal review of `*`-flagged prefecture codes in `src/data/moroccoRegionsHierarchy.ts` against primary official texts (Arrêté n° 640.26, BO n° 7531).

### BLOCKER-4 — Idempotency on `POST /api/orders` + storefront as the real order source

**What is broken:** `server/routes/orders.ts` has no `Idempotency-Key` handling. A network retry from `src/App.tsx:351` can create two orders. The storefront reads orders from `localStorage` (`src/App.tsx:157`), not from `/api/orders`, so the admin `.blakty-data/store.json` and storefront state diverge from the moment the page reloads.

**What exists:** `server/partnerNetwork/router.ts:396–397` already implements idempotency keys on `POST /api/network/orders`. `Idempotency-Key` is already in the CORS `allowedHeaders` list (`server/middleware/securityMiddleware.ts:151`). `src/lib/api/orders.ts` has `getOrders`, `getOrderById`, and `createOrder` ready to use.

**What is required:**
- Add `Idempotency-Key` lookup + unique DB constraint to `server/routes/orders.ts`, matching the pattern in `server/partnerNetwork/router.ts:396`.
- Replace `src/App.tsx` order-read from `localStorage` with `GET /api/orders` as primary source; `localStorage` becomes a write-through cache only.
- Replace `src/components/TrackingPortalSection.tsx` read from `localStorage` with `GET /api/orders/:id` as primary source (the client already exists in `src/lib/api/orders.ts`).

### BLOCKER-5 — Durable audit logs + production secret hardening

**What is broken:** `server/services/storeService.ts` silently truncates `auditLogs` to 300 entries (`store.auditLogs.slice(0, 300)`) and flushes to a JSON file that disappears on container restart. All admin RBAC decisions, KYC views, and order transitions are unrecoverable past 300 events.

Admin session invalidation is absent: a leaked JWT remains valid until its natural expiry because there is no server-side revocation list (`server/routes/auth.ts` — logout only deletes the client cookie).

MFA is absent for `admin` and `operator_kyc` roles.

**What is required:**
- Once BLOCKER-1 is resolved, write audit events to an append-only DB table (the SQL draft in `server/migrations/001_partner_network.sql` does not include an admin audit table — add one) with no truncation.
- Add a session revocation table (or Redis SET) checked on every `requireAuth` call. Populate it on `POST /api/auth/logout`.
- Implement TOTP MFA for `admin` and `operator_kyc` roles before production access to any real order or KYC data.

---

## 3. Functional MVP Scope

### In scope for MVP

| Feature | Current module | Gap to close |
| --- | --- | --- |
| Plate configurator + SVG renderer | `src/components/PlateSvgRenderer.tsx` | None — wired and tested |
| Interactive region/prefecture/code map | `src/components/MoroccoInteractiveMap.tsx` | Verify `*`-flagged codes against official texts (legal gate) |
| Server-authoritative pricing + public quote endpoint | `packages/contracts/pricingEngine.ts`, `/api/pricing/quote` | Delete `src/data/pricingConfig.ts` calculation path; storefront must call `/api/pricing/quote` before checkout |
| Customer order creation with locked `priceSnapshot` | `server/routes/orders.ts` | Add idempotency key (BLOCKER-4); connect to real DB (BLOCKER-1) |
| CarteGrise upload + operator review + signed URL | `server/carteGrise/router.ts` | Add AV scan (BLOCKER-2); connect vault to R2/S3 (BLOCKER-2) |
| 11-state order ops in admin | `server/routes/admin.ts` | Connect to real DB; fix audit log truncation (BLOCKER-5) |
| KYC retention purge | `server/routes/admin.ts:/purge` | Automate as a cron/scheduled worker (BLOCKER-2) |
| Auth (login, logout, RBAC) | `server/routes/auth.ts` | Add session revocation + MFA (BLOCKER-5) |
| Partner network registration + dispatch | `server/partnerNetwork/router.ts` | Connect to real DB; partner KYC vault to R2/S3 |
| Workshop discovery | `server/workshopDiscovery/router.ts` | No code gap — depends on real partner data seeded via registration |
| `GET /api/orders`, `GET /api/orders/:id` (authenticated customer tracking) | `server/routes/orders.ts` | Expose customer-scoped read; storefront reads from API not `localStorage` (BLOCKER-4) |
| Health + readiness + Prometheus metrics | `server/routes/health.ts` | Update `/health/ready` to verify real DB connectivity once BLOCKER-1 is done |
| CI: lint, test, build, secret scan | `.github/workflows/ci.yml` | Add E2E smoke test against staging (see §5) |
| COD + bank-transfer payment methods | `src/lib/payments.ts:42,56` `operational: true` | No code gap; needs real bank RIB and confirmed process |

### Deferred to V2

| Feature | Reason |
| --- | --- |
| Online card payment (CMI / Payzone) | Requires signed merchant contract, PSP sandbox validation, HMAC webhook route — not a codebase problem, a legal/procurement one |
| Real WhatsApp Business API notifications | Requires Meta WABA approval and a verified phone number; click-to-chat links cover MVP |
| Server OCR for carte grise | Azure Form Recognizer or equivalent adds latency and cost; manual operator review covers MVP at pilot scale |
| B2B fleet portal (multi-order batch, delegated accounts) | UI scaffolded but no backend multi-account isolation; defer post-pilot |
| Real-time carrier integration (AMANA/Cathedis tracking) | Webhook contracts not in place; manual parcel number entry covers MVP |
| Arabic full localization of admin and tracking portal | Frontend groundwork exists (`dir="rtl"`, Arabic font stack); content not translated |

### Out of scope (explicitly excluded)

| Item | Reason |
| --- | --- |
| NARSA direct portal access | BLAKTY is not an official government portal; prohibited by its own compliance rules |
| Public plate lookup / VIN decode API | Requires NARSA authorization that is not in place |
| Automated dropshipping / 3PL fulfillment | No supplier contracts, no API integrations |
| Multi-tenant SaaS (white-label workshop tool) | Architectural prerequisite (tenant isolation) not present |

---

## 4. Architecture & Data Contract Requirements

### 4.1 Target data flow (MVP)

```text
Customer browser
  └─ POST /api/orders (Idempotency-Key required)
       └─ server/routes/orders.ts
            ├─ evaluatePlateCompliance()       packages/contracts/compliance.ts
            ├─ computeServerKycRequired()      server/security.ts
            ├─ calculateAuthoritativePriceSnapshot()  packages/contracts/pricingEngine.ts
            ├─ DB INSERT orders (atomic)
            ├─ DB INSERT kyc_documents (if kycRequired)
            └─ return { order }
                 └─ src/App.tsx: replace localStorage write with DB as source of truth

Admin browser
  └─ GET /api/admin/orders
  └─ POST /api/admin/orders/:id/transition  → DB UPDATE + append-only audit_log INSERT
  └─ POST /api/admin/orders/:id/kyc/decision → DB UPDATE + R2/S3 signed URL

Partner app
  └─ POST /api/network/orders (already idempotent)
       └─ dispatch cascade → DB INSERT dispatch_offers
       └─ commission lock → DB INSERT commission_ledger (append-only, immutable)
```

`localStorage` is demoted to a session-scoped write-through cache. It is never the authoritative store for any committed order, pricing figure, or KYC status.

### 4.2 `localStorage` removal path

Three reads in `src/App.tsx` drive the current split-brain:

- `src/App.tsx:157` — order list read. Replace: `GET /api/orders` (needs customer session token or order reference lookup by phone/name).
- `src/App.tsx:131` — pricing config read. Replace: `GET /api/pricing/public` (already implemented).
- `src/App.tsx:144` — cart read. `localStorage` is acceptable for cart (pre-commit, ephemeral); keep.

`src/components/TrackingPortalSection.tsx` reads orders from `localStorage` as primary source. Replace with `GET /api/orders/:id` (client already exists in `src/lib/api/orders.ts:getOrderById`); fall back to `localStorage` only for pre-API orders (backward compat window).

### 4.3 OpenAPI contract gaps

The current `packages/contracts/openapi.json` (72 operations, 68 paths) is missing:

| Missing operation | Why needed for MVP |
| --- | --- |
| `GET /api/orders` (customer-scoped) | Storefront tracking — currently only admin-auth version exists |
| `GET /api/orders/:id` (customer-scoped with OTP / reference auth) | Same |
| `POST /api/orders/:id/kyc/upload` (direct customer KYC upload to storefront flow) | The storefront CarteGriseWizard posts to `/api/carte-grise/dossiers`, not to `/api/orders/:id/kyc/upload`; the two paths need reconciliation |
| `POST /api/auth/password-reset`, `POST /api/auth/invite` | Admin user lifecycle (BLOCKER-5 MFA precursor) |
| Payment webhook ingress `POST /api/webhooks/payment` | Deferred to V2, but document as a stub now |

### 4.4 Async I/O requirement

`server/persistence/jsonFileAdapter.ts:60–61,101–103` has explicit `TODO(Phase-4)` comments asking for `fsp.writeFile`. The `postgres` adapter must expose fully async methods satisfying `PersistenceRepositories`. The `createPersistenceAdapter` factory is already written to accept a `'postgres'` string — only the implementation is missing.

---

## 5. Non-Functional Requirements & Launch Readiness

### Availability and reliability

| Requirement | Acceptance criterion |
| --- | --- |
| `GET /health/ready` returns `200` only when DB is reachable | Add a real DB ping to `server/routes/health.ts:/health/ready` after BLOCKER-1 |
| Zero data loss on container restart | All order/KYC state in DB, not in-process memory or JSON file |
| Graceful shutdown drains in-flight requests | Already implemented in `server.ts` (`SIGTERM` / `SIGINT` with 4.5s forced timeout) |
| Staged rollout: staging before production | CI deploys to staging on every `dev` push; production deploy requires manual approval |

### Backups and recovery

| Requirement | Acceptance criterion |
| --- | --- |
| Automated daily DB backup with PITR | Neon / Supabase free tier provides PITR; Cloudflare D1 provides automatic backups — verify retention window matches `RETENTION_KYC_DAYS` |
| KYC object expiration | R2 / S3 lifecycle rule deletes vault objects at `RETENTION_KYC_DAYS` after `uploadedAt`; daily cron also marks DB rows `'purged'` |
| Restore drill | Quarterly restore to staging with row-count + checksum verification |

### Observability

Already present: `GET /health` (uptime, version, commit), `GET /health/metrics` (Prometheus counters: `blakty_http_requests_total`, `blakty_http_errors_total`, `blakty_process_uptime_seconds`), pino structured JSON logging with PII redaction (`req.headers.authorization`, `*.password`), `POST /api/errors` client telemetry.

**Gap:** `/health/ready` checks in-process store readiness, not DB connectivity. Update after BLOCKER-1.

**Gap:** No uptime alerting configured. Add a synthetic monitor (Cloudflare Health Checks, Better Uptime, or equivalent) pointing at `/health/ready`.

### Security — rate limiting (already wired, verify limits)

`server/middleware/securityMiddleware.ts:167–194` already defines:
- `authLimiter`: 15 min window on `/api/auth/login`, `/api/auth/setup`.
- `createOrderLimiter`: 1-hour window on `POST /api/orders`.
- `discoverLimiter`: 1-hour window on `/api/network/workshops/discover`.
- `publicApiLimiter`: 1-minute window on global public API.

**Gap:** No `Retry-After` header is set in any of these limiters. Add `standardHeaders: true` to each `rateLimit({})` call. `[VERIFY]` whether the limits are tight enough for production traffic patterns.

### CI requirements

The current CI pipeline (`.github/workflows/ci.yml`) covers: Gitleaks secret scan, `bun audit`, lint (boundaries + OpenAPI + suppressions + docs + tsc + ESLint), markdownlint, lychee link check, 92 unit/integration tests, coverage thresholds (84% lines / 67% branches / 80% functions), and build.

**Missing for MVP CI:**
- E2E smoke test against staging: `POST /api/orders` → `GET /api/orders/:id` → `POST /api/admin/orders/:id/transition` → verify status update. Run after staging deploy.
- DB migration dry-run step: `migrate:dry-run` on every PR that touches `server/migrations/`.
- `npm run start` smoke: container boot + `GET /health/ready` returns `200` (catches the current `dist-server/server.js` boot gap).

---

## 6. Phased Delivery Plan & Go/No-Go Checklist

The order below is determined by dependency, not arbitrary. No phase should begin before its predecessor's exit criteria are met.

### M0 — Legal prerequisites (owner: Legal / Founder)

No code work is blocked by M0, but no real customer data may be collected until M0 is complete.

- [ ] CNDP dossier filed (F211 / F112 / F118 as applicable).
- [ ] `RETENTION_KYC_DAYS` value confirmed in writing by counsel.
- [ ] Legal identifiers (ICE, IF, RC, RIB, full address) confirmed and ready to populate.
- [ ] `*`-flagged prefecture codes reviewed against primary Arrêté n° 640.26 / BO n° 7531 sources.

**Exit:** Signed compliance document from counsel. Without this, go-live is prohibited regardless of technical completion.

### M1 — Managed database + async persistence (owner: Backend Lead)

Depends on: none (BLOCKER-1)

- [ ] `createPostgresAdapter` implementing `PersistenceRepositories` written and unit-tested.
- [ ] Migration files cover all tables: partner-network schema (from `001_partner_network.sql`) + admin store (pricing, accounts, audit_log, orders, settings) + carte-grise dossiers.
- [ ] Migration runner integrated in `server/migrations/` and invoked on startup if `ADAPTER=postgres`.
- [ ] `fs.writeFileSync` calls in `server/persistence/jsonFileAdapter.ts:61,103` replaced by `fsp.writeFile` or made unreachable in production.
- [ ] `seedOrders()` guarded by `NODE_ENV !== 'production'`.
- [ ] `server/routes/health.ts:/health/ready` updated to verify DB connectivity.
- [ ] `tests/persistenceRoundtrip.test.ts` extended with postgres adapter tests (or a separate integration suite against a local DB).

**Exit:** `ADAPTER=postgres npm test` passes; `npm run build && npm run start` boots against a real DB and `GET /health/ready` returns `200`.

### M2 — Private object storage + AV scanning (owner: Backend / Infra)

Depends on: M1 (vault write path uses the same persistence abstraction)

- [ ] `VaultStorageRepository` implementation backed by R2 or S3 (SSE-KMS).
- [ ] AV scan step wired in `server/carteGrise/router.ts` and `server/routes/orders.ts` before `status: 'uploaded'` is set.
- [ ] KYC purge cron / scheduled worker implemented and tested against staging.
- [ ] Bucket policy verified: unsigned `GET` returns `403`; presigned URLs expire in ≤ 120s.

**Exit:** EICAR test file rejected with `422`; unsigned vault URL returns `403`; purge job removes test object at configured TTL.

### M3 — Idempotency + storefront wired to API (owner: Full-Stack Lead)

Depends on: M1

- [ ] `Idempotency-Key` handling added to `server/routes/orders.ts` matching the pattern at `server/partnerNetwork/router.ts:396`.
- [ ] `src/App.tsx` order list read migrated from `localStorage` to `GET /api/orders`.
- [ ] `src/components/TrackingPortalSection.tsx` migrated from `localStorage` to `GET /api/orders/:id`.
- [ ] `src/data/pricingConfig.ts` calculation path removed; storefront quotes via `/api/pricing/quote`.
- [ ] OpenAPI spec updated: add customer-scoped `GET /api/orders`, `GET /api/orders/:id`.

**Exit:** E2E test: submit order from storefront UI → reload page → order appears without touching `localStorage` → admin sees the same order.

### M4 — Auth hardening (owner: Backend Lead)

Depends on: M1

- [ ] Session revocation table (or Redis SET) checked in `requireAuth`; populated on logout.
- [ ] TOTP MFA for `admin` and `operator_kyc` roles.
- [ ] Append-only audit log in DB (no 300-entry truncation).
- [ ] `Retry-After` header added to all rate limiters.
- [ ] `server/routes/health.ts:/health/ready` env-check updated to also verify MFA is configured.

**Exit:** Leaked JWT rejected after `POST /api/auth/logout`; audit log retains > 300 entries across restarts; `429` responses include `Retry-After`.

### M5 — COD/transfer payment confirmation + notification stub (owner: Backend / Founder)

Depends on: M3, M4

- [ ] Real bank RIB, ICE/IF/RC confirmed in `PlatformSettings` (no `'À renseigner'` in production DB seed).
- [ ] COD and bank-transfer flows verified end-to-end in staging.
- [ ] WhatsApp click-to-chat order confirmation links verified with real phone number.
- [ ] `onlineGatewayEnabled: false` enforced in production until CMI/Payzone contract is signed (V2).

**Exit:** A real order placed and fulfilled with COD; payment status reconciled manually; customer can track via tracking portal.

### M6 — Staging E2E + go/no-go (owner: QA Lead / CTO / Founder)

Depends on: M0–M5

- [ ] Automated E2E smoke test in CI: order → KYC upload → admin review → dispatch → tracking.
- [ ] Restore drill from encrypted backup completed.
- [ ] Uptime monitor pointed at `/health/ready` and alerting configured.
- [ ] All gates in `docs/POC_TO_MVP_GATES.md` promoted to PASS with linked CI/evidence artifact.
- [ ] Demo `seedOrders()` data confirmed absent from production DB.
- [ ] CTO + Founder written go-live approval in release PR.

**Exit:** `docs/POC_TO_MVP_GATES.md` shows 100% PASS. First real customer order accepted.
