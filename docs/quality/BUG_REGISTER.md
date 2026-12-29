# BLAKTY — Registre des Anomalies (`BUG_REGISTER`)

- **Date de mise à jour :** `2026-12-29` (`[P0.01 | baseline]`)
- **Référence audit complète :** [`docs/quality/AUDIT_BASELINE.md`](./AUDIT_BASELINE.md) (`AUD-01` .. `AUD-30` — **30 `OPEN`**).
- **Statut global :** **8 anomalies historiques majeures/critiques corrigées + 1 ajustement éditorial ; 5 points historiques `OPEN-*` et 30 constats d’audit production `AUD-*` suivis en baseline.**

---

## 1. Anomalies corrigées et vérifiées (historique 2026-12-28)

| ID | STATUS | OWNER | DATE | Sévérité | Composant / Fichier | Repro / Constat | Attendu | Réel (avant fix) | Cause racine | Correctif appliqué | Test de régression | Preuve |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **BUG-001** | `CLOSED` | Engineering | `2026-12-28` | **CRITIQUE** | `src/components/PlateSvgRenderer.tsx`, `src/data/plateValidation.ts` | Sélectionner `Spéciale` → `Remorque (>750 kg)` | Fond **rouge**, caractères **blancs** | Rendu fond blanc / caractères noirs identique à une plaque normale | Aucune logique couleur par catégorie spéciale dans le renderer | Ajout de `getPlateColorSpec()` imposant `#A61E24→#85161B` / `#FFFFFF` + vignette rouge dans `PlateConfigurator.tsx` | Test #7 (`Plate color specs enforce red/white remorque...`) | `PlateSvgRenderer.tsx:37`, `plateValidation.ts:70-83`, `11/11 pass` |
| **BUG-002** | `CLOSED` | Engineering | `2026-12-28` | **CRITIQUE** | `src/components/PlateSvgRenderer.tsx` | Inspecter `viewBox` pour `car-front` et `moto` | Ratios physiques exacts : `520×110` et `180×200` | `car-front` en `520×118` (+7,3 % trop haut) et `moto` en `200×210` (+5,9 % trop large) | Valeurs `viewBox` codées en dur sans source unique | Création de `PLATE_GEOMETRY_SPECS` et liaison directe à `viewBox` dans `PlateSvgRenderer.tsx` | Test #6 (`Plate geometry specs match exact official millimeter dimensions`) | `plateValidation.ts:14-51`, `PlateSvgRenderer.tsx:71-73, 274-275`, `11/11 pass` |
| **BUG-003** | `CLOSED` | Engineering | `2026-12-28` | **CRITIQUE** | `src/components/PlateSvgRenderer.tsx`, `src/components/PlateConfigurator.tsx` | Sélectionner `Spéciale` → `W18` ou `Collection` | Marquage explicite `[NON VÉRIFIÉ / À VALIDER]` ou non homologué | Plaques `W18` et `Collection` affichées sans avertissement réglementaire | Absence de statut de confiance sur les variantes spéciales | `verificationStatus: 'unverified'`, `warningNote` dans `getPlateColorSpec()`, mention SVG `ILLUSTRATIF À VALIDER BO` / `COLLECTION · NON HOMOLOGUÉ`, bannières d'alerte UI | Tests #7 et #9 (`validatePlateConfig ... warnings.length === 3`) | `plateValidation.ts:85-117`, `PlateSvgRenderer.tsx:259-265`, `11/11 pass` |
| **BUG-004** | `CLOSED` | Engineering | `2026-12-28` | **CRITIQUE** | `src/data/moroccoData.ts`, `src/components/PlateConfigurator.tsx` | Ouvrir le sélecteur de lettres de série arabes | Seules les correspondances sourcées sont vérifiées ; les non corroborées sont exclues | Mélange sans statut avec `ح→G`, `ج→J`, `ق→Q` non corroborées et omission de `ل→L` / `ف→F` | Liste saisie sans vérification sur sources officielles/presse | Ajout du champ `verificationStatus` sur `ArabicLetter` ; 7 lettres socle `verified`, 8 secondaires `unverified` (ajout `ل→L`, `ف→F`), retrait `ح`/`ج`/`ق`, suffixe `· À valider BO` | Test #8 (`Arabic to Latin series letter mapping...`) | `moroccoData.ts`, `plateValidation.ts:154-161`, `11/11 pass` |
| **BUG-005** | `CLOSED` | Engineering | `2026-12-28` | **MAJEUR** | `src/components/CheckoutFunnel.tsx` | Déposer un fichier dans la zone Carte Grise (KYC) | Message factuel indiquant la réception locale et un contrôle manuel avant fabrication | Toast trompeur : *« Carte Grise vérifiée et conforme NARSA »* après `setTimeout` client | Validation KYC simulée côté client présentée comme une vérification réglementaire | Remplacement du message par : *« Fichier reçu localement — contrôle manuel requis avant fabrication »* | Revue manuelle + grep `conforme NARSA` = 0 occurrence en code | `grep` `src/` = 0 match (hors changelog couleur) |
| **BUG-006** | `CLOSED` | Engineering | `2026-12-28` | **MAJEUR** | `src/components/InteractivePlateConfigurator.tsx` | Ouvrir la section de démonstration de plaque dans la charte | Même géométrie, même double alphabet, code Oujda `48` résolu par clé | SVG dupliqué divergent (`280×200`, `180×140`, pas de lettre latine, bug `MOROCCO_PREFECTURES[47]`) | Copie historique non consolidée sur `PlateSvgRenderer` | Remplacement du SVG dupliqué par `<PlateSvgRenderer />` et résolution par `.find(p => p.code === 48)` | `compile_applet` + `lint_applet` + inspection | `InteractivePlateConfigurator.tsx` consolidé |
| **BUG-007** | `CLOSED` *(code mort)* | Engineering | `2026-12-28` | **MAJEUR** | `src/components/AdminDashboard.tsx` | Ouvrir le tiroir détail d'une commande dans le Back-Office | Visibilité du motif de commande, de la demande de pose Oujda et du snapshot tarifaire figé | `orderReason`, `installationRequested` et `priceSnapshot` absents du tiroir détail | Champs ajoutés au modèle métier mais non raccordés au drawer admin | Affichage structuré ajouté ; **note `2026-12-29` :** composant désormais non importé (code mort suivi par `AUD-27`) | `compile_applet` + `lint_applet` + test #4 (`computeOrderPricingSnapshot`) | `AdminDashboard.tsx` (remplacé par `AdminSettingsPage.tsx`) |
| **BUG-008** | `CLOSED` | Engineering | `2026-12-28` | **MAJEUR** | `src/components/CheckoutFunnel.tsx`, `src/data/plateValidation.ts` | Tester upload fichier vide (0 octet), exécutable `.exe`, ou `.jpg` avec MIME `text/html` | Rejet strict et message d'erreur explicite | Contrôle minimal sans rejet des fichiers vides, ni repli extension / cohérence MIME | Validation ad hoc inline dans le composant | Centralisation dans `validateKycUploadFile()` (non vide, max 10 Mo, MIME + extension JPG/PNG/PDF) | Test #10 (`validateKycUploadFile blocks empty, oversized, executable...`) | `plateValidation.ts:200-232`, `11/11 pass` |
| **COPY-001** | `CLOSED` | Product / Copy | `2026-12-28` | **MINEUR** | `src/data/eshopData.ts:75` | Consulter la fiche du kit de fixation `kit-rivets-29` | Formulation factuelle sans claim de conformité NARSA non attestée | Texte : *« Fixation inamovible conforme NARSA — Pose hors zone caractères »* | Formulation marketing héritée | Remplacé par : *« Fixation inamovible — Pose hors zone caractères (compatibilité réglementaire à vérifier selon véhicule) »* | Grep `conforme NARSA` = 0 dans `src/` | Diff `src/data/eshopData.ts:75` |

---

## 2. Points ouverts historiques (`OPEN-*`)

| ID | STATUS | OWNER | DATE | Sévérité | Emplacement | Description | Impact / Prochaine étape | Lien audit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **OPEN-001** | `OPEN` | Backend / Infra | `2026-12-29` | **BLOQUANT PROD** | Backend / Infrastructure | Persistance JSON/mémoire volatile et `localStorage` vitrine (pas de PostgreSQL, pas de stockage privé KYC chiffré/antivirus/purge CNDP). | Bloquant pour toute mise en production commerciale réelle. | `AUD-01`, `AUD-10`, `AUD-19` |
| **OPEN-002** | `OPEN` | QA / DevOps | `2026-12-29` | **BLOQUANT VISUEL** | Environnement QA | Aucun navigateur Chromium / Playwright disponible (`NO_PLAYWRIGHT`) dans le conteneur : captures automatisées `320–1440px` non générées. | Exécuter la suite visuelle en CI/environnement équipé Chromium/Playwright avant recette finale (Phase 5). | `AUD-29` |
| **OPEN-003** | `OPEN` | Frontend | `2026-12-29` | **MAJEUR** | `src/components/TrackingPortalSection.tsx` | Le portail de suivi client n'affiche pas encore le détail complet de `priceSnapshot`. | À aligner lors de la Phase 5 (après connexion backend `AUD-19`). | `AUD-25` |
| **OPEN-004** | `OPEN` | Frontend / Design | `2026-12-29` | **MOYEN** | `src/components/MoroccoInteractiveMap.tsx` | La carte utilise des polygones SVG schématiques (*« Illustration vectorielle schématique »*), sans frontières GIS/GeoJSON officielles. | Intégrer un fond GeoJSON sourcé si une précision cartographique est exigée (Phase 5). | `AUD-29` |
| **OPEN-005** | `OPEN` | Product / Legal | `2026-12-29` | **MAJEUR** | `src/data/moroccoData.ts`, `src/data/plateValidation.ts` | 8 lettres secondaires (`K, L, M, N, C, F, R, S`), 14 codes préfectures (`3,12,21,25,57,58,59,64,77,81,82,83,85,86`), `W18` et `Collection` restent `unverified`. | Valider contre le PDF officiel du BO n° 7531 (Arrêté n° 640.26) en Phase 4. | `AUD-24` |

---

## 3. Suivi de la baseline d’audit (`AUD-01` .. `AUD-30`)

Les **30 constats production** issus de l’audit Staff/Principal Engineer sont maintenus dans [`docs/quality/AUDIT_BASELINE.md`](./AUDIT_BASELINE.md) (fiches `docs/sprints/S0-02.md` à `S0-15.md`) :

- **`CLOSED` (17 items) :** `AUD-02`, `AUD-03`, `AUD-04`, `AUD-05`, `AUD-06`, `AUD-07`, `AUD-08`, `AUD-09`, `AUD-12`, `AUD-13`, `AUD-14`, `AUD-16`, `AUD-17`, `AUD-18`, `AUD-20`, `AUD-21`, `AUD-22`
- **`PARTIAL` (3 items) :** `AUD-10` (`S0-15`, `RETENTION_KYC_DAYS` `TODO_LEGAL`), `AUD-11` (`S0-03`, démo OTP gated `VITE_DEMO_OTP`), `AUD-27` (`S0-08`, `AdminDashboard.tsx` en attente d'arbitrage)
- **`OPEN` (10 items) :** `AUD-01`, `AUD-15`, `AUD-19`, `AUD-23`, `AUD-24`, `AUD-25`, `AUD-26`, `AUD-28`, `AUD-29`, `AUD-30`

> Convention : `STATUS` ∈ `{OPEN, IN_PROGRESS, IN_REVIEW, CLOSED, ACCEPTED_RISK, FIXED_PENDING_VISUAL_REVIEW}` · `DATE` au format ISO `YYYY-MM-DD`.

---

## 4. Remédiation UI/UX One-Shot (`UI-*` — `2026-12-29`)

Références : [`docs/ui/ONE_SHOT_REPORT.md`](../ui/ONE_SHOT_REPORT.md), [`docs/ui/SIGN_OFF.md`](../ui/SIGN_OFF.md), `.ui-audit/fix-log.md`.

| Domaine | IDs | STATUS | OWNER | DATE | Preuve |
| --- | --- | --- | --- | --- | --- |
| Hero & fold | `UI-HERO-01..05` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend / Design | `2026-12-29` | `App.tsx`, `MoroccoReferenceExplorer.tsx`, `<Picture />` AVIF/WebP |
| Alignement & rythme | `UI-ALIGN-01..03` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend / Design | `2026-12-29` | `max-w-7xl px-4 sm:px-6`, `docs/ui/portal-widths.md` |
| Cohérence tokens & médias | `UI-COH-01..04` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend / Design | `2026-12-29` | `TW_HEX=0` (5 960 remplacés), `IMAGES_SIZE=791K` |
| Accessibilité | `UI-A11Y-01..04` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend / A11y | `2026-12-29` | `useModalA11y.ts`, `.focus-ring`, `tests/modalA11y.test.ts` (`3/3 pass`) |
| Typographie & RTL | `UI-TYPO-01..03`, `UI-FLOW-01` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend | `2026-12-29` | `GFONTS_HTML=0`, `MICRO_TEXT=0`, `DIR_CLASS=0` |
| Responsive & cibles tactiles | `UI-RESP-01..03` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend | `2026-12-29` | Grilles `grid-cols-1 sm:*`, cibles `44px`, `.ui-audit/touch-targets.md` |
| États async & header partagé | `UI-STATE-01..02`, `UI-FLOW-02` | `FIXED_PENDING_VISUAL_REVIEW` | Frontend | `2026-12-29` | `Skeleton*.tsx`, `ErrorState.tsx`, `SecondaryHeader.tsx` |

