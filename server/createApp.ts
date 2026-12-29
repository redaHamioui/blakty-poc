import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { mountCarteGriseRoutes, type CarteGriseStore } from './carteGrise/router.ts';
import { mountPartnerNetworkRoutes } from './partnerNetwork/router.ts';
import { mountWorkshopDiscoveryRoutes } from './workshopDiscoveryRoutes.ts';
import { mountOpenApiDocs } from './openapiDocs.ts';
import {
  COMPLIANCE_NON_AFFILIATION_NOTICE,
  evaluatePlateCompliance,
} from '../packages/contracts/compliance.ts';
import {
  JwtTokenService,
  computeServerKycRequired,
  generateOrderId,
  hashSecretScrypt,
  isValidWebhookUrl,
  logger,
  resolveRetentionKycDays,
  verifySecretScrypt,
} from './security.ts';
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  buildHonestWhatsAppLink,
  buildTransitionEntry,
  exportOrdersToCsv,
  validateOrderTransition,
  verifyMagicBytes,
} from '../packages/contracts/orderWorkflow.ts';
import {
  DEFAULT_EXTENDED_PRICING,
  calculateAuthoritativePriceSnapshot,
  exportPricingHistoryToCsv,
} from '../packages/contracts/pricingEngine.ts';
import type {
  AdminAccountRecord,
  AdminRole,
  ExtendedPricingConfig,
  OrderOpsStatus,
  PlatformSettings,
  PricingAuditEntry,
  ServerAuditEntry,
  ServerOrderRecord,
} from '../packages/contracts/types/adminPlatform.ts';

interface StoredCredential {
  accountId: string;
  email: string;
  salt: string;
  passwordHash: string;
}

interface SessionPayload {
  sub: string;
  email: string;
  displayName: string;
  role: AdminRole;
  exp: number;
}

interface ServerStore {
  initialized: boolean;
  pricing: ExtendedPricingConfig;
  settings: PlatformSettings;
  accounts: AdminAccountRecord[];
  credentials: StoredCredential[];
  orders: ServerOrderRecord[];
  auditLogs: ServerAuditEntry[];
}

export interface BlaktyServerOptions {
  dataDir?: string;
  adminPasscode?: string;
  sessionSecret?: string;
  allowInMemoryOnly?: boolean;
  allowPilotDemoAuth?: boolean;
  enableBootstrap?: boolean;
  retentionKycDays?: number;
}

function defaultPlatformSettings(): PlatformSettings {
  return {
    general: {
      tradeName: 'BLAKTY',
      officialPhone: '+212 6 25 10 74 00',
      officialWhatsapp: '+212625107400',
      officialEmail: 'contact@blakty.com',
      workshopAddress: 'Oujda, Région de l’Oriental, Maroc (adresse complète à confirmer)',
      timezone: 'Africa/Casablanca',
      currency: 'MAD',
      maintenanceMode: false,
      maintenanceMessage: 'Plateforme en maintenance planifiée. Merci de réessayer prochainement.',
    },
    billing: {
      codEnabled: true,
      codNote: 'Paiement en espèces à la livraison (aucun acompte carte requis).',
      bankTransferEnabled: true,
      bankTransferRib: 'À renseigner avant ouverture commerciale',
      bankTransferBankName: 'Banque marocaine partenaire (à confirmer)',
      onlineGatewayEnabled: false,
      onlineGatewayProvider: 'none',
      ice: 'À renseigner',
      taxIdIf: 'À renseigner',
      rc: 'À renseigner',
      vatRatePct: 20,
      invoiceFooter: 'Montants exprimés en Dirhams marocains (MAD TTC). Facturation légale définitive à valider avant mise en production.',
    },
    legal: {
      kycRetentionDays: 0,
      autoArchiveAfterDelivery: true,
      cgvSummary: 'Toute commande de plaque sur-mesure requiert la vérification des informations de la carte grise avant fabrication. Les commandes validées conservent un tarif figé.',
      privacySummary: 'Les justificatifs déposés sont destinés exclusivement au contrôle d’immatriculation (Loi n° 09-08). Aucune exposition publique ; purge planifiée selon la durée de rétention.',
      nonAffiliationWarning: COMPLIANCE_NON_AFFILIATION_NOTICE,
      cndpReference: 'Dossiers CNDP (F211 / F112 / F118) à déposer avant mise en service commerciale.',
    },
    integrations: {
      notificationsWebhookUrl: '',
      notificationsWebhookActive: false,
      dropshippingWebhookUrl: '',
      dropshippingWebhookActive: false,
      whatsappOfficialNumber: '+212625107400',
      whatsappAutoSendWired: false,
    },
    updatedAt: '2026-01-01T09:00:00.000Z',
    updatedBy: 'Système initial',
  };
}

function seedOrders(pricing: ExtendedPricingConfig, settings: PlatformSettings): ServerOrderRecord[] {
  const mkSnap = (
    plate: ServerOrderRecord['plate'],
    accessoryIds: string[],
    city: string,
    isB2b: boolean,
    at: string
  ) =>
    calculateAuthoritativePriceSnapshot({
      pricing,
      vatRatePct: settings.billing.vatRatePct,
      plate,
      accessoryIds,
      city,
      isB2b,
      evaluationDateIso: at,
    });

  const o1Plate: ServerOrderRecord['plate'] = {
    format: 'car-front',
    specialKind: 'remorque',
    number: '48120',
    arabicLetter: 'أ',
    prefectureCode: 48,
    quantityMode: 'pair',
    extraPairs: 0,
    internationalBand: true,
  };
  const o2Plate: ServerOrderRecord['plate'] = {
    format: 'moto',
    specialKind: 'remorque',
    number: '11204',
    arabicLetter: 'ب',
    prefectureCode: 6,
    quantityMode: 'moto',
    extraPairs: 0,
    internationalBand: false,
  };
  const o3Plate: ServerOrderRecord['plate'] = {
    format: 'car-front',
    specialKind: 'remorque',
    number: '22091',
    arabicLetter: 'أ',
    prefectureCode: 1,
    quantityMode: 'pair',
    extraPairs: 5,
    internationalBand: true,
  };

  return [
    {
      id: 'BK-2026-9018',
      createdAt: '2026-12-27T10:15:00.000Z',
      updatedAt: '2026-12-27T10:20:00.000Z',
      status: 'kyc_pending',
      statusHistory: [
        buildTransitionEntry(null, 'submitted', 'Client web (démo)', 'customer', 'Commande soumise depuis le configurateur', '2026-12-27T10:15:00.000Z'),
        buildTransitionEntry('submitted', 'kyc_pending', 'Système', 'system', 'Carte grise en attente de contrôle humain', '2026-12-27T10:20:00.000Z'),
      ],
      isB2b: false,
      customer: {
        fullName: 'Dossier Démo — Oujda',
        phone: '+212600000101',
        city: 'Oujda',
        address: 'Quartier démo, Oujda (donnée illustrative)',
      },
      plate: o1Plate,
      accessoryIds: ['kit-rivets-29'],
      paymentMethod: 'cod',
      carrier: 'AMANA',
      parcelNumber: 'EN-ATTENTE',
      kycRequired: true,
      kycDocument: {
        id: 'kyc-demo-9018',
        originalName: 'specimen-carte-grise-demo.png',
        mimeType: 'image/png',
        sizeBytes: 1280,
        storageKey: 'specimen-demo-missing',
        status: 'uploaded',
        uploadedAt: '2026-12-27T10:16:00.000Z',
        reviewedBy: null,
        reviewedAt: null,
        rejectionReason: null,
        deletedAt: null,
      },
      priceSnapshot: mkSnap(o1Plate, ['kit-rivets-29'], 'Oujda', false, '2026-12-27T10:15:00.000Z'),
      notes: 'Dossier de démonstration — aucun document réel archivé.',
    },
    {
      id: 'BK-2026-8841',
      createdAt: '2026-12-26T14:30:00.000Z',
      updatedAt: '2026-12-27T08:45:00.000Z',
      status: 'in_production',
      statusHistory: [
        buildTransitionEntry(null, 'submitted', 'Client web (démo)', 'customer', undefined, '2026-12-26T14:30:00.000Z'),
        buildTransitionEntry('submitted', 'kyc_pending', 'Système', 'system', undefined, '2026-12-26T14:31:00.000Z'),
        buildTransitionEntry('kyc_pending', 'kyc_verified', 'Opérateur démo', 'operator_kyc', 'Données vérifiées sur spécimen démo', '2026-12-26T15:10:00.000Z'),
        buildTransitionEntry('kyc_verified', 'in_production', 'Atelier démo', 'operator_kyc', 'Gravure plaque moto lancée', '2026-12-27T08:45:00.000Z'),
      ],
      isB2b: false,
      customer: {
        fullName: 'Dossier Démo — Casablanca',
        phone: '+212600000202',
        city: 'Casablanca',
        address: 'Maârif (donnée illustrative)',
      },
      plate: o2Plate,
      accessoryIds: [],
      paymentMethod: 'cod',
      carrier: 'Cathedis (Cat)',
      parcelNumber: 'EN-ATTENTE',
      kycRequired: true,
      kycDocument: {
        id: 'kyc-demo-8841',
        originalName: 'specimen-moto-demo.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 2048,
        storageKey: 'specimen-demo-missing',
        status: 'verified',
        uploadedAt: '2026-12-26T14:30:00.000Z',
        reviewedBy: 'Opérateur démo',
        reviewedAt: '2026-12-26T15:10:00.000Z',
        rejectionReason: null,
        deletedAt: null,
      },
      priceSnapshot: mkSnap(o2Plate, [], 'Casablanca', false, '2026-12-26T14:30:00.000Z'),
    },
    {
      id: 'BK-2026-8492',
      createdAt: '2026-12-24T09:10:00.000Z',
      updatedAt: '2026-12-25T16:40:00.000Z',
      status: 'shipped',
      statusHistory: [
        buildTransitionEntry(null, 'submitted', 'Client Pro (démo)', 'customer', 'Demande flotte B2B 12 plaques', '2026-12-24T09:10:00.000Z'),
        buildTransitionEntry('submitted', 'kyc_pending', 'Système', 'system', undefined, '2026-12-24T09:12:00.000Z'),
        buildTransitionEntry('kyc_pending', 'kyc_verified', 'Admin démo', 'admin', 'Contrôle lot validé', '2026-12-24T11:00:00.000Z'),
        buildTransitionEntry('kyc_verified', 'in_production', 'Atelier démo', 'operator_kyc', undefined, '2026-12-24T13:00:00.000Z'),
        buildTransitionEntry('in_production', 'ready', 'Atelier démo', 'operator_kyc', undefined, '2026-12-25T12:00:00.000Z'),
        buildTransitionEntry('ready', 'shipped', 'Admin démo', 'admin', 'Colis remis à Cathedis', '2026-12-25T16:40:00.000Z'),
      ],
      isB2b: true,
      customer: {
        fullName: 'Flotte B2B Démo — Rabat',
        phone: '+212600000303',
        city: 'Rabat',
        address: 'Agdal (donnée illustrative)',
      },
      plate: o3Plate,
      accessoryIds: ['support-carbone-79'],
      paymentMethod: 'transfer',
      carrier: 'Cathedis (Cat)',
      parcelNumber: 'CAT-MA-84920',
      kycRequired: true,
      kycDocument: {
        id: 'kyc-demo-8492',
        originalName: 'specimen-flotte-b2b.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 4096,
        storageKey: 'specimen-demo-missing',
        status: 'verified',
        uploadedAt: '2026-12-24T09:10:00.000Z',
        reviewedBy: 'Admin démo',
        reviewedAt: '2026-12-24T11:00:00.000Z',
        rejectionReason: null,
        deletedAt: null,
      },
      priceSnapshot: mkSnap(o3Plate, ['support-carbone-79'], 'Rabat', true, '2026-12-24T09:10:00.000Z'),
    },
  ];
}

function hashPasswordScrypt(password: string, salt?: string): { salt: string; hash: string } {
  const realSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return { salt: realSalt, hash: derived };
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isUploadRoute(method: string, reqPath: string): boolean {
  if (method !== 'POST') return false;
  if (reqPath === '/api/orders') return true;
  if (reqPath === '/api/carte-grise/dossiers') return true;
  if (/^\/api\/carte-grise\/dossiers\/[^/]+\/replace$/.test(reqPath)) return true;
  if (/^\/api\/admin\/orders\/[^/]+\/kyc\/upload$/.test(reqPath)) return true;
  if (reqPath === '/api/network/orders') return true;
  if (reqPath === '/api/network/partners/register') return true;
  return false;
}

export function createBlaktyApp(options: BlaktyServerOptions = {}) {
  const isProd = process.env.NODE_ENV === 'production';
  const dataDir = path.resolve(options.dataDir ?? path.join(process.cwd(), '.blakty-data'));
  const vaultDir = path.resolve(dataDir, 'kyc-vault');
  const storePath = path.resolve(dataDir, 'store.json');
  const allowDisk = !options.allowInMemoryOnly;

  const rawSessionSecret = (options.sessionSecret ?? process.env.SESSION_SECRET ?? '').trim();
  if (isProd && !rawSessionSecret) {
    throw new Error(
      'FATAL: SESSION_SECRET est obligatoire lorsque NODE_ENV=production. Définissez cette variable dans votre gestionnaire de secrets.'
    );
  }
  const sessionSecret = rawSessionSecret || crypto.randomBytes(32).toString('hex');
  const jwtService = new JwtTokenService(sessionSecret);

  const retentionCfg =
    options.retentionKycDays !== undefined
      ? { days: options.retentionKycDays, source: 'env' as const, legalStatus: 'TODO_LEGAL' as const }
      : resolveRetentionKycDays();
  if (retentionCfg.source === 'todo_legal_dev_unset') {
    logger.warn('RETENTION_KYC_DAYS non défini (TODO_LEGAL) — requis en production.');
  }
  const effectiveRetentionDays = retentionCfg.days;

  const envPasscode = options.adminPasscode ?? process.env.ADMIN_PASSCODE ?? '';
  const envPasscodeHashed = envPasscode.trim() ? hashSecretScrypt(envPasscode) : null;
  const allowPilotDemoAuth =
    options.allowPilotDemoAuth ??
    (process.env.ENABLE_PILOT_DEMO_AUTH === 'true' && !isProd);
  const enableBootstrap =
    options.enableBootstrap ??
    (!isProd || process.env.ENABLE_BOOTSTRAP === 'true');

  if (allowDisk) {
    fs.mkdirSync(vaultDir, { recursive: true });
  }

  function createInitialStore(): ServerStore {
    const pricing = structuredClone(DEFAULT_EXTENDED_PRICING);
    const settings = defaultPlatformSettings();
    settings.legal.kycRetentionDays = effectiveRetentionDays;
    const initialAccounts: AdminAccountRecord[] = [
      {
        id: 'acc-admin-primary',
        email: 'admin@blakty.com',
        displayName: 'Administrateur Principal',
        role: 'admin',
        active: true,
        createdAt: '2026-01-01T09:00:00.000Z',
        lastLoginAt: null,
      },
      {
        id: 'acc-op-kyc',
        email: 'kyc@blakty.com',
        displayName: 'Opérateur KYC / Atelier',
        role: 'operator_kyc',
        active: true,
        createdAt: '2026-01-01T09:00:00.000Z',
        lastLoginAt: null,
      },
      {
        id: 'acc-readonly',
        email: 'audit@blakty.com',
        displayName: 'Lecture seule (Audit)',
        role: 'readonly',
        active: true,
        createdAt: '2026-01-01T09:00:00.000Z',
        lastLoginAt: null,
      },
    ];
    return {
      initialized: false,
      pricing,
      settings,
      accounts: initialAccounts,
      credentials: [],
      orders: seedOrders(pricing, settings),
      auditLogs: [
        {
          id: 'AUD-INIT-01',
          timestamp: '2026-01-01T09:00:00.000Z',
          actor: 'Système BLAKTY',
          role: 'system',
          category: 'settings',
          action: 'Initialisation store local',
          target: 'server',
          details: 'Données de démonstration chargées (aucun compte carte en ligne ni webhook externe actif).',
          severity: 'info',
        },
      ],
    };
  }

  let store: ServerStore = createInitialStore();
  if (allowDisk && fs.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as Partial<ServerStore>;
      if (parsed && parsed.pricing && parsed.settings && Array.isArray(parsed.orders)) {
        store = {
          ...store,
          ...parsed,
          accounts: Array.isArray(parsed.accounts) ? parsed.accounts : store.accounts,
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : store.auditLogs,
        };
      }
    } catch {
      // Keep clean initial store if corrupt
    }
  }

  function persistStore() {
    if (!allowDisk) return;
    fs.writeFileSync(storePath, JSON.stringify(store, null, 2), 'utf8');
  }

  function recordAudit(entry: Omit<ServerAuditEntry, 'id' | 'timestamp'>) {
    const item: ServerAuditEntry = {
      id: `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      timestamp: new Date().toISOString(),
      ...entry,
    };
    store.auditLogs.unshift(item);
    store.auditLogs = store.auditLogs.slice(0, 300);
    persistStore();
    return item;
  }

  async function signToken(payload: object): Promise<string> {
    return jwtService.sign(payload as Record<string, unknown>);
  }

  async function verifyToken<T extends object>(token: string): Promise<T | null> {
    return jwtService.verify<T>(token);
  }

  function resolveVaultPath(storageKey: string): string | null {
    if (!storageKey || storageKey.includes('..') || !/^[a-zA-Z0-9._-]+$/.test(storageKey)) {
      return null;
    }
    const resolved = path.resolve(vaultDir, storageKey);
    if (!resolved.startsWith(vaultDir + path.sep)) return null;
    return resolved;
  }

  interface AuthRequest extends Request {
    session?: SessionPayload & { jti?: string };
    requestId?: string;
  }

  async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
    const header = req.headers.authorization ?? '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authentification requise.' });
      return;
    }
    const payload = await verifyToken<SessionPayload & { jti?: string }>(match[1]);
    if (!payload) {
      res.status(401).json({ error: 'Session invalide ou expirée.' });
      return;
    }
    const account = store.accounts.find((a) => a.id === payload.sub);
    if (!account || !account.active) {
      res.status(403).json({ error: 'Compte désactivé ou révoqué.' });
      return;
    }
    req.session = { ...payload, role: account.role, displayName: account.displayName };
    next();
  }

  function requireRoles(roles: AdminRole[]) {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
      if (!req.session) {
        res.status(401).json({ error: 'Authentification requise.' });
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

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  mountOpenApiDocs(app, !isProd);

  // Request ID & structured JSON logging (PII redacted via pino)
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

  // Health & readiness probes (AUD-21)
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

  app.get('/api/pricing/public', (_req, res) => {
    res.json({
      version: store.pricing.version,
      currency: store.pricing.currency,
      effectiveFrom: store.pricing.effectiveFrom,
      effectiveTo: store.pricing.effectiveTo,
      plates: store.pricing.plates.filter((p) => p.active),
      accessories: store.pricing.accessories
        .filter((a) => a.active)
        .map(({ costRefDh: _hidden, ...rest }) => rest),
      deliveryZones: store.pricing.deliveryZones.filter((z) => z.active),
      b2bTiers: store.pricing.b2bTiers,
      installationOujdaFeeDh: store.pricing.installationOujdaFeeDh,
      installationOujdaActive: store.pricing.installationOujdaActive,
    });
  });

  // Authoritative server-side quote calculation
  app.post('/api/pricing/quote', (req, res) => {
    try {
      const body = req.body ?? {};
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: body.plate?.format ?? 'car-front',
          specialKind: body.plate?.specialKind ?? 'remorque',
          quantityMode: body.plate?.quantityMode ?? 'pair',
          extraPairs: Number(body.plate?.extraPairs ?? 0),
        },
        accessoryIds: Array.isArray(body.accessoryIds) ? body.accessoryIds.filter((x: unknown) => typeof x === 'string') : [],
        city: typeof body.city === 'string' ? body.city : 'Casablanca',
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
        installationRequested: Boolean(body.installationRequested),
      });
      res.json({ snapshot });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Calcul tarifaire invalide.' });
    }
  });

  // Public order creation — server ALWAYS recalculates & locks immutable priceSnapshot
  app.post('/api/orders', (req, res) => {
    try {
      const body = req.body ?? {};
      const customer = body.customer ?? {};
      if (!customer.fullName || !customer.phone || !customer.city) {
        res.status(400).json({ error: 'Nom, téléphone et ville sont requis.' });
        return;
      }
      const plate = body.plate ?? {};
      const plateFormat = plate.format ?? 'car-front';
      const plateSpecialKind = plate.specialKind ?? 'remorque';
      const plateQuantityMode = plate.quantityMode ?? 'pair';
      const plateNumber = String(plate.number ?? '').replace(/\D/g, '').slice(0, 5);
      const plateCompliance = evaluatePlateCompliance({
        format: plateFormat,
        specialKind: plateSpecialKind,
        quantityMode: plateQuantityMode,
        number: plateNumber,
        letterVerificationStatus: 'verified',
        prefectureVerificationStatus: 'verified',
      });
      if (!plateCompliance.validForDraft) {
        res.status(400).json({
          error: plateCompliance.errors[0] || 'Configuration de plaque non conforme ou bloquée.',
        });
        return;
      }
      const accessoryIds = Array.isArray(body.accessoryIds)
        ? body.accessoryIds.filter((x: unknown) => typeof x === 'string')
        : [];
      const snapshot = calculateAuthoritativePriceSnapshot({
        pricing: store.pricing,
        vatRatePct: store.settings.billing.vatRatePct,
        plate: {
          format: plate.format ?? 'car-front',
          specialKind: plate.specialKind ?? 'remorque',
          quantityMode: plate.quantityMode ?? 'pair',
          extraPairs: Number(plate.extraPairs ?? 0),
        },
        accessoryIds,
        city: String(customer.city),
        isB2b: Boolean(body.isB2b),
        promoCode: typeof body.promoCode === 'string' ? body.promoCode : undefined,
        installationRequested: Boolean(body.installationRequested),
      });

      const nowIso = new Date().toISOString();
      const orderId = generateOrderId(store.orders.map((o) => o.id));
      // Authoritative server-side KYC rule — NEVER trust client body.kycRequired (AUD-14)
      const kycRequired = computeServerKycRequired({
        format: plate.format,
        specialKind: plate.specialKind,
      });

      let kycDoc: ServerOrderRecord['kycDocument'] = null;
      if (body.kycFileBase64 && body.kycMimeType && body.kycFileName) {
        const mime = String(body.kycMimeType);
        if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mime)) {
          res.status(400).json({ error: 'Format de fichier non autorisé (JPG, PNG ou PDF uniquement).' });
          return;
        }
        const bytes = Buffer.from(String(body.kycFileBase64), 'base64');
        if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
          res.status(400).json({ error: 'Taille de fichier invalide (max 10 Mo).' });
          return;
        }
        if (!verifyMagicBytes(bytes, mime)) {
          res.status(400).json({ error: 'Contenu du fichier incompatible avec le type MIME déclaré.' });
          return;
        }
        const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpg';
        const storageKey = `${orderId}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
        const dest = resolveVaultPath(storageKey);
        if (allowDisk && dest) {
          fs.writeFileSync(dest, bytes);
        }
        kycDoc = {
          id: `kyc-${crypto.randomBytes(6).toString('hex')}`,
          originalName: path.basename(String(body.kycFileName)).slice(0, 120),
          mimeType: mime,
          sizeBytes: bytes.length,
          storageKey,
          status: 'uploaded',
          uploadedAt: nowIso,
          reviewedBy: null,
          reviewedAt: null,
          rejectionReason: null,
          deletedAt: null,
        };
      }

      const initialStatus: OrderOpsStatus = kycRequired ? 'kyc_pending' : 'submitted';
      const newOrder: ServerOrderRecord = {
        id: orderId,
        createdAt: nowIso,
        updatedAt: nowIso,
        status: initialStatus,
        statusHistory: [
          buildTransitionEntry(null, 'submitted', String(customer.fullName), 'customer', 'Commande créée (tarif figé serveur)', nowIso),
          ...(kycRequired
            ? [buildTransitionEntry('submitted', 'kyc_pending', 'Système', 'system', 'Contrôle KYC requis avant fabrication', nowIso)]
            : []),
        ],
        isB2b: Boolean(body.isB2b),
        customer: {
          fullName: String(customer.fullName).slice(0, 120),
          phone: String(customer.phone).slice(0, 32),
          city: String(customer.city).slice(0, 80),
          address: String(customer.address ?? '').slice(0, 200),
        },
        plate: {
          format: plate.format ?? 'car-front',
          specialKind: plate.specialKind ?? 'remorque',
          number: String(plate.number ?? '').replace(/\D/g, '').slice(0, 5),
          arabicLetter: String(plate.arabicLetter ?? 'أ').slice(0, 4),
          prefectureCode: Number(plate.prefectureCode ?? 48),
          quantityMode: plate.quantityMode ?? 'pair',
          extraPairs: Number(plate.extraPairs ?? 0),
          internationalBand: Boolean(plate.internationalBand),
        },
        accessoryIds,
        paymentMethod: body.paymentMethod === 'transfer' ? 'transfer' : 'cod',
        carrier: 'AMANA',
        parcelNumber: 'EN-ATTENTE',
        kycRequired,
        kycDocument: kycDoc,
        priceSnapshot: snapshot,
      };

      store.orders.unshift(newOrder);
      recordAudit({
        actor: newOrder.customer.fullName,
        role: 'customer',
        category: 'orders',
        action: 'Création commande (snapshot verrouillé)',
        target: newOrder.id,
        details: `Total serveur figé : ${snapshot.totalDh} DH TTC (version tarif v${snapshot.version}, hash ${snapshot.pricingSnapshotHash}).`,
        severity: 'success',
      });
      res.status(201).json({ order: newOrder });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erreur création commande.' });
    }
  });

  // Auth status (allows UI to render first-run setup when unconfigured in non-prod)
  app.get('/api/auth/status', (_req, res) => {
    const hasEnvPasscode = Boolean(envPasscodeHashed);
    const hasStoredAdmin = store.credentials.length > 0;
    res.json({
      setupRequired: !hasEnvPasscode && !hasStoredAdmin && enableBootstrap,
      envConfigured: hasEnvPasscode,
    });
  });

  // One-time first-run admin bootstrap (disabled in prod unless ENABLE_BOOTSTRAP=true AND ADMIN_PASSCODE unset)
  app.post('/api/auth/setup', async (req, res) => {
    if (isProd && (!enableBootstrap || envPasscodeHashed)) {
      res.status(410).json({ error: 'Route de bootstrap désactivée en production.' });
      return;
    }
    if (envPasscodeHashed || store.credentials.length > 0) {
      res.status(403).json({ error: 'Configuration initiale déjà verrouillée.' });
      return;
    }
    const email = String(req.body?.email ?? 'admin@blakty.com').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    if (password.length < 8) {
      res.status(400).json({ error: 'Le mot de passe initial doit comporter au moins 8 caractères.' });
      return;
    }
    const primary = store.accounts.find((a) => a.role === 'admin') ?? store.accounts[0];
    primary.email = email || primary.email;
    primary.lastLoginAt = new Date().toISOString();
    const { salt, hash } = hashPasswordScrypt(password);
    store.credentials.push({
      accountId: primary.id,
      email: primary.email,
      salt,
      passwordHash: hash,
    });
    store.initialized = true;
    const token = await signToken({
      sub: primary.id,
      email: primary.email,
      displayName: primary.displayName,
      role: primary.role,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    recordAudit({
      actor: primary.displayName,
      role: primary.role,
      category: 'auth',
      action: 'Initialisation compte Administrateur',
      target: primary.email,
      details: 'Mot de passe administrateur configuré (hash scrypt serveur). Route de bootstrap verrouillée.',
      severity: 'success',
    });
    res.status(201).json({
      token,
      user: {
        id: primary.id,
        email: primary.email,
        displayName: primary.displayName,
        role: primary.role,
      },
    });
  });

  app.post('/api/auth/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      res.status(400).json({ error: 'E-mail et mot de passe requis.' });
      return;
    }

    // Configured ADMIN_PASSCODE always overrides fallback claimed hash (salted scrypt comparison)
    if (envPasscodeHashed) {
      const ok = verifySecretScrypt(password, envPasscodeHashed.salt, envPasscodeHashed.hash);
      if (!ok) {
        res.status(401).json({ error: 'Identifiants invalides.' });
        return;
      }
      // Strict email match — NO fallback to selectedRole or primary admin (AUD-06)
      const account = store.accounts.find((a) => a.active && a.email.toLowerCase() === email);
      if (!account) {
        res.status(401).json({ error: 'Identifiants invalides.' });
        return;
      }
      account.lastLoginAt = new Date().toISOString();
      persistStore();
      const token = await signToken({
        sub: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role,
        exp: Date.now() + 8 * 60 * 60 * 1000,
      });
      recordAudit({
        actor: account.displayName,
        role: account.role,
        category: 'auth',
        action: 'Connexion Back-Office',
        target: account.email,
        details: `Session Bearer ouverte (rôle ${account.role}).`,
        severity: 'info',
      });
      res.json({
        token,
        user: {
          id: account.id,
          email: account.email,
          displayName: account.displayName,
          role: account.role,
        },
      });
      return;
    }

    // Strict email match — NO fallback to store.credentials[0] (AUD-06)
    const cred = store.credentials.find((c) => c.email.toLowerCase() === email);
    if (!cred) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const { hash } = hashPasswordScrypt(password, cred.salt);
    if (!safeEqualHex(hash, cred.passwordHash)) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const account = store.accounts.find((a) => a.id === cred.accountId);
    if (!account || !account.active) {
      res.status(403).json({ error: 'Compte désactivé ou révoqué.' });
      return;
    }
    account.lastLoginAt = new Date().toISOString();
    persistStore();
    const token = await signToken({
      sub: account.id,
      email: account.email,
      displayName: account.displayName,
      role: account.role,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    recordAudit({
      actor: account.displayName,
      role: account.role,
      category: 'auth',
      action: 'Connexion Back-Office',
      target: account.email,
      details: `Session Bearer ouverte (rôle ${account.role}).`,
      severity: 'info',
    });
    res.json({
      token,
      user: {
        id: account.id,
        email: account.email,
        displayName: account.displayName,
        role: account.role,
      },
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthRequest, res) => {
    if (req.session?.jti) {
      const expMs = req.session.exp > 1e12 ? req.session.exp : req.session.exp * 1000;
      jwtService.revoke(req.session.jti, expMs);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.session });
  });

  // ---- ADMIN: PRICING ----
  app.get('/api/admin/pricing', requireAuth, (_req, res) => {
    res.json({ pricing: store.pricing });
  });

  app.put('/api/admin/pricing', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const incoming = req.body?.pricing as Partial<ExtendedPricingConfig> | undefined;
    if (!incoming || !Array.isArray(incoming.plates) || !Array.isArray(incoming.accessories) || !Array.isArray(incoming.deliveryZones)) {
      res.status(400).json({ error: 'Structure tarifaire invalide.' });
      return;
    }
    const prev = store.pricing;
    const nowIso = new Date().toISOString();
    const effFrom = typeof incoming.effectiveFrom === 'string' && incoming.effectiveFrom.trim()
      ? incoming.effectiveFrom.slice(0, 10)
      : prev.effectiveFrom;
    const effTo = incoming.effectiveTo ? String(incoming.effectiveTo).slice(0, 10) : null;

    if (effTo && effTo < effFrom) {
      res.status(400).json({ error: 'La date de fin d’effet doit être postérieure à la date de début.' });
      return;
    }

    const newHistory: PricingAuditEntry[] = [];
    const actor = req.session!.displayName;
    const role = req.session!.role;

    const cleanPlates = incoming.plates.map((p) => {
      const sanitized = {
        ...p,
        basePriceDh: Math.max(0, Number(p.basePriceDh) || 0),
        finishSurchargeDh: Math.max(0, Number(p.finishSurchargeDh) || 0),
        active: Boolean(p.active),
      };
      const old = prev.plates.find((x) => x.id === p.id);
      if (old && (old.basePriceDh !== sanitized.basePriceDh || old.finishSurchargeDh !== sanitized.finishSurchargeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: old.active !== sanitized.active ? 'active' : 'price',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.basePriceDh}+${old.finishSurchargeDh} DH (${old.active ? 'actif' : 'inactif'})`,
          newValue: `${sanitized.basePriceDh}+${sanitized.finishSurchargeDh} DH (${sanitized.active ? 'actif' : 'inactif'})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanAccessories = incoming.accessories.map((a) => {
      const sanitized = {
        ...a,
        costRefDh: Math.max(0, Number(a.costRefDh) || 0),
        salePriceDh: Math.max(0, Number(a.salePriceDh) || 0),
        active: Boolean(a.active),
      };
      const old = prev.accessories.find((x) => x.id === a.id);
      if (old && (old.salePriceDh !== sanitized.salePriceDh || old.costRefDh !== sanitized.costRefDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: 'accessory',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `Achat ${old.costRefDh} / Vente ${old.salePriceDh} DH`,
          newValue: `Achat ${sanitized.costRefDh} / Vente ${sanitized.salePriceDh} DH`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanZones = incoming.deliveryZones.map((z) => {
      const sanitized = {
        ...z,
        feeDh: Math.max(0, Number(z.feeDh) || 0),
        active: Boolean(z.active),
      };
      const old = prev.deliveryZones.find((x) => x.id === z.id);
      if (old && (old.feeDh !== sanitized.feeDh || old.active !== sanitized.active)) {
        newHistory.push({
          id: `PRC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          timestamp: nowIso,
          actor,
          role,
          field: 'deliveryZone',
          targetId: sanitized.id,
          targetLabel: sanitized.label,
          previousValue: `${old.feeDh} DH (${old.active ? 'active' : 'inactive'})`,
          newValue: `${sanitized.feeDh} DH (${sanitized.active ? 'active' : 'inactive'})`,
          effectiveFrom: effFrom,
          effectiveTo: effTo,
        });
      }
      return sanitized;
    });

    const cleanTiers = Array.isArray(incoming.b2bTiers)
      ? incoming.b2bTiers.map((t) => ({
          id: String(t.id),
          minUnits: Math.max(1, Number(t.minUnits) || 1),
          discountPct: Math.max(0, Math.min(60, Number(t.discountPct) || 0)),
          label: String(t.label ?? ''),
        }))
      : prev.b2bTiers;

    const cleanPromos = Array.isArray(incoming.promoCodes)
      ? incoming.promoCodes.map((p) => ({
          id: String(p.id),
          code: String(p.code ?? '').trim().toUpperCase(),
          discountPct: Math.max(0, Math.min(50, Number(p.discountPct) || 0)),
          effectiveFrom: String(p.effectiveFrom ?? effFrom).slice(0, 10),
          effectiveTo: String(p.effectiveTo ?? '2027-12-31').slice(0, 10),
          active: Boolean(p.active),
          minSubtotalDh: p.minSubtotalDh !== undefined ? Math.max(0, Number(p.minSubtotalDh) || 0) : undefined,
        }))
      : prev.promoCodes;

    store.pricing = {
      version: prev.version + 1,
      currency: 'MAD',
      effectiveFrom: effFrom,
      effectiveTo: effTo,
      plates: cleanPlates,
      accessories: cleanAccessories,
      deliveryZones: cleanZones,
      b2bTiers: cleanTiers,
      promoCodes: cleanPromos,
      installationOujdaFeeDh: Math.max(0, Number(incoming.installationOujdaFeeDh ?? prev.installationOujdaFeeDh)),
      installationOujdaActive: Boolean(incoming.installationOujdaActive ?? prev.installationOujdaActive),
      history: [...newHistory, ...prev.history].slice(0, 200),
    };

    recordAudit({
      actor,
      role,
      category: 'pricing',
      action: `Mise à jour grille tarifaire v${store.pricing.version}`,
      target: `${newHistory.length} changement(s)`,
      details: `Effet du ${effFrom}${effTo ? ` au ${effTo}` : ''}. Les snapshots des commandes existantes demeurent figés.`,
      severity: 'warning',
    });

    res.json({ pricing: store.pricing, changedCount: newHistory.length });
  });

  // ---- ADMIN: PLATFORM SETTINGS ----
  app.get('/api/admin/settings', requireAuth, (_req, res) => {
    res.json({ settings: store.settings });
  });

  app.put('/api/admin/settings', requireAuth, requireRoles(['admin']), async (req: AuthRequest, res) => {
    const incoming = req.body?.settings as Partial<PlatformSettings> | undefined;
    if (!incoming) {
      res.status(400).json({ error: 'Paramètres manquants.' });
      return;
    }
    const nextIntegrations = incoming.integrations ?? store.settings.integrations;
    const [notifOk, dropOk] = await Promise.all([
      isValidWebhookUrl(nextIntegrations.notificationsWebhookUrl),
      isValidWebhookUrl(nextIntegrations.dropshippingWebhookUrl),
    ]);
    if (!notifOk || !dropOk) {
      res.status(400).json({
        error: 'URL de webhook invalide (seules les adresses HTTP/HTTPS publiques sont autorisées).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    store.settings = {
      general: { ...store.settings.general, ...(incoming.general ?? {}), currency: 'MAD' },
      billing: {
        ...store.settings.billing,
        ...(incoming.billing ?? {}),
        vatRatePct: Math.max(0, Math.min(30, Number(incoming.billing?.vatRatePct ?? store.settings.billing.vatRatePct))),
      },
      legal: {
        ...store.settings.legal,
        ...(incoming.legal ?? {}),
        kycRetentionDays: Math.max(7, Math.min(365, Number(incoming.legal?.kycRetentionDays ?? store.settings.legal.kycRetentionDays))),
      },
      integrations: {
        ...store.settings.integrations,
        ...nextIntegrations,
        whatsappAutoSendWired: false, // Honest: no real WhatsApp Business API webhook wired in this build
      },
      updatedAt: nowIso,
      updatedBy: req.session!.displayName,
    };

    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'settings',
      action: 'Mise à jour paramètres plateforme',
      target: '/admin/settings',
      details: `Maintenance : ${store.settings.general.maintenanceMode ? 'active' : 'inactive'} · Rétention KYC : ${store.settings.legal.kycRetentionDays} j.`,
      severity: 'info',
    });

    res.json({ settings: store.settings });
  });

  // ---- ADMIN: RBAC ACCOUNTS ----
  app.get('/api/admin/accounts', requireAuth, requireRoles(['admin', 'readonly']), (_req, res) => {
    res.json({ accounts: store.accounts });
  });

  app.post('/api/admin/accounts', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const displayName = String(req.body?.displayName ?? '').trim();
    const role: AdminRole =
      req.body?.role === 'admin' || req.body?.role === 'operator_kyc' || req.body?.role === 'readonly'
        ? req.body.role
        : 'readonly';
    if (!email.includes('@') || !displayName) {
      res.status(400).json({ error: 'Nom et e-mail valides requis.' });
      return;
    }
    if (store.accounts.some((a) => a.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Un compte existe déjà avec cet e-mail.' });
      return;
    }
    const created: AdminAccountRecord = {
      id: `acc-${crypto.randomBytes(4).toString('hex')}`,
      email,
      displayName: displayName.slice(0, 80),
      role,
      active: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    store.accounts.push(created);
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'rbac',
      action: 'Création compte Back-Office',
      target: email,
      details: `Rôle attribué : ${role}.`,
      severity: 'success',
    });
    res.status(201).json({ account: created });
  });

  app.patch('/api/admin/accounts/:id', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const account = store.accounts.find((a) => a.id === req.params.id);
    if (!account) {
      res.status(404).json({ error: 'Compte introuvable.' });
      return;
    }
    if (account.id === req.session!.sub && req.body?.active === false) {
      res.status(400).json({ error: 'Vous ne pouvez pas révoquer votre propre compte actif.' });
      return;
    }
    const prevRole = account.role;
    const prevActive = account.active;
    if (req.body?.role === 'admin' || req.body?.role === 'operator_kyc' || req.body?.role === 'readonly') {
      account.role = req.body.role;
    }
    if (typeof req.body?.active === 'boolean') {
      account.active = req.body.active;
    }
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'rbac',
      action: account.active ? 'Modification rôle RBAC' : 'Révocation d’accès',
      target: account.email,
      details: `Rôle ${prevRole} → ${account.role} · Statut ${prevActive ? 'actif' : 'révoqué'} → ${account.active ? 'actif' : 'révoqué'}.`,
      severity: account.active ? 'warning' : 'danger',
    });
    res.json({ account });
  });

  // ---- ADMIN: ORDER OPS + KYC ----
  app.get('/api/admin/orders', requireAuth, (req, res) => {
    const status = String(req.query.status ?? 'all');
    const city = String(req.query.city ?? 'all').toLowerCase();
    const customerType = String(req.query.type ?? 'all');
    const q = String(req.query.q ?? '').trim().toLowerCase();

    const filtered = store.orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false;
      if (city !== 'all' && o.customer.city.toLowerCase() !== city) return false;
      if (customerType === 'b2b' && !o.isB2b) return false;
      if (customerType === 'b2c' && o.isB2b) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customer.phone.toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        o.customer.city.toLowerCase().includes(q)
      );
    });
    res.json({ orders: filtered, totalCount: store.orders.length });
  });

  app.post('/api/admin/orders/:id/transition', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const nextStatus = req.body?.status as OrderOpsStatus;
    const note = typeof req.body?.note === 'string' ? req.body.note : undefined;
    const check = validateOrderTransition(order, nextStatus, req.session!.role, note);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    const nowIso = new Date().toISOString();
    const prevStatus = order.status;
    order.status = nextStatus;
    order.updatedAt = nowIso;
    order.statusHistory.push(
      buildTransitionEntry(prevStatus, nextStatus, req.session!.displayName, req.session!.role, note, nowIso)
    );
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'orders',
      action: `Transition ${prevStatus} → ${nextStatus}`,
      target: order.id,
      details: note ? `Motif / note : ${note}` : 'Transition validée par la machine à états serveur.',
      severity: nextStatus === 'rejected' || nextStatus === 'cancelled' ? 'danger' : 'success',
    });
    res.json({ order });
  });

  app.patch('/api/admin/orders/:id/tracking', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const carrier = req.body?.carrier;
    if (carrier === 'AMANA' || carrier === 'Cathedis (Cat)' || carrier === 'Lux Livraison') {
      order.carrier = carrier;
    }
    if (typeof req.body?.parcelNumber === 'string') {
      order.parcelNumber = req.body.parcelNumber.trim().slice(0, 64) || 'EN-ATTENTE';
    }
    order.updatedAt = new Date().toISOString();
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'orders',
      action: 'Mise à jour suivi transporteur',
      target: order.id,
      details: `${order.carrier} · ${order.parcelNumber}`,
      severity: 'info',
    });
    res.json({ order });
  });

  // Honest WhatsApp link endpoint (never claims auto-send)
  app.get('/api/admin/orders/:id/whatsapp-link', requireAuth, (req, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const target = req.query.target === 'workshop' ? store.settings.general.officialWhatsapp : order.customer.phone;
    const link = buildHonestWhatsAppLink(target, order);
    res.json({
      ...link,
      webhookConfigured: store.settings.integrations.notificationsWebhookActive,
      notice: 'Aucun envoi automatique WhatsApp n’a été déclenché : ce lien ouvre la conversation pré-remplie.',
    });
  });

  // Private KYC upload (for testing / operator re-upload)
  app.post('/api/admin/orders/:id/kyc/upload', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const mime = String(req.body?.mimeType ?? '');
    const fileName = String(req.body?.fileName ?? 'document');
    const b64 = String(req.body?.contentBase64 ?? '');
    if (!(ALLOWED_KYC_MIME_TYPES as readonly string[]).includes(mime)) {
      res.status(400).json({ error: 'Type MIME non autorisé (JPG, PNG, PDF uniquement).' });
      return;
    }
    const bytes = Buffer.from(b64, 'base64');
    if (bytes.length === 0 || bytes.length > MAX_KYC_BYTES) {
      res.status(400).json({ error: 'Taille de fichier invalide (max 10 Mo).' });
      return;
    }
    if (!verifyMagicBytes(bytes, mime)) {
      res.status(400).json({ error: 'Signature binaire non conforme au format déclaré.' });
      return;
    }
    const ext = mime === 'application/pdf' ? 'pdf' : mime === 'image/png' ? 'png' : 'jpg';
    const storageKey = `${order.id}-${crypto.randomBytes(8).toString('hex')}.${ext}`;
    const dest = resolveVaultPath(storageKey);
    if (!dest) {
      res.status(400).json({ error: 'Nom de stockage refusé.' });
      return;
    }
    if (allowDisk) {
      fs.writeFileSync(dest, bytes);
    }
    const nowIso = new Date().toISOString();
    order.kycDocument = {
      id: `kyc-${crypto.randomBytes(6).toString('hex')}`,
      originalName: path.basename(fileName).slice(0, 120),
      mimeType: mime,
      sizeBytes: bytes.length,
      storageKey,
      status: 'uploaded',
      uploadedAt: nowIso,
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      deletedAt: null,
    };
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Dépôt coffre privé KYC',
      target: order.id,
      details: `${order.kycDocument.originalName} (${mime}, ${bytes.length} octets) stocké hors racine publique.`,
      severity: 'info',
    });
    res.status(201).json({ order });
  });

  // Issue short-lived signed temporary URL (120s TTL) for private KYC vault access
  app.post('/api/admin/orders/:id/kyc/signed-url', requireAuth, requireRoles(['admin', 'operator_kyc']), async (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === 'deleted') {
      res.status(404).json({ error: 'Aucun document KYC disponible pour cette commande.' });
      return;
    }
    const ttlSeconds = 120;
    const expiresAt = Date.now() + ttlSeconds * 1000;
    const token = await signToken({
      orderId: order.id,
      docId: order.kycDocument.id,
      storageKey: order.kycDocument.storageKey,
      exp: expiresAt,
    });
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Accès URL temporaire signée KYC',
      target: order.id,
      details: `Lien privé émis (validité ${ttlSeconds}s, aucun bucket public).`,
      severity: 'info',
    });
    res.json({
      url: `/api/kyc/signed/${token}`,
      expiresAt: new Date(expiresAt).toISOString(),
      ttlSeconds,
    });
  });

  // Serve private file ONLY with valid HMAC token (direct KYC, network order KYC, or partner verification doc)
  app.get('/api/kyc/signed/:token', async (req, res) => {
    const payload = await verifyToken<{
      kind?: 'direct_kyc' | 'network_kyc' | 'partner_doc' | 'carte_grise_file';
      orderId: string;
      docId: string;
      storageKey: string;
      exp: number;
    }>(req.params.token);
    if (!payload) {
      res.status(403).json({ error: 'Lien signé invalide ou expiré.' });
      return;
    }

    let docMeta: { originalName: string; mimeType: string; status: string; storageKey: string } | null = null;
    let label = payload.orderId;

    if (payload.kind === 'carte_grise_file') {
      const dossier = cgStoreRef?.dossiers.find((d) => d.id === payload.orderId);
      const file =
        dossier?.rectoFile?.id === payload.docId
          ? dossier.rectoFile
          : dossier?.versoFile?.id === payload.docId
            ? dossier.versoFile
            : dossier?.fileHistory.find((f) => f.id === payload.docId);
      if (dossier && file && !file.purgedAt) {
        docMeta = file;
        label = `${dossier.id} (${file.side} v${file.version})`;
      }
    } else if (payload.kind === 'network_kyc') {
      const nOrder = netStoreRef?.orders.find((o) => o.id === payload.orderId);
      if (nOrder?.kycDocument && nOrder.kycDocument.id === payload.docId && nOrder.kycDocument.status !== 'purged') {
        docMeta = nOrder.kycDocument;
        label = nOrder.id;
      }
    } else if (payload.kind === 'partner_doc') {
      const partner = netStoreRef?.partners.find((p) => p.id === payload.orderId);
      const pDoc = partner?.verificationDocs.find((d) => d.id === payload.docId);
      if (partner && pDoc && pDoc.status !== 'purged') {
        docMeta = pDoc;
        label = partner.id;
      }
    } else {
      const order = store.orders.find((o) => o.id === payload.orderId);
      if (order?.kycDocument && order.kycDocument.id === payload.docId && order.kycDocument.status !== 'deleted') {
        docMeta = order.kycDocument;
        label = order.id;
      }
    }

    if (!docMeta || docMeta.storageKey !== payload.storageKey) {
      res.status(404).json({ error: 'Document supprimé ou introuvable.' });
      return;
    }
    const resolved = resolveVaultPath(payload.storageKey);
    if (!resolved || !allowDisk || !fs.existsSync(resolved)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'private, no-store');
      res.send(
        `BLAKTY Coffre-fort privé (mode démonstration local)\nRéférence : ${label}\nFichier : ${docMeta.originalName}\nStatut : ${docMeta.status}\nNote : Aucune pièce réelle stockée sur disque pour ce dossier de démonstration.`
      );
      return;
    }
    res.setHeader('Content-Type', docMeta.mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Content-Disposition', `inline; filename="${docMeta.originalName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`);
    res.sendFile(resolved);
  });

  // Verify / Reject KYC document (mandatory reason on reject)
  app.post('/api/admin/orders/:id/kyc/decision', requireAuth, requireRoles(['admin', 'operator_kyc']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument || order.kycDocument.status === 'deleted') {
      res.status(404).json({ error: 'Document KYC introuvable ou déjà purgé.' });
      return;
    }
    const decision = req.body?.decision;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (decision !== 'verified' && decision !== 'rejected') {
      res.status(400).json({ error: 'Décision invalide (verified ou rejected).' });
      return;
    }
    if (decision === 'rejected' && reason.length < 4) {
      res.status(400).json({ error: 'Motif obligatoire pour rejeter une carte grise (min 4 caractères).' });
      return;
    }
    const nowIso = new Date().toISOString();
    order.kycDocument.status = decision;
    order.kycDocument.reviewedBy = req.session!.displayName;
    order.kycDocument.reviewedAt = nowIso;
    order.kycDocument.rejectionReason = decision === 'rejected' ? reason : null;
    if (decision === 'verified' && order.status === 'kyc_pending') {
      order.statusHistory.push(
        buildTransitionEntry(order.status, 'kyc_verified', req.session!.displayName, req.session!.role, 'Carte grise vérifiée', nowIso)
      );
      order.status = 'kyc_verified';
    } else if (decision === 'rejected' && (order.status === 'kyc_pending' || order.status === 'submitted')) {
      order.statusHistory.push(
        buildTransitionEntry(order.status, 'rejected', req.session!.displayName, req.session!.role, reason, nowIso)
      );
      order.status = 'rejected';
    }
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: decision === 'verified' ? 'Carte grise vérifiée' : 'Carte grise rejetée',
      target: order.id,
      details: decision === 'rejected' ? `Motif : ${reason}` : 'Contrôle humain validé.',
      severity: decision === 'verified' ? 'success' : 'danger',
    });
    res.json({ order });
  });

  // Purge / archive KYC document (Admin only)
  app.post('/api/admin/orders/:id/kyc/purge', requireAuth, requireRoles(['admin']), (req: AuthRequest, res) => {
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order || !order.kycDocument) {
      res.status(404).json({ error: 'Document introuvable.' });
      return;
    }
    const resolved = resolveVaultPath(order.kycDocument.storageKey);
    if (allowDisk && resolved && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    const nowIso = new Date().toISOString();
    order.kycDocument.status = 'deleted';
    order.kycDocument.deletedAt = nowIso;
    order.updatedAt = nowIso;
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'kyc',
      action: 'Purge KYC (Loi 09-08)',
      target: order.id,
      details: `Pièce supprimée conformément à la politique de rétention (${store.settings.legal.kycRetentionDays} jours).`,
      severity: 'warning',
    });
    res.json({ order });
  });

  // ---- AUDIT LOG & EXPORTS ----
  app.get('/api/admin/audit', requireAuth, (req, res) => {
    const category = String(req.query.category ?? 'all');
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const filtered = store.auditLogs.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.details.toLowerCase().includes(q)
      );
    });
    res.json({ logs: filtered });
  });

  app.get('/api/admin/export/:resource', requireAuth, requireRoles(['admin', 'operator_kyc', 'readonly']), (req: AuthRequest, res) => {
    const resource = req.params.resource;
    const format = req.query.format === 'json' ? 'json' : 'csv';
    recordAudit({
      actor: req.session!.displayName,
      role: req.session!.role,
      category: 'export',
      action: `Export ${resource} (${format.toUpperCase()})`,
      target: resource,
      details: 'Export généré depuis le Back-Office (protection formules CSV active).',
      severity: 'info',
    });
    if (resource === 'orders') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-commandes.json"');
        res.json(store.orders);
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-commandes.csv"');
      res.send(exportOrdersToCsv(store.orders));
      return;
    }
    if (resource === 'pricing-history') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-historique-tarifs.json"');
        res.json(store.pricing.history);
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-historique-tarifs.csv"');
      res.send(exportPricingHistoryToCsv(store.pricing.history));
      return;
    }
    res.status(404).json({ error: 'Ressource exportable inconnue.' });
  });

  const isAdminTokenActive = (payload: { sub: string; role?: string }) => {
    const account = store.accounts.find((a) => a.id === payload.sub);
    return Boolean(account && account.active && ['admin', 'operator_kyc', 'readonly'].includes(account.role));
  };

  const netStoreRef = mountPartnerNetworkRoutes({
    app,
    dataDir,
    vaultDir,
    allowDisk,
    allowPilotDemoAuth,
    signToken,
    verifyToken,
    resolveVaultPath,
    recordAudit,
    isAdminTokenActive: (payload) => {
      const account = store.accounts.find((a) => a.id === payload.sub);
      return Boolean(account && account.active && account.role === 'admin');
    },
  }).netStore;

  const cgStoreRef: CarteGriseStore = mountCarteGriseRoutes({
    app,
    allowDisk,
    signToken,
    verifyToken,
    isAdminTokenActive,
    resolveVaultPath,
    requireAuth,
    requireRoles,
    getRetentionDays: () => store.settings.legal.kycRetentionDays,
    recordAudit,
  }).cgStore;

  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => netStoreRef.partners,
  });

  // Global error handler — never leak stack traces in production (AUD-21)
  app.use((err: Error & { status?: number; type?: string }, req: AuthRequest, res: Response, _next: NextFunction) => {
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Charge utile trop volumineuse.' });
      return;
    }
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;
    logger.error({ requestId: req.requestId, status, err: err?.message }, 'unhandled_error');
    res.status(status).json({
      error: isProd && status >= 500 ? 'Erreur interne du serveur.' : err?.message || 'Erreur serveur.',
      requestId: req.requestId,
    });
  });

  return { app, store, netStore: netStoreRef, cgStore: cgStoreRef };
}
