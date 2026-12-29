import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createBlaktyApp } from './server/createApp.ts';
import { logger } from './server/security.ts';

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';
  const strictProdConfig = process.env.STRICT_PROD_CONFIG === 'true';

  const appOptions: Parameters<typeof createBlaktyApp>[0] = {};
  if (isProd && !strictProdConfig) {
    if (!(process.env.SESSION_SECRET ?? '').trim()) {
      logger.warn(
        'SESSION_SECRET absent en production : génération d’une clé éphémère CSPRNG par instance (définissez SESSION_SECRET pour persister les sessions multi-instances).'
      );
      appOptions.sessionSecret = crypto.randomBytes(32).toString('hex');
    }
    if (!(process.env.RETENTION_KYC_DAYS ?? '').trim()) {
      logger.warn(
        'RETENTION_KYC_DAYS absent en production (TODO_LEGAL) : démarrage avec marqueur 0. Définissez RETENTION_KYC_DAYS (7..365) après validation CNDP.'
      );
      appOptions.retentionKycDays = 0;
    }
  }

  const { app } = createBlaktyApp(appOptions);

  if (!isProd) {
    process.env.DISABLE_HMR ??= 'true';
    if (process.env.DISABLE_HMR === 'true') {
      const viteClientNoop = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`;
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(viteClientNoop);
      });
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    logger.info({ port: PORT, env: process.env.NODE_ENV || 'development' }, 'server_started');
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'shutdown_initiated');
    const forceTimer = setTimeout(() => {
      logger.error('shutdown_forced_timeout');
      process.exit(1);
    }, 4500);
    forceTimer.unref();
    server.close(() => {
      clearTimeout(forceTimer);
      logger.info('shutdown_complete');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  logger.error({ err: err instanceof Error ? err.message : String(err) }, 'server_start_failed');
  process.exit(1);
});
