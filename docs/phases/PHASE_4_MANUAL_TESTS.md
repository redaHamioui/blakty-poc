# Phase 4 Manual Verification Checklist

1. [ ] Run `bun run dev` and open `http://localhost:3000/` in a browser. Temporarily throw `new Error('test')` inside a component render, reload, and confirm the `ErrorBoundary` fallback UI renders instead of a blank screen. Revert the temporary edit.
2. [ ] Open DevTools Network tab and reload `/`. Confirm multiple JS chunks load lazily; inspect `dist/assets/` after `npm run build` to verify every JS chunk is `< 500 kB`.
3. [ ] Verify `GET /health`:
   ```bash
   curl -s http://localhost:3000/health
   ```
   Expected: `{ "status": "ok", "uptime": ..., "version": ..., "commit": ..., "timestamp": ... }`.
4. [ ] Verify `GET /health/ready` returns `200` (`{ "status": "ready", ... }`) and `GET /health/metrics` returns Prometheus text counters.
5. [ ] In browser DevTools console, trigger an uncaught error (`setTimeout(() => { throw new Error('manual test'); })`) and confirm `POST /api/errors` fires and returns `204`.
6. [ ] Visit `/admin/settings`, `/graveur`, `/partenaires`, and `/trouver-un-graveur` — confirm all routes render cleanly without blank screens or console errors.
7. [ ] Complete a full storefront checkout flow and verify dual-write (`POST /api/orders` + `localStorage`) still works end-to-end.
8. [ ] Follow `CONTRIBUTING.md` in a fresh clone:
   ```bash
   git clone . /tmp/blakty-fresh && cd /tmp/blakty-fresh && bun install --frozen-lockfile && cp .env.example .env && npm run lint && npm test && npm run build
   ```
   Clean up `/tmp/blakty-fresh` afterwards.
9. [ ] Temporarily add `// @ts-ignore` without a linked issue in a `src/` file and run `npm run lint` — confirm `check-suppressions.mjs` fails with a clear message. Revert.
10. [ ] Temporarily create `docs/TEMP_ORPHAN.md` and run `node scripts/check-docs.mjs` — confirm it fails. Delete `docs/TEMP_ORPHAN.md`.
11. [ ] Run `npm test` — confirm **92** passing tests, **0** failures.
12. [ ] Run `npm run test:coverage` — record lines (`89.09%`), branches (`72.01%`), and functions (`86.31%`).
13. [ ] Run `git tag --list 'pre-*'` — confirm `pre-refactor`, `pre-phase-1`, `pre-phase-2`, `pre-phase-3`, and `pre-phase-4` are all present.
