# BLAKTY — Vault Documentaire (`docs/`)

Index central de la documentation de référence du projet **BLAKTY** (`blakty.ma` / `blakty.com`).

- **Baseline active :** `[P0.01 | baseline]` — établie le `2026-12-29`
- **Verdict production courant :** **NON prêt pour production** (voir [`quality/AUDIT_BASELINE.md`](./quality/AUDIT_BASELINE.md))

---

## 1. Documents maîtres (Baseline)

| Document | Rôle | Statut |
| --- | --- | --- |
| [`quality/AUDIT_BASELINE.md`](./quality/AUDIT_BASELINE.md) | Registre canonique des **30 constats** d’audit (`AUD-01` .. `AUD-30`, P0/P1/P2) | `ACTIVE` (`30 OPEN`) |
| [`sprints/ROADMAP.md`](./sprints/ROADMAP.md) | Planification séquencée en **Phases 0 → 6** avec objectifs, livrables et critères d’acceptation | `ACTIVE` |
| [`quality/BUG_REGISTER.md`](./quality/BUG_REGISTER.md) | Registre des anomalies (`BUG-*`, `COPY-*`, `OPEN-*`) avec colonnes `ID` / `STATUS` / `OWNER` / `DATE` | `ACTIVE` |

### Transition POC -> MVP
- [`mvp/POC_TO_MVP_GAP_ANALYSIS.md`](./mvp/POC_TO_MVP_GAP_ANALYSIS.md) — écarts vérifiés POC/MVP
- [`mvp/MVP_SCOPE.md`](./mvp/MVP_SCOPE.md) — périmètre MVP, critères d’acceptation et KPIs
- [`mvp/ROADMAP.md`](./mvp/ROADMAP.md) — phases M0 -> M4
- [`ops/CLOUDFLARE_PREP.md`](./ops/CLOUDFLARE_PREP.md) — préparation Cloudflare Pages/Workers/D1/R2/KV
- [`business/THREE_ENGINES_AND_GUARDRAILS.md`](./business/THREE_ENGINES_AND_GUARDRAILS.md) — moteurs Commerce/Business/Services et garde-fous POC (#9)
- [`architecture/API_FRONTEND_BOUNDARIES.md`](./architecture/API_FRONTEND_BOUNDARIES.md) — ownership, graphe d’imports et dette de transition (#10)

---

## 2. Cartographie des domaines (`docs/`)

### `docs/quality/` — Qualité, Audit & Recette
- **Baseline & suivi :** [`AUDIT_BASELINE.md`](./quality/AUDIT_BASELINE.md), [`BUG_REGISTER.md`](./quality/BUG_REGISTER.md)
- **Sécurité & blocages :** [`SECURITY_AND_PRODUCTION_BLOCKERS.md`](./quality/SECURITY_AND_PRODUCTION_BLOCKERS.md)
- **Confidentialité & CNDP :** [`EXPRESS_ORDERING_AND_PRIVACY_CNDP.md`](./quality/EXPRESS_ORDERING_AND_PRIVACY_CNDP.md)
- **Réglementation & plaques :** [`MOROCCAN_PLATE_TECHNICAL_SPEC.md`](./quality/MOROCCAN_PLATE_TECHNICAL_SPEC.md), [`PLATE_REFERENCE_VALIDATION.md`](./quality/PLATE_REFERENCE_VALIDATION.md), [`REGULATORY_SOURCE_REGISTER.md`](./quality/REGULATORY_SOURCE_REGISTER.md), [`REGION_PREFECTURE_CODE_MAPPING.md`](./quality/REGION_PREFECTURE_CODE_MAPPING.md), [`VEHICLE_ELIGIBILITY_RULES.md`](./quality/VEHICLE_ELIGIBILITY_RULES.md)
- **Carte & UX :** [`MOROCCO_MAP_DATA_VALIDATION.md`](./quality/MOROCCO_MAP_DATA_VALIDATION.md), [`MOROCCO_MAP_VISUAL_VALIDATION.md`](./quality/MOROCCO_MAP_VISUAL_VALIDATION.md), [`MAP_DUPLICATION_ROOT_CAUSE.md`](./quality/MAP_DUPLICATION_ROOT_CAUSE.md), [`REGION_CODE_VISIBILITY_AUDIT.md`](./quality/REGION_CODE_VISIBILITY_AUDIT.md), [`UNIFIED_CONFIGURATOR_UX.md`](./quality/UNIFIED_CONFIGURATOR_UX.md), [`CUSTOMER_JOURNEY_SIMPLIFICATION.md`](./quality/CUSTOMER_JOURNEY_SIMPLIFICATION.md)
- **Accessibilité, visuel & catalogue :** [`ACCESSIBILITY_AND_USABILITY_AUDIT.md`](./quality/ACCESSIBILITY_AND_USABILITY_AUDIT.md), [`VISUAL_DESIGN_AUDIT.md`](./quality/VISUAL_DESIGN_AUDIT.md), [`VISUAL_QUALITY_AUDIT.md`](./quality/VISUAL_QUALITY_AUDIT.md), [`ACCESSORY_CATALOGUE_AUDIT.md`](./quality/ACCESSORY_CATALOGUE_AUDIT.md), [`MOROCCAN_PAYMENT_PROVIDERS_AUDIT.md`](./quality/MOROCCAN_PAYMENT_PROVIDERS_AUDIT.md)
- **Rapports de tests & acceptation :** [`BROWSER_ACCEPTANCE_REPORT.md`](./quality/BROWSER_ACCEPTANCE_REPORT.md), [`END_TO_END_TEST_REPORT.md`](./quality/END_TO_END_TEST_REPORT.md), [`FINAL_PRODUCT_ACCEPTANCE.md`](./quality/FINAL_PRODUCT_ACCEPTANCE.md), [`FINAL_VISUAL_ACCEPTANCE.md`](./quality/FINAL_VISUAL_ACCEPTANCE.md), [`FULL_APPLICATION_VISUAL_REGRESSION.md`](./quality/FULL_APPLICATION_VISUAL_REGRESSION.md), [`MAP_CONFIGURATOR_END_TO_END_TESTS.md`](./quality/MAP_CONFIGURATOR_END_TO_END_TESTS.md), [`PRODUCT_COMPLETION_AUDIT.md`](./quality/PRODUCT_COMPLETION_AUDIT.md), [`PRODUCT_SIMPLIFICATION_AUDIT.md`](./quality/PRODUCT_SIMPLIFICATION_AUDIT.md), [`QUALITY_RECOVERY_REPORT.md`](./quality/QUALITY_RECOVERY_REPORT.md), [`REGRESSION_TEST_REPORT.md`](./quality/REGRESSION_TEST_REPORT.md), [`RESPONSIVE_TEST_REPORT.md`](./quality/RESPONSIVE_TEST_REPORT.md)

### `docs/sprints/` — Planification & Exécution
- [`ROADMAP.md`](./sprints/ROADMAP.md) — Feuille de route Phases 0 → 6

### Documents historiques à la racine `docs/`
- [`POC_AUDIT_AND_ARCHITECTURE.md`](./POC_AUDIT_AND_ARCHITECTURE.md) — Audit & architecture POC d’origine
- [`POC_TO_MVP_GATES.md`](./POC_TO_MVP_GATES.md) — Critères de passage POC → MVP
- [`MVP_REFINEMENT_BACKLOG.md`](./MVP_REFINEMENT_BACKLOG.md) — Backlog de raffinement MVP
- [`UX_UI_AUDIT.md`](./UX_UI_AUDIT.md) — Audit UX/UI historique
- [`GITHUB_TO_CLOUDFLARE_RUNBOOK.md`](./GITHUB_TO_CLOUDFLARE_RUNBOOK.md) — Runbook de déploiement

### Domaines réservés pour les phases suivantes
- `docs/architecture/` — *(à créer en Phase 2 : ADR PostgreSQL, schéma DB, diagrammes de flux)*
- `docs/security/` — *(à créer en Phase 1 : modèle de menace, politique JWT/auth, runbooks sécurité)*
- `docs/privacy/` — *(à créer en Phase 2/4 : registre Loi 09-08, DPIA, dossiers CNDP F211/F112/F118)*

---

## 3. Règles de gouvernance documentaire

1. **Aucune suppression d’ID** dans `AUDIT_BASELINE.md` ni `BUG_REGISTER.md` (traçabilité continue).
2. **Preuve obligatoire** pour toute clôture (`CLOSED`) : chemin `fichier:ligne`, test ou commande vérifiée.
3. **Zéro secret en clair** dans la documentation (noms de variables uniquement, valeurs masquées).
