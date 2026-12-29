# BLAKTY — Trois moteurs et garde-fous POC

**Référence :** rapport BLAKTY du 29/12/2026  
**Statut :** proposition de structuration — `TODO_USER` pour toute validation commerciale/juridique

## Moteurs proposés

| Moteur | Périmètre POC proposé | Limites à valider |
| --- | --- | --- |
| **Blakty Commerce** | Vitrine, configurateur, catalogue de démonstration, devis et parcours de commande | Prix, entité vendeuse, approvisionnement, exécution et conditions commerciales : `TODO_USER` |
| **Blakty Business** | Relations B2B, ateliers et partenaires | Contrats, responsabilités, commissions, contrôle des partenaires et modèle financier : `TODO_USER` |
| **Blakty Services** | Information, accompagnement et support autour du parcours | Services réellement fournis, niveaux de service et responsabilités : `TODO_USER` |

Ce découpage est une proposition de vocabulaire produit, pas la preuve que trois entités juridiques distinctes existent.

## Garde-fous obligatoires

1. **NARSA :** BLAKTY est une plateforme privée indépendante. Aucun accès, scraping, automatisation ou représentation d’accès à un système NARSA sans autorisation explicite, vérifiée et documentée. Ne jamais se présenter comme un portail public, un service officiel ou un partenaire agréé sans justificatif vérifié.
2. **Données personnelles :** le POC n’est pas validé pour traiter de vraies pièces KYC/PII. Aucune collecte réelle avant analyse de la Loi n° 09-08, détermination des formalités CNDP applicables, validation des finalités, base légale, conservation, hébergement et droits des personnes.
3. **Accessoires et plaques :** exclure du catalogue publié tout accessoire connu pour masquer, altérer ou diminuer la lisibilité/visibilité de la plaque. Ne pas transformer une note catalogue ou un booléen POC en certification juridique.
4. **Données réglementaires :** toute règle sans preuve de source primaire reste `TODO_VERIFY` ou `TODO_LEGAL` et ne doit pas déclencher une fabrication réelle.
5. **Paiement :** aucun paiement carte réel ne doit être présenté comme disponible sans contrat PSP et tests d’intégration/rapprochement.

## Règle de publication catalogue en POC

`EshopProduct.regulatoryCompliant` est un signal de publication interne déjà présent dans le modèle. Le catalogue public POC doit exclure les produits `draft` ou explicitement marqués non conformes. Les valeurs actuelles du catalogue ne sont ni un avis juridique ni une validation réglementaire indépendante.

Les accessoires qui nécessitent une adaptation pour que la plaque demeure lisible (ex. dispositif de transport pouvant masquer la plaque arrière) doivent rester non commandables tant que le montage sûr et la plaque répétitrice requise, le cas échéant, ne sont pas validés. Une question incertaine est à bloquer pour validation humaine, jamais à résoudre par supposition.

## Liens de suivi

Cette structuration est reliée aux issues techniques #1 à #8. Elle ne les remplace pas et ne les clôt pas :

- #1 auth, sessions et CORS;
- #2 persistance;
- #3 storefront/API;
- #4 stockage KYC;
- #5 cartes, disclaimer et conformité;
- #6 CI et tests;
- #7 staging Cloudflare;
- #8 paiement et contrat PSP.

## Actions humaines `TODO_USER`

- valider les périmètres, responsabilités, offres, prix et entités des trois moteurs;
- confirmer les sources officielles nécessaires pour la conformité des plaques/accessoires;
- fournir toute autorisation réelle d’accès NARSA; sans preuve, aucune intégration;
- faire valider les formalités CNDP/Loi 09-08 applicables avant traitement réel;
- renseigner et faire vérifier l’identité d’entreprise, les contrats et mentions légales;
- choisir le domaine et configurer les secrets Cloudflare hors dépôt.
