# BLAKTY — Baseline d’Audit (`AUDIT_BASELINE`)

- **Référence tâche :** `[P0.01 | baseline]`
- **Date d’établissement :** `2026-12-29`
- **Mode d’inspection :** Lecture seule (0 fichier `src/` ou `server/` modifié)
- **Verdict global :** **NON prêt pour production** — prototype avancé de qualité métier, bloqué par la persistance JSON/mémoire volatile, les failles d’authentification/XSS, l’absence de garde-fous périmétriques et la conformité CNDP / légale incomplète.
- **Dernière mise à jour :** `2026-12-29` (lot `P0.02` → `P0.15`, `npx tsx --test tests/*.test.ts` : `66/66 pass`)
- **Compteurs :** `30` constats — **10 P0** · **16 P1** · **4 P2** · **17 `CLOSED`** · **3 `PARTIAL`** · **10 `OPEN`**.

---

## 1. Pré-vol & Périmètre

- **Type d’application :** Vitrine e-commerce & marketplace full-stack (SPA React 19 / Vite 8 + API Express 4 TypeScript) pour plaques d’immatriculation marocaines (Arrêté n° 640.26 / BO n° 7531), accessoires auto et réseau d’ateliers graveurs partenaires.
- **Flux critiques audités :**
  1. Vitrine publique, configurateur et exploration des 12 régions (`/`).
  2. Dépôt & revue de Carte Grise KYC recto/verso (`/api/carte-grise/dossiers`).
  3. Commande directe (`/api/orders`) et commande réseau en cascade (`/api/network/orders`).
  4. Suivi public & portail client (`src/components/TrackingPortalSection.tsx`).
  5. Découverte d’ateliers via proxy Google Places API (New) (`/trouver-un-graveur`).
  6. Portail graveur partenaire (`/graveur`, `/partenaires`).
  7. Back-office administrateur (`/admin`).
- **État des tests & outillage :**
  - Suite unitaire/API (`tests/*.test.ts`) : `[NOT RUN]` lors de l’audit lecture seule. Commande : `npx tsx --test tests/*.test.ts`.
  - Suite E2E navigateur (`tests/*.mjs`) : `[COVERAGE GAP]` / `[NOT RUN]` — Chromium/Playwright absent du conteneur (`NO_PLAYWRIGHT`).
  - Démarrage production (`npm start`) : `[NOT RUN]` — à vérifier après correction du build serveur (`AUD-02`).
  - Dépôt Git / CI / Docker : `[DOES NOT EXIST]` (absence de `.git`, `.github/`, `Dockerfile`).
- **Hypothèses :**
  - `[ASSUMPTION]` Node.js `v22.24.0` présent ; cible de déploiement production non figée dans le repo.
  - `[ASSUMPTION]` Valeurs réelles des secrets non inspectées (seul `.env.example` consulté, aucune valeur secrète divulguée).

---

## 2. Registre des constats (`AUD-01` .. `AUD-30`)

| ID | Domaine | Sévérité | Statut | Phase cible | Constat | Preuve (`fichier:ligne`) | Risque | Recommandation | Effort |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **AUD-01** | Architecture | **P0** | `OPEN` | Phase 2 | Persistance JSON synchrone (`fs.writeFileSync`) + dossiers Carte Grise en mémoire pure | `server/createApp.ts:408–411`, `server/partnerNetworkRoutes.ts:296–299`, `server/carteGriseRoutes.ts:332–334` | Perte de données, race conditions, blocage event loop | Migrer vers PostgreSQL (Cloud SQL / RDS) + transactions ACID + files asynchrones | 5–8 j |
| **AUD-02** | Architecture | **P0** | `CLOSED` | Phase 0 | `npm start` lance `node server.ts` sans compilation TS du serveur | `package.json` (`build:server`, `start`), `Dockerfile`, `.dockerignore` | Résolu (`dist-server/server.js`) | `S0-09.md` | 0,5 j |
| **AUD-03** | Sécurité | **P0** | `CLOSED` | Phase 1 | `SESSION_SECRET` aléatoire si absent & non documenté dans `.env.example` | `server/createApp.ts`, `.env.example`, `README.md` | Fail-fast en prod | `S0-10.md`, `P0.10` | 0,5 j |
| **AUD-04** | Sécurité | **P0** | `CLOSED` | Phase 1 | `verifyToken` accepte un jeton sans `exp`, sans `iss`/`aud`/`typ` ni révocation | `server/security.ts` (`JwtTokenService` / `jose`), `/api/auth/logout` | Résolu (ADR `S0-11`) | `S0-11.md`, `P0.11` | 1 j |
| **AUD-05** | Sécurité | **P0** | `CLOSED` | Phase 1 | Bootstrap `/api/auth/setup` ouvert au 1er appelant anonyme | `server/createApp.ts` (`410` en prod sans `ENABLE_BOOTSTRAP=true && !ADMIN_PASSCODE`) | Résolu | `S0-11.md`, `P0.11` | 0,5 j |
| **AUD-06** | Sécurité | **P0** | `CLOSED` | Phase 1 | Fallback silencieux sur `credentials[0]` / `selectedRole` / `admin` au login | `server/createApp.ts` (email strict, `scrypt` salé) | Résolu | `S0-11.md`, `P0.11` | 0,5 j |
| **AUD-07** | Sécurité | **P0** | `CLOSED` | Phase 1 | Injection HTML / XSS dans la facture téléchargeable client | `src/lib/escapeHtml.ts`, `src/components/TrackingPortalSection.tsx` | Résolu | `S0-02.md`, `invoice.escape.test.ts` | 0,5 j |
| **AUD-08** | Sécurité | **P0** | `CLOSED` | Phase 1 | Aucun rate limiting, CORS, CSP/HSTS ; `express.json({ limit: '15mb' })` global | `server/createApp.ts` (`helmet`, `cors`, `rateLimit`, `100kb`/`15mb` scopé) | Résolu | `S0-12.md`, `P0.12` | 1 j |
| **AUD-09** | Sécurité | **P0** | `CLOSED` | Phase 1 | `allowPilotDemoAuth` actif dès que `NODE_ENV !== 'production'` | `server/createApp.ts` (`ENABLE_PILOT_DEMO_AUTH==='true' && !isProd`) | Résolu | `S0-11.md`, `P0.11` | 0,25 j |
| **AUD-10** | Business / Data | **P0** | `PARTIAL` | Phase 2 | Fichiers KYC en clair sur disque, pas de purge auto, placeholders légaux/CNDP (`30 j` vs `90 j`) | Source unique `RETENTION_KYC_DAYS` (`TODO_LEGAL`), `docs/privacy/KYC_RETENTION.md` | Stockage chiffré, AV, cron purge & dépôt CNDP restants | `S0-15.md`, `P0.15` | 3–5 j + démarches |
| **AUD-11** | Sécurité | **P1** | `PARTIAL` | Phase 1 | Login OTP simulé (`6402`) + fuite de toutes les commandes en repli | `src/components/TrackingPortalSection.tsx` (repli retiré, `'6402'` retiré, GET lecture seule) | Mode démo uniquement via `VITE_DEMO_OTP=true` | `S0-03.md`, `trackingPortal.guard.test.ts` | 1–2 j |
| **AUD-12** | Sécurité | **P1** | `CLOSED` | Phase 1 | `requireDossierTokenOrAdmin` ne vérifie pas si le compte admin est révoqué | `server/carteGriseRoutes.ts` (`isAdminTokenActive`) | Résolu | `S0-13.md` | 0,25 j |
| **AUD-13** | Sécurité | **P1** | `CLOSED` | Phase 1 | Mutation post-`VERIFIED` & injection arbitraire de `orderId` sur `/review` | `server/carteGriseRoutes.ts` (`409` post-`VERIFIED`, `orderId` ignoré + audit) | Résolu | `S0-05.md`, `P0.05` | 0,5 j |
| **AUD-14** | Sécurité | **P1** | `CLOSED` | Phase 1 | `POST /api/orders` accepte `kycRequired: false` envoyé par le client | `server/security.ts` (`computeServerKycRequired`), `server/createApp.ts` | Résolu | `S0-04.md`, `P0.04` | 0,25 j |
| **AUD-15** | Sécurité | **P1** | `OPEN` | Phase 3 | `advance-cascade` est un POST mutant public divulguant atelier & historique | `server/partnerNetworkRoutes.ts`, `GET /status` ajouté (`S0-03`), reste cron `sweepExpiredOffers` | Énumération `NET-YYYY-XXXX` + mutation publique | Séparer `GET /track` token long + cron serveur | 1 j |
| **AUD-16** | Sécurité | **P1** | `CLOSED` | Phase 1 | `isValidWebhookUrl` vulnérable au contournement SSRF (DNS / IPv6 / `0.0.0.0`) | `server/security.ts` (`dns.lookup`, blocage plages/obfuscations, allowlist) | Résolu (15 payloads) | `S0-06.md`, `P0.06` | 0,5 j |
| **AUD-17** | Sécurité | **P1** | `CLOSED` | Phase 1 | `handoffPin` (4 chiffres) stocké en clair sans limite de tentatives | `server/partnerNetworkRoutes.ts` (`scrypt` + `PinAttemptLimiter` 5 essais/15 min + `stripOrderSecrets`) | Résolu | `S0-13.md`, `P0.13` | 0,5 j |
| **AUD-18** | Sécurité | **P1** | `CLOSED` | Phase 2 | Repli serveur sur `VITE_GOOGLE_MAPS_API_KEY` | `server/workshopDiscoveryRoutes.ts` (`GOOGLE_MAPS_API_KEY` strict, `500` si absente) | Résolu | `S0-13.md`, `P0.13` | 0,25 j |
| **AUD-19** | Architecture | **P1** | `OPEN` | Phase 2 | Split-brain `localStorage` (vitrine) vs store JSON (backend) | `src/App.tsx:56–60, 105–236` | Désynchronisation commandes/tarifs/audit entre client et admin | Brancher vitrine & tracking exclusivement sur l’API backend | 2–4 j |
| **AUD-20** | Architecture | **P1** | `CLOSED` | Phase 1 | IDs commande générés avec `Math.random()` sans anti-collision | `server/security.ts` (`generateOrderId` via `crypto.randomInt`) | Résolu (10k uniques) | `S0-07.md`, `P0.07` | 0,25 j |
| **AUD-21** | Observabilité | **P1** | `CLOSED` | Phase 3 | Pas de logs structurés, request ID, handler d’erreur global, monitoring ni runbook | `server/security.ts` (`pino`), `server/createApp.ts` (`/livez`, `/readyz`, `X-Request-Id`, handler 500), `server.ts` (arrêt gracieux) | Résolu (monitoring externe Phase 3) | `S0-14.md`, `P0.14` | 2 j |
| **AUD-22** | Perf / Coûts | **P1** | `CLOSED` | Phase 2 | Cache Google Places `Map` non borné | `server/security.ts` (`LruTtlCache(500)`), `server/workshopDiscoveryRoutes.ts` | Résolu | `S0-14.md`, `P0.14` | 0,5 j |
| **AUD-23** | Perf / UX | **P1** | `OPEN` | Phase 5 | 11 Mo d’images JPEG brutes + 6 Google Fonts bloquantes + zéro `React.lazy` | `src/assets/images/`, `index.html:16–19`, `src/App.tsx:18–34` | LCP lent sur mobile 3G/4G, bundle initial lourd | Convertir en WebP/AVIF + `srcset`, réduire à 3 polices auto-hébergées, lazy-loader Admin/Partner/Discover | 1–2 j |
| **AUD-24** | Data / Métier | **P1** | `OPEN` | Phase 4 | 8 lettres arabes, 14 préfectures, `W18` et `Collection` encore `unverified` | `docs/quality/BUG_REGISTER.md:32` | Risque de fabrication de plaque non conforme | Vérification juridique contre le PDF officiel du BO n° 7531 avant ouverture | Externe |
| **AUD-25** | UI/UX | **P1** | `OPEN` | Phase 5 | Messages UX contradictoires (`localStorage` vs serveur) & absence de timeout `fetch` | `src/components/CheckoutFunnel.tsx:812`, `src/components/InfoLegalModal.tsx:127,155`, `src/lib/adminApiClient.ts:30`, `src/lib/partnerApiClient.ts:36` | Perte de confiance / requêtes bloquées indéfiniment | Aligner les copies légales sur l’architecture réelle, ajouter `AbortController` + gestion HTTP 401 globale | 1 j |
| **AUD-26** | DevOps / Qualité | **P1** | `OPEN` | Phase 0 | Pas de `.git`, CI/CD ; lockfile `bun.lock` seul & versions `^` (`Dockerfile` créé en `S0-09`) | Racine du projet, `package.json:14–36` | Impossibilité de rollback, builds non reproductibles | Initialiser Git, CI (`lint`/`test`/`build`/audit deps), figer versions | 1–2 j |
| **AUD-27** | Architecture | **P2** | `PARTIAL` | Phase 3 | Code mort `AdminDashboard.tsx` (2 171 l.) + `@google/genai` inutilisé + nom `metadata.json` | `@google/genai` retiré, `metadata.json` nettoyé, header Studio retiré, `/@vite/client` retiré | `AdminDashboard.tsx` en attente d'arbitrage (onglets legacy absents) | `S0-08.md` | 0,5 j |
| **AUD-28** | Business | **P2** | `OPEN` | Phase 4 | Pas de paiement en ligne, notifications WhatsApp/SMS/e-mail réelles, ni télémétrie KPIs | `server/createApp.ts:84, 106` (`[DOES NOT EXIST]`) | Parcours opérationnel manuel, absence de pilotage produit | Connecter passerelle paiement (CMI/etc.), WhatsApp Business API, analytics RGPD-friendly (Phase 6) | 5–10 j |
| **AUD-29** | Visuel / A11Y | **P2** | `OPEN` | Phase 5 | Couleurs hex en dur (peu de tokens sémantiques), RTL partiel, carte schématique, bandes bleues mineures sur photo hero | `src/` (`ZERO_BLUE_CLASSES` OK, `17` `dir=`/`rtl:`), `docs/quality/BUG_REGISTER.md:31` | Maintenance CSS lourde, polish RTL/carto perfectible | Centraliser tokens Tailwind `@theme`, auditer axe-core + captures `320–1440px` en FR & AR | 2–3 j |
| **AUD-30** | Data / Privacy | **P2** | `OPEN` | Phase 3 | `GET /api/admin/accounts` expose tous les e-mails/rôles au rôle `readonly` | `server/createApp.ts:1061–1063` | Sur-exposition mineure interne | Masquer partiellement les e-mails pour `readonly` ou réserver la liste complète à `admin` | 0,25 j |

---

## 3. Zones à risque résiduelles (hors périmètre code local)

- **Infrastructure Cloud / IAM / Réseau :** règles pare-feu, VPC-SC, egress, chiffrement KMS, sauvegardes/PITR PostgreSQL, `trust proxy` derrière reverse-proxy / Cloud Run.
- **Secrets actifs :** restrictions réelles (IP / HTTP Referrer / APIs) sur `GOOGLE_MAPS_API_KEY` et `VITE_GOOGLE_MAPS_API_KEY`, présence effective et rotation de `SESSION_SECRET` / `ADMIN_PASSCODE`.
- **Production réelle :** existence éventuelle de vraies pièces KYC, volumétrie concurrente, facturation Google Places mensuelle.
- **Recette navigateur live :** `[COVERAGE GAP]` — Chromium/Playwright absent (`NO_PLAYWRIGHT`).
- **Validation juridique Maroc :** exactitude des codes/lettres du BO n° 7531, conformité CNDP (F211 / F112 / F118 selon localisation d’hébergement), CGV et statut d’intermédiation graveurs.

---

## 4. Règle de mise à jour

- Ne jamais supprimer d’ID `AUD-01..AUD-30`.
- Statuts autorisés : `OPEN` → `IN_PROGRESS` → `IN_REVIEW` → `CLOSED` (ou `ACCEPTED_RISK` avec justification écrite et propriétaire).
- Tout passage à `CLOSED` exige une preuve vérifiable (commit/PR, fichier:ligne modifié, test de régression ou sortie de commande).
