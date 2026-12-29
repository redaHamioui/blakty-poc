# BLAKTY — Validation des Données Cartographiques du Maroc

- **Date de génération / vérification** : 2026-12-28
- **Fichier généré** : `src/data/moroccoGeoPaths.ts`
- **Source géographique réelle** : `geoBoundaries Open (MAR ADM1)` (`geoBoundaries-MAR-ADM1_simplified.geojson`)
- **Licence** : **CC-BY 4.0**
- **CRS source** : `EPSG:4326` (WGS 84)
- **Projection cible** : `EPSG:3857` (Mercator normalisée) dans `viewBox="0 0 460 492"`
- **Emprise géographique** : `minLon: -17.1048`, `maxLon: -0.9984`, `minLat: 20.7698`, `maxLat: 35.9224`

## 1. Inventaire des 12 polygones régionaux

| ISO | ID Région | Sommets SVG (`M`/`L`) | Longueur path (octets) | Centroid label |
|---|---|---|---|---|
| `MA-01` | `tanger-tetouan-al-hoceima` | 34 | 375 | Projeté depuis polygone |
| `MA-02` | `oriental` | 104 | 1 185 | Projeté depuis polygone |
| `MA-03` | `fes-meknes` | 78 | 876 | Projeté depuis polygone |
| `MA-04` | `rabat-sale-kenitra` | 50 | 556 | Projeté depuis polygone |
| `MA-05` | `beni-mellal-khenifra` | 53 | 628 | Projeté depuis polygone |
| `MA-06` | `casablanca-settat` | 38 | 447 | Projeté depuis polygone |
| `MA-07` | `marrakech-safi` | 52 | 625 | Projeté depuis polygone |
| `MA-08` | `draa-tafilalet` | 98 | 1 177 | Projeté depuis polygone |
| `MA-09` | `souss-massa` | 84 | 1 009 | Projeté depuis polygone |
| `MA-10` | `guelmim-oued-noun` | 43 | 517 | Projeté depuis polygone |
| `MA-11` | `laayoune-sakia-el-hamra` | 38 | 445 | Projeté depuis polygone |
| `MA-12` | `dakhla-oued-ed-dahab` | 43 | 486 | Projeté depuis polygone |

## 2. Contrôles qualité et accessibilité

- **Zéro polygone dessiné à la main** : les 12 tracés proviennent directement de géométries GeoJSON simplifiées (`Douglas-Peucker 0.85 px`).
- **Tests automatisés** : chaque région possède un ISO unique (`MA-01` à `MA-12`), un chemin SVG valide commençant par `M` (> 80 caractères), un nom arabe non vide et l’URL source `geoBoundaries`.
- **Interactions accessibles** : `role="button"`, `tabIndex`, `Enter`/`Space`, états `hover`, `focus`, `selected`, `unverified`, sélecteur `<select>` mobile et liste déroulante/filtrable des préfectures de la région sélectionnée.
- **Note cartographique officielle** : avant mise en production commerciale, une validation des limites administratives vis-à-vis du découpage officiel de l’**ANCFCC** (Royaume du Maroc) reste recommandée.
- **Nettoyage** : le fichier source temporaire `/tmp/mar_adm1.geojson` a été supprimé après génération et contrôle.
