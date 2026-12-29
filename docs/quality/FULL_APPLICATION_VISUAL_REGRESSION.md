# FULL_APPLICATION_VISUAL_REGRESSION

**Date**: 2026-12-28  
**Runtime**: Vite production build (`dist/`) served over local ephemeral HTTP, verified in **Chrome for Testing `155.0.8059.12`**.

## Defects Found & Fixed During Visual Inspection
1. **Duplicate Morocco Map (`App.tsx` + `PlateConfigurator.tsx`)** — Structurally removed from Hero; Hero now renders live `<PlateSvgRenderer />` preview card with Region/Prefecture/Code plaque strip.
2. **Invisible Registration Codes on Map (`MoroccoInteractiveMap.tsx`)** — Added 12 dynamic, clickable leader-line callout cards around untouched geoBoundaries ADM1 contours showing short region name, ISO, and `Codes : ...`.
3. **Casablanca-Settat (`MA-06`) SVG Text Overflow** — Caught on rendered screenshot `05_map_before_selection.png` & Chrome DOM bbox check (`272px` text inside `222px` rect). Fixed with 2-line deterministic wrap and `h=54` box; verified `maxOverflowRight: 0` across all 12 boxes.
4. **Default Browser Blue Checkboxes (`09_plate_preview_after_selection.png`)** — Added global `accent-color: #7A1F2B;` for `checkbox`/`radio` inputs in `src/index.css` to strictly preserve the **NO BLUE** palette.
5. **Admin `Vue d'ensemble` Priority Table Clip (`15_admin_orders.png`)** — The `ACTION` column header rendered `ACTI` and `Traiter` button clipped at `1280px`. Tightened cell padding (`px-2.5` / `px-3`) and constrained `Client` column width; verified 100% unclipped after re-capture.
6. **Cart Drawer vs Toast Overlap (`12_cart_drawer.png`)** — Moved `BrandToast` from `bottom-6 right-6` to `bottom-5 left-5` so it no longer sits over the right-side Cart Drawer subtotal.
7. **Screenshot Capture Script Selector (`08_visible_registration_code.png`)** — Switched `clip` selector from `svg` (matched header `MapPin` icon) to `svg[role="group"]` using page coordinates (`window.scrollY`).

## Responsive Overflow Sweep (10 / 10 Viewports Clean)
| Viewport (`px`) | `innerWidth` | `scrollWidth` | `overflowPx` | `mapRootCount` |
|---:|---:|---:|---:|---:|
| `320 × 844` (mobile) | `320` | `320` | `0` | `1` |
| `360 × 844` (mobile) | `360` | `360` | `0` | `1` |
| `375 × 844` (mobile) | `375` | `375` | `0` | `1` |
| `390 × 844` (mobile) | `390` | `390` | `0` | `1` |
| `414 × 844` (mobile) | `414` | `414` | `0` | `1` |
| `480 × 844` (mobile) | `480` | `480` | `0` | `1` |
| `768 × 800` | `768` | `768` | `0` | `1` |
| `1024 × 800` | `1024` | `1024` | `0` | `1` |
| `1280 × 800` | `1280` | `1280` | `0` | `1` |
| `1440 × 800` | `1440` | `1440` | `0` | `1` |
