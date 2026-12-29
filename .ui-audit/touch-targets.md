# Touch Targets Audit & Fixes — Phase F (`D4`)

Objectif : minimum **`44 × 44 px`** (`min-h-[44px] min-w-[44px]`) sur les contrôles interactifs principaux, tout en maintenant une largeur sans débordement à `320 px`.

| Fichier | Contrôle | Avant | Après | Statut |
|---|---|---|---|---|
| `src/App.tsx` | Bannière réglementaire (fermeture) | `< 44px` | `min-h-[44px] min-w-[44px]` | DONE |
| `src/App.tsx` | Header Admin (sm+) | `min-h-[40px]` | `min-h-[44px]` | DONE |
| `src/App.tsx` | Header Panier | `min-h-[38px]` | `min-h-[44px] min-w-[44px]` | DONE |
| `src/App.tsx` | Header Langue FR/AR | `min-h-[38px]` | `min-h-[44px] min-w-[44px]` | DONE |
| `src/App.tsx` | Header Thème Clair/Sombre | `min-h-[38px] w-9` | `min-h-[44px] min-w-[44px]` | DONE |
| `src/App.tsx` | Header Menu Mobile | `min-h-[38px] w-9` | `min-h-[44px] min-w-[44px]` | DONE |
| `src/components/InfoLegalModal.tsx` | Bouton fermer modal | `p-1.5` (~32px) | `min-h-[44px] min-w-[44px]` | DONE |
| `src/components/CartDrawer.tsx` | Bouton fermer panier | `p-1.5` (~32px) | `min-h-[44px] min-w-[44px]` | DONE |
| `src/components/HeaderModals.tsx` | Bouton fermer modal | `p-1.5` (~32px) | `min-h-[44px] min-w-[44px]` | DONE |
| `src/components/EshopSection.tsx` | Bouton fermer fiche produit | `p-1.5` (~32px) | `min-h-[44px] min-w-[44px]` | DONE |
| `src/components/network/PartnerOnboardingForm.tsx` | Champs Lat / Lng / Rayon | `min-h-[40px]` `grid-cols-3` | `min-h-[44px]` `grid-cols-1 sm:grid-cols-3` | DONE |
| `src/components/network/PartnerPortalPage.tsx` | Actions header & Accepter/Refuser | `min-h-[38px]` / `42px` `grid-cols-2` | `min-h-[44px]` `grid-cols-1 sm:grid-cols-2` | DONE |
| `src/components/network/FindEngraverPage.tsx` | Actions header (`SecondaryHeader`) | `min-h-[38px]` | `min-h-[44px]` | DONE |
| `src/components/admin/AdminSettingsPage.tsx` | Actions header (`SecondaryHeader`) | `min-h-[38px]` | `min-h-[44px]` | DONE |

## Vérification budget header `320 px`
- Padding horizontal header (`px-4` = `32px`), disponible = `288px`.
- 4 boutons mobiles (`Panier`, `FR/AR`, `Thème`, `Menu`) × `44px` = `176px` + `3 × 4px (gap-1)` = `188px`.
- Espace restant pour `BlaktyCompactBadge` (`h-7`) = ~`100px`. Validation visuelle humaine recommandée sur viewport réel `320px`.
