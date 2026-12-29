# BLAKTY — Rapport de Tests de Régression

Date : **2026-12-28**  
Statut : **Tests unitaires métier, compilation Vite, typage TypeScript et audit statique `grep` PASSÉS. Tests E2E navigateur non exécutés (`NO_PLAYWRIGHT`).**

---

## 1. Synthèse des exécutions réelles

| Vérification | Commande / Outil | Résultat | Détails |
| --- | --- | --- | --- |
| **Tests automatisés métier & plaques** | `npx tsx --test tests/businessRules.test.ts` | **PASS (11/11)** | `0 fail`, `0 cancelled`, `0 skipped`, `0 todo`, durée `264,69 ms` |
| **Compilation applicative** | `compile_applet` (Vite build) | **PASS** | `Build succeeded - the applet is compiled` |
| **Vérification statique TypeScript** | `lint_applet` (`tsc --noEmit`) | **PASS** | `Linting completed successfully` (0 erreur) |
| **Audit NO BLUE & fausses mentions NARSA** | `grep -rnIE 'conforme NARSA\|bandeau bleu\|#1D4ED8\|#2563EB\|#3B82F6\|bg-blue-\|text-blue-\|border-blue-' src/ index.html` | **PASS (0 résidu actif)** | Seule ligne restante : `src/data/moroccoData.ts:179` (changelog documentant le retrait du bleu) |
| **Tests navigateur E2E / captures visuelles** | Détection Chromium / Playwright | **NON EXÉCUTÉ** | `NO_PLAYWRIGHT` — aucun binaire Chromium/Chrome ni package Playwright dans le conteneur |

---

## 2. Détail des 11 tests automatisés (`tests/businessRules.test.ts`)

| # | Test | Résultat | Durée | Ce qui est prouvé |
| :---: | --- | :---: | :---: | --- |
| 1 | `PricingConfig resolves live plate prices for front, rear, pair, and moto` | **PASS** | `1,24 ms` | `99 DH` avant/arrière, `189 DH` paire, `89 DH` moto, cumul `extraPairs` (`378 DH`) |
| 2 | `Delivery fees match Oriental, major cities, and Southern provinces` | **PASS** | `0,23 ms` | Oujda `20 DH`, Casablanca `30 DH`, Dakhla `40 DH` |
| 3 | `Installation availability is strictly enabled for Oujda and blocked outside Oujda` | **PASS** | `0,25 ms` | Oujda autorisé (`40 DH`), Rabat bloqué (`0 DH`) |
| 4 | `computeOrderPricingSnapshot applies volume discount, ignores installation outside Oujda, and locks snapshot` | **PASS** | `0,34 ms` | Remise volume 8 %, pose annulée hors Oujda, immutabilité du snapshot face à un changement de tarif |
| 5 | `Regulatory dataset contains 12 regions and removes fabricated codes 88 and 89` | **PASS** | `0,13 ms` | 12 régions, absence des codes `88`/`89`, présence de `1` et `48` |
| 6 | `Plate geometry specs match exact official millimeter dimensions` | **PASS** | `0,17 ms` | `520×110`, `300×210`, `180×200` exacts (`BUG-002`) |
| 7 | `Plate color specs enforce red/white remorque and flag W18/collection as unverified` | **PASS** | `0,24 ms` | Normale blanc/noir, Remorque `#A61E24`/`#FFFFFF`, `W18`/`Collection` `unverified` + `warningNote` (`BUG-001`, `BUG-003`) |
| 8 | `Arabic to Latin series letter mapping matches verified core 7 letters and excludes uncorroborated letters` | **PASS** | `0,17 ms` | `أ→A`, `ب→B`, `د→D`, `هـ→H`, `و→E`, `ط→T`, `ي→Y` vérifiées ; `ل→L`, `ف→F` `unverified` ; `ح`/`ج`/`ق` absentes (`BUG-004`) |
| 9 | `validatePlateConfig enforces number range, category restrictions, and emits warnings for unverified entries` | **PASS** | `0,76 ms` | Rejet paire moto, rejet `number=0` / `code=89`, émission de 3 avertissements pour `collection` + `ل` + `83` |
| 10 | `validateKycUploadFile blocks empty, oversized, executable, and mismatched MIME files while accepting valid JPG/PNG/PDF` | **PASS** | `0,61 ms` | Validation KYC stricte client (`BUG-008`) |
| 11 | `isValidStatusTransition enforces order lifecycle integrity` | **PASS** | `0,21 ms` | Transitions autorisées/interdites sur `received` → `kyc_validated` → `production` → `installation_scheduled` → `delivered` / `cancelled` |

---

## 3. Contrôle de cohérence des données réglementaires

Exécution directe sur `src/data/moroccoData.ts` :
- `LETTERS` : **15** total (**7 `verified`**, **8 `unverified`** : `ك:K`, `ل:L`, `م:M`, `ن:N`, `ص:C`, `ف:F`, `ر:R`, `س:S`).
- `PREFS` : **81** total (**67 `verified`**, **14 `unverified`** : `3, 12, 21, 25, 57, 58, 59, 64, 77, 81, 82, 83, 85, 86`).

---

## 4. Couverture non encore testée (limites honnêtes)

- Aucun test E2E DOM / clic utilisateur / upload réel dans un navigateur.
- Aucun test backend/API/base de données/sécurité serveur (non implémentés dans ce MVP client).
- Aucune capture de non-régression visuelle automatisée (`NO_PLAYWRIGHT`).
