# ADR-002 — `server/` uses domain sub-folders; `security.ts` stays at root

**Status:** Accepted (skeleton phase, post-Phase-4)

## Context

The original `server/` had two 1,700+ LOC god-files (`createApp.ts`,
`partnerNetworkRoutes.ts`) and several peer-level files mixed with domain
routers (`workshopDiscoveryRoutes.ts`, `errors.ts`, `openapiDocs.ts`).

## Decision

Domain routers, services, and repositories are grouped by business domain:

```text
server/carteGrise/      router.ts, service.ts, middleware.ts
server/partnerNetwork/  router.ts, service.ts, repository.ts, middleware.ts
server/workshopDiscovery/ router.ts
server/persistence/     types.ts, jsonFileAdapter.ts, index.ts
server/services/        storeService.ts
server/routes/          admin.ts, auth.ts, docs.ts, errors.ts, health.ts, openapiDocs.ts, orders.ts
server/middleware/      securityMiddleware.ts, errors.ts
```

`server/security.ts` is kept at the `server/` root rather than moved into
`middleware/` because it is a shared infrastructure module imported by every
domain layer (logger, JWT, scrypt, SSRF guard, LRU cache). Moving it would
gain a one-level depth reduction at the cost of updating imports across all
domain sub-folders.

`server/createApp.ts` is the composition root — it imports all domain routers
and wires them onto the Express app. It contains no business logic.

## Consequences

- A new domain area gets its own sub-folder following the established pattern
  (router, service, optionally middleware/repository).
- `server/security.ts` is the one intentional exception to the "no stray root
  files" rule; its location is justified by its role as shared infrastructure.
- Route-level files that do not belong to a business domain (`health`, `errors`,
  `openapiDocs`) live under `server/routes/`.
