# Local development handoff

## État vérifié

- Branche `dev`; base technique auditée : `1cdb4dd6da7fa6472ed5d653cc975bd50b08be79` (`#11` OpenAPI 3.1 et Swagger local).
- Commits clés : `cb22959` (run CI vert avec tests/build), `bea9ca5` (checkout CI approuvé; son run est `action_required`), `f8f2212` (frontières #10), `1cdb4dd` (OpenAPI #11).
- Au dernier contrôle local de cette base : `npm run lint`, `npm test` (**78 tests**) et `npm run build` passent.
- Run CI HEAD `52608199347` : `action_required`, aucun job exécuté; validation/reprise manuelle requise dans l’UI GitHub. Le workflow n’a pas été modifié dans la passe de documentation.
- Aucune donnée réelle PII/KYC ni aucun accès NARSA autorisé ne doit être utilisé.

## Reprise locale

Voir [`CONTRIBUTING.md`](../CONTRIBUTING.md) pour les prérequis (`Node >= 20`, `Bun >= 1.1`), l’installation, les commandes de lint/test/coverage et les conventions de commit.

Renseigner uniquement des valeurs locales non réelles dans `.env`; ne jamais le committer. Ouvrir l’application sur `http://localhost:3000/` et Swagger UI sur `http://localhost:3000/api-docs` (OpenAPI JSON : `http://localhost:3000/api-docs/openapi.json`). Swagger est désactivé si `NODE_ENV=production`.

## Ordre exact des prochaines étapes

1. Valider ou relancer le run CI `action_required` `52608199347` dans GitHub UI; vérifier un run vert sur le HEAD courant.
2. Traiter l’issue #12 : règles métier fail-closed pour états `verified`, `TODO_VERIFY` et bloqués; aucune vraie PII/KYC et aucun accès NARSA.
3. Fermer #10 : résorber l’allowlist historique `server/** -> src/**` en migrant les contrats/helpers partagés vers `packages/contracts` ou une zone partagée appropriée.
4. Fermer #11 : aligner les DTO OpenAPI avec les types clients, ou générer les types, puis bloquer les divergences par validation/test.
5. Compléter #6 : lint réel, TypeScript `strict` progressif/ciblé, scan secrets de type Gitleaks en local/CI et CI verte sur le HEAD.
6. Enchaîner les issues métier/data/auth dans cet ordre : #9/#5, #2 (persistance), #1 (auth/sessions/CORS), #4 (KYC après validations CNDP), puis #3 (frontend branché sur le contrat).
7. Garder #7 (déploiement API) et #8 (paiement PSP) différées jusqu’à décision explicite et levée de leurs prérequis.

**Run CI à valider :** [52608199347](https://github.com/redaHamioui/blakty-poc/actions/runs/52608199347).
