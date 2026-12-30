# Phase 3 Manual Verification Checklist

1. [ ] Verify `server/` directory layout:
   ```bash
   ls server/
   ```
   Expected: includes `routes/`, `services/`, `middleware/`, `persistence/`, `partnerNetwork/`, `carteGrise/`, `errors.ts`, `createApp.ts`.
2. [ ] Confirm `server/createApp.ts` is under 200 LOC:
   ```bash
   wc -l server/createApp.ts
   ```
   Expected: `82 server/createApp.ts`.
3. [ ] Confirm no unabstracted `fs.*Sync` calls remain outside `server/persistence/` and startup dir setup:
   ```bash
   grep -rn "fs\..*Sync" server/ | grep -v persistence/ | grep -v test
   ```
   Expected: empty output.
4. [ ] Confirm no `console.log` remains in `server/`:
   ```bash
   grep -rn "console\.log" server/
   ```
   Expected: empty output.
5. [ ] Run `npm test` — confirm **87** tests pass, **0** failures.
6. [ ] Run `npm run build` — confirm exit code `0`.
7. [ ] Start `bun run dev` and open `http://localhost:3000/` in a browser:
   - Complete a checkout flow and inspect DevTools Network tab (`POST /api/orders` fires and returns `201`).
   - Check `localStorage` (`blakty_orders_v3` is populated).
   - Search the order in `#suivi-portal` and inspect Network tab (`GET /api/orders/<id>` fires with `localStorage` fallback if `404`).
8. [ ] Verify admin order listing (authenticated) or direct order endpoint behavior against local server.
9. [ ] Configure the same plate in two browser sessions / after hard refresh: verify storefront pricing matches `priceSnapshot` returned by `POST /api/orders`.
10. [ ] Send a malformed payload to `POST /api/orders`:
    ```bash
    curl -s -X POST http://localhost:3000/api/orders -H 'Content-Type: application/json' -d '{}'
    ```
    Expected: clean JSON error response (`400`), no stack trace.
11. [ ] Run `npm run lint` — confirm `check-architecture-boundaries.mjs`, `check-openapi.mjs`, `tsc --noEmit`, and `eslint .` all pass.
12. [ ] Cross-check `docs/architecture/API_FRONTEND_BOUNDARIES.md` — confirm it lists `routes/`, `services/`, `middleware/`, `persistence/`, `partnerNetwork/`, `carteGrise/`, `errors.ts`.
