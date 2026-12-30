# BLAKTY Documentation Index

## Active Docs

- [README](../README.md) — Project overview, stack, setup, and scripts
- [Contributing](../CONTRIBUTING.md) — Prerequisites, setup, test/lint commands, and PR checklist
- [Local Dev Handoff](./LOCAL_DEV_HANDOFF.md) — Local development onboarding and next steps
- [POC Audit & Architecture](./POC_AUDIT_AND_ARCHITECTURE.md) — Forensic architecture audit and current debt
- [Deep Read Audit Report](./AUDIT_REPORT.md) — Full production-readiness audit (pre-refactor baseline)
- [**MVP Engineering Specification**](./MVP_SPEC.md) — Verified current state, hard blockers, in/out scope, architecture requirements, and phased delivery plan
- [POC to MVP Gates](./POC_TO_MVP_GATES.md) — Mandatory release gates (Security, Commerce, Data, Quality)
- [API / Frontend / Contracts Boundaries](./architecture/API_FRONTEND_BOUNDARIES.md) — Dependency ownership rules (`#10`)
- [Shared Contracts README](../packages/contracts/README.md) — OpenAPI 3.1 & shared domain contracts (`#10`, `#11`, `#12`)
- [Three Engines & Guardrails](./business/THREE_ENGINES_AND_GUARDRAILS.md) — Product structure and NARSA/CNDP guardrails
- [MVP Scope](./mvp/MVP_SCOPE.md) · [POC to MVP Gap Analysis](./mvp/POC_TO_MVP_GAP_ANALYSIS.md) · [MVP Roadmap](./mvp/ROADMAP.md)
- [MVP Refinement Backlog](./MVP_REFINEMENT_BACKLOG.md)
- [UX/UI Audit](./UX_UI_AUDIT.md)
- [Cloudflare Prep](./ops/CLOUDFLARE_PREP.md) · [GitHub to Cloudflare Runbook](./GITHUB_TO_CLOUDFLARE_RUNBOOK.md)
- [KYC Retention & CNDP](./privacy/KYC_RETENTION.md)
- [Technical Debt Register](./TECHNICAL_DEBT.md) — Consolidated `TODO` / `FIXME` inventory

## Regulatory

- [Open Regulatory Questions](./regulatory/OPEN_REGULATORY_QUESTIONS.md) — Carta-grise workflow questions pending legal confirmation (Loi n° 09-08 / NARSA)
- [Regulatory Sources](./regulatory/REGULATORY_SOURCES.md) — Source register for official Moroccan plate/NARSA references

## Refactor Phase Logs

- [Phase 2 Changes](./phases/PHASE_2_CHANGES.md) · [Phase 2 Manual Tests](./phases/PHASE_2_MANUAL_TESTS.md)
- [Phase 3 Changes](./phases/PHASE_3_CHANGES.md) · [Phase 3 Manual Tests](./phases/PHASE_3_MANUAL_TESTS.md)
- [Phase 4 Changes](./phases/PHASE_4_CHANGES.md) · [Phase 4 Manual Tests](./phases/PHASE_4_MANUAL_TESTS.md)

## Architecture Decision Records

- [ADR Index](./adr/README.md) — Structural decisions from the Phase 1–4 refactor
  - [ADR-001](./adr/ADR-001-contracts-boundary.md) — Shared domain logic in `packages/contracts`
  - [ADR-002](./adr/ADR-002-server-domain-layout.md) — `server/` domain sub-folders
  - [ADR-003](./adr/ADR-003-test-glob-flat.md) — Flat test glob; `tests/e2e/` for manual helpers

## Archived

- [`docs/archive/`](./archive/) — Earlier root audit, benchmark, roadmap, and test reports preserved with archive headers

## Legacy History

- [Legacy Archive Index](./ARCHIVE.md) — One-line trail (path, commit, purpose) for deleted sprint logs, quality snapshots, and UI remediation logs
