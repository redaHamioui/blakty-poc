# Préparation Cloudflare

## 1. Architecture cible

Le frontend React/Vite doit être servi par Cloudflare Pages. L’API Express actuelle utilise `node:fs`, `node:path`, `node:crypto` synchrone et une persistance locale; elle n’est pas directement déployable à Cloudflare Workers.

**Choix recommandé à valider :**
- Pages : `dist/`;
- Workers : API portée vers Hono/Workers;
- D1 ou Postgres via Hyperdrive selon les besoins transactionnels;
- R2 : bucket KYC privé;
- KV : compteurs de rate limit, cache ou révocation à court terme;
- Cron Trigger : purge KYC et maintenance;
- Queues : hors MVP à moins qu’un besoin explicite soit retenu.

```mermaid
flowchart LR
  User[Client / Admin] --> Edge[Cloudflare DNS / WAF / TLS]
  Edge -->|SPA| Pages[Cloudflare Pages]
  Edge -->|/api/*| Worker[Cloudflare Worker API]
  Worker --> DB[(D1 ou Postgres/Hyperdrive)]
  Worker --> R2[(R2 bucket KYC privé)]
  Worker --> KV[(KV cache/rate limit)]
  Cron[Cron Trigger] --> R2
  Cron --> DB
```

Si le portage Workers n’est pas validé, une alternative documentée reste un déploiement Node/Express sur un runtime conteneur, devant Cloudflare DNS/WAF. Cette alternative ne doit pas être présentée comme une solution Cloudflare Workers : `TODO_VERIFY`.

## 2. Bindings recommandés

| Nom | Type | Usage |
| --- | --- | --- |
| `DB` | D1 ou Hyperdrive | données métier, audit, comptes |
| `KYC_BUCKET` | R2 | pièces privées |
| `RATE_LIMIT_KV` | KV | compteurs et révocation courte |
| `PAYMENT_WEBHOOKS` | KV/D1 | replay/idempotence paiement |

Les noms exacts sont des propositions pour `wrangler.toml`/Dashboard et doivent être alignés sur l’implémentation retenue.

## 3. Variables et secrets

Variables publiques :
- `NODE_ENV=production`
- `APP_URL`
- `CORS_ORIGINS`
- `RETENTION_KYC_DAYS`
- `VITE_GOOGLE_MAPS_MAP_ID`

Variables serveur/secrètes :
- `SESSION_SECRET`
- `ADMIN_PASSCODE` seulement tant que le modèle partagé existe; à supprimer après migration vers des comptes individuels;
- `GOOGLE_MAPS_API_KEY`
- `DATABASE_URL` si Hyperdrive/PostgreSQL;
- `PAYMENT_WEBHOOK_SECRET` : `MISSING_IN_REPO`/`TODO_VERIFY`;
- `MALWARE_SCAN_API_KEY` : `MISSING_IN_REPO`/`TODO_VERIFY`;
- `CLOUDFLARE_API_TOKEN` et `CLOUDFLARE_ACCOUNT_ID` dans GitHub Actions uniquement.

`VITE_*` sont exposées au navigateur et ne doivent jamais contenir une clé privée. Aucun secret réel ne doit être écrit dans `wrangler.toml`, `.env`, README ou issues.

Configuration séparée obligatoire : preview, staging et production.

## 4. CORS

- Autoriser uniquement les origines exactes du frontend Pages/staging/prod;
- aucune valeur `*` pour une API avec authentification;
- méthodes minimales;
- ne pas autoriser les origines null;
- répondre avec l’origine autorisée uniquement;
- les routes same-origin restent privilégiées pour éviter une exposition inutile.

Valeur effective de `CORS_ORIGINS` : `TODO_VERIFY`.

## 5. Webhooks

- Vérifier la signature cryptographique du fournisseur;
- autoriser les hôtes de webhook via allowlist;
- utiliser des URLs HTTPS seulement;
- vérifier les hosts exacts, pas seulement les suffixes;
- rejeter les IP privées/bouclées et les redirections non autorisées;
- conserver replay protection/idempotence;
- ne jamais loguer les secrets ou tout le payload contenant des données personnelles;
- les hôtes `WEBHOOK_ALLOWLIST_HOSTS` sont à compléter dans les secrets de chaque environnement.

## 6. R2 KYC

- bucket privé, sans URL publique;
- chiffrement au repos selon les garanties Cloudflare; `TODO_VERIFY`;
- accès Worker uniquement;
- URL signée ou réponse stream avec TTL <= 120 secondes;
- `Cache-Control: private, no-store`;
- validation MIME/magic bytes avant persistance;
- scan antivirus avant l’état `uploaded`;
- purge quotidienne alignée sur `RETENTION_KYC_DAYS`;
- trace d’audit sans contenu documentaire.

## 7. Données et migrations

- les migrations doivent être testées sur une base vide;
- les migrations destructrices sont interdites sans plan de rollback;
- D1/Hyperdrive/PostgreSQL doit supporter les contraintes de transition et d’idempotence;
- les sauvegardes, Point-in-Time Recovery ou Time Travel doivent être activés et testés;
- les données de démonstration doivent être absentes de la production.

## 8. CI/CD

Jobs minimum :
1. checkout avec historique limité nécessaire;
2. secret scan;
3. npm/Bun frozen install selon lockfile retenu;
4. typecheck;
5. lint/format;
6. tests;
7. build;
8. migration/rollout staging;
9. deploy Pages;
10. deploy Worker;
11. smoke tests.

La production exige un GitHub Environment avec approbateur et branch protection `main`.

## 9. DNS, TLS et accès

- domaines réels : `TODO_VERIFY`;
- Pages custom domain;
- Worker route `/api/*`;
- SPA fallback Pages sauf `/api/*`;
- SSL/TLS Full (Strict);
- HTTPS forcé;
- TLS 1.2 minimum;
- WAF managed rules;
- règles rate limit auth/orders/KYC;
- robots/noindex pour `/admin*`.

## 10. Rollback

| Incident | Action immédiate | Suivi |
| --- | --- | --- |
| Frontend | rollback Pages vers la version précédente | revert PR |
| Worker/API | rollback Worker/deploy précédent | analyse logs |
| Migration D1/DB | arrêter les écritures si nécessaire; migration additive | restaurer selon exercice de récupération |
| Secret compromis | rotation immédiate, révocation sessions et comptes | incident CNDP/conformité si données concernées |
| KYC exposé | désactiver KYC, bucket/WAF, exporter logs | évaluation juridique/forensics |

## 11. Checklist avant production

- [ ] Runtime Cloudflare ou alternative Node validé;
- [ ] domaine/staging/production confirmés;
- [ ] secrets uniques par environnement;
- [ ] aucune variable serveur exposée à Vite;
- [ ] migrations testées;
- [ ] sauvegarde/restauration testée;
- [ ] KYC privé + scan + purge;
- [ ] CORS, CSP, HSTS, X-Content-Type-Options validés;
- [ ] rate limits auth/orders/KYC actifs;
- [ ] revue P0 sécurité passée;
- [ ] CNDP/mentions réglementaires approuvées;
- [ ] validation Arrêté 640.26 signée;
- [ ] paiement live désactivé jusqu’au contrat;
- [ ] smoke tests staging réussis;
- [ ] rollback automatisé ou exercice validé;
- [ ] approbation humaine `go-live` enregistrée.
