# BLAKTY — Rapport de Tests Responsive (10 Viewports)

- **Date** : 2026-12-28
- **Méthode** : Revue statique du code CSS/Tailwind responsive (`sm:`, `md:`, `lg:`, `xl:`, grilles fluides, `overflow-x-auto`, `viewBox` SVG proportionnels, menu mobile dédiée et `<select>` mobile pour la carte).
- **Statut capture navigateur réel** : **`NON EXÉCUTÉ — NO_BROWSER`** (aucun navigateur headless installé dans l’environnement ; ne jamais considérer ces lignes comme des captures d’écran validées).

## Matrice des 10 largeurs demandées

| Viewport | Revue statique layout & contrôles clés | Test navigateur réel | Points à vérifier en Chromium |
|---|---|---|---|
| `320 px` | `PlateConfigurator`, `MoroccoInteractiveMap` (`<select>` mobile), `BlaktyFooter` (pile 1 col), menu mobile FR/AR | **NON EXÉCUTÉ (`NO_BROWSER`)** | Débordement horizontal éventuel du SVG `520×110` et des boutons du tunnel checkout |
| `360 px` | Filtres catégories E-Shop défilables / wrap, cartes produits 1 col | **NON EXÉCUTÉ (`NO_BROWSER`)** | Lisibilité des libellés arabes RTL et alignement des badges `unverified` |
| `375 px` | Modale produit, panier latéral, upload Carte Grise | **NON EXÉCUTÉ (`NO_BROWSER`)** | Hauteur des modales `InfoLegalModal` et scroll interne sur petit écran |
| `390 px` | Header responsive, menu mobile, barre de recherche préfecture | **NON EXÉCUTÉ (`NO_BROWSER`)** | Touch targets `≥ 44px` sur la liste des préfectures |
| `414 px` | Grille KPIs suivi / admin empilée | **NON EXÉCUTÉ (`NO_BROWSER`)** | Espacement interne des cartes `TrackingPortalSection` |
| `480 px` | Transition mobile → petit paysage, champs formulaire checkout | **NON EXÉCUTÉ (`NO_BROWSER`)** | Contraste mode sombre sur les bordures laiton |
| `768 px` | `md:grid-cols-2` sur E-Shop et configurateur | **NON EXÉCUTÉ (`NO_BROWSER`)** | Équilibre carte SVG / panneau préfectures |
| `1024 px` | `lg:` grilles multi-colonnes, `BlaktyFooter` 5 colonnes | **NON EXÉCUTÉ (`NO_BROWSER`)** | Troncature éventuelle des titres de navigation desktop |
| `1280 px` | Rendu principal desktop complet, back-office tableaux | **NON EXÉCUTÉ (`NO_BROWSER`)** | Densité de l’onglet commandes / KPIs dans `AdminDashboard` |
| `1440 px` | Conteneur max centré sans étirement excessif | **NON EXÉCUTÉ (`NO_BROWSER`)** | Proportions de la hero section et lisibilité des textes |

## Action requise avant production

Exécuter une passe Playwright/Chromium réelle sur les 10 viewports en modes clair, sombre, FR et AR (`dir="rtl"`) avec captures d’écran archivées.
