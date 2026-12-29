/**
 * Liveness, readiness, and health probe routes.
 */
import type { Express } from "express";
import type { StoreContext } from "../services/storeService.ts";

export function mountHealthRoutes(app: Express, ctx: StoreContext) {
  const { store } = ctx;
  app.get('/livez', (_req, res) => {
    res.status(200).json({ ok: true, status: 'live', service: 'blakty-api' });
  });

  app.get('/readyz', (_req, res) => {
    const storeReady = Boolean(store && store.pricing && Array.isArray(store.orders));
    if (!storeReady) {
      res.status(503).json({ ok: false, status: 'not_ready' });
      return;
    }
    res.status(200).json({ ok: true, status: 'ready', service: 'blakty-api' });
  });

  // Public health & public commercial pricing (no costRefDh exposed to storefront)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'blakty-api' });
  });

}
