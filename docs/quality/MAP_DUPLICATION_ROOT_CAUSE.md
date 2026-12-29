# MAP_DUPLICATION_ROOT_CAUSE

**Date**: 2026-12-28  
**Status**: RESOLVED (Verified in Chrome for Testing 155.0.8059.12)

## Root Cause
Prior to this recovery pass, `<MoroccoInteractiveMap />` was mounted **twice simultaneously** on the storefront DOM:
1. `src/App.tsx:623` rendered `<MoroccoInteractiveMap mode="hero" ... />` inside the Hero section.
2. `src/components/PlateConfigurator.tsx:324` rendered `<MoroccoInteractiveMap mode="embedded" ... />` directly below inside `#configurateur` (with `showMapPanel` defaulting to `true`).

This caused visible duplication on initial load and split user attention across two separate map containers for the same `selectedRegionId` state.

## Structural Fix Applied
- Removed the `MoroccoInteractiveMap` import, `handleSelectPrefectureFromMap` handler, and `<MoroccoInteractiveMap mode="hero" />` JSX from `src/App.tsx` (no CSS hiding).
- Replaced the Hero right column with a live `<PlateSvgRenderer config={plateConfig} />` preview card showing active region, selected prefecture (or explicit `À choisir` prompt if stale across regions), and prominent Burgundy `Code plaque` box, linking down to `#configurateur`.
- Marked the single remaining instance inside `src/components/PlateConfigurator.tsx` with `data-blakty-map-root="authoritative"`.

## Evidence & Regression Enforcement
- Static test (`tests/mapAndAcceptance.test.ts`): asserts `0` mounts of `<MoroccoInteractiveMap` in `src/App.tsx` and exactly `1` mount in `src/components/PlateConfigurator.tsx`.
- Live Chrome 155 DOM audit (`tests/browserAcceptance.mjs`):
  - `mapRootCount`: `1`
  - `svgsWithMapPaths`: `1`
  - `heroMapCount`: `0`
- Screenshot proof: `docs/quality/screenshots/01_home_desktop.png` (Hero has live plate preview only) and `docs/quality/screenshots/05_map_before_selection.png` (single authoritative map in `#configurateur`).
