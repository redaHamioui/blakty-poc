# REGION_CODE_VISIBILITY_AUDIT

**Date**: 2026-12-28  
**Browser Validated**: Chrome for Testing `155.0.8059.12`

## Root Cause of Previously Invisible Codes
In the prior version of `src/components/MoroccoInteractiveMap.tsx`, the `<svg>` rendered only 12 `<path>` polygons and one empty white `<circle>` at `activeRegion.labelX / labelY`. There were **zero `<text>` nodes**, zero region names, and zero registration codes anywhere on the map surface.

## Implemented Dynamic Code Callouts (Source: `getPrefecturesForRegion`)
No registration code is hardcoded in the map component. Every callout label is generated dynamically by `formatRegionCodesSummary(regionId)` from `src/data/moroccoRegionsHierarchy.ts`:

| ISO | Region | Rendered Map Text (`browserAcceptance.mjs`) | Overflow R/B |
|---|---|---|---|
| `MA-01` | Tanger-Tétouan | `Codes : 40–45, 75, 86*` | `0 / 0` |
| `MA-02` | L’Oriental | `Codes : 48–53, 76, 77*` | `0 / 0` |
| `MA-03` | Fès-Meknès | `Codes : 15–23*, 46, 47` | `0 / 0` |
| `MA-04` | Rabat-Salé-Kénitra | `Codes : 1–5*, 59*, 82*` | `0 / 0` |
| `MA-05` | Béni Mellal-Khénifra | `Codes : 24, 57*, 61, 62` | `0 / 0` |
| `MA-06` | Casablanca-Settat | `Codes : 6–14*, 55, 56, 58*,` / `72–74, 81*` | `0 / 0` |
| `MA-07` | Marrakech-Safi | `Codes : 26–32, 54` | `0 / 0` |
| `MA-08` | Drâa-Tafilalet | `Codes : 25*, 38, 39, 83*, 85*` | `0 / 0` |
| `MA-09` | Souss-Massa | `Codes : 33–37, 66` | `0 / 0` |
| `MA-10` | Guelmim-Oued Noun | `Codes : 64*, 65, 67` | `0 / 0` |
| `MA-11` | Laâyoune-Sakia El Hamra | `Codes : 63, 68, 69` | `0 / 0` |
| `MA-12` | Dakhla-Oued Ed-Dahab | `Codes : 70, 71` | `0 / 0` |

`*` denotes ranges/entries containing at least one `verificationStatus: 'unverified'` code pending cross-check against the official BO n° 7531 PDF annex. Fabricated codes `88` and `89` remain excluded (verified by unit test).
