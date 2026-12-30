# Phase 3 Changes — Structural Refactor

## Per-Task Summary

- **Backup tag:** Created `pre-phase-3` at commit `6410962`.
- **T1 — Unify pricing engine:** Merged storefront commercial pricing helpers into canonical `packages/contracts/pricingEngine.ts`. Replaced `src/data/pricingConfig.ts` with a thin re-export shim. Added `tests/pricingParity.test.ts` (2 tests).
- **T2 — Unify workflow engine:** Merged 8-state storefront document workflow helpers into canonical `packages/contracts/orderWorkflow.ts`. Replaced `src/lib/documentWorkflow.ts` with a thin re-export shim. Added `tests/workflowParity.test.ts` (2 tests).
- **T3 — Split server god files:**
  - `server/carteGriseRoutes.ts` (935 LOC) → `server/carteGrise/{router.ts (576 LOC), service.ts (366 LOC), middleware.ts (42 LOC)}`.
  - `server/partnerNetworkRoutes.ts` (1,876 LOC) → `server/partnerNetwork/{router.ts (1,414 LOC), service.ts (304 LOC), middleware.ts (78 LOC), repository.ts (154 LOC)}`.
  - `server/createApp.ts` (1,734 LOC) → thin composer (**82 LOC**) delegating to `server/routes/{health.ts, docs.ts, orders.ts, auth.ts, admin.ts}`, `server/services/storeService.ts`, and `server/middleware/securityMiddleware.ts`.
- **T4 — Persistence abstraction:** Created `server/persistence/{types.ts, jsonFileAdapter.ts, index.ts}` with `OrderRepository`, `PartnerRepository`, `CarteGriseRepository`, `AdminRepository`, and async `VaultStorageRepository`. Routed all direct `fs.*Sync` calls in `server/` through repositories; vault file operations in request handlers now use async `fs/promises` (`writeFile`, `access`, `unlink`), while `store.json` / `network-store.json` full-snapshot writes retain `TODO(Phase-4)` markers inside `jsonFileAdapter.ts` for async caller migration. Added `tests/persistenceRoundtrip.test.ts` (1 test).
- **T5 — Frontend API client & dual-write:** Created `src/lib/api/client.ts` (typed `fetch` wrapper, timeout, `ApiClientError`) and `src/lib/api/orders.ts` (`getOrders`, `createOrder`, `getOrderById`). Wired `src/App.tsx` checkout (`handleOrderCreated`) to dual-write `POST /api/orders` while keeping `localStorage` as fallback, and wired `src/components/TrackingPortalSection.tsx` to query `GET /api/orders/:id` first with `localStorage` fallback. Added `tests/apiClient.test.ts` (1 test).
- **T6 — Error & logging consistency:** Created `server/errors.ts` (`AppError` + `appErrorHandler`), wired into `server/middleware/securityMiddleware.ts`. Verified zero `console.*` calls in `server/`.
- **T7 — Docs update:** Updated `docs/architecture/API_FRONTEND_BOUNDARIES.md` and `docs/POC_AUDIT_AND_ARCHITECTURE.md` with the Phase 3 structure.

## New `server/` Layout

```text
server/
├── carteGrise/
│   ├── middleware.ts
│   ├── router.ts
│   └── service.ts
├── middleware/
│   └── securityMiddleware.ts
├── migrations/
│   └── 001_partner_network.sql
├── partnerNetwork/
│   ├── middleware.ts
│   ├── repository.ts
│   ├── router.ts
│   └── service.ts
├── persistence/
│   ├── index.ts
│   ├── jsonFileAdapter.ts
│   └── types.ts
├── routes/
│   ├── admin.ts
│   ├── auth.ts
│   ├── docs.ts
│   ├── health.ts
│   └── orders.ts
├── services/
│   └── storeService.ts
├── createApp.ts
├── errors.ts
├── openapiDocs.ts
├── security.ts
└── workshopDiscoveryRoutes.ts
```

## Test & Build Verification

- `npm run lint` (`check:boundaries`, `check:openapi`, `tsc --noEmit`, `eslint .`): **0 errors** (6 pre-existing `react-refresh` warnings).
- `npm test`: **87/87 passing** (up from 81 in Phase 2; +6 tests across `pricingParity`, `workflowParity`, `persistenceRoundtrip`, `apiClient`).
- `npm run build`: **Succeeded** (`dist/` + `dist-server/server.js`).

## Intentional Behavioral Notes

- **Dual-write checkout & API-first tracking:** Storefront checkout still writes `localStorage` immediately so offline/demo UX never blocks, and fires `POST /api/orders` asynchronously. `TrackingPortalSection` queries `GET /api/orders/:id` for `BK-YYYY-*` references and falls back to `localStorage` when the server route is unavailable or returns `404` (pending Phase 5 DB/GET endpoint).
- **Async vault I/O:** KYC file writes, existence checks, and purges in Express handlers are now non-blocking async `fs/promises` calls via `repos.vault`.
