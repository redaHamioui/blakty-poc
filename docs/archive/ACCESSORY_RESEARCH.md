> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Étude Commerciale Accessoires & Fournisseurs

**Date** : 28 décembre 2026  
**Avertissement critique** : Conformément aux règles de rigueur commerciale, **aucun contrat fournisseur, prix d'achat, coût de transport négocié ni demande chiffrée n'a été inventé**. Toutes les colonnes financières non contractuelles sont explicitement marquées **`[À CONFIRMER]`** et doivent être renseignées par l'équipe Achats avant lancement dropshipping.

---

## 1. Critère d'exclusion réglementaire absolu
Sont **exclus** du catalogue BLAKTY :
- Les films fumés, teintés, réfléchissants altérants ou « anti-radar ».
- Les cadres épais masquant le sigle `MA`, la lettre arabe, la lettre latine ou le code préfecture.
- Les LED colorées (bleues, rouges, vertes) ou clignotantes sur plaque arrière.
- Tout accessoire permettant de replier, dissimuler ou rendre amovible une plaque sur voie publique.

---

## 2. Matrice produits & viabilité commerciale

| Produit | Catégorie | Fournisseur / URL | Prix d'achat HT | Prix vente TTC estimé (MAD) | Marge brute estimée | Livraison / MOQ | Preuve qualité | Compatibilité réglementaire | Priorité |
|---|---|---|---|---|---|---|---|---|---|
| **Kit 4 rivets aluminium + caches noirs/blancs** | Fixation | `[À CONFIRMER — quincaillerie auto locale Oujda / Casa]` | `[À CONFIRMER]` | 29 DH (géré Admin) | `[À CONFIRMER]` | Stock atelier Oujda / MOQ faible `[À CONFIRMER]` | Alliage anti-corrosion Ø 4,8 mm requis | Conforme (pose hors caractères) | **P0** |
| **Support anti-vibration finition carbone (520×110)** | Automobile | `[À CONFIRMER — grossiste accessoires Casa / Tanger]` | `[À CONFIRMER]` | 79 DH (géré Admin) | `[À CONFIRMER]` | 24–48h `[À CONFIRMER]` | Échantillon physique requis (bordure ≤ 6 mm) | Conforme si `MA` & caractères dégagés | **P0** |
| **Cadre acier inox 304 brossé** | Automobile | `[À CONFIRMER — métallerie / importateur agréé]` | `[À CONFIRMER]` | 119 DH (géré Admin) | `[À CONFIRMER]` | 24–48h `[À CONFIRMER]` | Certificat matière inox 304 + joint silicone | Conforme si non masquant | **P1** |
| **Étui cuir / simili Carte Grise & Assurance** | Document | `[À CONFIRMER — maroquinerie Fès / Oujda]` | `[À CONFIRMER]` | 59 DH (géré Admin) | `[À CONFIRMER]` | 24–36h `[À CONFIRMER]` | Contrôle coutures + pochettes antistatiques | Conforme (hors véhicule) | **P1** |
| **Adhésif double-face mousse acrylique 3m** | Fixation / Entretien | `[À CONFIRMER — distributeur 3M / équivalent Maroc]` | `[À CONFIRMER]` | 39 DH (géré Admin) | `[À CONFIRMER]` | Stock local `[À CONFIRMER]` | Fiche technique -20°C / +90°C | Usage complémentaire uniquement (rivets obligatoires) | **P1** |
| **Kit éclairage plaque LED blanc 12V IP67** | Éclairage | `[À CONFIRMER — électricité auto homologuée]` | `[À CONFIRMER]` | 89 DH (géré Admin) | `[À CONFIRMER]` | 24–48h `[À CONFIRMER]` | Marquage CE/E-mark + test étanchéité IP67 | À vérifier techniquement (blanc neutre non éblouissant) | **P2** |
| **Support moto 180×200 (Norme 2027)** | Moto | `[À CONFIRMER — atelier découpe laser local]` | `[À CONFIRMER]` | `[À DÉFINIR]` | `[À CONFIRMER]` | Production à la demande | Échantillon acier peint époxy | À valider sur gabarit réel 180×200 mm | **P1** |
| **Pack garage / flotte (50 kits fixation + pose)** | Professionnel B2B | Atelier BLAKTY Oujda + grossiste local | `[À CONFIRMER]` | Sur devis (remises Admin 8% / 15%) | `[À CONFIRMER]` | Expédition palette / retrait Oujda | Standard atelier | Conforme | **P0 (B2B)** |

---

## 3. Recommandation de bundles compatibles uniquement
1. **Pack Essentiel Voiture** : Paire unifiée (`520×110` + `300×210` ou `2× 520×110`) + Kit 4 rivets & caches assortis (+ Pose Oujda optionnelle).
2. **Pack Sérénité** : Paire unifiée + Support anti-vibration carbone + Étui Carte Grise.
3. **Pack Pro Flotte (10+ / 50+ véhicules)** : Tarification dégressive pilotée depuis **Admin → Gestion des Prix** + facturation B2B.

---

## 4. Transparence sur les données du catalogue actuel
Dans le prototype actuel (`src/data/eshopData.ts`), les libellés fournisseurs initiaux et avis clients sont explicitement qualifiés de **données de démonstration / partenaires à confirmer** afin de ne jamais afficher de faux avis vérifiés ni de faux partenariats commerciaux.
