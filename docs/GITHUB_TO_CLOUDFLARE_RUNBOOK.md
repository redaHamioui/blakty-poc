# BLAKTY — GitHub → Cloudflare Delivery Runbook

> **Compatibility Warning (Read First):**
> The current POC backend (`server.ts` + `server/createApp.ts`) relies on **Node.js-specific APIs** (`express`, `node:fs`, `node:path`, `node:crypto` sync `scryptSync`, and local disk `.blakty-data/`).
> **It cannot be deployed as-is to Cloudflare Workers or Cloudflare Pages Functions.**
> Section 2 details the exact lightweight adapter/rewrite required before cutting over to Cloudflare.

---

## 1. GitHub Repository Readiness (Pre-Pipeline)

Before enabling CI/CD, complete these repository hygiene steps:

1. **Git initialization & `.gitignore`**
   - Current workspace is not a git repo; confirm `.gitignore` keeps: `node_modules/`, `dist/`, `build/`, `.env*` (keep `!.env.example`), `.blakty-data/`, `coverage/`, `*.log`, `.DS_Store`.
   - Confirm no temporary test artifacts or `.blakty-data/kyc-vault/` files are ever staged.
2. **Lockfile discipline (Critical — currently mismatched)**
   - Repo currently contains `bun.lock` **without** `package-lock.json`.
   - **Pick ONE package manager** and enforce frozen installs in CI:
     - Option A (Recommended for Cloudflare + npm ecosystem): delete `bun.lock`, run `npm install`, commit `package-lock.json`, use `npm ci` in CI.
     - Option B: standardize on Bun (`bun install --frozen-lockfile`) in CI and Cloudflare build settings.
3. **Remove unused AI Studio template artifacts**
   - Remove `@google/genai` from `package.json` (zero imports found).
   - Remove `GEMINI_API_KEY` and `APP_URL` placeholders from `.env.example` (or document if an AI OCR feature is explicitly scheduled later).
   - Update `metadata.json` name/description if still kept, and add `SESSION_SECRET` (empty placeholder) to `.env.example`.
4. **Add missing tooling**
   - Configure ESLint (`eslint.config.js`) + Prettier; update `package.json` scripts (`typecheck`, `lint`, `test`, `build`).
   - Add `"strict": true` in `tsconfig.json`.
5. **Branch protection rules (`main`)**
   - Require pull request before merging (minimum 1 approving review).
   - Require status checks to pass: `typecheck`, `lint`, `test`, `build`, `secret-scan`.
   - Require linear history or squash merge; block force pushes & branch deletion.
   - Require conversation resolution before merge.
6. **Secret scanning & Dependabot**
   - Enable GitHub Secret Scanning + Push Protection.
   - Add `gitleaks/gitleaks-action` in PR CI.
   - Enable Dependabot for npm/bun weekly security updates and GitHub Actions.

---

## 2. Target Cloudflare Architecture (Matching Actual Stack)

Because the storefront is a **React 19 + Vite 8 SPA** and the API is a **26-endpoint REST service**, the cleanest production Cloudflare architecture is:

```mermaid
flowchart LR
    User["Customer / Admin Browser"] --> CFEdge["Cloudflare DNS / WAF / Rate Limiting / TLS"]
    CFEdge -->|"/* (SPA assets)"| Pages["Cloudflare Pages\n(dist/ — lazy-split Vite build)"]
    CFEdge -->|"/api/*"| Worker["Cloudflare Workers (Hono API)\nreplacing Express + node:fs"]
    Worker --> D1[("Cloudflare D1 (SQLite)\nor Neon/Hyperdrive Postgres\n(orders, snapshots, pricing, accounts, audit)")]
    Worker --> R2[("Cloudflare R2 (Private Bucket)\nkyc-vault (encrypted, NO public URL)")]
    Worker --> KV[("Cloudflare KV\n(rate-limit counters, token revocation, cache)")]
    Cron["Cloudflare Cron Trigger\n(daily)"] -->|"Purge expired KYC > retentionDays"| R2
    Cron --> D1
    Worker -->|"UNVERIFIED / TODO"| AV["External Malware Scan API\n(required before KYC activation)"]
```

### Exact Rewrite Matrix: Current POC → Cloudflare Workers

| Current POC Component | Compatible with Workers? | Required Action |
| --- | --- | --- |
| React 19 + Vite 8 SPA (`dist/`) | **YES** | Deploy directly to **Cloudflare Pages** (set SPA fallback `_redirects`: `/* /index.html 200`, except `/api/*`). |
| `express` (`server.ts`, `server/createApp.ts`) | **NO** (relies on Node HTTP/fs) | Port 26 routes to **Hono** (`hono`) on **Cloudflare Workers** (or keep Express in a container on Cloud Run / Fly.io if staying Node-based). |
| `.blakty-data/store.json` (`fs.writeFileSync`) | **NO** | Replace with **Cloudflare D1 + Drizzle ORM** (or PostgreSQL via **Cloudflare Hyperdrive**) with versioned SQL migrations. |
| `.blakty-data/kyc-vault/` (`node:fs`) | **NO** | Replace with **Cloudflare R2 private bucket** (`publicAccess: false`), presigned/Worker-streamed short-lived URLs (≤ 120s), `no-store`. |
| `crypto.scryptSync` (`server/createApp.ts:283`) | **VERIFY / REWRITE** | Replace with Web Crypto `PBKDF2` (high iteration) or Workers-compatible async password hashing (`@noble/hashes` / `argon2` WASM) to avoid CPU limits. |
| `crypto.createHmac` token signing | **YES** | Port to Web Crypto `crypto.subtle.sign('HMAC', ...)` (native in Workers). |
| `src/lib/pricingEngine.ts` & `src/lib/orderWorkflow.ts` | **YES** | Pure TypeScript, zero Node deps — reuse verbatim inside the Worker! |
| `src/lib/eligibilityEngine.ts` | **YES** | Pure TypeScript — reuse verbatim. |
| `express.json({ limit: '15mb' })` | **NO** (Worker memory limit) | Use streaming multipart or R2 direct upload with Worker-issued presigned PUT URLs (≤ 10 MB). |
| `auditLogs.slice(0, 300)` | **UNACCEPTABLE** | Append-only `audit_logs` table in D1/Postgres with no cap. |
| Automated KYC retention purge | **MISSING** | Add Cloudflare Workers **Cron Trigger** (`0 3 * * *`) deleting R2 objects older than `legal.kycRetentionDays` and logging purge events. |

> **Alternative Path (Zero API Rewrite):** If the team prefers keeping Node/Express during early beta, deploy `dist/` + **compiled** `server.js` (built via `esbuild` — fix `"start"`!) on **Google Cloud Run** or **Fly.io** paired with **managed Postgres** + **private R2/GCS bucket**, fronted by **Cloudflare DNS + WAF + Rate Limiting**. Evaluate Cloudflare **CNDP Form F118** implications for data residency outside Morocco before handling live KYC documents.

---

## 3. Environment & Secrets Matrix

Configure **separate** Cloudflare environments (`preview` / `staging` / `production`). **Never share secrets between staging and production.**

| Binding / Secret | Type | Staging | Production |
| --- | --- | --- | --- |
| `SESSION_SECRET` | Worker Secret (32+ random bytes) | Unique random value | Unique random value (rotated quarterly) |
| `ADMIN_PASSCODE` | Worker Secret (or remove after per-user auth) | Staging-only value | Strong secret or disabled once DB accounts + MFA live |
| `DB` | D1 / Hyperdrive binding | `blakty-staging-db` | `blakty-prod-db` |
| `KYC_BUCKET` | R2 binding (**private**) | `blakty-kyc-staging` | `blakty-kyc-prod` |
| `RATE_LIMIT_KV` | KV binding | `blakty-kv-staging` | `blakty-kv-prod` |
| `PAYMENT_WEBHOOK_SECRET` | Worker Secret (`UNVERIFIED / TODO`) | Sandbox secret | Live merchant secret |
| `MALWARE_SCAN_API_KEY` | Worker Secret (`UNVERIFIED / TODO`) | Sandbox key | Production key |

Set via Wrangler (never commit to `wrangler.toml`):
```bash
wrangler secret put SESSION_SECRET --env production
wrangler secret put ADMIN_PASSCODE --env production
```

---

## 4. CI/CD Workflow (`.github/workflows/ci-deploy.yml`)

Proposed GitHub Actions pipeline (adapt package manager once lockfile is standardized):

```yaml
name: BLAKTY CI & Cloudflare Deploy

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

permissions:
  contents: read
  deployments: write

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: gitleaks/gitleaks-action@v2
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm' # switch to oven-sh/setup-bun if keeping bun.lock
      - run: npm ci
      - run: npm run lint          # tsc --noEmit (+ eslint once added)
      - run: npx tsx --test tests/businessRules.test.ts tests/mapAndAcceptance.test.ts tests/paymentsAndDocs.test.ts tests/eligibilityEngine.test.ts tests/orderOpsAndPricingServer.test.ts
      - run: npm run build

  deploy-preview:
    needs: verify
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=blakty-web --branch=${{ github.head_ref }}

  deploy-production:
    needs: verify
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    environment: production
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: d1 migrations apply blakty-prod-db --remote
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: deploy --env production
      - uses: cloudflare/wrangler-action@v3
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy dist --project-name=blakty-web --branch=main
```

*Note: `deploy-production` requires GitHub Environment protection (`production`) with manual reviewer sign-off during early launch.*

---

## 5. Cache & Security Headers (`public/_headers` for Cloudflare Pages)

```text
/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload

/index.html
  Cache-Control: no-cache, must-revalidate

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/admin*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
```

For `/api/kyc/signed/*` on the Worker, enforce strictly:
```text
Cache-Control: private, no-store, max-age=0
Content-Disposition: attachment; filename="..."
X-Content-Type-Options: nosniff
```

---

## 6. DNS, TLS Cutover & Smoke Checks

1. Add `blakty.com` (and `www.blakty.com` redirect) to Cloudflare DNS (Proxied / orange cloud).
2. Set SSL/TLS mode to **Full (Strict)**; enable **Always Use HTTPS** and minimum TLS **1.2**.
3. Route `blakty.com/api/*` → Production Worker; `blakty.com/*` → Production Pages project.
4. Configure Cloudflare WAF managed rules + rate limiting rules:
   - `/api/auth/login` & `/api/auth/setup`: max 5 req/min per IP.
   - `/api/orders`: max 10 req/min per IP.
   - `/api/kyc/signed/*`: max 20 req/min per IP.
5. Lower TTL prior to cutover; execute DNS switch; immediately verify:
   - `GET https://blakty.com/api/health` → `200` (with DB connectivity check).
   - Storefront renders hero + map; no console errors.
   - Unauthenticated `GET https://blakty.com/api/admin/pricing` → `401`.
   - Direct unsigned R2 bucket URL → `403` / unreachable.
   - Synthetic test order submitted from `/` appears in `/admin/settings` with identical locked snapshot hash.
   - Purge synthetic test order afterward (or run in staging smoke lane).

---

## 7. Rollback Procedure

| Failure Type | Immediate Action (RTO Target < 5 min) | Follow-Up |
| --- | --- | --- |
| Frontend regression | Cloudflare Pages → **Deployments** → **Rollback to previous deployment** | Open revert PR on `main` |
| Worker / API bug | `wrangler rollback --env production` (or promote previous version in Dashboard) | Inspect Worker tail logs (PII-scrubbed) |
| Bad DB migration | Keep migrations **expand-and-contract** (additive first). Restore D1 Time Travel / Postgres PITR snapshot only as last resort | Pause `POST /api/orders` via maintenance flag during restore |
| Compromised secret / KYC leak | Rotate `SESSION_SECRET`, revoke admin accounts, disable `/api/kyc/signed/*` route via WAF rule immediately | Forensic audit log export + CNDP incident assessment |

> **Target RPO/RTO:** `UNVERIFIED / TODO` — formal DR drill required before MVP gate `R-2` passes.
