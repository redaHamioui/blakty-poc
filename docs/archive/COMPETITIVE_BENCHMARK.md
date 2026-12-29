> ARCHIVED: This document reflects an earlier point in the project. See docs/POC_AUDIT_AND_ARCHITECTURE.md for the current architecture.

# BLAKTY — Benchmark Concurrentiel Marocain

**Date d'analyse** : 28 décembre 2026  
**Périmètre** : 5 références du marché marocain + plateforme existante `blakty.com`.  
**Méthodologie** : Recherche web directe sur chaque domaine public. Les éléments sont classés en **Observé**, **Annoncé (non vérifié indépendamment)**, **Non visible / Absent** et **Opportunité BLAKTY**. Aucune fonctionnalité, aucun tarif ni partenariat non constaté n'a été inventé.

> **Note sur `maplaques.ma`** : la requête directe sur `maplaques.ma` redirige/renvoie principalement vers **`maplaque.ma`** (*MaPlaque by PlaqueMaroc*). L'analyse ci-dessous documente explicitement `maplaque.ma` sans attribuer de caractéristiques non vérifiées au pluriel `maplaques.ma`.

---

## 1. Synthèse comparative

| Critère | `maplaque.ma` | `graveur.ma` | `naqiago.com` | `plaqueexpress.ma` | `matricule.ma/fr` | `blakty.com` (Existant) |
|---|---|---|---|---|---|---|
| **Positionnement** | Confection + livraison/pose aluminium | Atelier physique (Amrani Graveur, Oulfa, Casablanca) | Extension service auto (lavage éco → plaques) | Service rapide WhatsApp + pose à domicile (Casa) | Simulateur / configurateur de plaques | Commande en ligne + upload Carte Grise + livraison |
| **Configurateur interactif** | Annoncé / non détaillé | **Observé** (Auto, Moto, Flotte, aperçu direct) | **Observé** (Voiture/Moto, 1–5 chiffres, 1–99, 15 lettres arabes, 2D/3D) | **Absent / WhatsApp** (envoi photo CG) | **Observé** (Voiture/Moto, 520×110, 300×210) | **Partiel** (saisie infos + upload CG) |
| **Tarification publique** | Forfait paire/unité annoncé (non chiffré publiquement en détail) | **Observé** (dès 99 DH total ; 60–75 DH unité flotte/spéc. ; ~150–170 DH paire ; support +50 DH ; pose +20 DH) | **Observé** (120 DH unité ; 220 DH paire promo au lieu de 299 DH ; moto 220 DH ; cadre 2D +180 DH / 3D +250 DH) | **Observé** (300 DH paire livrée+posée Casa ; +50 DH Bouskoura/Dar Bouazza) | Non visible sur l'extrait public | Non détaillé publiquement dans les extraits (fourchette marché 150–250 DH) |
| **Livraison & Pose** | Livraison + pose annoncées (grandes villes) | Fabric. Casablanca, expédition / fixation +20 DH/plaque | Villes Naqiago (Casa, Rabat, Salé, Tanger, Mohammédia, Marrakech) | Technicien à domicile (Casa, Bouskoura, Dar Bouazza) | Non vérifié | Livraison nationale annoncée (incl. Oujda) |
| **Paiement** | COD annoncé | **Observé** : COD uniquement | **Observé** : COD espèces uniquement | **Observé** : paiement à la pose | Non vérifié | Non vérifié publiquement |
| **Collecte KYC (CG / CIN)** | Non vérifié | **Observé** : photo CG + CIN en ligne | Validation téléphonique annoncée (pas de dépôt KYC obligatoire visible au checkout) | **Observé** : photo CG via WhatsApp | Non vérifié | **Observé** : dépôt certificat/CG requis |
| **Accessoires** | Cadres/supports annoncés | Support plaque (+50 DH) | Cadres 2D (+180 DH) / 3D (+250 DH) | Non visible | Non visible | Non détaillé publiquement |
| **B2B / Flottes** | Annoncé | **Observé** (catégorie Entreprise / Flotte) | Non visible | **Observé** (garages, loueurs, concessionnaires, devis + facturation) | Non visible | Non visible |
| **Suivi de commande** | Non visible | Appel de validation annoncé | Appel de confirmation annoncé | WhatsApp | Non visible | Non visible |
| **Expérience Arabe / RTL** | Non vérifié | Caractères arabes sur plaque | Caractères arabes sur plaque | Non vérifié | Non vérifié | Non vérifié |
| **Contenu réglementaire** | Mention normes alu/MA | Mention MA + double alphabet | Motifs de remplacement (norme, perte, vol, mutation) | Conformité CG | Formats 520×110 / 300×210 | Référence plaques aux normes |

---

## 2. Analyse détaillée par acteur

### 2.1 `maplaque.ma` (référencé via recherche `maplaques.ma`)
- **Observé** : Service en ligne de confection de plaques aluminium au Maroc avec livraison et pose.
- **Annoncé / non vérifié indépendamment** : Couverture géographique exacte, grille tarifaire détaillée, portail B2B et conditions de garantie.
- **Non visible** : Configurateur temps réel avancé, suivi de commande self-service, catalogue d'accessoires autonome, espace KYC chiffré.
- **Opportunité BLAKTY** : Offrir un configurateur complet + transparence tarifaire avant commande + identité orientale premium.

### 2.2 `graveur.ma` (Amrani Graveur — Oulfa, Casablanca)
- **Observé** :
  - Configurateur Auto (520×110 mm), Moto (2 lignes), Entreprise/Flotte.
  - Saisie numéro, lettre arabe (`أ, ب, د, هـ, و, ط, ي`), code ville, aperçu direct.
  - Upload photo Carte Grise + CIN en ligne.
  - Options claires : support (+50 DH/plaque), fixation (+20 DH/plaque).
  - Paiement à la livraison uniquement après appel de validation.
- **Forces** : Clarté des options atelier, offre flotte, confiance d'un atelier physique identifié.
- **Limites observées** : Rayonnement centré sur Casablanca, pas de catalogue d'accessoires enrichi ni de portail de suivi structuré, identité utilitaire classique.
- **Opportunité BLAKTY** : Associer l'ancrage réel d'Oujda à une couverture nationale transparente, un suivi 5+ étapes, des prix verrouillés et une gestion tarifaire administrable.

### 2.3 `naqiago.com/plaque-immatriculation`
- **Observé** :
  - Configurateur structuré Voiture / Moto, 1–5 chiffres, codes 1–99, 15 lettres arabes (`أ، ب، د، هـ، و، ط، ي، ك، ل، م، ن، ص، ف، ر، س`).
  - Motif de commande explicite (nouvelle norme, abîmée, perdue/volée, nouveau véhicule, mutation).
  - Prix affichés clairement : 120 DH unité, 220 DH paire (barré 299 DH), 220 DH moto, cadre 2D +180 DH / 3D +250 DH.
  - COD sans paiement en ligne.
- **Forces** : Très bon tunnel d'upsell (cadres + motif réglementaire) et transparence tarifaire immédiate.
- **Limites observées** : Code province laissé libre `1–99` (risque de codes inexistants), absence d'upload KYC intégré directement visible, activité principale orientée lavage auto plutôt que spécialiste plaques.
- **Opportunité BLAKTY** : Restreindre les codes à un référentiel JSON versionné (`verified`/`unverified`), sécuriser le KYC dans le tunnel et proposer des accessoires à prix réalistes compatibles (non masquants).

### 2.4 `plaqueexpress.ma`
- **Observé** :
  - Offre tout-en-un transparente : **300 DH la paire livrée et posée** à Casablanca (+50 DH Bouskoura / Dar Bouazza).
  - Commande ultra-rapide via WhatsApp avec photo Carte Grise.
  - Paiement sur place au technicien.
  - Offre B2B claire (garages, carrosseries, loueurs, concessionnaires, flottes) avec devis, commandes multiples et facturation centralisée.
- **Forces** : Proposition de valeur simple (« pose incluse chez vous ») et B2B lisible.
- **Limites observées** : Couverture locale (Grand Casablanca), aucun configurateur interactif ni e-commerce structuré, pas d'historique/suivi self-service.
- **Opportunité BLAKTY** : Proposer une **pose opérationnelle confirmée à Oujda** (avec tarif séparé livraison vs pose) sans sur-promettre dans les autres villes, + commande WhatsApp assistée ET tunnel web complet.

### 2.5 `matricule.ma/fr`
- **Observé** :
  - Outil simulateur/configurateur axé sur les formats réglementaires (520×110 mm, 300×210 mm), voiture et moto.
- **Non visible / non vérifié** : Grille tarifaire complète, tunnel de paiement/COD, catalogue accessoires, portail B2B, suivi de commande et support AR/RTL complet.
- **Opportunité BLAKTY** : Combiner le simulateur rigoureux à une vraie boutique e-commerce opérationnelle, un explorer régional du Maroc et un Back-Office métier complet.

### 2.6 `blakty.com` (Existant)
- **Observé** : Commande en ligne de plaques voiture/moto avec sélection de format, saisie des informations et téléversement obligatoire de justificatif (Carte Grise) avant expédition (y compris vers Oujda).
- **Axes d'amélioration majeurs** : Identité visuelle distinctive (zéro bleu), transparence tarifaire avant soumission, explorateur régional vérifié, gestion dynamique des prix en back-office, traçabilité des sources réglementaires (BO n° 7531), support arabe RTL et parcours B2B structuré.

---

## 3. Conclusions stratégiques (avantage différenciant BLAKTY)

1. **Aucun concurrent observé** ne combine : identité marocaine orientale haut de gamme (zéro bleu) + carte interactive des 12 régions + configurateur double-alphabet vérifié + catalogue d'accessoires non masquants + tarification administrable avec snapshot de prix verrouillé + portail B2B simple + suivi transparent + interface bilingue `FR | AR (RTL)`.
2. **Crédibilité réglementaire** : contrairement aux plages arbitraires (`1–99`) ou aux bannières alarmistes, BLAKTY distingue explicitement obligation légale, règle de transition (31/12/2026 international uniquement) et éléments `[NON VÉRIFIÉ / À VALIDER]`.
3. **Honnêteté opérationnelle** : ancrage clair à **Oujda** pour la pose immédiate, expédition nationale via transporteurs partenaires à confirmer, zéro faux avis clients ni faux statuts de notification.
