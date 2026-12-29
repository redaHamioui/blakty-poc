# BLAKTY — Règles d’éligibilité véhicule (v2026.12.28-v1)

**Moteur** : `src/lib/eligibilityEngine.ts` (`evaluateVehicleEligibility(input, evaluationDate)`)  
**Registre de règles** : `src/data/eligibilityRules.ts`

## Statuts retournés

- `required` : remplacement ou modèle unifié requis d’après les textes publics applicables.
- `not_required` : la plaque actuelle reste valable ; BLAKTY ne pousse pas le client à racheter une plaque.
- `optional_replacement` : remplacement volontaire ou esthétique/physique (ex. plaque abîmée ou illisible), distingué d’une obligation réglementaire.
- `manual_review` : cas relevant d’annexes non vérifiées, de démarches administratives ou de catégories spéciales.
- `insufficient_information` : informations manquantes précisées dans `missingFields` (demande uniquement le champ exact manquant).

## Règles implémentées (sensibles à la date)

| Situation | Condition | Résultat | Remarque honnête |
| --- | --- | --- | --- |
| Champs requis absents | Catégorie, situation ou format manquant | `insufficient_information` | Retourne la liste `missingFields` affichée directement à l’étape 2. |
| Nouvelle immatriculation / véhicule importé | `first_registration` ou `imported` | `required` | Application du modèle unifié selon l’arrêté n° 640.26 (BO n° 7531). |
| Plaque déjà au modèle unifié | `unified` (hors perte/vol/duplicata) | `not_required` | Aucune incitation commerciale à recommander. |
| Ancienne plaque nationale (usage Maroc uniquement) | `old_domestic_arabic`, `national_only`, sans mutation | `not_required` | Mise au point NARSA : valable jusqu’au premier transfert de propriété (mutation). |
| Ancienne plaque internationale + MA séparé (usage national) | `old_international_separate_ma`, `national_only` | `not_required` | L’échéance internationale du 31/12/2026 ne s’applique pas à un usage strictement national. |
| Ancienne plaque internationale + MA séparé (usage international) | Évaluation avant/le `2026-12-31` vs dès `2027-01-01` | `required` | Bascule dynamique de date UTC ISO (`toIsoDateOnly`) entre avant échéance et échéance dépassée. |
| Transfert de propriété (mutation) | `ownership_transfer` | `required` | Passage au modèle unifié lors de la mutation. |
| Plaque abîmée / illisible | `damaged_illegible` | `optional_replacement` + `requiresHumanReview: true` | Distingue un besoin physique d’une obligation réglementaire nouvelle. |
| Perte, vol, duplicata ou changement | `lost_stolen`, `duplicate_change` | `manual_review` | Démarches administratives et justificatifs à vérifier humainement. |
| Cyclomoteurs (≤ 50 cm³ / ≤ 4 kW électrique) | Date `< 2027-01-01` vs `>= 2027-01-01` | `manual_review` | Réforme du titre de propriété vers la carte grise via Al Barid Bank / Barid Cash à compter du 01/01/2027. |
| Remorques, W18, collection, séries spéciales | Annexes graphiques non vérifiées | `manual_review` | Redirigé vers vérification manuelle et contact WhatsApp. |

## Clause d’avertissement

Chaque résultat affiche un avertissement bilingue (FR/AR) précisant que le diagnostic est indicatif, basé sur les textes publics disponibles et les déclarations du client, et ne remplace pas une décision administrative de la NARSA ou du centre d’immatriculation compétent.
