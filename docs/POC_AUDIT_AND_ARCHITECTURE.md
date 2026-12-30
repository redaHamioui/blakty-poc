# BLAKTY — POC Audit & Current Architecture

> **Status:** Proof of Concept ("vibed" in Google AI Studio). Verified directly against repository code as of **2026-12-28**.
> Every unverified, mocked, or missing production capability is marked `UNVERIFIED / TODO`.

---

## 1. Executive Reality Check: What Exists vs. What Is Disconnected

BLAKTY currently operates as **two disconnected systems inside one repository**:

1. **Customer Storefront (Client-Side Only — `localStorage`)**
   - Entry: `src/App.tsx` (lines 95–209), `src/components/journey/*`, `src/components/EshopSection.tsx`, `src/components/TrackingPortalSection.tsx`.
   - Persists pricing, cart, orders, transactions, and audit logs **strictly in browser `localStorage`** (`STORAGE_KEY_PRICING`, `STORAGE_KEY_CART`, `STORAGE_KEY_ORDERS`, `STORAGE_KEY_TRANSACTIONS`, `STORAGE_KEY_AUDIT`).
   - Uses `computeOrderPricingSnapshot()` in `src/data/pricingConfig.ts` (client-side calculation) and `OrderRecord` in `src/types/order.ts`.
   - **Never calls** `/api/pricing/public`, `/api/pricing/quote`, or `/api/orders`.
   - Consequence: **Updating prices in `/admin/settings` does NOT change storefront prices. Submitting a customer order in `StepCheckout.tsx` does NOT appear in `/admin/settings`.**

2. **Admin Governance & Order Ops (Express API + Local JSON File)**
   - Entry: `/admin` and `/admin/settings` (`src/App.tsx` via `window.history.pushState` / `popstate`), rendering `AdminAuthGate` → `AdminSettingsPage` + `AdminOrderOpsPanel`.
   - Calls `src/lib/adminApiClient.ts` with an **in-memory React Bearer token** (never saved to `localStorage`/`sessionStorage`).
   - Persists to `.blakty-data/store.json` (synchronous `fs.writeFileSync`) and `.blakty-data/kyc-vault/` via `server/createApp.ts` (1,474 lines).
   - Uses `calculateAuthoritativePriceSnapshot()` in `src/lib/pricingEngine.ts`, 11-state transitions in `src/lib/orderWorkflow.ts`, and `ServerOrderRecord` in `src/types/adminPlatform.ts`.

---

## 2. Current Runtime Architecture Diagram

```mermaid
flowchart LR
    subgraph Browser["Browser (React 19 SPA — dist/assets/index-*.js 1.1 MB)"]
        direction TB
        SF["Storefront\nStepUnifiedConfigurator\nGuidedOrderJourney\nStepCheckout\nEshopSection\nTrackingPortalSection"]
        LS[("localStorage\n(5 keys: pricing, cart,\norders, tx, audit)")]
        ADM["Admin UI (/admin/settings)\nAdminAuthGate\nAdminSettingsPage\nAdminOrderOpsPanel"]
        MEM[("React Memory\nBearer HMAC Token")]
        SF <-->|"Disconnected from API"| LS
        ADM <--> MEM
    end

    subgraph Node["Express Server (server.ts -> server/createApp.ts)"]
        direction TB
        API["REST API (/api/*)\n26 endpoints"]
        PE["pricingEngine.ts\ncalculateAuthoritativePriceSnapshot()"]
        WF["orderWorkflow.ts\n11-state machine"]
        STORE[(".blakty-data/store.json\nfs.writeFileSync (single-process)")]
        VAULT[(".blakty-data/kyc-vault/\nlocal filesystem")]
        API --> PE
        API --> WF
        API --> STORE
        API --> VAULT
    end

    ADM -->|"fetch('/api/*') + Bearer token"| API
    API -.->|"UNUSED by storefront\n(/api/pricing/public, /api/orders)"| SF
```

---

## 3. Routing Inventory

### Frontend Routes (`src/App.tsx`, no router library)
| Path / Anchor | View | Mechanism | Auth |
| --- | --- | --- | --- |
| `/` (`#accueil`) | Flagship hero + Morocco map + 4-step journey + e-shop + tracking | Default React state `viewMode === 'storefront'` | Public |
| `/#accessoires` | `EshopSection` | Hash scroll | Public |
| `/#suivi-portal` | `TrackingPortalSection` (`Espace Client`) | Hash scroll | Public (`localStorage` mock lookup) |
| `/admin`, `/admin/settings` | `AdminAuthGate` → `AdminSettingsPage` | `window.history.pushState` + `popstate` check `pathname.startsWith('/admin')` | Bearer token (in-memory) |

> **Risk:** Because there is no SPA router library (e.g., React Router / TanStack Router), deep links inside admin tabs (e.g., `/admin/orders`, `/admin/pricing`) do not exist, and back/forward navigation is manual.

### Backend API Endpoints (`server/createApp.ts`, 26 routes)

| Method & Path | Auth / RBAC | Purpose | Real Status |
| --- | --- | --- | --- |
| `GET /api/health` | Public | Liveness JSON `{ ok: true, service: 'blakty-api' }` | Working (no DB check) |
| `GET /api/pricing/public` | Public | Active pricing grid (`costRefDh` stripped) | Working, **unused by storefront** |
| `POST /api/pricing/quote` | Public | Server-computed MAD quote | Working, **unused by storefront** |
| `POST /api/orders` | Public | Create order + locked hashed `priceSnapshot` | Working, **unused by storefront**; no idempotency key; no rate limit |
| `GET /api/auth/status` | Public | `{ setupRequired, envConfigured }` | Working |
| `POST /api/auth/setup` | One-time bootstrap | Claims initial admin password (`scrypt`), locks after claim or when `ADMIN_PASSCODE` is set | Working, **no rate limit** |
| `POST /api/auth/login` | Public | Issues 8h HMAC Bearer token (`ADMIN_PASSCODE` overrides stored hash) | Working, **no rate limit / lockout / MFA** |
| `GET /api/auth/me` | `requireAuth` | Current session user | Working |
| `GET /api/admin/pricing` | `requireAuth` | Full pricing config (incl. `costRefDh`) | Working |
| `PUT /api/admin/pricing` | `admin` | Saves versioned pricing + audit log entry | Working (local JSON) |
| `GET /api/admin/settings` | `requireAuth` | Platform settings (general, billing, legal, integrations) | Working |
| `PUT /api/admin/settings` | `admin` | Updates settings (blocks private/loopback webhook URLs) | Working (local JSON) |
| `GET /api/admin/accounts` | `admin`, `readonly` | Lists admin accounts | Working |
| `POST /api/admin/accounts` | `admin` | Creates account metadata | **UNVERIFIED / TODO** (no password invite/reset flow verified) |
| `PATCH /api/admin/accounts/:id` | `admin` | Role update / deactivate (revoke) | Working |
| `GET /api/admin/orders` | `requireAuth` | Filtered orders (`status`, `city`, `type`, `q`) | Working |
| `POST /api/admin/orders/:id/transition` | `admin`, `operator_kyc` | 11-state transition with RBAC, KYC gate, mandatory reason | Working |
| `PATCH /api/admin/orders/:id/tracking` | `admin`, `operator_kyc` | Carrier & parcel number update | Working |
| `GET /api/admin/orders/:id/whatsapp-link` | `requireAuth` | Generates honest `wa.me` URL (`autoSent: false`) | Working |
| `POST /api/admin/orders/:id/kyc/upload` | `admin`, `operator_kyc` | MIME + size + magic-byte check into `.blakty-data/kyc-vault/` | POC only (no antivirus, local disk, **no customer self-upload endpoint verified**) |
| `POST /api/admin/orders/:id/kyc/signed-url` | `admin`, `operator_kyc` | Issues 120s HMAC temporary URL | Working (server-side HMAC) |
| `GET /api/kyc/signed/:token` | Signed token (120s TTL) | Streams file with `Cache-Control: private, no-store` | POC only (local disk; serves placeholder text for demo orders) |
| `POST /api/admin/orders/:id/kyc/decision` | `admin`, `operator_kyc` | Approve/reject KYC (mandatory reason on reject) | Working |
| `POST /api/admin/orders/:id/kyc/purge` | `admin` | Deletes local vault file & marks purged | Working (manual only — **no automated retention cron**) |
| `GET /api/admin/audit` | `requireAuth` | Filterable audit log (capped at **300 entries** in `store.json`) | POC only (truncates history!) |
| `GET /api/admin/export/:resource` | `admin`, `operator_kyc`, `readonly` | CSV/JSON export (`orders`, `pricing-history`) with `sanitizeCsvCell` | Working |

---

## 4. Data & State Machine Diagrams

### 4.1 Customer Configurator & Journey Flow (`StepUnifiedConfigurator` + `GuidedOrderJourney`)

```mermaid
flowchart TD
    A["Hero / Flagship Block\nMoroccoInteractiveMap (12 regions)"] -->|"Region -> Prefecture -> Code"| B["plateConfig state\n(src/App.tsx)"]
    A -->|"Radio: Vérifier mon éligibilité"| C["Step 1: StepVehicle\nCarte grise upload REQUIRED"]
    A -->|"Radio: Commander une plaque"| E["Step 3: Plate Configurator\n(upload/eligibility skipped)"]
    C -->|"vehicleDocumentParser.ts\n(filename regex ONLY — no OCR)"| D["Step 2: StepEligibility\neligibilityEngine.ts"]
    D -->|"Eligible / Manual review"| E
    E --> F["Step 4: StepCheckout\ncomputeOrderPricingSnapshot (CLIENT)\nlocalStorage write (NOT POST /api/orders)"]
    F --> G["WhatsApp wa.me link\n(manual customer send)"]
```

### 4.2 Server Order Ops 11-State Machine (`src/lib/orderWorkflow.ts`)

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> submitted
    draft --> cancelled
    submitted --> kyc_pending
    submitted --> awaiting_production
    submitted --> rejected
    submitted --> cancelled
    kyc_pending --> kyc_verified: KYC approved
    kyc_pending --> rejected: reason >= 4 chars
    kyc_pending --> cancelled: reason >= 4 chars
    kyc_verified --> awaiting_production
    kyc_verified --> in_production
    kyc_verified --> cancelled: reason >= 4 chars
    awaiting_production --> in_production
    awaiting_production --> cancelled: reason >= 4 chars
    in_production --> ready
    in_production --> cancelled: reason >= 4 chars
    ready --> shipped
    ready --> delivered
    ready --> cancelled: reason >= 4 chars
    shipped --> delivered
    shipped --> cancelled: reason >= 4 chars
    rejected --> kyc_pending: resubmitted
    rejected --> cancelled: reason >= 4 chars
    delivered --> [*]
    cancelled --> [*]
```

*RBAC enforcement:* `readonly` cannot transition any order (`validateOrderTransition()`). Note: storefront `TrackingPortalSection.tsx` uses a separate legacy `OrderTrackingStatus` enum (`received`, `kyc_validated`, `production`, `installation_scheduled`, `shipped`, `delivered`, `rejected`, `cancelled`).

### 4.3 KYC Upload & Private Access Flow (`server/createApp.ts` — POC Only)

```mermaid
sequenceDiagram
    participant Op as Admin / operator_kyc
    participant API as Express (/api/*)
    participant FS as .blakty-data/kyc-vault/
    participant AV as Antivirus Scanner

    Op->>API: POST /api/admin/orders/:id/kyc/upload (base64 JSON, 15MB limit)
    API->>API: Check MIME allowlist, MAX_KYC_BYTES, magic bytes
    API--xAV: UNVERIFIED / TODO (no malware scan exists)
    API->>FS: Write file with sanitized storageKey
    API-->>Op: kycDocument metadata (status: uploaded)

    Op->>API: POST /api/admin/orders/:id/kyc/signed-url
    API-->>Op: HMAC token URL (120s TTL)
    Op->>API: GET /api/kyc/signed/:token
    API->>API: Verify HMAC + expiry + resolveVaultPath (vaultDir + path.sep)
    API-->>Op: File stream (Cache-Control: private, no-store)
```

> **Note:** On the customer storefront (`StepVehicle.tsx`), uploaded files are **never sent to this endpoint** — they stay as local browser objects only.

---

## 5. Inventory of Mocks, Stubs, Seeded Demo Data & Unverified Items

| Area | Location | Current Reality | Classification |
| --- | --- | --- | --- |
| Seeded orders | `server/createApp.ts` `seedOrders()` | 3 demo orders (`BK-2026-9018`, `BK-2026-8841`, `BK-2026-8492`) with placeholder phone numbers and missing disk files (`storageKey: 'specimen-demo-missing'`) | **Mock / Demo** |
| Seeded order bug | `server/createApp.ts` lines 128–157 | `o1Plate` (`car-front`) and `o2Plate` (`moto`) erroneously carry `specialKind: 'remorque'` | **Bug in seed data** |
| OCR / Carte grise reader | `src/lib/vehicleDocumentParser.ts` | Filename regex only (`(\d{1,5})[-_\s]([1-9]\d?)\.(pdf\|jpe?g\|png)$`); honestly sets `ocrAvailable: false` | **Stub / Honest fallback** |
| Online card payments | `src/lib/payments.ts`, `server/createApp.ts` | Disabled (`onlineGatewayEnabled: false`, `provider: 'none'`). COD & bank transfer marked manual/demo | **UNVERIFIED / TODO** |
| Payment webhooks | `src/lib/payments.ts` | Unit-tested pure handler functions exist, **no Express webhook route** exists | **Disconnected / TODO** |
| WhatsApp notifications | `src/lib/orderWorkflow.ts` `buildHonestWhatsAppLink()` | Pre-filled `wa.me` link only (`autoSent: false`, `whatsappAutoSendWired: false`) | **Manual link only** |
| Dropshipping webhooks | `server/createApp.ts` `integrations` | Config fields saved + private IP SSRF block; **no outbound webhook dispatcher** | **UNVERIFIED / TODO** |
| Regulatory data | `src/data/moroccoRegionsHierarchy.ts`, `src/data/plateValidation.ts`, `src/data/eligibilityRules.ts` | Core dimensions verified in prior docs; W18, Collection, mopeds, trailers, and `*`-marked prefecture codes flagged unverified | **Partially UNVERIFIED / TODO** |
| Company legal IDs | `server/createApp.ts` `defaultPlatformSettings()` | `ice`, `taxIdIf`, `rc`, `bankTransferRib`, full workshop address are `'À renseigner'` | **Placeholder / TODO** |
| CNDP / Loi 09-08 | `defaultPlatformSettings().legal.cndpReference` | Forms F211 / F112 / F118 listed as pending submission | **UNVERIFIED / TODO** |
| Gemini AI integration | `package.json`, `.env.example`, `metadata.json` | `@google/genai` installed, `GEMINI_API_KEY` templated — **never imported or called** | **Unused template artifact** |

---

## 6. Technical Debt, Dead Code & Coupling Risks

1. **Dual pricing engines:** `src/data/pricingConfig.ts` (`computeOrderPricingSnapshot`) vs `src/lib/pricingEngine.ts` (`calculateAuthoritativePriceSnapshot`). Risk of storefront quote contradicting server snapshot once wired.
2. **Dual order/document schemas & state machines:** `src/types/order.ts` + `src/lib/documentWorkflow.ts` (8 states) vs `src/types/adminPlatform.ts` + `src/lib/orderWorkflow.ts` (11 states).
3. **13 dead/legacy components still in `src/components/`** (not imported by `App.tsx`):
   - `AccessoriesSection.tsx`
   - `AdminDashboard.tsx` (old `localStorage` admin; only imports `AdminPaymentsPanel` & `AdminPricingPanel`)
   - `AdminPaymentsPanel.tsx`
   - `AdminPricingPanel.tsx`
   - `CheckoutFunnel.tsx`
   - `ClientTrustPreview.tsx` (only imported by unused `ComponentShowcase.tsx`)
   - `CodeExportSection.tsx`
   - `ColorPaletteSection.tsx`
   - `ComplianceAuditSection.tsx`
   - `ComponentShowcase.tsx`
   - `InteractivePlateConfigurator.tsx` (only imported by unused `ComponentShowcase.tsx`)
   - `PlateConfigurator.tsx`
   - `TypographySection.tsx`
4. **Monolithic files:** `server/createApp.ts` (1,474 lines) and `src/components/admin/AdminSettingsPage.tsx` (1,261 lines) mix routing, auth, seeding, storage, validation, and UI tabs.
5. **Broken `npm run start`:** `package.json` executes `node server.ts` directly, which fails on raw TypeScript syntax / `.ts` imports in standard Node.
6. **Ephemeral session secret fallback:** `server/createApp.ts:325` generates `crypto.randomBytes(32)` per boot if `SESSION_SECRET` is unset, invalidating all sessions on restart and breaking horizontal scaling.
7. **Non-atomic JSON persistence & audit cap:** `persistStore()` uses synchronous `fs.writeFileSync` (risk of corruption on concurrent writes/crash), and `auditLogs` is silently truncated at **300 entries**.
8. **Missing baseline protections:** No React `ErrorBoundary` (`src/main.tsx`), no rate limiting, no CSRF strategy if migrated to cookies, no malware scanning, no structured logger (only `console.log`/`console.error`), no `express.json` route-scoped limit (global `15mb` JSON parser on every endpoint enables DoS memory pressure).
9. **Asset duplication & bundle bloat:** `dist/` is **12 MB**; `dist/assets/index-*.js` is **1.1 MB** (no code splitting); `vite.config.ts` copies all 9.8 MB of `src/assets/images/` raw into `dist/src/assets`, duplicating the 691 KB hero image already emitted into `dist/assets/`.
10. **Lockfile mismatch & missing linter:** `bun.lock` exists without `package-lock.json`; `npm run lint` runs only `tsc --noEmit` (no ESLint).

---

## See also

- Historical baseline reports (archived in Phase 2): [`docs/archive/`](./archive/)
- Legacy deleted logs index: [`docs/ARCHIVE.md`](./ARCHIVE.md)

## Phase 3 Changes

- **Unified pricing & workflow engines:** `packages/contracts/pricingEngine.ts` and `packages/contracts/orderWorkflow.ts` are the single canonical sources of truth (`src/data/pricingConfig.ts` and `src/lib/documentWorkflow.ts` reduced to compatibility shims).
- **Modular server architecture:** `server/createApp.ts` reduced to a thin composer (<80 LOC) delegating to `server/routes/`, `server/services/`, `server/middleware/`, `server/partnerNetwork/`, `server/carteGrise/`, and `server/errors.ts` (`AppError` + `appErrorHandler`).
- **Persistence abstraction:** Added `server/persistence/` (`types.ts`, `jsonFileAdapter.ts`, `index.ts`) wrapping JSON store and async vault I/O behind repository interfaces.
- **Storefront API client & dual-write:** Added `src/lib/api/client.ts` and `src/lib/api/orders.ts`; checkout dual-writes to `POST /api/orders` with `localStorage` fallback, and tracking queries `GET /api/orders/:id` first.
