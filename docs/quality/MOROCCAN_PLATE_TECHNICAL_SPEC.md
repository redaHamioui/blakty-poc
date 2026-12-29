# BLAKTY — Spécification Technique Plaques Marocaines

- **Référence réglementaire citée** : Arrêté n° 640.26 publié au Bulletin Officiel n° 7531 (03/08/2026) — référence à vérifier intégralement sur l’exemplaire PDF officiel (`sgg.gov.ma`) pour l’article 21 et les annexes 9, 10, 12, 14 et 15.
- **Date de révision** : 2026-12-28.
- **Statut de vérification** : **Spécification de travail (`verified` partiel / annexes spéciales `unverified`)**.

## 1. Géométrie réglementaire implémentée (`src/data/plateValidation.ts` & `src/components/PlateSvgRenderer.tsx`)

| Format | Dimensions (`mm`) | Disposition | Statut dans l’app |
|---|---|---|---|
| Voiture Avant (`car-front`) | `520 × 110` | 1 ligne (`numéro | lettre | code`) + bandeau `MA` | `verified` (gabarit courant) |
| Voiture Arrière (`car-rear`) | `300 × 210` | 2 lignes | `verified` (gabarit courant) |
| Moto / Cyclomoteur (`moto`) | `180 × 200` | Compact vertical | `verified` (gabarit courant) |
| Remorque > 750 kg (`special / remorque`) | Variable selon châssis | Fond rouge `#A61E24`, texte blanc `#FFFFFF` | `verified` |
| W18 (`special / w18`) | Variable | Mention illustrative | `unverified` (`[NON VÉRIFIÉ / À VALIDER]`) |
| Collection (`special / collection`) | Variable | Mention illustrative | `unverified` (`[NON VÉRIFIÉ / À VALIDER]`) |

## 2. Lettres de série arabe → équivalence latine (`src/data/moroccoData.ts`)

- **7 lettres socle (`verified`)** : `أ→A`, `ب→B`, `د→D`, `هـ→H`, `و→E`, `ط→T`, `ي→Y`.
- **8 lettres secondaires (`unverified`)** : `ك:K`, `ل:L`, `م:M`, `ن:N`, `ص:C`, `ف:F`, `ر:R`, `س:S` (avertissement affiché dans le configurateur).
- **Lettres retirées (non corroborées)** : `ح`, `ج`, `ق`.

## 3. Régimes de transition exposés dans le configurateur

Le composant `PlateConfigurator.tsx` inclut désormais un panneau **Règles de transition** distinguant :
1. Véhicules neufs et importés.
2. Parc national existant (plaques antérieures au nouveau bandeau `MA`).
3. Circulation internationale à l’échéance du **31/12/2026** (bandeau `MA` intégré).
4. Motos et cyclomoteurs à l’échéance du **01/01/2027**.
5. Remorques > 750 kg (répétitrice rouge/blanc).
6. Plaques spéciales `W18` et `Collection` (marquées `[NON VÉRIFIÉ / À VALIDER]` tant que les annexes PDF du BO n° 7531 ne sont pas confirmées).

## 4. Points restant à valider sur le PDF officiel du BO n° 7531

- Gabarit millimétré exact, espacements, épaisseur de liseré et police exacte de chaque annexe (9, 10, 12, 14, 15).
- Nuance exacte du bandeau bleu réglementaire de la plaque officielle (distincte de la charte UI BLAKTY qui applique strictement **NO BLUE**).
- Liste officielle consolidée NARSA des codes préfecture/province et statut exact des codes `W18` / `Collection`.
