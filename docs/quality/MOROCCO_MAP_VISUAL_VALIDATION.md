# MOROCCO_MAP_VISUAL_VALIDATION

**Date**: 2026-12-28  
**Geometry Source**: geoBoundaries Open (`gbOpen/MAR/ADM1`, CC-BY 4.0, EPSG:4326 → Mercator)  
**Browser Validated**: Chrome for Testing `155.0.8059.12` (`/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell`)

## Visual Architecture
- The original `src/data/moroccoGeoPaths.ts` polygon paths and centroids (`460 × 492`) remain **100% untouched**.
- The display SVG in `src/components/MoroccoInteractiveMap.tsx` expands its `viewBox` to `0 0 672 496` with `<g transform="translate(10, 6)">`, placing crisp, non-overlapping leader-line callout cards around the country:
  - **West/Atlantic margin (`x=8, w=196`)**: `MA-01`, `MA-04`, `MA-06` (`h=54` two-line wrap), `MA-07`, `MA-09`.
  - **East margin (`x=468, w=196`)**: `MA-03`, `MA-02`, `MA-05`, `MA-08`.
  - **South Atlantic east margin (`x=288, w=224`)**: `MA-10`, `MA-11`, `MA-12`.
- All decorative lines and `<text>` nodes carry `pointer-events-none` so both polygon clicks and callout-box clicks reliably select regions.
- Active region renders in Burgundy `#7A1F2B` with ivory `#F8F4EC` text; regions containing `unverified` codes carry subtle sand fill `#E5D5BE` and explicit `*` notation.

## Defect Caught & Fixed During Visual Acceptance
- **Issue**: Initial pixel inspection of `05_map_before_selection.png` and `07_prefecture_selection.png` showed `Casablanca-Settat` (`MA-06`) code list (`Codes : 6–14*, 55, 56, 58*, 72–74, 81*`) overflowing past the right border of its 196px rectangle.
- **Fix**: Added deterministic 2-line wrapping for long code summaries and increased `MA-06` box height to `54px`, shifting left column Y slots to `8, 56, 104, 164, 212` (zero overlap).
- **Re-verification**: Chrome SVG `getBBox()` check confirmed `anyCalloutOverflow: false` (`maxOverflowRight: 0`, `maxOverflowBottom: 0` across all 12 regions). Visually re-verified in `docs/quality/screenshots/08_visible_registration_code.png`.

## Note on Palette
- Strictly **NO BLUE** in map styling, fills, callouts, borders, or UI controls. Native checkboxes in `PlateConfigurator` were also patched via `accent-color: #7A1F2B` in `src/index.css` after screenshot `09_plate_preview_after_selection.png` exposed default browser blue checkboxes.
