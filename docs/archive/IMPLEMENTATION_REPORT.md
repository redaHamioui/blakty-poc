> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Rapport d'Implémentation

**Date** : 28 décembre 2026  
**Statut global** : Phase MVP commercial enrichi **terminée** (code compilé, lint TypeScript validé, tests métier passés).

---

## 1. Améliorations livrées dans cette itération

### A. Correction tarifaire & moteur de prix immuable (`src/data/pricingConfig.ts`, `src/types/order.ts`, `src/components/CheckoutFunnel.tsx`)
- **Bug corrigé** : `CheckoutFunnel.tsx` utilisait l'identifiant inexistant `plate-car-unit` ; il est désormais branché dynamiquement sur `plate-car-front` / `plate-car-rear`.
- **Service Pose / Installation (`install-oujda`)** : configurable dans **Admin → Gestion des Prix** (`40 DH TTC` par défaut). La fonction `getInstallationAvailability()` valide strictement la couverture opérationnelle : **active à Oujda**, bloquée et affichée *Hors Oujda — Sur confirmation* pour les autres villes.
- **Snapshot tarifaire immuable (`OrderPriceSnapshot`)** : chaque nouvelle commande enregistre et verrouille son détail complet (`plateSubtotalDh`, `accessoriesSubtotalDh`, `cartSubtotalDh`, `volumeDiscountPct`, `discountDh`, `deliveryFeeDh`, `deliveryZoneLabel`, `installationRequested`, `installationFeeDh`, `totalDh`, `pricingEffectiveDate`, `lockedAt`). Une modification de prix ultérieure dans l'Admin n'altère jamais une commande confirmée.

### B. Parcours commande & cycle de vie transparent (`src/types/order.ts`, `src/components/AdminDashboard.tsx`, `src/components/TrackingPortalSection.tsx`, `src/data/catalog.ts`)
- Ajout du **motif réglementaire** dans l'étape 1 du tunnel (`Arrêté 640.26`, `Plaque abîmée`, `Perte / Vol`, `Véhicule neuf`, `Mutation`).
- Extension des statuts avec **`installation_scheduled`** (Pose planifiée Oujda) et **`cancelled`** (Annulée).
- Avertissement honnête ajouté dans le tunnel : aucune notification SMS/WhatsApp automatique n'est envoyée sans intégration externe configurée.

### C. Portail BLAKTY PRO enrichi (`src/components/HeaderModals.tsx`, `src/App.tsx`)
- Ajout du type d'activité professionnelle (Garage, Concessionnaire, Loueur LLD/LCD, Flotte, Revendeur), du champ **ICE (15 chiffres avec validation)**, du palier de remise volume dynamique lu depuis `pricingConfig` (`-8%` / `-15%`) et de l'enregistrement dans le journal d'audit local.

### D. Bilingue `FR | AR` avec support RTL (`src/App.tsx`)
- Ajout d'une bascule **`FR | AR`** dans le header qui met à jour `document.documentElement.dir = 'rtl'` et `lang`, et traduit la bannière réglementaire, la navigation principale et le héros.

### E. Honnêteté commerciale, SEO & Zéro Bleu (`src/data/eshopData.ts`, `src/components/EshopSection.tsx`, `index.html`)
- Suppression de la mention résiduelle « bandeau bleu MA » dans `eshopData.ts`.
- Tous les avis de démonstration sont marqués `verified: false` et affichés explicitement comme *« Non vérifié (exemple démo) »*.
- Libellé fournisseur clarifié (*« démo — à confirmer »*) pour ne jamais inventer de contrat commercial.
- Mise à jour des métadonnées SEO (`index.html`) alignées sur le positionnement BLAKTY Maroc et la palette v3.0 sans bleu.

---

## 2. Blocages restants & décisions métier requises avant production

| Point | Statut | Action / Décision requise |
|---|---|---|
| Base de données serveur & authentification RBAC | Non branché (MVP `localStorage`) | Choisir le backend de production (ex. PostgreSQL / Cloud SQL ou Firestore) et activer l'auth admin. |
| Stockage privé KYC (Loi 09-08) | Prototype client (Data URL) | Mettre en place un stockage objet privé chiffré, validation magic bytes, antivirus et purge planifiée CNDP. |
| Notifications WhatsApp / SMS & Paiement CMI | Non configurés | Fournir les accès officiels API WhatsApp Business / passerelle CMI si le paiement en ligne est retenu. |
| Contrats fournisseurs & coûts d'achat | `[À CONFIRMER]` | Valider les prix d'achat HT, MOQ et transporteurs dans `ACCESSORY_RESEARCH.md`. |
| Codes préfectures `unverified` | À croiser avec annexe officielle | Vérifier les codes `3, 12, 21, 25, 57–59, 64, 77, 81–86` sur le PDF officiel NARSA / Bulletin Officiel. |
