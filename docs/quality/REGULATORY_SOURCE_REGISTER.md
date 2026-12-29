# BLAKTY — Registre des sources réglementaires

**Dernière révision** : 28 décembre 2026

## Sources publiques prises en compte

| Référence | Portée vérifiée publiquement | Niveau de vérification | Limites restantes |
| --- | --- | --- | --- |
| **Arrêté n° 640.26** (signé le 26 mars 2026), publié au **Bulletin officiel n° 7531 du 3 août 2026** | Modèle unifié des plaques d’immatriculation au Maroc (nouvelles immatriculations et transition encadrée). | Public — synthèses réglementaires et communications publiques | Texte intégral PDF des annexes graphiques et gabarits exacts (caractères, marges, couleurs spéciales) **à vérifier** avant fabrication commerciale à grande échelle. |
| **Arrêté n° 2711.10 modifié** (29 septembre 2010) | Base réglementaire sur les dimensions et la structure des plaques d’immatriculation marocaines. | Public — base historique consolidée | Concordance exacte avec chaque annexe de l’arrêté n° 640.26 **en cours de vérification**. |
| **Mise au point publique NARSA (2026)** | L’échéance du **31 décembre 2026** concerne les véhicules de la série normale en circulation internationale portant l’ancien format (lettres latines + `MA` séparé). Les plaques nationales existantes (sans lettres latines) restent valables sur le territoire national jusqu’au transfert de propriété (mutation). | Public — clarification NARSA | Cas frontaliers particuliers (double immatriculation, véhicules diplomatiques/AT) orientés vers `manual_review`. |
| **Réforme cyclomoteurs (1er janvier 2027)** | Remplacement progressif du titre de propriété par la carte grise (via Al Barid Bank / Barid Cash) pour les cyclomoteurs ≤ 50 cm³ / ≤ 4 kW électriques. Les détenteurs actuels ne sont pas forcés de changer immédiatement hors cession/duplicata. | Public | Modalités de format de plaque par sous-catégorie à confirmer dans les annexes officielles (`manual_review`). |
| **Loi n° 09-08 (protection des données personnelles / CNDP)** | Traitement des cartes grises et données personnelles clients. | Cadre légal applicable | **Bloqueur commercial** : stockage serveur privé chiffré, contrôle d’accès RBAC, analyse antivirus, rétention/suppression et déclarations CNDP non encore réalisés dans le MVP local. |

## Cas juridiques non résolus (routés vers `manual_review`)

1. Plaques **remorques** (dimensions et combinaisons exactes selon PTAC).
2. Plaques **W18** (garages / transit / essai).
3. Plaques **collection / véhicules anciens**.
4. Certains codes de préfectures marqués `*` dans `moroccoRegionsHierarchy.ts` (à confirmer sur carte grise).
5. Validation finale des polices, couleurs exactes et tolérances dimensionnelles à partir du PDF officiel du Bulletin officiel n° 7531.
