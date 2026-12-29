# HERO-BALANCE-01 — Mesures APRÈS & Choix Blend

Date : 2026-12-29  
Viewport de référence : `1440×900` (FR/AR, clair & sombre) + `375×667` (FR, mobile)  
Fichier modifié : `src/App.tsx` (colonne gauche du hero uniquement, l. 748–806)  
Colonne droite (`src/components/MoroccoReferenceExplorer.tsx`) : **intacte** (`705 × 575 px`, SVG `679 × 501 px`)

## Choix de traitement d’image : **CAS A (`mix-blend-multiply`)**
- Fond natif `hero-worldwide-plates-1024.jpg` (`1024×572`) : studio crème uni avec léger dégradé vertical (`#EEE7D8` haut → `#DDD1BE` bas).
- Un essai de détourage automatique floodfill (`-fuzz 11%`) sur les bords a été **testé puis rejeté** : les plaques blanches sans liseré foncé (`日本530 18-42` et `GE 54321`) étaient mangées à l’intérieur (dégradation visuelle conforme au stop condition CAS B → rejet).
- **Solution retenue (CAS A)** :
  - Suppression complète du conteneur carte (`rounded-xl overflow-hidden border bg-sand shadow-sm`).
  - Recadrage CSS exact sur la zone des 8 plaques (`1005×364` ≈ ratio `2.76`) via `w-full aspect-[2.5/1] max-h-[160px] sm:max-h-[200px] object-cover object-center` : les 8 plaques restent entières et alignées sur toute la largeur des 2 CTA.
  - Intégration transparente sur fond clair : `mix-blend-multiply brightness-[1.13] contrast-[1.06]` + masque vertical doux `[mask-image:linear-gradient(to_bottom,transparent_0%,black_7%,black_90%,transparent_100%)]`.
  - Protection mode sombre : `dark:mix-blend-normal dark:brightness-[0.95] dark:contrast-100 dark:[mask-image:none]` (toutes les plaques restent lisibles sur fond noyer `#1E1714`).

## Comparatif AVANT / APRÈS (`1440×900`, FR)

| Élément | AVANT (`1440×900`) | APRÈS (`1440×900`) | Delta |
| :--- | :--- | :--- | :--- |
| Colonne gauche (`lg:col-span-5`) | `495 × 666 px` | `495 × 541 px` | **`-125 px` (`-18,8 %`)** |
| Colonne droite (`lg:col-span-7`, réf.) | `705 × 575 px` | `705 × 575 px` | `0 px` (intacte) |
| `<h1>` | `54.4px` / `800` / `lh 56.6px` → `170 px` (3 l.) | `41.6px` / `700` / `lh 44.9px` → `135 px` (3 l. équilibrées) | **`-35 px` (`-23,5 %` taille)** |
| Paragraphe `<p>` | `16.96px` / `max-w-[46ch]` → `110 px` | `16px` / `max-w-[44ch]` / `text-pretty` → `104 px` | `-6 px` (0 mot orphelin) |
| Bloc CTA | 2 lignes (`flex-wrap`) → `112 px` | 1 ligne (`flex-col sm:flex-row`) → `52 px` | **`-60 px`** |
| Image hero | Boîte `493 × 220 px` (`border` + `bg-sand`) | Sans boîte `495 × 198 px` (`mix-blend-multiply`) | **`-22 px`, zéro boîte** |
| Mobile `375×667` `<h1>` | `32px` | `28px` → `60 px` (**2 lignes** ≤ 3), `overflowX: false` | Conforme |
| Mobile `375×667` image | `343 × 180 px` (encadrée) | `343 × 137 px` (sans boîte, pleine largeur) | `-43 px` |

## Calcul des ratios de densité visuelle (`h / w`)
- **AVANT** :
  - Gauche : `666 / 495 = 1.345` (**+91 px** plus haute que la droite)
  - Droite : `575 / 705 = 0.816` (SVG seul : `501 / 679 = 0.738`)
  - Écart hauteur `gauche - droite` : **`+91 px`**
- **APRÈS** :
  - Gauche : `541 / 495 = 1.093` (**-34 px** plus courte que la droite)
  - Droite : `575 / 705 = 0.816` (SVG seul : `501 / 679 = 0.738`)
  - Écart hauteur `gauche - droite` : **`-34 px`**
- Note : La colonne gauche est désormais **plus compacte en hauteur que la colonne droite** (`541 px < 575 px`) tout en conservant le ratio structurel `5/7` (`lg:col-span-5` / `lg:col-span-7`) sans modifier la carte SVG.

## Vérification `grep` (`src/App.tsx`)
- `3.4rem`, `max-w-[46ch]`, `max-h-[210px]` : **0 occurrence**.
- `extrabold` dans le hero (l. 740–814) : **0 occurrence** (1 occurrence restante l. 846 sur `<section id="reseau-local">`, volontairement hors périmètre hero).
- `mix-blend-multiply` dans `src/App.tsx` : **1 occurrence** (l. 804).
- `border`/`bg-sand` autour de l’image hero : **0 occurrence**.
