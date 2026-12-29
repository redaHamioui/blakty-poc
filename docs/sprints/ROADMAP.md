# BLAKTY — Feuille de Route Sprints (`ROADMAP` — Phases 0 → 6)

- **Source de référence :** [`docs/quality/AUDIT_BASELINE.md`](../quality/AUDIT_BASELINE.md) (`AUD-01` .. `AUD-30`)
- **Date d’établissement :** `2026-12-29`
- **Principe directeur :** Sécuriser et rendre le socle exécutable avant d’ouvrir le trafic commercial, puis industrialiser la donnée, la conformité, la performance et le pilotage produit.

---

## Vue d’ensemble des phases

| Phase | Intitulé | Horizon indicatif | IDs couverts | Statut |
| --- | --- | --- | --- | --- |
| **Phase 0** | Baseline, Gouvernance & Build reproductible | Semaine 1 | `[P0.01]`, `AUD-02`, `AUD-26` | `IN_PROGRESS` |
| **Phase 1** | Durcissement Sécurité Critique (P0 & Auth/XSS) | Semaines 1–2 | `AUD-03`→`AUD-09`, `AUD-11`→`AUD-14`, `AUD-16`, `AUD-17`, `AUD-20` | `PLANNED` |
| **Phase 2** | Fondations Data, Persistance & KYC (Loi 09-08) | Semaines 3–5 | `AUD-01`, `AUD-10`, `AUD-18`, `AUD-19`, `AUD-22` | `PLANNED` |
| **Phase 3** | Observabilité, Fiabilité & Nettoyage Technique | Semaines 5–6 | `AUD-15`, `AUD-21`, `AUD-27`, `AUD-30` | `PLANNED` |
| **Phase 4** | Conformité Réglementaire, Légal & Intégrations | Semaines 6–9 | `AUD-24`, `AUD-28` (+ complétion CNDP/ICE/IF/RC/RIB) | `PLANNED` |
| **Phase 5** | UX/UI, Performance Mobile, Accessibilité & RTL | Semaines 9–11 | `AUD-23`, `AUD-25`, `AUD-29`, `OPEN-002`, `OPEN-003`, `OPEN-004` | `PLANNED` |
| **Phase 6** | Croissance, Télémétrie KPIs & Scale Multi-Villes | Semaines 11+ | Pilotage produit, pentest externe, charge & déploiement national | `PLANNED` |

---

## Phase 0 — Baseline, Gouvernance & Build reproductible
- **Objectif :** Figer la référence documentaire, versionner le dépôt et garantir un build/démarrage serveur fiable.
- **Livrables :**
  - `[P0.01]` Vault documentaire (`docs/quality/AUDIT_BASELINE.md`, `docs/sprints/ROADMAP.md`, `docs/quality/BUG_REGISTER.md`, `docs/README.md`).
  - Initialisation du dépôt Git (`.git`) et alignement du lockfile unique + versions épinglées (`AUD-26`).
  - Pipeline CI minimal : `tsc --noEmit`, `vite build`, `npx tsx --test tests/*.test.ts`, audit des dépendances.
  - Correction du script de build/start serveur (`build` → `dist-server/`, `start` → JS compilé) et `Dockerfile` multi-stage (`AUD-02`).
- **Critères d’acceptation :**
  - `30/30` IDs `AUD-01..AUD-30` tracés dans le vault.
  - `npm run build && NODE_ENV=production npm start` démarre proprement dans un conteneur vierge.
  - CI verte à chaque push/PR.

## Phase 1 — Durcissement Sécurité Critique (P0 & Auth/XSS)
- **Objectif :** Fermer toutes les vulnérabilités exploitables d’authentification, d’injection et de défense périmétrique.
- **Livrables :**
  - `SESSION_SECRET` obligatoire en production (fail-fast) et documenté dans `.env.example` (`AUD-03`).
  - Remplacement des jetons HMAC maison par JWT standard (`jose`) avec `exp`/`iss`/`aud` stricts et mécanisme de révocation (`AUD-04`).
  - Fermeture du bootstrap `/api/auth/setup` en production (`AUD-05`).
  - Suppression des fallbacks e-mail/rôle au login, hachage fort (`scrypt`/`argon2`) et lockout anti-brute-force (`AUD-06`).
  - Échappement HTML complet dans `TrackingPortalSection.tsx` / refonte facture (`AUD-07`) et suppression du code OTP `'6402'` + fallback `orders` (`AUD-11`).
  - `helmet`, CORS allowlist, `express-rate-limit` par route, limite JSON `100 Ko` globale (`15 Mo` réservé aux uploads) (`AUD-08`).
  - Garde stricte `ENABLE_PILOT_DEMO_AUTH=true` sur `allowPilotDemoAuth` (`AUD-09`).
  - Vérification de révocation admin dans `requireDossierTokenOrAdmin` (`AUD-12`), verrouillage post-`VERIFIED` et `orderId` serveur (`AUD-13`), `kycRequired` forcé serveur (`AUD-14`).
  - Durcissement SSRF avec résolution DNS (`AUD-16`), hachage `scrypt` + limite d’essais pour `handoffPin` (`AUD-17`), IDs CSPRNG anti-collision (`AUD-20`).
- **Critères d’acceptation :**
  - Zéro accès cross-tenant, post-révocation ou avec jeton sans `exp`.
  - Test XSS négatif sur la facture téléchargée avec charge `<script>`.
  - Brute-force login bloqué en HTTP `429`.

## Phase 2 — Fondations Data, Persistance & KYC (Loi 09-08)
- **Objectif :** Éliminer toute persistance volatile / split-brain et sécuriser le cycle de vie des pièces Carte Grise.
- **Livrables :**
  - PostgreSQL managé (migrations versionnées depuis `server/migrations/001_partner_network.sql`) avec transactions ACID sur acceptation d’offres et écritures grand livre (`AUD-01`).
  - Suppression du split-brain `localStorage` vitrine : la boutique et le portail de suivi lisent/écrivent via l’API serveur (`AUD-19`).
  - Coffre-fort KYC sur stockage objet privé chiffré (GCS/S3 + KMS), scan antivirus asynchrone, URLs signées cloud à TTL court, cron de purge automatique aligné sur une durée unique (30 j ou 90 j) (`AUD-10`).
  - Séparation stricte clé Google Maps serveur (IP) / navigateur (HTTP Referrer) (`AUD-18`) + cache LRU borné + plafond journalier (`AUD-22`).
- **Critères d’acceptation :**
  - Aucune perte de commande, dossier Carte Grise ou écriture ledger après redémarrage forcé.
  - Test de concurrence (10 acceptations simultanées) : 1 seul atelier assigné, 1 seule écriture ledger.
  - Zéro pièce KYC en clair sur disque local ; purge automatique vérifiée en test d’intégration.

## Phase 3 — Observabilité, Fiabilité & Nettoyage Technique
- **Objectif :** Rendre la plateforme maintenable, testable et observable en conditions réelles.
- **Livrables :**
  - Séparation de la lecture publique de suivi (`GET /track` avec jeton long non énumérable) et déplacement de `sweepExpiredOffers()` vers un job serveur (`AUD-15`).
  - Logs structurés (`pino` + request ID + masquage PII), Sentry / OpenTelemetry, handler d’erreur Express global, endpoints `/livez` & `/readyz`, runbooks (`429` Places, incident KYC, rotation secrets) (`AUD-21`).
  - Suppression du code mort `src/components/AdminDashboard.tsx` (2 171 l.), retrait de `@google/genai` (ou décision OCR isolée), nettoyage `metadata.json` et de l’en-tête Studio `X-Goog-Maps-Solution-ID` (`AUD-27`).
  - Restriction/masquage des e-mails internes sur `GET /api/admin/accounts` pour le rôle `readonly` (`AUD-30`).
- **Critères d’acceptation :**
  - Traces d’erreur et latences visibles sur dashboard de monitoring avec alertes actives.
  - `GET /track` sans mutation latérale ni énumération séquentielle possible.
  - Zéro dépendance ou composant mort dans le bundle/repo.

## Phase 4 — Conformité Réglementaire, Légal & Intégrations
- **Objectif :** Lever tous les blocages juridiques, réglementaires et opérationnels avant l’ouverture commerciale.
- **Livrables :**
  - Validation juridique des 8 lettres arabes secondaires, 14 préfectures, `W18` et `Collection` contre le PDF officiel du BO n° 7531 (`AUD-24` / `OPEN-005`).
  - Complétion et validation des mentions légales/fiscales (`ICE`, `IF`, `RC`, `RIB`, adresse atelier complète), CGV et dépôt effectif des dossiers **CNDP (F211 / F112 / F118)** (`AUD-10`).
  - Intégrations réelles : passerelle de paiement en ligne (CMI / carte), WhatsApp Business API, SMS/e-mail transactionnels, APIs transporteurs (AMANA / Cathedis) (`AUD-28`).
- **Critères d’acceptation :**
  - 100 % des référentiels réglementaires vérifiés ou explicitement bloqués/étiquetés.
  - Récépissés CNDP et mentions légales validés par le conseil juridique.
  - Paiement test bout-en-bout + notification réelle validés en pré-production.

## Phase 5 — UX/UI, Performance Mobile, Accessibilité & RTL
- **Objectif :** Offrir une expérience fluide sur mobile 3G/4G marocaine, accessible et cohérente en FR et AR (RTL).
- **Livrables :**
  - Conversion des 11 Mo d’images JPEG en WebP/AVIF + `srcset`, réduction à 3 polices auto-hébergées, code splitting `React.lazy()` pour `/admin`, `/graveur`, `/partenaires`, `/trouver-un-graveur` (`AUD-23`).
  - Alignement des textes légaux/UI sur l’architecture serveur réelle, ajout d’`AbortController` + gestion HTTP `401` globale dans `adminApiClient.ts` / `partnerApiClient.ts` (`AUD-25`).
  - Affichage complet de `priceSnapshot` sur `TrackingPortalSection.tsx` (`OPEN-003`).
  - Centralisation des tokens Tailwind `@theme`, revue RTL écran par écran, décision carte GeoJSON (`OPEN-004`), retrait des bandes bleues mineures sur la photo hero si souhaité (`AUD-29`).
  - Exécution automatisée Playwright (`320px–1440px`, FR & AR) + audit axe-core (`OPEN-002`).
- **Critères d’acceptation :**
  - LCP mobile `< 2,5 s` sur 4G simulée ; bundle JS initial réduit d’au moins `40 %`.
  - Lighthouse Accessibility `≥ 95` en FR et AR (RTL) sur les écrans clés.
  - Captures visuelles de régression validées sans blocage `NO_PLAYWRIGHT`.

## Phase 6 — Croissance, Télémétrie KPIs & Scale Multi-Villes
- **Objectif :** Piloter l’activité par la donnée, valider la résilience en charge et préparer l’expansion nationale.
- **Livrables :**
  - Télémétrie produit RGPD-friendly : entonnoir de conversion, taux de rejet KYC, SLA d’acceptation atelier, taux d’expiration cascade, panier moyen (`AUD-28`).
  - Tests de charge (API + PostgreSQL + stockage objet) et exercice de reprise sur sinistre (restore backup).
  - Audit de sécurité externe (pentest) et durcissement IAM / VPC-SC avant extension au-delà du pilote Oujda/Oriental.
- **Critères d’acceptation :**
  - Dashboards business & opérationnels actifs et consultés chaque semaine.
  - Zéro vulnérabilité Critique/Élevée ouverte après pentest.
  - Architecture validée pour déploiement multi-régions (12 régions du Maroc).
