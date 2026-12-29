# BLAKTY — Validation par rapport aux Références Marocaines

Date : **2026-12-28**  
Moteur unique auditée : `src/components/PlateSvgRenderer.tsx` (alimenté par `src/data/plateValidation.ts`)  
**Avertissement méthodologique** : aucune photographie de référence externe ni capture navigateur Chromium/Playwright n'est intégrée à ce dépôt (`NO_PLAYWRIGHT` dans l'environnement d'exécution). Les comparaisons ci-dessous s'appuient exclusivement sur les spécifications réglementaires vérifiées et l'inspection exacte du code SVG (`viewBox`, géométrie, couleurs, typographie).

---

## 1. Comparatif Référence Réelle vs Rendu BLAKTY (Avant / Après)

| Format / Catégorie | Référence réglementaire marocaine | Ancien rendu BLAKTY (défaut détecté) | Nouveau rendu BLAKTY (`PlateSvgRenderer.tsx`) | Verdict |
| --- | --- | --- | --- | --- |
| **Voiture 1 ligne** (`car-front`) | `520 × 110 mm` (`4,727:1`), fond blanc rétroréfléchissant, caractères noirs, `MA` intégré à gauche, séparateurs verticaux, lettre arabe + équivalent latin | `viewBox="0 0 520 118"` (+7,3 % trop haut, ratio faussé) ; moteur dupliqué divergent dans `InteractivePlateConfigurator.tsx` | `viewBox="0 0 520 110"` exact (`W=520, H=110`), zone `MA` largeur `54`, 3 sections `Numéro \| Arabe+Latin \| Code`, fond `#FFFFFF→#F1EFEA`, encre `#161311`, mention `520×110 · ARRÊTÉ 640.26` | **Conforme géométrie & structure** (police web approchée ; zone `MA` exacte à valider annexe BO) |
| **Voiture arrière 2 lignes** (`car-rear`) | `300 × 210 mm` (`1,429:1`), fond blanc, caractères noirs, 2 lignes : numéro en haut, lettre arabe/latin + code en bas | `InteractivePlateConfigurator.tsx` rendait `280 × 200` sans équivalent latin (`BUG-006`) | `viewBox="0 0 300 210"` exact, ligne 1 (`MA` + numéro), séparateur horizontal (`y=110`), ligne 2 (`Arabe+Latin \| Code`), mention `300×210 · ARRÊTÉ 640.26` | **Conforme géométrie & structure** |
| **Moto / Cyclomoteur** (`moto`) | `180 × 200 mm` (`0,900:1`), 2 lignes (effet `01/01/2027`), fond blanc, caractères noirs, commande unitaire | `PlateSvgRenderer` utilisait `200 × 210` (+5,9 % trop large, `BUG-002`) ; doublon `180 × 140` (`BUG-006`) | `viewBox="0 0 180 200"` exact, `MA` + numéro en haut, `Arabe+Latin \| Code` en bas, blocage commande `pair` dans `validatePlateConfig()`, mention `180×200 · 01/01/2027` | **Conforme géométrie & structure** (annexe graphique exacte à confirmer BO) |
| **Remorque > 750 kg** (`special` + `remorque`) | **Fond rouge, caractères blancs** | Affichée en **fond blanc / caractères noirs** (`BUG-001`) | Fond `#A61E24→#85161B`, bordure/encre/séparateurs `#FFFFFF`, rivets rosés `#F4D9DA` (contour `#6E1216`), mention `REMORQUE >750KG · 520×110` | **Corrigé — couleurs vérifiées** (format exact d'immatriculation remorque à valider annexe BO) |
| **Série W18 (pro)** (`special` + `w18`) | Série garages/concessionnaires — rendu graphique exact non confirmé sur BO | Affichée sans avertissement réglementaire (`BUG-003`) | Rendu bordeaux `#7A1F2B` sur fond blanc cassé, libellé explicite `W18 · ILLUSTRATIF À VALIDER BO` + `warningNote` et `verificationStatus: 'unverified'` | **Honnête / Non homologué** (en attente annexe BO) |
| **Collection** (`special` + `collection`) | Aucun texte officiel vérifié n'autorise fond noir/or sur voie publique | Présentée comme catégorie standard sans avertissement (`BUG-003`) | Rendu charbon `#231E1B` / laiton `#A68446`, libellé explicite `COLLECTION · NON HOMOLOGUÉ` + `warningNote` et `verificationStatus: 'unverified'` | **Honnête / Non homologué** |

---

## 2. Consolidation de l'architecture de rendu

- Avant correction : **2 renderers SVG divergents** existaient (`PlateSvgRenderer.tsx` et un SVG codé en dur dans `InteractivePlateConfigurator.tsx` avec de fausses dimensions et un index cassé `MOROCCO_PREFECTURES[47]` au lieu de `.find(p => p.code === 48)`).
- Après correction : **1 seul moteur déterministe** (`PlateSvgRenderer.tsx`) partagé par le configurateur principal, le configurateur interactif de la charte et l'aperçu client/admin.
- Les dimensions proviennent exclusivement de `PLATE_GEOMETRY_SPECS` et les couleurs exclusivement de `getPlateColorSpec()`.

---

## 3. Points de contrôle typographique et visuel restants

1. **Polices d'embossage** : le rendu navigateur dépend de `DIN 1451 Engschrift` (fallback `Barlow Condensed`), `Cairo` (fallback `Noto Sans Arabic`), `Plus Jakarta Sans` et `JetBrains Mono`. Les glyphes arabes embossés réels sur aluminium marocain doivent être comparés visuellement sur photos physiques et gabarits BO avant validation industrielle.
2. **Ombrage d'embossage (`feDropShadow`)** : le filtre SVG `bk-plate-emboss-*` simule un relief léger ; à vérifier dans Safari, Firefox et Chrome réels (rendu visuel non exécuté ici faute de binaire navigateur).
3. **Inspection visuelle finale** : doit être complétée par des captures réelles côte-à-côte (`Référence photo officielle` vs `Capture Chromium PlateSvgRenderer`) dès qu'un environnement Playwright/Chromium sera disponible.
