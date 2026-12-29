# MAP_CONFIGURATOR_END_TO_END_TESTS

**Date**: 2026-12-28  
**Automated Test Suites**: `npx tsx --test tests/businessRules.test.ts tests/paymentsAndDocs.test.ts tests/mapAndAcceptance.test.ts` → **23 / 23 PASS**  
**Live Browser Suite**: `node tests/browserAcceptance.mjs` (Chrome for Testing `155.0.8059.12`) → **PASS**

## End-to-End Selection Chain Verified (`Region → Prefecture → Code → Plate`)
1. **Initial state (`05_map_before_selection.png`)**:
   - Single authoritative map mounted (`mapRootCount: 1`, `heroMapCount: 0`).
   - Region `L’Oriental` (`MA-02`) active, `Oujda-Angad` selected, Burgundy badge shows **`48`**, compact & main `<PlateSvgRenderer>` show `48120 | أ (A) | 48`.
2. **Region click on map callout (`06_map_after_region_click.png`)**:
   - Clicked `[data-region-callout="casablanca-settat"]`.
   - `#region-select-embedded` updated to `casablanca-settat`.
   - Stale code `48` is cleanly flagged: `codeBoxPresentBeforePref: false`, orange prompt displayed (`Sélectionnez une préfecture ou province ci-dessus pour appliquer son code à la plaque.`), and main configurator flags cross-region mismatch.
3. **Prefecture selection (`07_prefecture_selection.png`, `09_plate_preview_after_selection.png`)**:
   - Clicked `[data-pref-code="6"]` (`Casablanca-Anfa`).
   - `[data-active-plate-code]` updated to **`6`**.
   - `#cfg-pref` dropdown synchronized to **`6`**.
   - Embedded preview & main configurator `<PlateSvgRenderer>` updated ARIA/text to `Plaque marocaine 520×110mm — 48120 أ (A) 6`.
4. **Express ordering & Checkout flow (`10_express_document_upload.png`, `11_payment_selection.png`)**:
   - Switched to `OPTION 2 · COMMANDE EXPRESS`, advanced Checkout Step 1 → Step 2 (synthetic test data) → Step 3 (`step3Visible: true`, Carte Grise upload dropzone + CNDP Law 09-08 notice).
   - Uploaded valid 1×1 PNG via CDP `DOM.setFileInputFiles`, waited for client validation, and advanced to Step 4 (`step4Visible: true`).
   - Confirmed online card payment remains honestly disabled while COD (demo) and manual transfer are selectable.
5. **Unit & Structural Regression Suite**:
   - Pricing, delivery zones, Oujda installation restriction, plate mm dimensions, Arabic/Latin mapping, KYC file validation, 8-state document workflow, payment webhook lifecycle, reconciliation & safe CSV export, single-map invariant, 12-region non-empty summaries, and zero overlapping callout bounding boxes — **23/23 PASS**.
