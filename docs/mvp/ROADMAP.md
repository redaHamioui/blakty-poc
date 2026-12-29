# Roadmap MVP M0 -> M4

Cette roadmap transforme les audits P0/P1 existants en livrables séquencés. Les horizons calendaires ne sont pas engagés : les décisions légales et contractuelles dépendent d’acteurs externes.

## M0 - Figer la base

**Objectif :** rendre le dépôt reproductible et traçable.

**Travaux**
- vérifier/standardiser le lockfile unique;
- configurer typecheck/ESLint/Prettier;
- ajouter CI vérification + build;
- activer le secret scanning;
- vérifier `npm run build` et `npm start`;
- exclure les secrets et `.blakty-data/`;
- documenter les variables sans valeurs.

**Dépendances**
- aucune

**Critères de sortie**
- CI verte sur PR;
- build démarré depuis un workspace vierge;
- aucun secret détecté;
- décision runtime Node vs Cloudflare Workers enregistrée.

## M1 - Sécuriser le socle

**Objectif :** fermer les chemins de prise de contrôle et les abus périmétriques.

**Travaux**
- durcir auth/session, révocation et rôles;
- MFA ou compte admin séparé selon l’implémentation décidée;
- rate limits, CORS, CSP/HSTS;
- limiter les payloads par route;
- supprimer les démonstrations OTP/seed en production;
- masquer les données administratives internes au rôle readonly;
- retirer les secrets inutilisés.

**Dépendances**
- M0;
- décision sur le modèle d’authentification.

**Critères de sortie**
- aucun démarrage production sans session secret;
- tests de brute force, XSS, jeton révoqué, CORS et headers verts;
- bootstrap désactivé sauf passe explicite;
- revue sécurité P0 terminée.

## M2 - Unifier la donnée

**Objectif :** éliminer le split-brain et rendre les transactions durables.

**Travaux**
- migrer commandes, tarifs, comptes, paramètres, transitions et audit vers une base;
- migrations versionnées;
- une seule tarification serveur et snapshots immuables;
- `POST /api/orders` avec idempotence;
- vitrine et suivi connectés à l’API;
- séparer les schémas legacy;
- migrer KYC vers stockage objet privé;
- antivirus, URL signée courte et purge.

**Dépendances**
- M1;
- choix D1/Hyperdrive/PostgreSQL;
- `TODO_VERIFY` pour la technique de scan.

**Critères de sortie**
- migration clean install/rerun réussie;
- reprise après redémarrage;
- test de concurrence;
- aucun test KYC sur disque local;
- test E2E storefront → base → admin.

## M3 - Industrialiser Cloudflare

**Objectif :** déployer staging puis production sans rupture.

**Travaux**
- Pages frontend;
- Worker/API ou backend Node retenu;
- D1/R2/KV ou services alternatives;
- secrets par environnement;
- domaine et DNS;
- WAF/rate limits;
- staging avec smoke tests;
- monitoring et alertes;
- rollback automatique/documenté.

**Dépendances**
- M2;
- compte, domaine, DNS et droits Cloudflare;
- secrets distincts staging/prod.

**Critères de sortie**
- `/api/health` vérifie la base;
- smoke staging passe;
- aucun bucket public;
- TLS/DNS/CORS valides;
- rollback validé;
- rapport de migration/restauration.

## M4 - Conformité, paiement et ouverture pilotée

**Objectif :** lever les validations humaines et ouvrir un pilote limité.

**Travaux**
- validation Arrêté 640.26, BO n° 7531, W18, Collection, remorques et préfectures;
- CNDP F211/F112/F118 selon les conclusions;
- ICE/IF/RC/RIB/adresse/CGV;
- contrat PSP, sandbox, webhook HMAC, test live minimal;
- purge légale et procédure d’incident;
- check mobile/RTL/a11y/performance;
- go/no-go documenté.

**Dépendances**
- M3;
- avis juridique;
- contrat fournisseur.

**Critères de sortie**
- 100 % des gates P0 clôturés ou ACCEPTED_RISK signé;
- paiement live désactivé jusqu’au test contractuel;
- pilote limité avec domaine, KYC et monitoring validés;
- procédure de retrait/rollback documentée.

## Matrice de dépendances

```text
M0 -> M1 -> M2 -> M3 -> M4
                 \-> reprise/restauration
                 \-> KYC/purge
                 \-> CI/smoke
```
