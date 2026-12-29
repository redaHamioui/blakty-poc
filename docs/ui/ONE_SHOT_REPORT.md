# Rapport One-Shot — Remédiation UI/UX (`NOT_READY` → `READY_FOR_VISUAL_REVIEW`)

- **Date :** `2026-12-29`
- **Résultat global :** **`READY_FOR_VISUAL_REVIEW`** (en attente des captures visuelles sur un environnement équipé de Chromium/Playwright)

## 1. Métriques avant / après

| Indicateur | Avant | Après | Preuve |
| --- | ---: | ---: | --- |
| Classes Tailwind `[#HEX]` dans `src/` | `5 960` (`69` uniques) | **`0`** | `grep` + `.ui-audit/color-map.md` |
| Classes micro-texte `< 11px` dans `src/` | `114` | **`0`** | `grep` + `.ui-audit/rtl-migration.md` |
| Classes directionnelles physiques (`src/` hors snippets) | `154` | **`0`** | `grep` + `.ui-audit/rtl-migration.md` |
| Classes bleues (`blue/sky/cyan/indigo`) | `0` | **`0`** | `grep` |
| Appels CDN Google Fonts (`index.html`) | `3` balises | **`0`** (`@fontsource/*`) | `docs/ui/typography.md` |
| Poids `src/assets/images/` | `11 MB` | **`791 KB`** (`-93 %`) | `scripts/optimize-images.mjs` |
| Hero LCP | `768 KB` JPEG | **`10.6 KB` AVIF (640w) / `18.8 KB` AVIF (1024w)** | `<Picture fetchPriority="high">` |
| Tests automatisés (`npx tsx --test tests/*.test.ts`) | `66 / 66` | **`69 / 69 pass`** | `+3` `tests/modalA11y.test.ts` |
| Compilation & TypeScript | OK | **`compile_applet` + `tsc --noEmit` OK** | Phase I |
| Probe prod `dist-server/server.js` | `/livez 200` | **`/livez 200`, `/readyz 200`** | Phase I |

## 2. Synthèse par phase
- **A (Baseline)** : `66/66` tests vérifiés, ImageMagick AVIF/WebP détecté, `D2` (`Barlow Condensed` conservé), `NO_GIT` et `NO_BROWSER` consignés dans `.ui-audit/decisions.md`.
- **B (Hero & Rythme)** : Bannière intégrée au hero `min-h-[calc(100svh-56px)]`, hauteur SVG carte responsive, conteneurs alignés `max-w-7xl px-4 sm:px-6` (y compris `/graveur`, `docs/ui/portal-widths.md`), rythme `py-7 sm:py-9 lg:py-10`, footer compact `py-6 sm:py-8`.
- **C (Tokens couleur)** : 11 tokens sémantiques ajoutés dans `src/index.css @theme`, 5 960 classes arbitraires remplacées dans 52 fichiers, CSS hors `@theme` converti en `var(--color-*)`.
- **D (Accessibilité)** : `useModalA11y` déployé sur `InfoLegalModal`, `CartDrawer`, `HeaderModals`, `EshopSection` ; `.focus-ring` ajouté ; 41 `focus:outline-none` remplacés par `focus-visible:` ; liens de navigation header protégés ; contraste `brass` corrigé en `brass-text`.
- **E (Typographie & RTL)** : 4 familles auto-hébergées via `@fontsource/*`, `text-[6px/9px/10px/13px]` normalisés, 154 classes directionnelles converties en propriétés logiques (`start/end/ps/pe/ms/me`).
- **F (Responsive & Touch)** : `grid-cols-1 sm:grid-cols-3` (`PartnerOnboardingForm`), `grid-cols-1 sm:grid-cols-2` (`PartnerPortalPage`), cibles tactiles principales portées à `44px` (`.ui-audit/touch-targets.md`).
- **G (États async & Header partagé)** : `Skeleton`, `SkeletonCard`, `SkeletonTable`, `SkeletonStepper`, `ErrorState` et `SecondaryHeader` déployés sur les portails secondaires et panneaux admin.
- **H (Images)** : `<Picture />` AVIF/WebP/JPEG sur le hero, compression progressive de tous les JPEGs catalogue, suppression de l'ancien hero `768 KB`.
- **I (Vérification)** : `69/69 pass`, build + lint OK, probe prod `/livez` + `/readyz` `200`.

## 3. Limitations & exceptions honnêtes
- **Aucun dépôt `.git` dans le conteneur (`NO_GIT`)** : pas de commits atomiques git créés ; l'historique par phase est tracé dans `.ui-audit/fix-log.md`.
- **Aucun binaire Chromium/Playwright (`NO_BROWSER`)** : aucune capture d'écran ni mesure Lighthouse n'a été simulée. Utiliser `node scripts/screenshot.mjs` dans un environnement équipé.
- **Exceptions couleur hors classes Tailwind** : codes couleurs réglementaires de plaques dans `src/data/plateValidation.ts` (testés par `tests/businessRules.test.ts`), documentation swatch/changelog dans `src/data/moroccoData.ts`, extraits copiables dans `src/data/codeSnippets.ts`, styles d'impression facture HTML dans `TrackingPortalSection.tsx`.
- **Reste à vérifier humainement** : rendu `320px` du header (`4 × 44px` + logo `h-7`), saturation hero `saturate-[0.9]`, navigation RTL complète.
