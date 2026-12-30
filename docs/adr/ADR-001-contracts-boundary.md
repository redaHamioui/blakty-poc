# ADR-001 — Shared domain logic lives in `packages/contracts`

**Status:** Accepted (Phase 1–3)

## Context

The POC had duplicate domain logic: `src/data/pricingConfig.ts` and
`packages/contracts/pricingEngine.ts` both defined pricing rules; `src/lib/documentWorkflow.ts`
and `packages/contracts/orderWorkflow.ts` both defined order state machines.
The server also imported types directly from `src/`, creating a circular
dependency risk and making it impossible to run the domain layer in isolation.

## Decision

All pure domain logic (types, pricing, workflow, compliance, map data, partner
network engine, places service, OpenAPI spec) lives exclusively in
`packages/contracts/`. Neither `src/` nor `server/` are allowed to define
competing implementations of the same rule.

`src/lib/` and `src/types/` keep thin re-export shims for backward compatibility
with component imports. These shims contain no logic.

## Enforcement

`scripts/check-architecture-boundaries.mjs` (run by `npm run lint` and CI) fails
the build if:

- `packages/contracts/**` imports from `src/**` or `server/**`.
- `server/**` imports from `src/**` (the legacy allowlist is empty).
- `src/**` imports from `server/**`.

## Consequences

- Domain rules are testable without starting Express or mounting React.
- Adding a new domain concept requires a single file in `packages/contracts/`
  rather than a decision about which layer owns it.
- The shims in `src/lib/` and `src/types/` are a temporary seam; they should be
  collapsed once all component imports reference `packages/contracts` directly.
