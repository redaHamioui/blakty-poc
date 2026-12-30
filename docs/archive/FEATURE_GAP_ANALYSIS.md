> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Analyse d'Écarts Fonctionnels (Feature Gap Analysis)

**Date** : 28 décembre 2026  
**Légende priorité** :
- **P0** : Indispensable au lancement commercial crédible.
- **P1** : Amélioration à forte valeur ajoutée (conversion / rétention / B2B).
- **P2** : Extension future (dépendances serveur / partenaires externes).

| Domaine | Existant BLAKTY (Avant améliorations) | Meilleur standard marché observé | Écart constaté | Priorité | Action décidée |
|---|---|---|---|---|---|
| **Identité & Palette** | Palette v3.0 Orientale sans bleu (`#7A1F2B`, `#A85334`, `#A68446`, `#F8F4EC`, `#1E1714`, `#3B5B40`) | Identités utilitaires génériques (souvent bleues/noires) | **Mention « bandeau bleu MA » résiduelle** dans `eshopData.ts` | **P0** | Corriger le texte produit ; maintenir zéro bleu strict |
| **Explorer Régional Maroc** | `MoroccoInteractiveMap.tsx` (12 régions + recherche mobile + code `verified`/`unverified`) | Aucun concurrent observé ne propose cette entrée | Aucun lien de la carte vers le sélecteur arabe/RTL | **P1** | Connecter au mode `FR | AR (RTL)` |
| **Configurateur & Aperçu** | `PlateConfigurator.tsx` + `PlateSvgRenderer.tsx` (520×110, 300×210, 180×200, spéciales, MA intégré, double alphabet) | `naqiago.com` (motif de commande), `graveur.ma` (flotte + pose) | **Motif de commande absent** (mutation, perte, vol, norme 640.26, véhicule neuf) | **P1** | Ajouter un sélecteur de motif dans le tunnel/configurateur |
| **Calcul de prix & Snapshot** | `pricingConfig.ts` + `AdminPricingPanel.tsx` | Tarifs figés chez les concurrents | **Bug `plate-car-unit` vs `plate-car-front`** dans `CheckoutFunnel.tsx` ; **pas de `priceSnapshot` structuré** sur `OrderRecord` ; pas d'option **pose Oujda** | **P0** | Corriger l'ID tarifaire, ajouter `install-oujda` + `priceSnapshot` immuable + tests unitaires |
| **Livraison & Pose** | Zones Oriental / National / Sud dans `pricingConfig.ts` | `plaqueexpress.ma` (pose incluse Casa), `graveur.ma` (+20 DH/plaque) | **Frais de pose non dissociés** ; disponibilité réelle Oujda vs autres villes non affichée | **P0** | Séparer frais livraison et option pose (Oujda active, autres villes sur confirmation) |
| **Accessoires & Confiance** | 6 produits E-Shop avec photos réelles locales | `naqiago.com` (cadres 2D/3D), `graveur.ma` (supports) | **Avis clients fictifs marqués `verified: true`** et noms fournisseurs présentés comme acquis | **P0** | Marquer explicitement les exemples fournisseurs/avis comme données de démonstration non vérifiées |
| **Cycle de vie commande** | 6 statuts (`received` → `delivered` / `rejected`) | Appels manuels / WhatsApp | Pas d'état **Installation planifiée / Annulée** ni mention explicite que les notifications WhatsApp/SMS ne sont pas branchées | **P1** | Enrichir les statuts & afficher une note honnête d'absence de connecteur SMS/WhatsApp |
| **BLAKTY PRO / B2B** | Modale basique (Société, Volume, Téléphone) | `plaqueexpress.ma` (garages, loueurs, devis, facturation) | **Champ ICE manquant**, activité (garage/loueur/flotte/concessionnaire), pas d'estimation tarifaire dégressive dynamique | **P1** | Enrichir la modale B2B (ICE, type pro, estimation remise depuis `pricingConfig`) |
| **Mobile-First & Arabe RTL** | Responsive `overflow-x-hidden` sur 320px–1440px | Caractères arabes sur plaque uniquement | **Pas de bascule d'interface `FR | AR (RTL)`** | **P1** | Ajouter un sélecteur `FR | AR` pilotant `dir="rtl"` et les textes clés |
| **Tests automatisés** | Aucun test unitaire | N/A | Règles de tarification, remises volume, zones de livraison et immutabilité snapshot non testées | **P0** | Créer `tests/businessRules.test.ts` exécutable via `npx tsx --test` |
| **Backend & Sécurité KYC** | `localStorage` client uniquement (prototype exécutable) | Upload WhatsApp ou formulaire simple | Stockage privé chiffré, scan MIME/antivirus serveur, auth RBAC et paiement CMI réel | **P2** | Documenter l'architecture cible sans simuler une fausse base de prod |
