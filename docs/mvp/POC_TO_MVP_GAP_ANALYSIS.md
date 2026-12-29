# POC vers MVP - Analyse des écarts

**Date :** 2026-12-29
**Périmètre :** dépôt `blakty-poc` à l’état du POC poussé sur GitHub
**Verdict :** `NOT_READY_FOR_PRODUCTION`

## 1. Synthèse

Le POC est un prototype React 19/Vite 8 avec une API Express 4, mais il reste composé de deux systèmes déconnectés :

1. la vitrine, le configurateur, le panier et le suivi utilisent `localStorage`;
2. l’administration utilise une API Express persistée dans `.blakty-data/store.json` et des fichiers locaux dans `.blakty-data/kyc-vault/`.

Ces écarts rendent la donnée non partageable, non durable, impossible à sécuriser comme une base production et incompatible avec Cloudflare Workers. Les livrables de cette analyse sont donc des mesures de passage à un MVP déployable, pas une validation juridique ou réglementaire.

**Documents sources vérifiés**
- `README.md`
- `docs/POC_AUDIT_AND_ARCHITECTURE.md`
- `docs/POC_TO_MVP_GATES.md`
- `docs/GITHUB_TO_CLOUDFLARE_RUNBOOK.md`
- `docs/MVP_REFINEMENT_BACKLOG.md`
- `docs/quality/AUDIT_BASELINE.md`
- `docs/quality/SECURITY_AND_PRODUCTION_BLOCKERS.md`
- `docs/privacy/KYC_RETENTION.md`
- `docs/quality/REGULATORY_SOURCE_REGISTER.md`
- `docs/quality/PLATE_REFERENCE_VALIDATION.md`
- `docs/quality/REGION_PREFECTURE_CODE_MAPPING.md`
- `docs/quality/MOROCCAN_PAYMENT_PROVIDERS_AUDIT.md`
- `package.json`, `.env.example`, `server/**`, `src/**`

**Absents du dépôt**
- `CHANGELOG.md` : `MISSING_IN_REPO`
- `docs/adr/ADR-001-cloudflare-target.md` : `MISSING_IN_REPO`
- `docs/release/*` : `MISSING_IN_REPO`
- `docs/legal/*` : `MISSING_IN_REPO`
- `.github/workflows/*` : absent dans la baseline POC; un workflow CI initial a été ajouté sur `dev` et doit encore être exécuté par GitHub Actions.
- `wrangler.toml` : `MISSING_IN_REPO`

## 2. Écarts techniques

| Domaine | État POC vérifié | Écart MVP | Priorité |
| --- | --- | --- | --- |
| Runtime | Express 4 monté avec Vite en développement | Architecture Cloudflare à décider puis API portée vers Worker/Hono ou backend Node séparé | P0 |
| Démarrage | `npm run start` pointe maintenant vers `dist-server/server.js` selon les audits récents | Vérifier un build/démarrage vierge complet avant toute mise en prod | P0 |
| Front/back | Vitrine en `localStorage`; admin sur API | Une API serveur doit être autoritaire pour tarifs, commandes, suivi et état | P0 |
| Tarification | Deux moteurs : `src/data/pricingConfig.ts` et `src/lib/pricingEngine.ts` | Un seul moteur serveur et snapshots immuables | P0 |
| Schémas/workflows | 8 états documentaires et 11 états commandes coexistent | États, rôles et transitions uniques sur toutes les interfaces | P0 |
| API | 26 routes documentées dans l’audit POC | Endpoints hors périmètre MVP à différer ou à retirer sans casser les routes conservées | P1 |
| Build | Vite + esbuild serveur | Typecheck strict, lockfile unique, ESLint/Prettier, CI reproductible | P0 |
| Assets | 11-12 Mo d’images JPEG/volumes bruts selon les audits | WebP/AVIF, lazy loading, `srcset`, code splitting | P1 |
| Performance | Bundle initial important, aucune route lazy visible dans l’audit | Budget JS/LCP mobile mesurable | P1 |
| Observabilité | Pino, request ID et `/livez`/`/readyz` sont mentionnés comme résolus dans la baseline | Vérifier le monitoring externe, les alertes et la rotation des logs en production | P1 |

## 3. Sécurité et durcissement

### Éléments présents
- `SESSION_SECRET` fail-fast en production;
- bootstrap piloté par `ENABLE_BOOTSTRAP`;
- `ENABLE_PILOT_DEMO_AUTH` bloqué en production;
- CORS, Helmet, rate limiting, limites JSON scopées mentionnés comme résolus dans la baseline;
- HMAC/JWT, RBAC, validation MIME/magic bytes et protections SSRF existantes.

### Écarts bloquants à vérifier
- Conserver `server/**` jusqu’à obtention d’une issue documentée `TODO_REVIEW`; aucune réécriture Cloudflare ne doit être fusionnée à l’aveugle.
- Preuve de révocation de session, MFA pour les rôles sensibles et réinitialisation de mot de passe via un flux réel : `TODO_VERIFY`.
- Authentification par compte, pas uniquement passcode partagé : `TODO_VERIFY`.
- Scan antivirus des pièces KYC : `MISSING_IN_REPO`.
- Politique CORS effective par environnement : `TODO_VERIFY`.
- Secret scanning/Push Protection GitHub : `TODO_VERIFY`.
- Rotation, stockage et revue des droits de `SESSION_SECRET`, `ADMIN_PASSCODE`, clés Google Maps et futurs secrets paiement : `TODO_VERIFY`.
- Vérifier l’exposition des comptes/e-mails aux rôles `readonly` (`AUD-30`) et supprimer les données sensibles des logs.

## 4. Conformité, juridique et réglementaire

- L’indépendance vis-à-vis de NARSA est clairement documentée dans le README.
- Arrêté n° 640.26 / BO n° 7531, plaques W18/Collection, remorques, moped et les codes préfectoraux `*` restent soumis à validation officielle.
- Les identifiants société, l’adresse, l’ICE/IF/RC/RIB sont des placeholders ou des données à renseigner : `TODO_LEGAL`.
- Les dossiers CNDP F211/F112/F118 sont indiqués comme en attente : `TODO_LEGAL`.
- La durée de conservation KYC est une variable obligatoire en production avec la plage `7..365`, mais la valeur effective doit être décidée légalement : `TODO_LEGAL`.
- Aucun texte final CGV/CGU/mentions légales ou validation notariale ne doit être réputé existant sans preuve dans `docs/legal/*`.

**Blocker réel :** aucune activation de collecte réelle de KYC, paiement réel ou lancement public sans décision légale documentée et validation contre les textes primaires.

## 5. Data et persistance

### POC
- `.blakty-data/store.json` via écritures synchrones;
- `.blakty-data/kyc-vault/` sur disque local;
- journaux d’audit possiblement tronqués dans l’audit historique;
- ordres de démonstration potentiellement seedés.

### MVP requis
- base relationnelle managée avec migrations versionnées;
- stockage objet privé pour les KYC;
- journal d’audit append-only;
- clés d’idempotence;
- transactions pour les transitions critiques;
- sauvegardes, purge, point-in-time recovery ou équivalent selon la technologie retenue;
- suppression des seed/données démonstratives en production.

Choix de plateforme proposé dans le runbook : Cloudflare D1 ou Postgres via Hyperdrive. Le choix final dépend du modèle transactionnel, des contraintes d’extension, des besoins de sauvegarde et du périmètre Cloudflare : `TODO_VERIFY`.

## 6. Intégrations cartes et paiements

- Google Maps Places utilise une clé serveur `GOOGLE_MAPS_API_KEY`; une clé navigateur existe sous `VITE_GOOGLE_MAPS_API_KEY`.
- Les restrictions réelles des clés ne sont pas vérifiables dans le dépôt : `TODO_VERIFY`.
- Aucun paiement marchand live n’est prouvé.
- Les fournisseurs CMI/Payzone/Naps ne sont pas une sélection contractuelle prouvée : `TODO_VERIFY`.
- Aucun secret de webhook n’est fourni; les webhooks doivent être vérifiés cryptographiquement avec allowlist et anti-replay.
- Le suivi WhatsApp reste principalement un lien `wa.me` manuel ou une intégration à venir.
- L’OCR est un stub de nom de fichier, pas un OCR serveur.

## 7. UI et mobile

- React 19, Tailwind v4 et une palette no-blue sont présents.
- Le dépôt contient des audits de mobile, RTL, accessibilité et régression visuelle.
- Les captures 320-1440 px sont présentes dans `docs/quality/screenshots/`.
- Playwright/Chromium n’est pas prouvé comme disponible dans tous les environnements CI.
- Le lazy loading, la cible initiale LCP et les métriques Lighthouse en conditions réelles restent à mesurer.
- Une revue FR/AR RTL complète doit être automatisée avant MVP.

## 8. Tests et CI

### Présent
- Tests TypeScript via `tsx --test`;
- scripts Chromium/Playwright/acceptance reportés comme présents;
- audits, captures et rapports de régression.

### Manquant pour le MVP
- exécution et résultat distant du workflow CI ajouté sur `dev`;
- lint ESLint/Prettier prouvé;
- lockfile unique;
- E2E checkout -> API -> base -> admin;
- test de migration/reprise;
- smoke Cloudflare staging;
- test de purge/retention;
- secret scanning/Dependency review dans CI;
- test des limites CORS/rate limiting/CSP.

**État `dev` après cette analyse :** `.github/workflows/ci.yml` exécute typecheck, tests et build à chaque push/PR sur `main` et `dev`. Le premier résultat distant GitHub Actions reste `TODO_VERIFY`.

## 9. Blockers réels

1. Persistance JSON/disque incompatible avec Cloudflare et non fiable multi-instance.
2. Vitrine déconnectée de l’API et de l’administration.
3. Absence de base transactionnelle et migration prouvée.
4. KYC objet privé, antivirus, purge et preuve d’audit non livrés.
5. Auth/session/MFA/révocation et gestion des utilisateurs à compléter ou à vérifier.
6. Paiement live et contrats fournisseurs absents.
7. CNDP/Loi 09-08, CGV/mentions, identité société et validation réglementaire non finalisées.
8. CI/CD Cloudflare, staging, domaines, secrets et smoke tests absents.

## 10. Marqueurs utilisés

- `TODO_VERIFY` : donnée plausible ou déjà mentionnée, mais sans preuve exécutable dans ce dépôt.
- `TODO_LEGAL` : décision juridique/réglementaire humaine requise.
- `MISSING_IN_REPO` : fichier ou mécanisme explicitement absent.
