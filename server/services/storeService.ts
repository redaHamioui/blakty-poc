/**
 * Store initialization, JSON persistence, audit logging, and vault path resolution service.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  JwtTokenService,
  hashSecretScrypt,
  logger,
  resolveRetentionKycDays,
} from "../security.ts";
import {
  COMPLIANCE_NON_AFFILIATION_NOTICE,
} from "../../packages/contracts/compliance.ts";
import { buildTransitionEntry } from "../../packages/contracts/orderWorkflow.ts";
import {
  DEFAULT_EXTENDED_PRICING,
  calculateAuthoritativePriceSnapshot,
} from "../../packages/contracts/pricingEngine.ts";
import type {
  AdminAccountRecord,
  ExtendedPricingConfig,
  PlatformSettings,
  ServerAuditEntry,
  ServerOrderRecord,
} from "../../packages/contracts/types/adminPlatform.ts";

export interface ServerStore {
  initialized: boolean;
  pricing: ExtendedPricingConfig;
  settings: PlatformSettings;
  accounts: AdminAccountRecord[];
  credentials: Array<{
    accountId: string;
    email: string;
    salt: string;
    passwordHash: string;
  }>;
  orders: ServerOrderRecord[];
  auditLogs: ServerAuditEntry[];
}

export interface BlaktyServerOptions {
  dataDir?: string;
  allowInMemoryOnly?: boolean;
  adminPasscode?: string;
  sessionSecret?: string;
  allowPilotDemoAuth?: boolean;
  enableBootstrap?: boolean;
  retentionKycDays?: number;
}

export function defaultPlatformSettings(): PlatformSettings {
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

export function seedOrders(pricing: ExtendedPricingConfig, settings: PlatformSettings): ServerOrderRecord[] {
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

export function hashPasswordScrypt(password: string, salt?: string): { salt: string; hash: string } {
  const realSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return { salt: realSalt, hash: derived };
}

export function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function createStoreContext(options: BlaktyServerOptions = {}) {
  const isProd = process.env.NODE_ENV === "production";
  const dataDir = path.resolve(options.dataDir ?? path.join(process.cwd(), ".blakty-data"));
  const vaultDir = path.resolve(dataDir, "kyc-vault");
  const storePath = path.resolve(dataDir, "store.json");
  const allowDisk = !options.allowInMemoryOnly;

  const rawSessionSecret = (options.sessionSecret ?? process.env.SESSION_SECRET ?? "").trim();
  if (isProd && !rawSessionSecret) {
    throw new Error(
      "FATAL: SESSION_SECRET est obligatoire lorsque NODE_ENV=production. Définissez cette variable dans votre gestionnaire de secrets."
    );
  }
  const sessionSecret = rawSessionSecret || crypto.randomBytes(32).toString("hex");
  const jwtService = new JwtTokenService(sessionSecret);

  const retentionCfg =
    options.retentionKycDays !== undefined
      ? { days: options.retentionKycDays, source: "env" as const, legalStatus: "TODO_LEGAL" as const }
      : resolveRetentionKycDays();
  if (retentionCfg.source === "todo_legal_dev_unset") {
    logger.warn("RETENTION_KYC_DAYS non défini (TODO_LEGAL) — requis en production.");
  }
  const effectiveRetentionDays = retentionCfg.days;

  const envPasscode = options.adminPasscode ?? process.env.ADMIN_PASSCODE ?? "";
  const envPasscodeHashed = envPasscode.trim() ? hashSecretScrypt(envPasscode) : null;
  const allowPilotDemoAuth =
    options.allowPilotDemoAuth ??
    (process.env.ENABLE_PILOT_DEMO_AUTH === "true" && !isProd);
  const enableBootstrap =
    options.enableBootstrap ??
    (!isProd || process.env.ENABLE_BOOTSTRAP === "true");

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

  function isAdminTokenActive(payload: { sub: string; role?: string }): boolean {
    const account = store.accounts.find((a) => a.id === payload.sub);
    return Boolean(account && account.active);
  }

  return {
    isProd,
    dataDir,
    vaultDir,
    allowDisk,
    effectiveRetentionDays,
    envPasscodeHashed,
    allowPilotDemoAuth,
    enableBootstrap,
    store,
    jwtService,
    persistStore,
    recordAudit,
    signToken,
    verifyToken,
    resolveVaultPath,
    isAdminTokenActive,
  };
}

export type StoreContext = ReturnType<typeof createStoreContext>;
