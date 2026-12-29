# UI/UX Remediation Sign-Off

- **Date :** `2026-12-29`
- **Statut cible :** `READY_FOR_VISUAL_REVIEW`
- **Environnement de build :** Node.js / Vite / TypeScript (conteneur sans `.git` ni Chromium/Playwright)

## Contrôles automatisés validés
- [x] `npm run build` (`compile_applet`) : **OK**
- [x] `tsc --noEmit` (`lint_applet`) : **OK** (`0` erreur)
- [x] `npx tsx --test tests/*.test.ts` : **`69 / 69 pass`** (66 existants + 3 nouveaux `tests/modalA11y.test.ts`)
- [x] Probe serveur `NODE_ENV=production node dist-server/server.js` : `/livez` **`200`**, `/readyz` **`200`**, arrêt propre `SIGTERM`
- [x] Grep `[#HEX]` Tailwind dans `src/**/*.{ts,tsx}` : **`0`**
- [x] Grep micro-texte `< 11px` dans `src/` : **`0`**
- [x] Grep classes directionnelles physiques (`text-left/right`, `pl/pr/ml/mr/left/right-*`) dans `src/` (hors `codeSnippets.ts`) : **`0`**
- [x] Grep classes bleues (`blue-/sky-/cyan-/indigo-`) dans `src/` : **`0`**
- [x] Grep Google Fonts CDN dans `index.html` : **`0`** (100 % `@fontsource/*` auto-hébergé)
- [x] Poids total `src/assets/images/` : **`791 KB`** (cible `< 2 MB`, réduit depuis `11 MB`)
- [x] Aucun fichier `server/**`, `.env*`, ni test existant modifié (`R2`)

## Vérifications manuelles / CI requises avant mise en production
- [ ] Captures visuelles Playwright `320px`, `375px`, `768px`, `1024px`, `1440px` (FR + AR RTL, clair + sombre) via :
  ```bash
  node scripts/screenshot.mjs
  ```
  *(non exécutable dans ce conteneur : `NO_BROWSER` / Chromium absent)*.
- [ ] Contrôle visuel humain du hero `saturate-[0.9]` (`D5`) et du header `320 px` (`4 × 44px` + badge logo `h-7`).
- [ ] Audit Lighthouse mobile & clavier (`Tab`, `Shift+Tab`, `Escape`) en navigateur réel.
