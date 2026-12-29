# BLAKTY — Audit du Catalogue Accessoires

- **Date** : 2026-12-28
- **Fichier source** : `src/data/eshopData.ts` + tarification `src/data/pricingConfig.ts` + UI `src/components/EshopSection.tsx`.
- **Structure** : **6 catégories**, **11 références** (bilingues FR/AR).

## 1. Inventaire complet des 11 références

| ID | Catégorie | Prix base (DH) | Disponibilité | Livraison active | Notes légales / transparence |
|---|---|---|---|---|---|
| `support-carbone-79` | Plaques & Fixations | 79 | `available` | Oui | Bordure 6 mm non masquante |
| `kit-rivets-29` | Plaques & Fixations | 29 | `available` | Oui | Fixation inamovible hors caractères |
| `cadre-inox-119` | Plaques & Fixations | 119 | `available` | Oui | Dégagement sigle `MA` à vérifier |
| `kit-led-89` | Plaques & Fixations | 89 | `limited` | Oui | Lumière blanche 12V non éblouissante |
| `porte-velos-attelage-1290` | Porte-vélos & Transport | 1 290 | `planned` | Oui (à ouverture) | Plaque répétitrice si masquée |
| `barres-toit-alu-690` | Porte-vélos & Transport | 690 | `planned` | Oui (à ouverture) | Charge max toit selon véhicule |
| `adhesif-exterieur-39` | Extérieur & Protection | 39 | `available` | Oui | Complément (ne remplace pas les rivets) |
| `film-uv-transparent-290` | Films solaires & Vitres | 290 | `planned` | Non | **Loi n° 52-05 Art. 92** : TL ≥ 70 % avant, aucune dérogation |
| `etui-cuir-cg-59` | Intérieur & Confort | 59 | `available` | Oui | Formats Carte Grise / assurance |
| `tapis-sol-auto-349` | Intérieur & Confort | 349 | `planned` | Oui (à ouverture) | Compatibilité modèle à confirmer |
| `kit-securite-route-149` | Sécurité & Urgence | 149 | `planned` | Oui (à ouverture) | Pratique ; obligation selon texte officiel |

## 2. Conformité et honnêteté commerciale

- **Faux avis supprimés** : `reviews: []` vérifié par test automatisé sur les 11 produits (aucun nom inventé comme `Nadia Chraïbi` ou `Mehdi El Alami`).
- **Fournisseurs inventés supprimés** : `confirmedContract: false` sur toutes les références (`Fournisseur à contractualiser (MVP)` ou `Référence catalogue prévu`).
- **Articles `planned`** : 5 références clairement badgées « Bientôt disponible » et **non ajoutables au panier**.
- **Films vitrage (Loi n° 52-05, Art. 92)** : avertissement légal explicite intégré (transmission lumineuse minimale de 70 % pare-brise/vitres avant, pas de dérogation administrative, vitres arrière sombres autorisées uniquement avec 2 rétroviseurs extérieurs fonctionnels).
- **Prix synchronisés** : la modale produit lit `getManagedPrice(pricing, activeProduct.id)` afin de refléter en direct les modifications admin.
- **Visuels** : 5 nouvelles images studio générées pour les nouvelles catégories + repli visuel d’erreur `<img>` dans `EshopSection.tsx`.
