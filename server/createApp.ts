/**
 * Express application composition root (thin composer).
 */
import express from 'express';
import { mountCarteGriseRoutes, type CarteGriseStore } from './carteGrise/router.ts';
import {
  configureSecurityMiddleware,
  createAuthMiddleware,
  errorHandlerMiddleware,
} from './middleware/securityMiddleware.ts';
import { mountPartnerNetworkRoutes, type NetworkStore } from './partnerNetwork/router.ts';
import { mountAdminRoutes } from './routes/admin.ts';
import { mountAuthRoutes } from './routes/auth.ts';
import { mountDocsRoutes } from './routes/docs.ts';
import { mountClientErrorsRoute } from './routes/errors.ts';
import { mountHealthRoutes } from './routes/health.ts';
import { mountOrdersRoutes } from './routes/orders.ts';
import { createStoreContext, type BlaktyServerOptions } from './services/storeService.ts';
import { mountWorkshopDiscoveryRoutes } from './workshopDiscovery/router.ts';

export type { BlaktyServerOptions, ServerStore } from './services/storeService.ts';

export function createBlaktyApp(options: BlaktyServerOptions = {}) {
  const ctx = createStoreContext(options);
  const { requireAuth, requireRoles } = createAuthMiddleware(ctx);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  let cgStoreRef: CarteGriseStore | null = null;
  let netStoreRef: NetworkStore | null = null;

  mountDocsRoutes(app, ctx.isProd);
  configureSecurityMiddleware(app, ctx.isProd);

  mountHealthRoutes(app, ctx);
  mountClientErrorsRoute(app);
  mountOrdersRoutes(app, ctx);
  mountAuthRoutes(app, ctx, requireAuth);
  mountAdminRoutes(app, ctx, requireAuth, requireRoles, {
    getCgStore: () => cgStoreRef,
    getNetStore: () => netStoreRef,
  });

  const { cgStore } = mountCarteGriseRoutes({
    app,
    allowDisk: ctx.allowDisk,
    repos: ctx.repos,
    signToken: ctx.signToken,
    verifyToken: ctx.verifyToken,
    isAdminTokenActive: ctx.isAdminTokenActive,
    resolveVaultPath: ctx.resolveVaultPath,
    requireAuth,
    requireRoles,
    getRetentionDays: () => ctx.effectiveRetentionDays,
    recordAudit: ctx.recordAudit,
  });
  cgStoreRef = cgStore;

  const { netStore } = mountPartnerNetworkRoutes({
    app,
    dataDir: ctx.dataDir,
    vaultDir: ctx.vaultDir,
    allowDisk: ctx.allowDisk,
    repos: ctx.repos,
    allowPilotDemoAuth: ctx.allowPilotDemoAuth,
    signToken: ctx.signToken,
    verifyToken: ctx.verifyToken,
    resolveVaultPath: ctx.resolveVaultPath,
    recordAudit: ctx.recordAudit,
    isAdminTokenActive: ctx.isAdminTokenActive,
  });
  netStoreRef = netStore;

  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => netStore.partners,
  });

  app.use(errorHandlerMiddleware);

  return { app, store: ctx.store, cgStore, netStore };
}
