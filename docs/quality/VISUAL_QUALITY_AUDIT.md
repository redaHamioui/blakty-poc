# BLAKTY — Audit de Qualité Visuelle

Date : **2026-12-28**  
Portée : **Revue statique du code UI, des tokens de charte graphique, des rendus SVG et de l'honnêteté réglementaire.**

> **Transparence environnementale (`NO_PLAYWRIGHT`)** : la commande de détection navigateur (`which chromium chromium-browser google-chrome` et `ls node_modules/playwright`) a confirmé l'absence de Chromium et de Playwright dans ce conteneur. **Aucune capture d'écran automatisée n'a été générée ni fabriquée.** Les constats visuels ci-dessous distinguent strictement ce qui est prouvé par le code source de ce qui reste à vérifier sur rendu navigateur réel.

---

## 1. Respect de la charte « NO BLUE » (Palette orientale v3.0)

- **Vérification automatisée** (`grep -rnIE '#1D4ED8|#2563EB|#3B82F6|bg-blue-|text-blue-|border-blue-|bandeau bleu' src/ index.html`) :
  - **0 occurrence active** dans les styles, composants, logos, badges ou CSS.
  - Seule occurrence textuelle restante : `src/data/moroccoData.ts:179` (ligne d'historique/changelog documentant le retrait du bleu `#1D4ED8 / #2563EB / teal`).
- Palette active conforme : Bordeaux `#7A1F2B`, Terracotta `#A85334`, Laiton assourdi `#A68446` / `#7E622E`, Ivoire `#F8F4EC`, Sable `#EFE8DA`, Noyer `#1E1714` / `#2A201B`, Charbon `#231E1B`, Olive Atlas `#3B5B40`.

---

## 2. `REAL MOROCCAN PLATE REFERENCE vs BLAKTY RENDERED PLATE`

| Critère | Référence plaque marocaine réelle | Rendu BLAKTY (`src/components/PlateSvgRenderer.tsx`) | Écart / Action restante |
| --- | --- | --- | --- |
| Proportions 1 ligne (`520×110`) | `4,727:1` | `viewBox="0 0 520 110"` (`4,727:1`) | **0 % d'écart** (corrigé depuis `520×118`, `BUG-002`) |
| Proportions 2 lignes voiture (`300×210`) | `1,429:1` | `viewBox="0 0 300 210"` (`1,429:1`) | **0 % d'écart** |
| Proportions moto (`180×200`) | `0,900:1` | `viewBox="0 0 180 200"` (`0,900:1`) | **0 % d'écart** (corrigé depuis `200×210`, `BUG-002`) |
| Couleur série normale | Fond blanc rétroréfléchissant, caractères noirs | `#FFFFFF→#F1EFEA`, encre `#161311`, bordure `#1A1715` | Fidèle en intention (vérification physique à faire sous lumière) |
| Couleur remorque > 750 kg | Fond rouge, caractères blancs | `#A61E24→#85161B`, encre/bordure `#FFFFFF` | **Corrigé (`BUG-001`)** |
| Zone internationale `MA` | Intégrée à gauche sur la plaque (Arrêté 640.26) | Zone `MA` gauche (`width=54` sur 1 ligne, coin sup. gauche sur 2 lignes) | Proportions exactes de la bande `MA` à confirmer sur PDF annexe BO |
| Double alphabet | Lettre arabe doublée en latin | `Cairo` + `Plus Jakarta Sans` superposés (`أ / A`, `و / E`, etc.) | Contrôler rendu arabe réel (crénage, ligature `هـ`) sur Chrome/Safari/Firefox |
| Rivets / cabochons | Pose hors zone caractères | Rivets optionnels (`showRivets`) placés dans les marges hautes (`y=20`) | Vérifier visuellement l'absence de chevauchement avec `displayNumber` à 5 chiffres |
| Captures côte-à-côte réelles | Photographies officielles | **Non exécuté (`NO_PLAYWRIGHT`)** | À produire hors conteneur via Chromium/Playwright + photos de référence sous licence |

---

## 3. Audit page par page / module par module (revue statique)

| Module / Section | État statique constaté | Points forts | Risques / vérifications live requises |
| --- | --- | --- | --- |
| **Header & Navigation + `FR \| AR (RTL)`** (`src/App.tsx`, `src/components/HeaderModals.tsx`) | Structure propre, bilingue RTL disponible, contact `+212 6 25 10 74 00`. | Pas de bleu ; navigation claire. | Vérifier le wrap/débordement du header sur `320px`–`768px` et le miroir RTL sur navigateur réel. |
| **Configurateur central** (`src/components/PlateConfigurator.tsx`) | Branché sur `PlateSvgRenderer` + `validatePlateConfig()`. | Vignette rouge Remorque, badges `· À valider BO`, bannières d'alerte sur entrées `unverified`. | Vérifier lisibilité des plaques sur petits écrans `320px` (`text-[6.5px]` dans le SVG réduit). |
| **Configurateur de la charte** (`src/components/InteractivePlateConfigurator.tsx`) | Consolidé sur `PlateSvgRenderer` (`BUG-006`). | Plus de divergence SVG ni d'index tableau cassé. | Vérifier espacement vertical dans la page charte. |
| **Logos BLAKTY** (`src/components/BlaktyLogos.tsx`) | Warning React `text-anchor` → `textAnchor` corrigé. | Zéro erreur DOM React. | Vérifier netteté favicon/badge compact à petite taille. |
| **Tunnel Checkout & KYC** (`src/components/CheckoutFunnel.tsx`) | Utilise `validateKycUploadFile()` ; messages honnêtes (`BUG-005`, `BUG-008`). | Pose Oujda (`40 DH`) strictement restreinte à Oujda ; `priceSnapshot` figé. | Tester manuellement le flux complet mobile `360–390px` (clavier virtuel + upload PDF/JPG). |
| **E-Shop Accessoires** (`src/components/EshopSection.tsx`, `src/data/eshopData.ts`) | Mentions `bandeau bleu` et `conforme NARSA` retirées ; avis démo marqués `verified: false`. | Transparence commerciale améliorée. | Vérifier chargement et ratio des images produits externes en ligne. |
| **Suivi de commande** (`src/components/TrackingPortalSection.tsx`) | Recherche / suivi par statut étendu. | Inclut `installation_scheduled` et `cancelled`. | Ajouter plus tard le détail de `priceSnapshot` (`OPEN-003`). |
| **Admin Dashboard** (`src/components/AdminDashboard.tsx`) | Tiroir détail mis à jour (`BUG-007`) : `orderReason`, `installationRequested`, `priceSnapshot`. | Cohérence avec la logique de commande. | Vérifier scroll horizontal des tableaux larges sur tablette/mobile. |
| **Carte Maroc** (`src/components/MoroccoInteractiveMap.tsx`) | Polygones SVG schématiques. | Étiquetage transparent *« Illustration vectorielle schématique »*. | Non représentatif d'un SIG officiel (`OPEN-004`). |

---

## 4. Verdict de l'audit visuel

- **Conformité code & charte** : **Satisfaisante** (aucun bleu résiduel, géométrie SVG corrigée, plus de fausse conformité NARSA/KYC).
- **Recette visuelle réelle (rendu pixels)** : **INCOMPLÈTE** tant que les captures Chromium/Playwright (desktop + mobile + RTL) n'ont pas été inspectées humainement.
