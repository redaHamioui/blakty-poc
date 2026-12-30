# Contributing to BLAKTY POC

## Prerequisites

- **Node.js**: `>= 20` (pinned to `22` in `.nvmrc`)
- **Bun**: `>= 1.1` (used with `bun.lock` for deterministic installs and CI)

## Local Setup

```bash
bun install --frozen-lockfile
cp -n .env.example .env || true
bun run dev
```

Open `http://localhost:3000/` for the storefront and `http://localhost:3000/api-docs` for local Swagger UI. Never commit `.env` or real customer PII/KYC.

## Quality, Test & Build Commands

- **Lint & Guardrails** (architecture boundaries, OpenAPI parity, TypeScript `strict`, ESLint, suppressions, doc links):
  ```bash
  npm run lint
  ```
- **Markdown & Docs Check**:
  ```bash
  bunx markdownlint-cli2 "**/*.md" "#node_modules" "#dist" "#dist-server" "#docs/archive"
  node scripts/check-docs.mjs
  ```
- **Unit & Integration Tests**:
  ```bash
  npm test
  ```
- **Coverage Threshold Check**:
  ```bash
  npm run test:coverage
  ```
- **Production Build**:
  ```bash
  npm run build
  ```

## Commit Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`, `docs:`, `ci:`, `chore:`, `test:`.

## PR Checklist

1. `npm run lint` passes with zero errors.
2. `npm test` and `npm run test:coverage` pass.
3. `npm run build` succeeds and keeps the main JS chunk under 500 kB.
4. No new `@ts-ignore`, `@ts-expect-error`, bare `any`, or unlinked `TODO`/`FIXME` comments.
5. No real PII/KYC data or unauthorized NARSA claims.

## Architecture Map

The codebase separates UI (`src/`), Express API (`server/`), and shared pure domain contracts (`packages/contracts/`). See [`docs/architecture/API_FRONTEND_BOUNDARIES.md`](docs/architecture/API_FRONTEND_BOUNDARIES.md), [`docs/POC_AUDIT_AND_ARCHITECTURE.md`](docs/POC_AUDIT_AND_ARCHITECTURE.md), and [`docs/README.md`](docs/README.md) for the full documentation index.
