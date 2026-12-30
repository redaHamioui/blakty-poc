# Architecture Decision Records

Lightweight record of structural decisions made during the Phase 1–4 refactor.
Each entry states the context, the decision, and the consequences — without
rewriting history or attributing decisions to individuals.

| ID | Title | Status |
| --- | --- | --- |
| [ADR-001](./ADR-001-contracts-boundary.md) | Shared domain logic lives in `packages/contracts`, never in `src/` or `server/` | Accepted |
| [ADR-002](./ADR-002-server-domain-layout.md) | `server/` uses domain sub-folders; `security.ts` stays at root as shared infrastructure | Accepted |
| [ADR-003](./ADR-003-test-glob-flat.md) | `tests/*.test.ts` stays flat; CDP/acceptance helpers move to `tests/e2e/` | Accepted |
