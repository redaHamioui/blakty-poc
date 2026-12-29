# BLAKTY — UX du configurateur unifié et carte vitrine

## Restauration du bloc vitrine principal (`#configurateur`)

La première passe de simplification avait retiré `PlateConfigurator.tsx` d’`App.tsx` et déplacé `<MoroccoInteractiveMap />` uniquement derrière l’étape 3 conditionnelle (`activeStep === 3`), rendant la carte invisible à l’arrivée sur la page d’accueil.

La correction fusionne désormais les **3 blocs** en **une seule section vitrine proéminente** montée dans `src/App.tsx` via `<StepUnifiedConfigurator />` :

1. **Identité de marque** : `BLAKTY.COM · IDENTITÉ ORIENTALE MAROCAINE` / `La plaque marocaine unifiée, conçue avec rigueur et authenticité.`
2. **Cadre réglementaire** : `Configurateur unifié · Arrêté n° 640.26 — BO n° 7531`
3. **Sélection géographique interactive** : `Choisissez votre région, votre préfecture ou province, puis identifiez le code correspondant à votre plaque.` + l’unique `<MoroccoInteractiveMap />` (`data-blakty-map-root="authoritative"`).

## Source unique de vérité et intégration au parcours 4 étapes

- **Une seule instance `<MoroccoInteractiveMap />`** dans tout le DOM (dans `StepUnifiedConfigurator.tsx` ; `0` dans `App.tsx` et `0` dans `GuidedOrderJourney.tsx`).
- **Un seul état partagé** dans `App.tsx` (`plateConfig`, `selectedRegionId`, `journeyStep`, `pricingConfig`, `hasJourneyDocument`).
- **Barre hiérarchique dynamique** intégrée en tête de carte : `Région → Préfecture / Province → Code plaque`.
- **Intégration Étape 3** : cliquer sur `Plaque` dans le stepper fait défiler vers `#configurateur` avec l’indicateur `Étape 3 sur 4 active · Configurez votre plaque ci-dessous`, tandis que la carte d’étape 3 dans `GuidedOrderJourney` affiche un résumé synchronisé (région → ville, numéro/lettre/code isolé par `<bdi>`, prix) et la transition vers l’étape 4.
- **Mobile (`320px`–`414px`)** : séquence verticale naturelle sans rognage des étiquettes atlantiques (`w-full h-auto max-w-[760px] block mx-auto`, `overflow: 0`).
