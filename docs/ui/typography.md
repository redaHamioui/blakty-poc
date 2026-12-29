# Typographie — Self-hosted (`@fontsource`)

Décision **`D2`** : les 4 familles typographiques sont conservées et auto-hébergées via `@fontsource/*` (aucune requête CDN `fonts.googleapis.com` dans `index.html`).

| Token CSS | Famille | Poids embarqués | Usage |
|---|---|---|---|
| `--font-sans` | `Plus Jakarta Sans` | `400, 500, 600, 700, 800` | UI générale, titres FR, corps de texte |
| `--font-arabic-plate` | `Cairo` | `600, 700, 800, 900` | Interface arabe (RTL), plaques arabes |
| `--font-mono` | `JetBrains Mono` | `400, 500, 600` | Références commandes, prix tabulaires, specs |
| `--font-plate` | `Barlow Condensed` | `600, 700, 800` | Rendu SVG plaques (`PlateSvgRenderer`, `BlaktyLogos`, `codeSnippets`) |

## Échelle minimale (`R5`)
- Aucune classe `< 11px` autorisée (`text-[6px]`, `text-[9px]`, `text-[10px]` migrées vers `text-[11px]` / `text-xs` / `text-sm`).
- En mode arabe (`dir="rtl"`), les titres principaux utilisent un interligne `leading-[1.15]` et un corps confortable (`text-[1.02rem]`).
- `font-variant-numeric: tabular-nums` appliqué via `.font-tabular` et `.font-plate` pour l'alignement des montants MAD et des immatriculations.

## Fichiers modifiés
- `index.html` : suppression des balises `<link>` vers Google Fonts et `preconnect`.
- `src/index.css` : `@import "@fontsource/..."` en tête de fichier (avant `@import "tailwindcss"`).
