# API / Frontend / Contracts — frontières POC

## Objectif

Rendre les dépendances visibles sans changer les endpoints, le runtime Express/Vite ou le déploiement. Ce document décrit l’étape initiale de l’issue #10; les imports historiques API → domaine sous `src/` restent à migrer avant de fermer l’issue.

## Propriétaires

| Zone | Propriétaire | Rôle |
| --- | --- | --- |
| `src/**` | Frontend | React, routes UI, composants, clients HTTP et présentation |
| `server/**` | API | Express, auth, handlers, orchestration, accès de stockage (`routes/`, `services/`, `middleware/`, `persistence/`, `partnerNetwork/`, `carteGrise/`, `errors.ts`) |
| `server.ts` | Composition root POC | Monte le middleware API et Vite en dev; aucun changement de déploiement |
| `packages/contracts/**` | Contrats transport | Types/schémas de requêtes et réponses sans logique UI ou API |

## Graphe autorisé

```text
Frontend ── HTTP ──> API
    │                 │
    └──> Contracts <──┘

API/Frontend -> `packages/contracts/**`
Contracts -X-> `src/**`, `server/**` ou dépendance UI/runtime
Frontend -X-> `server/**`
API -X-> `src/**`
```

La séparation #10 a été finalisée (`47918cd`) : les types et modules métier partagés ont été migrés sous `packages/contracts/**` et l’allowlist historique `server/** -> src/**` dans `scripts/check-architecture-boundaries.mjs` est désormais vide. Les réexports dans `src/lib/**` et `src/types/**` restent en place pour compatibilité côté frontend.

## Vérification

`npm run check:boundaries` (également inclus dans `npm run lint`) vérifie les imports statiques, réexports et imports dynamiques littéraux du code TypeScript/JavaScript. Le check n’autorise pas les contrats à importer l’API, le frontend ou une dépendance externe.

## Hors périmètre de cette étape

- aucun changement de comportement des routes;
- aucune modification de déploiement API, Cloudflare ou infrastructure;
- aucun stockage de PII/KYC ou exemple réel dans `packages/contracts`;
- l’alignement complet des DTO de domaine dans `packages/contracts` reste à faire
  (issue #10); l’issue #11 fournit le contrat HTTP OpenAPI et le type d’erreur partagé.

L’issue #10 reste ouverte tant que les modules legacy ne sont pas retirés de l’allowlist et que les checks tests/build confirment le graphe final.
