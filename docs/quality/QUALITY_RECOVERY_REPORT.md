# BLAKTY — Rapport de Récupération Qualité (`QUALITY_RECOVERY_REPORT`)

Date : **2026-12-28**  
Décision : **NON PRÊT POUR LA PRODUCTION (MVP client corrigé et stabilisé ; recette visuelle navigateur, validation annexe BO et infrastructure backend/KYC restent bloquantes).**

---

## 1. Résumé exécutif

Conformément à la consigne **Critical Quality Recovery** :
- **Aucune nouvelle fonctionnalité commerciale ni dépendance superflue n'a été ajoutée.**
- **8 anomalies critiques/majeures (`BUG-001` à `BUG-008`)** et **1 ajustement éditorial (`COPY-001`)** ont été identifiés, corrigés et documentés avec preuves.
- **11/11 tests automatisés métier/réglementaires passent**, ainsi que la compilation Vite (`compile_applet`) et la vérification TypeScript (`tsc --noEmit`).
- L'application **n'est pas déclarée production-ready** en raison de bloqueurs documentés ci-dessous.

---

## 2. Défauts majeurs confirmés, causes racines et correctifs

1. **Plaques inauthentiques (`BUG-001`, `BUG-002`, `BUG-003`, `BUG-004`)** :
   - Cause : géométrie SVG codée en dur sans source unique, couleur Remorque non implémentée, variantes `W18`/`Collection` présentées sans avertissement, lettres arabes non sourcées.
   - Correctif : création de `src/data/plateValidation.ts` (source unique de vérité), reconstruction de `src/components/PlateSvgRenderer.tsx` aux ratios exacts (`520×110`, `300×210`, `180×200`), fond rouge/blanc pour Remorque > 750 kg, avertissements explicites pour `W18`/`Collection`, tri des lettres en 7 `verified` + 8 `unverified` (retrait de `ح`, `ج`, `ق`).
2. **Double moteur de rendu divergent (`BUG-006`)** :
   - Cause : `InteractivePlateConfigurator.tsx` embarquait son propre SVG erroné (`280×200`, `180×140`, sans équivalent latin) et un accès par index cassé (`MOROCCO_PREFECTURES[47]`).
   - Correctif : consolidation complète sur `<PlateSvgRenderer />` et résolution par `.find(p => p.code === 48)`.
3. **Fausses validations KYC / conformité NARSA (`BUG-005`, `BUG-008`, `COPY-001`)** :
   - Cause : messages marketing/client simulés présentés comme des certifications réglementaires et contrôle fichier incomplet.
   - Correctif : `validateKycUploadFile()` (non vide, max 10 Mo, MIME + extension JPG/PNG/PDF), remplacement du toast *« conforme NARSA »* par un avis honnête de réception locale avec contrôle manuel requis, retrait de la mention *« conforme NARSA »* dans `src/data/eshopData.ts:75`.
4. **Incohérence d'affichage Admin (`BUG-007`)** :
   - Cause : `orderReason`, `installationRequested` et `priceSnapshot` existaient dans le modèle mais n'apparaissaient pas dans le tiroir détail.
   - Correctif : affichage complet ajouté dans `src/components/AdminDashboard.tsx`.

---

## 3. Sources officielles consultées & éléments encore non vérifiés

- **Sources vérifiées** : Arrêté n° 640.26 (BO n° 7531 du 03/08/2026), Arrêté n° 2711.10, et articles de synthèse presse marocaine corroborant les dimensions (`520×110`, `300×210`, `180×200`), l'intégration `MA`, les 7 lettres socle (`A, B, D, H, E, T, Y`), l'échéance internationale (`31/12/2026`), l'effet cyclomoteurs (`01/01/2027`) et les couleurs Remorque > 750 kg (rouge/blanc).
- **Éléments restant `unverified` (à valider sur PDF officiel BO n° 7531)** :
  - 8 lettres secondaires : `ك:K`, `ل:L`, `م:M`, `ن:N`, `ص:C`, `ف:F`, `ر:R`, `س:S` ;
  - 14 codes préfectures : `3, 12, 21, 25, 57, 58, 59, 64, 77, 81, 82, 83, 85, 86` ;
  - Rendus graphiques exacts `W18` et `Collection` (actuellement signalés comme illustratifs / non homologués) ;
  - Proportions exactes de la zone `MA` et dimensions spécifiques éventuelles des remorques.

---

## 4. Limites connues & bloqueurs de mise en production

| Catégorie | Bloqueur | État |
| --- | --- | --- |
| **Juridique / Réglementaire** | Confirmation sur l'annexe PDF officielle du BO n° 7531 (lettres secondaires, 14 codes, `W18`, `Collection`, marges `MA`). | **BLOQUANT** |
| **Architecture & Sécurité** | Absence de backend/base de données (MVP `localStorage`), d'authentification RBAC admin, de stockage privé chiffré/antivirus/purge CNDP des Cartes Grises, et de journal d'audit serveur. | **BLOQUANT** |
| **Intégrations** | Aucun paiement réel (CMI/COD serveur), aucune API WhatsApp/SMS/transporteur live. | **BLOQUANT** |
| **QA Visuelle & Responsive** | `NO_PLAYWRIGHT` / aucun navigateur Chromium dans le conteneur : captures réelles `320–1440 px`, test RTL live et comparaison photo réelle vs SVG non exécutés. | **BLOQUANT RECETTE** |
| **Détails mineurs** | `TrackingPortalSection.tsx` n'affiche pas encore `priceSnapshot` (`OPEN-003`) ; `MoroccoInteractiveMap.tsx` reste une illustration vectorielle schématique (`OPEN-004`). | Ouvert |

---

## 5. Statut des critères d'acceptation

| Critère | Statut | Preuve |
| --- | --- | --- |
| Gel des nouvelles fonctionnalités / aucune dépendance inutile | **PASS** | `package.json` inchangé |
| Correction géométrie & couleurs plaques + retrait faux statuts | **PASS** | `PLATE_REFERENCE_VALIDATION.md`, tests #6–#9 |
| Consolidation du moteur SVG unique | **PASS** | `PlateSvgRenderer.tsx` partagé (`BUG-006`) |
| Retrait du bleu & des fausses mentions NARSA/KYC | **PASS** | Grep `src/` = 0 résidu actif (hors changelog `moroccoData.ts:179`) |
| Tests automatisés métier & plaques + build + lint | **PASS** | `11/11 pass`, Vite build OK, `tsc --noEmit` OK |
| Documentation complète sous `docs/quality/` (7 fichiers) | **PASS** | 7 rapports présents et sourcés |
| Captures navigateur multi-viewports (`320–1440 px`) | **NON ATTEINT (`NO_PLAYWRIGHT`)** | `RESPONSIVE_TEST_REPORT.md` |
| Mise en production commerciale | **BLOQUÉ** | Voir section 4 |

---

## 6. Inventaire des 7 livrables sous `docs/quality/`

1. `docs/quality/QUALITY_RECOVERY_REPORT.md` (ce document)
2. `docs/quality/MOROCCAN_PLATE_TECHNICAL_SPEC.md`
3. `docs/quality/PLATE_REFERENCE_VALIDATION.md`
4. `docs/quality/VISUAL_QUALITY_AUDIT.md`
5. `docs/quality/BUG_REGISTER.md`
6. `docs/quality/RESPONSIVE_TEST_REPORT.md`
7. `docs/quality/REGRESSION_TEST_REPORT.md`
