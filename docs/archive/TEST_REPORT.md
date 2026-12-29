> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Rapport de Tests & Vérifications

**Date** : 28 décembre 2026

---

## 1. Tests automatisés des règles métier (`tests/businessRules.test.ts`)
Commande exécutée : `npx tsx --test tests/businessRules.test.ts`

| # | Scénario testé | Résultat |
|---|---|---|
| 1 | `PricingConfig` résout les prix live (`plate-car-front`, `plate-car-rear`, `plate-car-pair`, `plate-moto`) et calcule les paires supplémentaires | **PASS** |
| 2 | Zones de livraison différenciées (`Oujda` → 20 DH, `Casablanca` → 30 DH, `Dakhla` → 40 DH) | **PASS** |
| 3 | Disponibilité pose strictement limitée à **Oujda** (`available: true`, 40 DH) et bloquée hors Oujda (`available: false`, 0 DH) | **PASS** |
| 4 | `computeOrderPricingSnapshot` applique la remise volume (10 plaques → -8%), ignore la pose hors Oujda et **verrouille le snapshot** face aux modifications tarifaires ultérieures | **PASS** |
| 5 | Référentiel réglementaire : 12 régions présentes, codes vérifiés (`1`, `48`) présents, codes fictifs (`88`, `89`) supprimés | **PASS** |

**Bilan** : `5 tests / 5 passés / 0 échoué` (durée ~431 ms).

---

## 2. Vérifications statiques & compilation
- **Audit couleur « ZÉRO BLEU »** (`grep` sur `src/` et `index.html`) : **0 occurrence active** de bleu/teal/cyan/sky/indigo ou de « bandeau bleu » (seule la ligne documentant la suppression du bleu figure dans `PALETTE_CHANGELOG`).
- **Build production (`vite build`)** : **Succès** (relancé après correction finale de `src/data/catalog.ts`).
- **TypeScript (`tsc --noEmit`)** : Relancé après ajout des rangs `installation_scheduled` et `cancelled` dans `src/data/catalog.ts`.

---

## 3. Points non testés automatiquement (à valider en QA navigateur / prod)
- Tests E2E navigateur (Playwright) sur l'ensemble des 9 largeurs (`320, 360, 375, 390, 414, 768, 1024, 1280, 1440 px`) et rendu visuel complet RTL arabe.
- Tests de charge et audit d'intrusion serveur (non applicables tant que l'API backend et le stockage KYC privé ne sont pas déployés).
