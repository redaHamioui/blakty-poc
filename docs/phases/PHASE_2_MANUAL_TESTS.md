# Phase 2 Manual Verification Checklist

1. [ ] Verify unused legacy components are deleted:
   ```bash
   git ls-files src/components/ | grep -E 'AdminDashboard|CheckoutFunnel|AccessoriesSection|CodeExportSection|ColorPaletteSection|ComplianceAuditSection|TypographySection'
   ```
   Expected: empty output.
2. [ ] Verify historical folders are removed from working tree:
   ```bash
   ls docs/sprints docs/quality docs/ui .ui-audit 2>/dev/null
   ```
   Expected: `No such file or directory` for each.
3. [ ] Verify 8 root historical files are in `docs/archive/` with archive headers:
   ```bash
   ls docs/archive/ && head -n 3 docs/archive/TECHNICAL_AUDIT.md
   ```
   Expected: all 8 files present, starting with `> ARCHIVED: This document reflects an earlier point in the project...`.
4. [ ] Verify `docs/ARCHIVE.md` exists and lists deleted files:
   ```bash
   cat docs/ARCHIVE.md | head -n 20
   ```
5. [ ] Verify stale `@google/genai` reference is gone:
   ```bash
   grep -r "google/genai" README.md package.json
   ```
   Expected: empty output.
6. [ ] Verify test count update in `README.md` and `docs/LOCAL_DEV_HANDOFF.md`:
   ```bash
   grep -r "71 tests" README.md docs/LOCAL_DEV_HANDOFF.md
   grep -r "78 tests" README.md docs/LOCAL_DEV_HANDOFF.md
   ```
7. [ ] Verify `docs/README.md` exists and is readable.
8. [ ] Run `npm run build` — verify exit code `0`.
9. [ ] Run `npm test` — verify all tests pass (81 passing, 0 failing).
10. [ ] Run `bun run dev`, open `http://localhost:3000/` in a browser, and verify the storefront renders.
11. [ ] Record total diff stats:
    ```bash
    git diff --stat pre-phase-2..HEAD | tail -n 1
    ```
12. [ ] Confirm `docs/TECHNICAL_DEBT.md` lists **57** `TODO`/`FIXME` entries.
