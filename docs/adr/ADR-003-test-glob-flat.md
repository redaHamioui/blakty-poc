# ADR-003 — `tests/*.test.ts` stays flat; CDP helpers go to `tests/e2e/`

**Status:** Accepted (skeleton phase, post-Phase-4)

## Context

`npm test` and `npm run test:coverage` both use the glob `tests/*.test.ts`.
This is a non-recursive glob: any `.test.ts` file placed in a sub-folder is
silently excluded from the test run. The `tests/` directory also contained
five CDP/Chromium acceptance helpers that are run manually, not by CI.

## Decision

- All 23 `.test.ts` files stay at `tests/` root so the existing glob picks them up without changes to `package.json` or CI.
- The five manual CDP/Playwright acceptance helpers (`adminSettingsVisualCheck.ts`, `partnerNetworkVisualCheck.ts`, `browserAcceptance.mjs`, `flagshipMapAcceptance.mjs`, `simplifiedAcceptance.mjs`) move to `tests/e2e/`.

This makes it unambiguous to a reviewer which files run in CI and which require a Chromium binary and a running dev server.

## Consequences

- Adding a new automated test suite: create `tests/<name>.test.ts` — it is automatically included in `npm test`.
- Adding a new acceptance script: create `tests/e2e/<name>.(ts|mjs)` — it is explicitly excluded from the CI glob and must be run manually.
- Changing the test runner to support recursive globs (e.g., `tests/**/*.test.ts`) would require updating `package.json`, `test:coverage`, and this ADR.
