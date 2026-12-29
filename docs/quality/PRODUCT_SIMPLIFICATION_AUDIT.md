# BLAKTY — Audit de simplification produit

**Date** : 28 décembre 2026  
**Statut** : `CONDITIONALLY ACCEPTED` (pré-production — bloqueurs commerciaux listés ci-dessous)

## Objectif

Transformer une interface vitrine dense et fragmentée en un parcours e-commerce automobile simple, accessible, honnête sur le plan réglementaire et exempt de bruit visuel, sans modifier l’identité visuelle BLAKTY (bordeaux `#7A1F2B`, ivoire `#F8F4EC`, sable `#EFE8DA` / `#DDD2BC`, charbon `#231E1B`, olive `#3B5B40`, terracotta `#A85334`, laiton `#A68446` — zéro bleu).

## Composants retirés, fusionnés ou simplifiés

| Ancien état | Action | Nouvel état |
| --- | --- | --- |
| En-tête surchargé avec badge d’administration | Simplifié | En-tête 3 zones (`Plaques`, `Accessoires`, `Suivi`, `Professionnels`, `Contact` + Panier / FR-AR / Mode sombre / Menu mobile). Lien `Espace administration` déplacé discrètement en pied de page. |
| Carte Hero « Aperçu en direct · Plaque unifiée » redondante | Supprimée | Hero recentré avec 1 CTA principal (`Vérifier et commander`), 1 lien discret vers les accessoires, résumé des 4 étapes et tarifs de départ dynamiques. |
| Sections déconnectées `PlateConfigurator`, `CheckoutFunnel`, `ComplianceAuditSection` | Retirées du parcours public (fichiers conservés non montés dans le dépôt) | Un seul parcours guidé en 4 étapes (`GuidedOrderJourney` : `Véhicule` → `Éligibilité` → `Plaque` → `Commande`). |
| Double aperçu plaque / carte séparée | Fusionnés | `StepUnifiedConfigurator` intègre l’unique `<MoroccoInteractiveMap />` autoritaire (`data-blakty-map-root="authoritative"`) avec les choix de format, série, quantité, options et tarif dans `sideExtras`. |
| Libellés techniques exposés sur la carte (`EPSG:4326 → Mercator`, jargon ISO/BO) | Remplacés | Libellés clairs en français et arabe orientés client. |
| Bloc développeur `DATABASE_SCHEMA_JSON` dans le suivi commande | Supprimé de la vitrine | `TrackingPortalSection` limité au suivi de commande, statut documentaire et accès client. |
| Pied de page dense | Simplifié | `BlaktyFullLogo` + 3 colonnes (`Navigation`, `Informations & Légal`, `Contact`), coordonnées vérifiées uniquement (`Oujda, Maroc`, téléphone, e-mail), mention d’indépendance vis-à-vis de la NARSA. |

## Séparation stricte des statuts

Le produit maintient de façon distincte et honnête :
1. Le résultat d’éligibilité (`eligibilitySnapshot`)
2. Le statut du justificatif (`documentStatus`, jamais considéré comme vérifié automatiquement)
3. La configuration de plaque (code préfecture, format, options)
4. Le cycle de vie de la commande (`status`)
5. Le statut de paiement (`paymentStatus` : carte bancaire en ligne désactivée tant qu’aucun contrat prestataire n’est actif)
6. La livraison et la pose (pose limitée à Oujda)

## Fichiers principaux modifiés / créés

- **Nouveaux** : `src/data/eligibilityRules.ts`, `src/lib/eligibilityEngine.ts`, `src/lib/vehicleDocumentParser.ts`, `src/components/journey/StepVehicle.tsx`, `src/components/journey/StepEligibility.tsx`, `src/components/journey/StepUnifiedConfigurator.tsx`, `src/components/journey/StepCheckout.tsx`, `src/components/journey/GuidedOrderJourney.tsx`, `tests/eligibilityEngine.test.ts`, `tests/simplifiedAcceptance.mjs`.
- **Modifiés** : `src/types/order.ts`, `src/App.tsx`, `src/components/MoroccoInteractiveMap.tsx`, `src/components/BlaktyFooter.tsx`, `src/components/EshopSection.tsx`, `src/components/TrackingPortalSection.tsx`, `tests/mapAndAcceptance.test.ts`.
