# BLAKTY — Matrice de Mapping Région → Préfecture/Province → Code

- **Date de vérification** : 2026-12-28
- **Principe architectural** : **12 régions administratives ≠ 12 codes d’immatriculation**. La hiérarchie réelle implémentée dans `src/data/moroccoRegionsHierarchy.ts` est `RegionRecord (12) → PrefectureRecord (81) → code officiel`.
- **Synthèse** : **81 entrées** (`67 verified`, `14 unverified`). Les codes fabriqués `88` et `89` ont été supprimés.

## 1. Tableau exhaustif des 12 régions

| ISO | ID Région | Région | Préfectures / Provinces | Codes associés | Codes `unverified` |
|---|---|---|---|---|---|
| `MA-01` | `tanger-tetouan-al-hoceima` | Tanger-Tétouan-Al Hoceïma | 8 | `40, 41, 42, 43, 44, 45, 75, 86` | `86` |
| `MA-02` | `oriental` | L’Oriental | 8 | `48, 49, 50, 51, 52, 53, 76, 77` | `77` |
| `MA-03` | `fes-meknes` | Fès-Meknès | 11 | `15, 16, 17, 18, 19, 20, 21, 22, 23, 46, 47` | `21` |
| `MA-04` | `rabat-sale-kenitra` | Rabat-Salé-Kénitra | 7 | `1, 2, 3, 4, 5, 59, 82` | `3, 59, 82` |
| `MA-05` | `beni-mellal-khenifra` | Béni Mellal-Khénifra | 4 | `24, 57, 61, 62` | `57` |
| `MA-06` | `casablanca-settat` | Casablanca-Settat | 16 | `6, 7, 8, 9, 10, 11, 12, 13, 14, 55, 56, 58, 72, 73, 74, 81` | `12, 58, 81` |
| `MA-07` | `marrakech-safi` | Marrakech-Safi | 8 | `26, 27, 28, 29, 30, 31, 32, 54` | Aucun |
| `MA-08` | `draa-tafilalet` | Drâa-Tafilalet | 5 | `25, 38, 39, 83, 85` | `25, 83, 85` |
| `MA-09` | `souss-massa` | Souss-Massa | 6 | `33, 34, 35, 36, 37, 66` | Aucun |
| `MA-10` | `guelmim-oued-noun` | Guelmim-Oued Noun | 3 | `64, 65, 67` | `64` |
| `MA-11` | `laayoune-sakia-el-hamra` | Laâyoune-Sakia El Hamra | 3 | `63, 68, 69` | Aucun |
| `MA-12` | `dakhla-oued-ed-dahab` | Dakhla-Oued Ed-Dahab | 2 | `70, 71` | Aucun |

## 2. Anomalies / ambiguïtés explicitement suivies

- **`pref-57` (Khouribga / Sidi Bennour)** : libellé de région source ambigu (`Béni Mellal / Casa-Settat`). Rattaché temporairement à `beni-mellal-khenifra` et maintenu **`unverified`** dans l’UI et dans les tests automatisés.
- **14 codes `unverified`** (`3, 12, 21, 25, 57, 58, 59, 64, 77, 81, 82, 83, 85, 86`) : déclenchent un badge et un avertissement explicite dans `MoroccoInteractiveMap.tsx` et `PlateConfigurator.tsx`.
- **Codes `88` et `89`** : absents du jeu de données et refusés par `validatePlateConfig` (couvert par test unitaire).
- **Synchronisation bidirectionnelle** : changer de région sur la carte ou via le `<select>` filtre immédiatement la liste des préfectures/provinces et signale clairement si le code actuellement choisi sur la plaque appartient à une autre région.
