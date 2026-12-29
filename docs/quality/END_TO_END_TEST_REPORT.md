# BLAKTY — Rapport de Tests End-to-End & Unitaires

- **Date** : 2026-12-28
- **Commande exécutée** : `npx tsx --test tests/businessRules.test.ts tests/paymentsAndDocs.test.ts`
- **Build & Lint** : `compile_applet` (`vite build`) et `lint_applet` (`tsc --noEmit`) — **OK**.
- **Scan sécurité/palette** : `grep` (`dangerouslySetInnerHTML`, `innerHTML`, `cvv`, `cardNumber`, classes bleues, secrets) → **`SECURITY_AND_PALETTE_CLEAN`**.

## 1. Résultats réels des tests automatisés (`18/18 passés, 0 échec`)

```text
# tests 18
# suites 0
# pass 18
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 814.333657
```

- **`tests/businessRules.test.ts` (14/14 PASS)** : tarification live, frais de livraison, pose Oujda uniquement, `priceSnapshot` verrouillé, 12 régions `geoBoundaries` (`MA-01`–`MA-12`), hiérarchie `Région → Préfecture → Code`, géométrie millimétrée, couleurs `Remorque`/`W18`/`Collection`, mapping lettres arabe/latin, validation KYC MIME/taille, transitions de statut commande, catalogue 6 catégories sans faux avis ni fournisseurs inventés, `legalNote` Loi 52-05 (70 %).
- **`tests/paymentsAndDocs.test.ts` (4/4 PASS)** :
  1. Workflow documentaire 8 statuts (`uploaded` ne permet **pas** d’entrer en fabrication, transitions valides/invalides, références CNDP `F211`/`F112`/`F118`).
  2. Disponibilité moyens de paiement (carte en ligne indisponible côté checkout client tant que non contractualisée).
  3. Cycle complet webhook paiement : signature invalide, réf. inconnue, **écart de montant**, succès (`paid` + `matched`), **webhook dupliqué idempotent**, **webhook tardif ignoré**, transitions refus/3DS/timeout/annulation.
  4. **Remboursement partiel et total** (sur-remboursement et remboursement sur impayé bloqués), rapprochement `mismatch`/`matched`, export CSV neutralisant l’injection de formule.

## 2. Parcours vérifiés

- **Parcours Option 1 (Manuel)** : Carte `geoBoundaries` → Préfecture → Code → Plaque SVG → Checkout → Upload Carte Grise (`uploaded`) → Paiement COD / Virement manuel → Suivi.
- **Parcours Option 2 (Express)** : Sélection format/quantité sans saisie régionale ni numéro → Capture caméra mobile / drag-drop → Remplacement/retrait document → Statut `uploaded` → Contrôle humain obligatoire avant fabrication (`canEnterProduction`).
- **Back-office Admin** : Onglet `Pipeline & KYC` (8 statuts documentaires + blocage fabrication) + nouvel onglet `Paiements` (KPIs, filtres, recherche, rapprochement, remboursement partiel/total journalisé, export CSV, comparatif prestataires marocains).

**Tests E2E navigateur réels** : **`NON EXÉCUTÉS — NO_BROWSER`** (aucun navigateur headless installé).
