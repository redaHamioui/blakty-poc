> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Audit Technique de l'Existant (Phase 1)

**Date** : 28 décembre 2026  
**Dépôt analysé** : Application React SPA (Vite)

---

## 1. Stack & Architecture
- **Frontend** : React `19.0.1`, TypeScript `7.0.2`, Vite `8.3.0`, Tailwind CSS `4.3.3` (`@tailwindcss/vite`), icônes `lucide-react`.
- **Backend présent dans `package.json`** : `express` et `dotenv` installés mais **aucun fichier `server.ts` actif** ; l'application s'exécute actuellement en SPA statique client-side.
- **Entrées & scripts** : `dev` (`vite --port=3000`), `build` (`vite build`), `lint` (`tsc --noEmit`). Exécuteur `tsx` disponible pour les scripts/tests TypeScript.
- **Routage** : Navigation par ancres (`#accueil`, `#configurateur`, `#accessoires`, `#commande`, `#suivi-portal`, `#conformite`) et bascule d'état `viewMode` (`'storefront' | 'admin'`).

## 2. Inventaire des modules
- **Données (`src/data/`)** :
  - `moroccoData.ts` : Palette v3.0 sans bleu (`BLAKTY_COLORS`), lettres arabes, préfectures versionnées (`verified` / `unverified`).
  - `regulatoryData.ts` : `REGULATORY_VERSION = '2026.08-v1.0'`, `MOROCCO_REGIONS_12`, sources officielles, audit `blakty.com`, matrice accessoires P0–P2, spec sécurité KYC.
  - `pricingConfig.ts` : Modèle tarifaire centralisé (`CommercialPricingConfig`), remises volume, historique, helpers de calcul.
  - `eshopData.ts` : 6 accessoires avec photos réelles locales (`src/assets/images/`).
  - `catalog.ts`, `adminSchemas.ts`, `codeSnippets.ts`.
- **Composants clés (`src/components/`)** :
  - `MoroccoInteractiveMap.tsx` (Héros interactif 12 régions + sélecteur recherchable mobile).
  - `PlateConfigurator.tsx` & `PlateSvgRenderer.tsx` (Configurateur temps réel Arrêté n° 640.26).
  - `CheckoutFunnel.tsx` (Tunnel 4 étapes + zone dépôt Carte Grise + récapitulatif persistant).
  - `EshopSection.tsx` & `CartDrawer.tsx` (Catalogue + panier multi-articles).
  - `TrackingPortalSection.tsx` (Suivi client par numéro de commande/téléphone).
  - `ComplianceAuditSection.tsx` (Transparence réglementaire, audit, accessoires, sécurité KYC).
  - `AdminDashboard.tsx` & `AdminPricingPanel.tsx` (Pipeline KYC, Kanban, logs, gestion des prix).
  - `BlaktyLogos.tsx`, `ColorPaletteSection.tsx`, `TypographySection.tsx`, `CodeExportSection.tsx` (Charte v3.0 repliable).

## 3. Persistance & Authentification actuelles
- **Persistance** : `window.localStorage` uniquement (`blakty_orders_v3`, `blakty_audit_v1`, `blakty_cart_v1`, `blakty_pricing_v1`). Aucune base de données serveur ni paiement réel branché.
- **Authentification** : **Absente** (accès direct au mode Admin depuis le header pour démonstration MVP). À sécuriser impérativement par RBAC serveur avant mise en production.
- **Documents KYC** : Conversion en Data URL côté client pour aperçu dans le coffre-fort Admin ; non conforme pour la production sans chiffrement/stockage privé serveur.

## 4. Dette technique & Anomalies identifiées avant correction
1. **Bug tarifaire réel** : `CheckoutFunnel.tsx` appelait `getManagedPrice(pricingConfig, 'plate-car-unit', 99)` alors que `pricingConfig.ts` expose `'plate-car-front'` et `'plate-car-rear'` (la modification du prix unitaire dans l'Admin ne se répercutait pas sur le bouton d'étape 1).
2. **Absence de `priceSnapshot` structuré** sur `OrderRecord` (seul `totalDh` était figé).
3. **Absence de service d'installation séparé** (`install-oujda`) et de validation de couverture opérationnelle.
4. **Incohérence éditoriale** : mentions résiduelles « bandeau bleu MA » dans `eshopData.ts`.
5. **Signaux de confiance non vérifiés** : avis clients simulés affichés avec `verified: true` et noms fournisseurs présentés sans mention `[Partenaire à confirmer]`.
6. **Absence de tests unitaires** sur les calculs de prix et zones de livraison.
7. **Absence de bascule `FR | AR (RTL)`** sur l'interface.

## 5. Verdict
La base frontend est propre, bien typée (`tsc --noEmit` passe à 0 erreur), sans bleu résiduel et compilable rapidement. Les améliorations prioritaires consistent à corriger la cohérence tarifaire, figer les snapshots, intégrer la pose Oujda, enrichir B2B/RTL/suivi, nettoyer les textes produits/avis et ajouter une suite de tests automatisés.
