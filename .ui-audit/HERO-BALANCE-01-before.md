# HERO-BALANCE-01 — Mesures AVANT

Date : 2026-12-29  
Viewport de référence : `1440×900` (FR, mode clair)  
Source DOM : `src/App.tsx` (l. 746–816), `src/components/MoroccoReferenceExplorer.tsx` (lecture seule)

## 0.1 Grille Hero (`src/App.tsx:747-814`)
- Conteneur grille : `w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center`
- Colonne gauche : `lg:col-span-5 flex flex-col justify-center space-y-4 min-w-0`
  - Dimensions mesurées (`1440×900`) : **`495 px × 666 px`**
- Colonne droite : `lg:col-span-7 min-w-0` (`<MoroccoReferenceExplorer lang={lang} />`)
  - Dimensions mesurées (`1440×900`) : **`705 px × 575 px`** (SVG interne : `679 px × 501 px`)

## 0.2 Typographie `<h1>` (`src/App.tsx:749-759`)
- Classes FR : `font-extrabold tracking-tight text-charcoal dark:text-ivory text-[clamp(2rem,3.1vw+0.7rem,3.4rem)] leading-[1.04]`
- Classes AR : `font-extrabold tracking-tight text-charcoal dark:text-ivory text-[clamp(2.15rem,3.4vw+0.7rem,3.6rem)] leading-[1.15]`
- Valeurs calculées (`1440×900`, FR) :
  - `font-size` : **`54.4px`** (`3.4rem`)
  - `font-weight` : **`800`** (`extrabold`)
  - `line-height` : **`56.576px`** (`1.04`)
  - Boîte rendue : **`495 px × 170 px`** (3 lignes)

## 0.3 Paragraphe (`src/App.tsx:761-765`)
- Classes FR : `text-stone dark:text-sand-soft leading-relaxed max-w-[46ch] text-[clamp(0.9rem,0.35vw+0.8rem,1.06rem)]`
- Valeurs calculées (`1440×900`, FR) :
  - `font-size` : **`16.96px`**
  - `line-height` : **`27.56px`**
  - Boîte rendue : **`495 px × 110 px`** (4 lignes)

## 0.4 Bloc CTA & Image Hero (`src/App.tsx:767-808`)
- Bloc CTA : `flex flex-wrap items-center gap-3 pt-1`
  - Boîte rendue (`1440×900`) : **`495 px × 112 px`** (wrap sur 2 lignes)
- Conteneur image :
  - `rounded-xl overflow-hidden border border-sand-border dark:border-walnut-border bg-sand dark:bg-walnut-surface shadow-sm`
  - Boîte visible très marquée (bordure + ombre + fond `bg-sand` + `rounded-xl`).
- Élément `<img>` (via `<Picture>`) :
  - Classes : `w-full aspect-[16/9] max-h-[180px] sm:max-h-[220px] object-cover object-center block saturate-[0.9]`
  - Boîte rendue (`1440×900`) : **`493 px × 220 px`**

## 0.5 Inspection de l’image hero (`src/assets/images/hero-worldwide-plates-*`)
Note : Le fichier historique `worldwide_plates_hero_1798546307805.jpg` a été optimisé et renommé lors de la Phase H précédente (cf. `.ui-audit/fix-log.md`).
- Fichiers présents :
  - `hero-worldwide-plates-1024.avif` : `1024×572` (19 218 B)
  - `hero-worldwide-plates-1024.webp` : `1024×572` (34 160 B)
  - `hero-worldwide-plates-1024.jpg` : `1024×572` (69 578 B)
  - `hero-worldwide-plates-640.avif` : `640×357` (10 819 B)
  - `hero-worldwide-plates-640.webp` : `640×357` (17 680 B)
- Mesure des bandes de bord (`1024×572`, ImageMagick `convert`) :
  - Haut (`1024×16`) : RGB `(238.4, 230.8, 215.7)` (`#EEE7D8`), écart-type `(3.0, 3.3, 4.5)`
  - Bas (`1024×16`) : RGB `(220.6, 208.5, 190.3)` (`#DDD1BE`), écart-type `(4.5, 5.5, 6.0)`
  - Gauche (`16×572`) : RGB `(227.6, 218.0, 201.1)` (`#E4DAC9`), écart-type `(6.9, 8.7, 9.6)`
  - Droite (`16×572`) : RGB `(223.3, 212.2, 194.6)` (`#DFD4C3`), écart-type `(6.2, 8.1, 8.9)`
  - Ligne médiane (`y=286`) : RGB `(233.9, 225.4, 208.3)` (`#EAE1D0`)
- Couleur de fond dominante : crème / parchemin clair uni avec léger dégradé vertical d’éclairage studio (`~#EEE7D8` → `#DDD1BE`).
- Fond de la section hero (mode clair) : `bg-gradient-to-b from-sand/90 via-ivory to-ivory` (`#EFE8DA/90` → `#F8F4EC`).
- **Verdict : Fond uni crème = OUI → CAS A (`mix-blend-multiply`) applicable**, avec protection mode sombre (`dark:mix-blend-normal` ou `dark:rounded-xl` à vérifier visuellement).

## Ratio de densité AVANT (`1440×900`)
- Gauche : `h / w = 666 / 495 = 1.345` (+91 px plus haute que la colonne droite)
- Droite : `h / w = 575 / 705 = 0.816` (SVG : `501 / 679 = 0.738`)
- Constat : La colonne gauche est **+64,8 %** plus dense verticalement que la droite (`h1` 3 lignes `54.4px` + CTA wrappé 2 lignes + boîte image `220px`).
