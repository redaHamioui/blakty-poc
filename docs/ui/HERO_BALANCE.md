# Sign-off — HERO-BALANCE-01

1. Périmètre strictement limité à la colonne gauche du hero dans `src/App.tsx` (l. 748–806) ; la carte SVG droite (`MoroccoReferenceExplorer.tsx`) est inchangée.
2. Le ratio `lg:col-span-5` / `lg:col-span-7` est conservé ; la densité verticale gauche passe de `666 px` à `541 px` (`-125 px`), soit **34 px de moins** que la colonne droite (`575 px`).
3. Typographie `<h1>` réduite de `clamp(2rem,3.1vw+0.7rem,3.4rem) font-extrabold leading-[1.04]` à `clamp(1.75rem,2.4vw+0.5rem,2.6rem) font-bold leading-[1.08]` avec `text-balance` (`41.6 px` desktop, `28 px` / 2 lignes mobile `375×667`).
4. Version arabe `<h1>` harmonisée proportionnellement (`clamp(1.85rem,2.6vw+0.5rem,2.8rem) leading-[1.18]`).
5. Paragraphe ramené à `max-w-[44ch] text-sm sm:text-base text-pretty` (plus aucun mot orphelin en fin de bloc).
6. Les 2 CTA tiennent désormais sur **une seule ligne** à `1440×900` (`52 px` vs `112 px`), et s’empilent proprement sur mobile (`flex-col sm:flex-row`).
7. La boîte carte autour de l’image hero (`rounded-xl border bg-sand shadow-sm`) est supprimée ; l’image est intégrée en **CAS A** (`mix-blend-multiply brightness-[1.13] contrast-[1.06]` + fondu vertical CSS), avec repli lisible en mode sombre (`dark:mix-blend-normal`).
8. Un recadrage `aspect-[2.5/1] max-h-[160px] sm:max-h-[200px] object-cover` cadre les 8 plaques sans rognage ni bande vide, aligné sur la largeur exacte des 2 CTA.
9. Vérifications visuelles headless Chromium validées sur `1440×900` FR, `1440×900` AR (RTL), `1440×900` mode sombre et `375×667` FR (zéro débordement horizontal, zéro erreur console).
10. Note : l’environnement conteneur ne dispose pas de dépôt `.git` initialisé (pas de commit créé ici) ; le script `npm test` n’est pas défini dans `package.json`, les tests unitaires ont été exécutés via `npx tsx --test`.
