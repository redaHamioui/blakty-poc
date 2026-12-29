# UI/UX Remediation Decisions Log

- **Git absent (`Phase A`) :** le workspace n’est pas un dépôt Git (`fatal: not a git repository`). Les tags/commits par phase (`ui(phase-X)`) sont consignés dans ce journal et `.ui-audit/fix-log.md` jusqu’à l’export GitHub.
- **Playwright / Chromium (`Phase A`) :** aucun binaire navigateur (`chromium`/`google-chrome`) installé dans le conteneur. Le script `scripts/screenshot.mjs` est fourni et prêt à être exécuté en local/CI avec Playwright (`npx playwright install chromium`).
- **D2 — Polices (`Phase E`) :** `Barlow Condensed` a ≥ 7 usages directs dans `PlateSvgRenderer.tsx` (5×) et `BlaktyLogos.tsx` (2×) → conservée et auto-hébergée via `@fontsource/barlow-condensed` aux côtés de `Plus Jakarta Sans`, `Cairo`, et `JetBrains Mono`. `Inter` et `Noto Sans Arabic` retirées.
- **D3 — Largeur `/graveur` (`Phase B`) :** `PartnerPortalPage.tsx` aligné sur `max-w-7xl px-4 sm:px-6` (documenté dans `docs/ui/portal-widths.md`).
- **D5 — Photo hero (`Phase H`) :** l’image `hero-worldwide-plates` n’est pas altérée en place ; filtre CSS `saturate(0.9)` appliqué pour modérer d’éventuelles teintes bleues de plaques étrangères, revue visuelle humaine requise.
