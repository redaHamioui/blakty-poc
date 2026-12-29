/**
 * Liveness, readiness, health, and Prometheus metrics routes.
 */
import type { Express } from "express";
import { getHttpMetricsSnapshot } from "../middleware/securityMiddleware.ts";
import type { StoreContext } from "../services/storeService.ts";

export function mountHealthRoutes(app: Express, ctx: StoreContext) {
  const { store, repos, isProd } = ctx;
  const appVersion = process.env.npm_package_version || '0.0.0';
  const commitSha = process.env.GIT_COMMIT || process.env.GITHUB_SHA || 'dev';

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

  app.get('/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      uptime: Math.floor(process.uptime()),
      version: appVersion,
      commit: commitSha,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/health/ready', (_req, res) => {
    const repoReady = Boolean(repos?.orders && Array.isArray(repos.orders.list()));
    const envReady = !isProd || Boolean(
      (process.env.SESSION_SECRET ?? '').trim() &&
      (process.env.ADMIN_PASSCODE ?? '').trim() &&
      (process.env.RETENTION_KYC_DAYS ?? '').trim()
    );
    if (!repoReady || !envReady) {
      res.status(503).json({ status: 'not-ready', repoReady, envReady });
      return;
    }
    res.status(200).json({ status: 'ready', repoReady, envReady });
  });

  app.get('/health/metrics', (_req, res) => {
    const { requestsTotal, errorsTotal } = getHttpMetricsSnapshot();
    const body = [
      '# HELP blakty_http_requests_total Total HTTP requests handled',
      '# TYPE blakty_http_requests_total counter',
      `blakty_http_requests_total ${requestsTotal}`,
      '# HELP blakty_http_errors_total Total HTTP 5xx responses',
      '# TYPE blakty_http_errors_total counter',
      `blakty_http_errors_total ${errorsTotal}`,
      '# HELP blakty_process_uptime_seconds Process uptime in seconds',
      '# TYPE blakty_process_uptime_seconds gauge',
      `blakty_process_uptime_seconds ${Math.floor(process.uptime())}`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.status(200).send(body + '\n');
  });

  // Public health & public commercial pricing (no costRefDh exposed to storefront)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'blakty-api' });
  });
}
