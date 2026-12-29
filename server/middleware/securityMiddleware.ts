/**
 * Express security headers, CORS, JSON body limits, rate limiting, auth/RBAC, and error handler middleware.
 */
import crypto from "node:crypto";
import cors from "cors";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { logger } from "../security.ts";
import type { AdminRole } from "../../packages/contracts/types/adminPlatform.ts";
import type { StoreContext } from "../services/storeService.ts";

export interface SessionPayload {
  sub: string;
  email: string;
  displayName: string;
  role: AdminRole;
  exp: number;
}

export interface AuthRequest extends Request {
  session?: SessionPayload & { jti?: string };
  requestId?: string;
}

function isUploadRoute(method: string, reqPath: string): boolean {
  if (method !== "POST") return false;
  if (reqPath === "/api/orders") return true;
  if (reqPath === "/api/carte-grise/dossiers") return true;
  if (/^\/api\/carte-grise\/dossiers\/[^/]+\/replace$/.test(reqPath)) return true;
  if (/^\/api\/admin\/orders\/[^/]+\/kyc\/upload$/.test(reqPath)) return true;
  if (reqPath === "/api/network/orders") return true;
  if (reqPath === "/api/network/partners/register") return true;
  return false;
}

export function createAuthMiddleware(ctx: StoreContext) {
  async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    const header = req.headers.authorization ?? "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: "Authentification requise." });
      return;
    }
    const payload = await ctx.verifyToken<SessionPayload & { jti?: string }>(match[1]);
    if (!payload) {
      res.status(401).json({ error: "Session invalide ou expirée." });
      return;
    }
    const account = ctx.store.accounts.find((a) => a.id === payload.sub);
    if (!account || !account.active) {
      res.status(403).json({ error: "Compte désactivé ou révoqué." });
      return;
    }
    req.session = { ...payload, role: account.role, displayName: account.displayName };
    next();
  }

  function requireRoles(roles: AdminRole[]) {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
      if (!req.session) {
        res.status(401).json({ error: "Authentification requise." });
        return;
      }
      if (!roles.includes(req.session.role)) {
        res.status(403).json({
          error: `Permission insuffisante (rôle actuel : ${req.session.role}).`,
        });
        return;
      }
      next();
    };
  }

  return { requireAuth, requireRoles };
}

export function configureSecurityMiddleware(app: Express, isProd: boolean) {
  app.use((req: AuthRequest, res, next) => {
    const inboundId = typeof req.headers['x-request-id'] === 'string' ? req.headers['x-request-id'].trim() : '';
    const reqId = inboundId && /^[a-zA-Z0-9._-]{4,64}$/.test(inboundId) ? inboundId : crypto.randomUUID();
    req.requestId = reqId;
    res.setHeader('X-Request-Id', reqId);
    const start = Date.now();
    res.on('finish', () => {
      if (req.path === '/livez' || req.path === '/readyz') return;
      const isStaticOrDevModule =
        req.path.startsWith('/src/') ||
        req.path.startsWith('/node_modules/') ||
        req.path.startsWith('/@vite/') ||
        req.path.startsWith('/@fs/') ||
        req.path.startsWith('/@id/') ||
        req.path.startsWith('/assets/');
      if (isStaticOrDevModule && res.statusCode < 400) return;
      logger.info({
        requestId: reqId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      }, 'http_request');
    });
    next();
  });

  // Security headers (frameguard disabled so iframe preview stays intact)
  app.use(
    helmet({
      frameguard: false,
      hsts: isProd ? { maxAge: 15552000, includeSubDomains: true } : false,
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", "'unsafe-inline'", 'https://maps.googleapis.com', 'https://maps.gstatic.com'],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'img-src': ["'self'", 'data:', 'blob:', 'https://maps.googleapis.com', 'https://maps.gstatic.com', 'https://*.googleusercontent.com'],
          'connect-src': ["'self'", 'https://maps.googleapis.com', 'https://maps.gstatic.com', 'https://places.googleapis.com'],
          'frame-ancestors': ['*'],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  // Explicit CORS allowlist (same-origin by default)
  const corsOrigins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.use(
    cors({
      origin: corsOrigins.length > 0 ? corsOrigins : false,
      credentials: false,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Dossier-Token', 'Idempotency-Key', 'X-Request-Id'],
    })
  );

  // Scoped JSON body size limits: 100kb global, 15mb ONLY on upload routes
  const defaultJsonParser = express.json({ limit: '100kb' });
  const uploadJsonParser = express.json({ limit: '15mb' });
  app.use((req, res, next) => {
    if (isUploadRoute(req.method, req.path)) {
      uploadJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // Perimeter rate limiting (AUD-08)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' },
  });
  const createOrderLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Limite de création de commandes atteinte. Réessayez plus tard.' },
  });
  const discoverLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Limite de recherche d’ateliers atteinte. Réessayez plus tard.' },
  });
  const publicApiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de requêtes. Merci de patienter.' },
  });

  app.use('/api/auth', authLimiter);
  app.use('/api/network/auth', authLimiter);
  app.post('/api/orders', createOrderLimiter);
  app.get('/api/network/workshops/discover', discoverLimiter);
  app.use('/api', publicApiLimiter);

}

export function errorHandlerMiddleware(
  err: Error & { status?: number; type?: string },
  req: AuthRequest,
  res: Response,
  _next: NextFunction
) {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Charge utile trop volumineuse.' });
      return;
    }
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    logger.error({ requestId: req.requestId, status, err: err?.message }, 'unhandled_error');
    const isProd = process.env.NODE_ENV === 'production';
    res.status(status).json({
      error: isProd && status >= 500 ? 'Erreur interne du serveur.' : err?.message || 'Erreur serveur.',
      requestId: req.requestId,
    });
}
