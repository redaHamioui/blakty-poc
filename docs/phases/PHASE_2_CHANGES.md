# Phase 2 Changes — Dead Code & Markdown Cleanup

## Before / After Metrics

| Metric | Before (`pre-phase-2`) | After Phase 2 | Delta |
| --- | ---: | ---: | ---: |
| Workspace non-build files | 309 | 193 | -116 files |
| Tracked git files (`git ls-files`) | 307 | 191 | -116 files |
| Source/doc LOC | 49,437 | 43,570 | -5,867 LOC |
| Diff stat (`pre-phase-2..HEAD`) | — | — | 141 files changed, +458 / -6,065 lines |

## Per-Task Summary

- **Backup tag:** Created `pre-phase-2` at commit `65f0b57`.
- **T1 — Delete 7 unused TSX components:** Verified zero external references via `grep` across `src/`, `server/`, `packages/`, `tests/`. Deleted `src/components/AdminDashboard.tsx`, `CheckoutFunnel.tsx`, `AccessoriesSection.tsx`, `CodeExportSection.tsx`, `ColorPaletteSection.tsx`, `ComplianceAuditSection.tsx`, `TypographySection.tsx` (-4,181 LOC).
- **T2 — Archive and delete historical docs:** Created `docs/ARCHIVE.md` (113 one-line entries with path, last commit hash, and title/purpose). Deleted `docs/sprints/*.md` (15 files), `docs/quality/*.md` + `docs/quality/screenshots/*.png` (85 files), `docs/ui/*.md` (5 files), `docs/mobile/fix-log.md` (1 file), and `.ui-audit/*.md` (7 files) in separate per-folder commits.
- **T3 — Move 8 root historical MDs to `docs/archive/`:** Prepended the archive notice banner to `ACCESSORY_RESEARCH.md`, `COMPETITIVE_BENCHMARK.md`, `FEATURE_GAP_ANALYSIS.md`, `IMPLEMENTATION_REPORT.md`, `PARTNER_NETWORK_NOTES.md`, `PRODUCT_ROADMAP.md`, `TECHNICAL_AUDIT.md`, `TEST_REPORT.md` and moved them into `docs/archive/`. Added "See also" links in `docs/POC_AUDIT_AND_ARCHITECTURE.md`.
- **T4 — Fix `README.md` & boundary docs:** Removed stale `@google/genai ^2.4.0` claim from `README.md`, updated test count (`71` → `78` baseline, now `81` passing including Phase 1 `prodEnvFailFast`), added the Documentation Index section to `README.md`, updated `docs/LOCAL_DEV_HANDOFF.md`, and marked `#10` allowlist empty (`47918cd`) in `docs/architecture/API_FRONTEND_BOUNDARIES.md` and `packages/contracts/README.md`.
- **T5 — Docs index:** Created `docs/README.md` with Active Docs, Archived (`docs/archive/`), and Legacy History (`docs/ARCHIVE.md`) sections.
- **T6 — Markdown lint & link check:** Added `markdownlint-cli2` (`devDependencies`), `.markdownlint.jsonc` (allowing noisy formatting rules in existing POC docs with comments), `lychee.toml`, and `Markdown lint` + `Link check` (`lycheeverse/lychee-action@v2`) steps in `.github/workflows/ci.yml`.
- **T7 — TODO/FIXME consolidation:** Generated `docs/TECHNICAL_DEBT.md` with all **57** `TODO`/`FIXME` occurrences across `src/`, `server/`, `packages/`, `tests/`. No source files were edited.

## Skipped / Notes

- `lychee` binary is not installed locally in the sandbox, so link checking was configured via `lychee.toml` and `lycheeverse/lychee-action@v2` in CI while `markdownlint-cli2` ran locally (0 errors across 21 files).
- `npm run lint`, `npm test` (81/81 passing), and `npm run build` all pass.
