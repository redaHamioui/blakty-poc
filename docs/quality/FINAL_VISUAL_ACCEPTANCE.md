# BLAKTY — Rapport final d’acceptation visuelle et tests

**Date** : 28 décembre 2026  
**Outil** : Chromium headless shell via WebSocket CDP natif (`node tests/simplifiedAcceptance.mjs`)  
**Statut** : **`CONDITIONALLY ACCEPTED`**

## Résultats automatisés

### Tests unitaires (`npx tsx --test`)
- `tests/businessRules.test.ts`, `tests/mapAndAcceptance.test.ts`, `tests/paymentsAndDocs.test.ts`, `tests/eligibilityEngine.test.ts`
- **31 / 31 réussis** (`fail: 0`, durée ~2,2 s).
- Vérifie notamment : tarification dynamique, livraison, pose Oujda uniquement, 12 régions `geoBoundaries` sans codes fabriqués `88`/`89`, géométrie officielle en mm, validation KYC, machine à états documentaires & webhooks paiement, unicité de la carte autoritaire, frontières de dates `2026-12-31` / `2027-01-01` du moteur d’éligibilité et absence de faux OCR.

### Compilation & lint
- `compile_applet` : réussi (aucune erreur de build).
- `lint_applet` (`tsc --noEmit`) : réussi (0 erreur TypeScript).

### Vérification navigateur réel (`tests/simplifiedAcceptance.mjs`)
- **Cartes autoritaires détectées** : `1` (conforme).
- **Aperçu Hero dupliqué (« Aperçu en direct · Plaque unifiée »)** : absent (conforme).
- **Sélection Casablanca-Settat → code `6`** : vérifiée (`activeCode: "6"`).
- **Erreurs console / runtime** : `0` (`consoleErrors: []`, `pageErrors: []`).
- **Débordement horizontal (`scrollWidth - innerWidth`)** :
  - Étape 1 (10 largeurs) : `320`, `360`, `375`, `390`, `414`, `480`, `768`, `1024`, `1280`, `1440` → **`0 px` partout**.
  - Étape 4 (4 largeurs) : `320`, `390`, `768`, `1280` → **`0 px` partout**.

## Captures visuelles inspectées (`docs/quality/screenshots/`)

1. `v2_01_homepage_simplified.png` — En-tête 3 zones épuré, Hero 1 CTA, zéro aperçu plaque dupliqué.
2. `v2_02_stepper_vehicle_upload.png` — Étape 1 avec dépôt de carte grise immédiat et avis Loi 09-08.
3. `v2_03_stepper_vehicle_completed.png` — Formulaire prérempli/vérifiable avec bandeau OCR honnête.
4. `v2_04_eligibility_not_required.png` — Résultat `not_required` non incitatif orientant vers les accessoires.
5. `v2_05_eligibility_required.png` — Résultat `required` pour circulation internationale (échéance `2026-12-31`).
6. `v2_06_unified_configurator_desktop.png` — Carte unique et panneau latéral unifié sur desktop.
7. `v2_07_prefecture_code_selected.png` — Casablanca-Settat / code `6` actif.
8. `v2_08_compact_plate_summary.png` — Aperçu compact + format + prix en DH.
9. `v2_09_unified_configurator_mobile.png` — **Corrigé et revérifié** : suppression du rognage gauche des callouts atlantiques et légende mobile propre.
10. `v2_10_checkout_step.png` — Étape 4 avec statuts séparés (`Éligibilité`, `Carte grise`).
11. `v2_11_payment_selection.png` — COD & virement/lien manuel actifs ; carte en ligne honnêtement désactivée.
12. `v2_12_footer_simplified.png` — **Corrigé et revérifié** : ordre `48120 | أ | 48` isolé par `<bdi>` et pied de page simplifié avec `BlaktyFullLogo`.

## Défauts corrigés pendant la revue visuelle

1. **Rognage gauche du SVG carte sur mobile `390px`** (`src/components/MoroccoInteractiveMap.tsx`) : résolu en retirant `min-w-[300px]` et `justify-center` du conteneur flex du SVG et en regroupant proprement les légendes.
2. **Inversion bidirectionnelle visuelle du texte `48120 | أ | 48`** (`src/components/TrackingPortalSection.tsx`) : résolu en entourant la lettre arabe de `<bdi>` dans un `<strong dir="ltr">`.
3. **Disparition de la carte sur l’écran d’accueil** : résolue en restaurant et fusionnant `<StepUnifiedConfigurator />` (contenant l’unique `<MoroccoInteractiveMap />`) comme section vitrine principale `#configurateur` en tête de `App.tsx`, synchronisée avec le parcours guidé en 4 étapes.

## Vérification navigateur de la restauration carte vitrine (`node tests/flagshipMapAcceptance.mjs`)

- **Cartes autoritaires détectées** : `1` sur l’accueil, l’étape 3 et l’étape 4 (`mapCount: 1`).
- **Contenus fusionnés vérifiés** : eyebrow `BLAKTY.COM · IDENTITÉ ORIENTALE MAROCAINE`, titre principal, `Arrêté n° 640.26`, aucun ancien aperçu Hero dupliqué.
- **État partagé vérifié** : sélection `Casablanca-Settat` → `Casablanca-Anfa` → code `6` propagée immédiatement vers la carte d’étape 3 (`Casablanca-Anfa`, `| 6`) et l’étape 4 (Checkout).
- **Débordement horizontal (`scrollWidth - innerWidth`)** : **`0 px`** sur `320, 360, 375, 390, 414, 768, 1024, 1280, 1440`.
- **Erreurs console / runtime** : `0` (`consoleErrors: []`, `pageErrors: []`).
- **Captures `v3` inspectées (`docs/quality/screenshots/`)** :
  - `v3_01_flagship_desktop_1440.png` — Bloc vitrine unifié (desktop `1440px`).
  - `v3_02_flagship_mobile_390.png` — Bloc vitrine unifié (mobile `390px`, carte non rognée).
  - `v3_03_map_region_selected.png` — Région `Casablanca-Settat` sélectionnée + barre hiérarchique dynamique.
  - `v3_04_map_prefecture_code_selected.png` — Préfecture `Casablanca-Anfa` / code `6` reflété sur la plaque.
  - `v3_05_step3_guided_journey.png` — Étape 3 dans le parcours guidé synchronisée sans seconde carte.
  - `v3_06_step3_to_step4_transition.png` — Transition Étape 3 → Étape 4 avec code `6` conservé.
  - `v3_07_flagship_step3_active_header.png` — Bloc carte vitrine avec indicateur `Étape 3 sur 4 active`.

## Bloqueurs restants avant mise en production commerciale

1. Coffre-fort serveur privé chiffré (RBAC, antivirus, URLs non publiques, purge/rétention) pour remplacer le stockage local MVP des cartes grises.
2. Déclarations et conformité **CNDP / Loi 09-08**.
3. Activation contractuelle du prestataire de paiement par carte bancaire (CMI / PSP agréé).
4. Intégration d’un service OCR serveur réel (ou confirmation du flux 100 % manuel opérateur).
5. Vérification juridique finale sur les **PDF officiels des annexes du BO n° 7531** (remorques, W18, collection, codes `*`).
