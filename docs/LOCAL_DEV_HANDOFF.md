# Local development handoff

## État vérifié

- Branche `dev`; Phases 1–4 complètes (voir [`docs/phases/`](./phases/) pour les journaux détaillés).
- Au dernier contrôle local : `npm run lint`, `npm test` (**92 tests**) et `npm run build` passent; tous les chunks JS sont < 500 kB.
- Tags git de référence : `pre-refactor`, `pre-phase-1`, `pre-phase-2`, `pre-phase-3`, `pre-phase-4`.
- Aucune donnée réelle PII/KYC ni aucun accès NARSA autorisé ne doit être utilisé.

## Reprise locale

Voir [`CONTRIBUTING.md`](../CONTRIBUTING.md) pour les prérequis (`Node >= 20`, `Bun >= 1.1`), l'installation, les commandes de lint/test/coverage et les conventions de commit.

Renseigner uniquement des valeurs locales non réelles dans `.env`; ne jamais le committer. Ouvrir l'application sur `http://localhost:3000/` et Swagger UI sur `http://localhost:3000/api-docs` (OpenAPI JSON : `http://localhost:3000/api-docs/openapi.json`). Swagger est désactivé si `NODE_ENV=production`.

## Architecture actuelle (post-Phase-4)

```text
src/           → Composants React, hooks, lib (clients HTTP, shims), data, types (shims → packages/contracts)
server/        → Express API : routes/, carteGrise/, partnerNetwork/, workshopDiscovery/,
                 persistence/, services/, middleware/, security.ts
packages/      → contracts/ : types/, moteurs domaine purs, compliance, openapi.json
tests/         → *.test.ts (23 suites, glob CI) + e2e/ (helpers CDP manuels)
scripts/       → check-* (guardrails lint) + utilitaires (optimize-images, screenshot)
docs/          → Index complet : docs/README.md
```

Dépendances autorisées : `src` → `packages/contracts` ; `server` → `packages/contracts` ; ni `src` → `server`, ni `contracts` → `src`/`server`. Vérifié par `npm run check:boundaries`.

## Prochaines étapes prioritaires (MVP)

Les issues ci-dessous sont bloquantes pour tout passage en production réelle :

1. **Persistance PostgreSQL** — remplacer `.blakty-data/store.json` et `localStorage` par une base gérée (Neon / Supabase Free). Bloque le partage commandes storefront ↔ admin.
2. **Stockage KYC chiffré** — migrer `.blakty-data/kyc-vault/` vers un object store privé (R2 / S3) avec chiffrement côté serveur avant toute collecte réelle de CNI/carte grise.
3. **CNDP / Loi n° 09-08** — déposer la déclaration F211 et obtenir le numéro d'autorisation avant d'activer la collecte PII. Voir [`docs/regulatory/OPEN_REGULATORY_QUESTIONS.md`](./regulatory/OPEN_REGULATORY_QUESTIONS.md).
4. **Passerelle de paiement** — intégrer CMI ou PayZone (voir [`docs/POC_TO_MVP_GATES.md`](./POC_TO_MVP_GATES.md) §Commerce).
5. **OCR carte grise** — remplacer l'extraction heuristique par un service OCR réel (Azure Form Recognizer ou équivalent).
6. **Déploiement Cloudflare** — voir [`docs/ops/CLOUDFLARE_PREP.md`](./ops/CLOUDFLARE_PREP.md) et [`docs/GITHUB_TO_CLOUDFLARE_RUNBOOK.md`](./GITHUB_TO_CLOUDFLARE_RUNBOOK.md).
