import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, NextFunction, Request, Response } from 'express';
import { PinAttemptLimiter, hashSecretScrypt, verifySecretScrypt } from './security.ts';
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  sanitizeCsvCell,
  verifyMagicBytes,
} from '../packages/contracts/orderWorkflow.ts';
import {
  DEFAULT_PILOT_CONFIG,
  MOCK_PILOT_PARTNERS,
  buildPublicPartnerCard,
  computeImmutableCommissionSnapshot,
  computePartnerQuote,
  deterministicSnapshotHash,
  exportCommissionLedgerToCsv,
  haversineDistanceKm,
  rankEligiblePartnersForOrder,
  validateNetworkTransition,
} from '../packages/contracts/partnerNetworkEngine.ts';
import type { PlateFormatId } from '../packages/contracts/types/order.ts';
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  NetworkOrderRecord,
  NetworkOrderStatus,
  NetworkUserRole,
  OrderRoutingMode,
  PartnerRecord,
  PartnerReviewRecord,
  PartnerServiceFlag,
  PartnerStatus,
  PilotRolloutConfig,
} from '../packages/contracts/types/partnerNetwork.ts';

interface NetworkCredential {
  userId: string;
  email: string;
  displayName: string;
  role: NetworkUserRole;
  partnerId: string | null;
  salt: string;
  passwordHash: string;
}

export interface NetworkStore {
  config: PilotRolloutConfig;
  partners: PartnerRecord[];
  orders: NetworkOrderRecord[];
  offers: DispatchOfferRecord[];
  ledger: CommissionLedgerEntry[];
  reviews: PartnerReviewRecord[];
  credentials: NetworkCredential[];
}

interface NetworkSessionPayload {
  sub: string;
  email: string;
  displayName: string;
  role: NetworkUserRole;
  partnerId: string | null;
  typ?: 'network' | 'admin';
  exp: number;
}

export interface PartnerNetworkMountDeps {
  app: Express;
  dataDir: string;
  vaultDir: string;
  allowDisk: boolean;
  allowPilotDemoAuth: boolean;
  signToken: (payload: object) => Promise<string>;
  verifyToken: <T extends object>(token: string) => Promise<T | null>;
  resolveVaultPath: (storageKey: string) => string | null;
  recordAudit: (entry: {
    actor: string;
    role: 'admin' | 'operator_kyc' | 'readonly' | 'system';
    category: 'orders' | 'kyc' | 'pricing' | 'settings' | 'rbac' | 'export';
    action: string;
    target: string;
    details: string;
    severity: 'info' | 'warning' | 'danger' | 'success';
  }) => unknown;
  isAdminTokenActive: (payload: { sub: string; role?: string }) => boolean;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const realSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return { salt: realSalt, hash };
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function safePhoneDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

function makeOrderWaLink(phone: string, text: string): { url: string; autoSent: false } {
  let digits = safePhoneDigits(phone);
  if (digits.startsWith('00212')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = `212${digits.slice(1)}`;
  return {
    url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
    autoSent: false,
  };
}

function createInitialNetworkStore(): NetworkStore {
  const now = '2026-12-27T12:00:00.000Z';
  const partners = structuredClone(MOCK_PILOT_PARTNERS);
  const sampleOrder: NetworkOrderRecord = {
    id: 'NET-2026-501',
    idempotencyKey: 'mock-seed-501',
    dataOrigin: 'MOCK_PILOT_DATA',
    routingMode: 'smart_match',
    status: 'COMPLETED',
    customerUserId: 'usr-mock-cust-1',
    customerName: 'Client Pilote Oujda (MOCK)',
    customerPhone: '+212600009001',
    city: 'Oujda',
    address: 'Avenue Mohammed V, Oujda (donnée fictive)',
    customerLocation: { lat: 34.684, lng: -1.912 },
    plate: {
      format: 'car-front',
      number: '48120',
      arabicLetter: 'أ',
      prefectureCode: 48,
      quantityMode: 'pair',
    },
    fulfillmentService: 'installation',
    kycRequired: false,
    kycDocument: null,
    assignedPartnerId: 'prt-oujda-oriental',
    assignedPartnerTradeName: 'Atelier Gravure Al-Maghreb (PILOT)',
    rankedCandidateIds: ['prt-oujda-oriental', 'prt-oujda-elqods'],
    handoffPin: null,
    ...(() => {
      const { salt, hash } = hashSecretScrypt('4812');
      return { handoffPinHash: hash, handoffPinSalt: salt };
    })(),
    pricingSnapshot: {
      plateManufacturingDh: 176,
      serviceFeeDh: 35,
      orderTotalDh: 211,
      currency: 'MAD',
      pricingVersion: 1,
      snapshotHash: deterministicSnapshotHash('NET-2026-501|211|prt-oujda-oriental'),
      lockedAt: now,
    },
    commissionSnapshot: computeImmutableCommissionSnapshot({
      ledgerId: 'LDG-MOCK-501',
      orderId: 'NET-2026-501',
      partnerId: 'prt-oujda-oriental',
      orderTotalDh: 211,
      commissionRatePct: 12,
      lockedAt: now,
    }),
    transitionHistory: [
      { from: null, to: 'REQUESTED', at: now, actor: 'Client Pilote (MOCK)', role: 'customer' },
      { from: 'REQUESTED', to: 'OFFERED', at: now, actor: 'Smart Match', role: 'system' },
      { from: 'OFFERED', to: 'ACCEPTED', at: now, actor: 'Atelier Al-Maghreb (MOCK)', role: 'partner' },
      { from: 'ACCEPTED', to: 'IN_PRODUCTION', at: now, actor: 'Atelier Al-Maghreb (MOCK)', role: 'partner' },
      { from: 'IN_PRODUCTION', to: 'READY', at: now, actor: 'Atelier Al-Maghreb (MOCK)', role: 'partner' },
      { from: 'READY', to: 'COMPLETED', at: now, actor: 'Atelier Al-Maghreb (MOCK)', role: 'partner', note: 'Remise confirmée (MOCK)' },
    ],
    dispute: null,
    reviewId: null,
    createdAt: now,
    updatedAt: now,
    completedAt: now,
  };

  const sampleLedger: CommissionLedgerEntry = {
    ...sampleOrder.commissionSnapshot!,
    dataOrigin: 'MOCK_PILOT_DATA',
    orderRef: sampleOrder.id,
    partnerTradeName: sampleOrder.assignedPartnerTradeName!,
    settlementStatus: 'accrued',
    settledAt: null,
    settledBy: null,
    disputeNote: null,
    createdAt: now,
  };

  const sampleOffer: DispatchOfferRecord = {
    id: 'OFR-MOCK-501',
    orderId: sampleOrder.id,
    partnerId: 'prt-oujda-oriental',
    partnerTradeName: sampleOrder.assignedPartnerTradeName!,
    attemptOrder: 1,
    rankScore: 91,
    distanceKm: 0.42,
    quotedTotalDh: 211,
    estimatedEtaMinutes: 45,
    status: 'ACCEPTED',
    offeredAt: now,
    expiresAt: '2026-12-27T12:05:00.000Z',
    respondedAt: now,
    declineReason: null,
  };

  return {
    config: structuredClone(DEFAULT_PILOT_CONFIG),
    partners,
    orders: [sampleOrder],
    offers: [sampleOffer],
    ledger: [sampleLedger],
    reviews: [],
    credentials: [],
  };
}

function validLatLng(loc: unknown): { lat: number; lng: number } | null {
  if (!loc || typeof loc !== 'object') return null;
  const lat = Number((loc as { lat?: unknown }).lat);
  const lng = Number((loc as { lng?: unknown }).lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 20 || lat > 37 || lng < -18 || lng > 0) return null; // Morocco bounds
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

function saveBase64DocToVault(params: {
  base64: string;
  originalName: string;
  mimeType: string;
  prefix: string;
  allowDisk: boolean;
  resolveVaultPath: (key: string) => string | null;
}): { ok: true; storageKey: string; sizeBytes: number; originalName: string } | { ok: false; error: string } {
  const mime = params.mimeType.trim().toLowerCase();
  if (!ALLOWED_KYC_MIME_TYPES.includes(mime as (typeof ALLOWED_KYC_MIME_TYPES)[number])) {
    return { ok: false, error: 'Format non autorisé. Utilisez JPG, PNG ou PDF uniquement.' };
  }
  const cleanB64 = params.base64.includes(',') ? params.base64.split(',')[1] : params.base64;
  const buf = Buffer.from(cleanB64, 'base64');
  if (buf.length === 0) return { ok: false, error: 'Fichier vide.' };
  if (buf.length > MAX_KYC_BYTES) {
    return { ok: false, error: 'Fichier trop volumineux (max 10 Mo).' };
  }
  if (!verifyMagicBytes(new Uint8Array(buf.subarray(0, 16)), mime)) {
    return { ok: false, error: 'Signature binaire (magic bytes) invalide pour ce type MIME.' };
  }
  const ext = mime === 'application/pdf' ? '.pdf' : mime === 'image/png' ? '.png' : '.jpg';
  const storageKey = `${params.prefix}-${crypto.randomUUID()}${ext}`;
  if (params.allowDisk) {
    const dest = params.resolveVaultPath(storageKey);
    if (!dest) return { ok: false, error: 'Chemin coffre-fort invalide.' };
    fs.writeFileSync(dest, buf);
  }
  return {
    ok: true,
    storageKey,
    sizeBytes: buf.length,
    originalName: path.basename(params.originalName || `doc${ext}`).slice(0, 120),
  };
}

export function mountPartnerNetworkRoutes(deps: PartnerNetworkMountDeps) {
  const {
    app,
    dataDir,
    allowDisk,
    allowPilotDemoAuth,
    signToken,
    verifyToken,
    resolveVaultPath,
    recordAudit,
    isAdminTokenActive,
  } = deps;

  const stripOrderSecrets = (order: NetworkOrderRecord): Omit<NetworkOrderRecord, 'handoffPinHash' | 'handoffPinSalt'> => {
    const { handoffPinHash: _h, handoffPinSalt: _s, ...safe } = order;
    return safe;
  };

  const storePath = path.resolve(dataDir, 'network-store.json');
  let netStore: NetworkStore = createInitialNetworkStore();

  if (allowDisk && fs.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8')) as Partial<NetworkStore>;
      if (parsed && Array.isArray(parsed.partners) && Array.isArray(parsed.orders)) {
        netStore = {
          ...netStore,
          ...parsed,
          offers: Array.isArray(parsed.offers) ? parsed.offers : [],
          ledger: Array.isArray(parsed.ledger) ? parsed.ledger : [],
          reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
          credentials: Array.isArray(parsed.credentials) ? parsed.credentials : [],
        };
      }
    } catch {
      // Keep clean initial mock pilot store
    }
  }

  function persist() {
    if (!allowDisk) return;
    fs.writeFileSync(storePath, JSON.stringify(netStore, null, 2), 'utf8');
  }

  interface NetReq extends Request {
    netSession?: NetworkSessionPayload;
  }

  const pinLimiter = new PinAttemptLimiter(5, 15 * 60 * 1000);

  function requireNetworkAuth(roles?: NetworkUserRole[]) {
    return async (req: NetReq, res: Response, next: NextFunction) => {
      const header = req.headers.authorization ?? '';
      const match = header.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        res.status(401).json({ error: 'Authentification requise.' });
        return;
      }
      const raw = await verifyToken<NetworkSessionPayload & { role?: string }>(match[1]);
      if (!raw) {
        res.status(401).json({ error: 'Session invalide ou expirée.' });
        return;
      }
      // Accept main admin tokens from /api/auth/login or /api/auth/setup
      if (raw.typ !== 'network' && raw.role === 'admin' && isAdminTokenActive(raw)) {
        const mapped: NetworkSessionPayload = {
          sub: raw.sub,
          email: raw.email,
          displayName: raw.displayName,
          role: 'admin',
          partnerId: null,
          typ: 'admin',
          exp: raw.exp,
        };
        if (roles && !roles.includes(mapped.role)) {
          res.status(403).json({ error: 'Permission insuffisante.' });
          return;
        }
        req.netSession = mapped;
        next();
        return;
      }

      if (raw.typ !== 'network') {
        res.status(403).json({ error: 'Rôle insuffisant pour le réseau partenaire.' });
        return;
      }
      if (roles && !roles.includes(raw.role)) {
        res.status(403).json({ error: `Permission insuffisante (rôle : ${raw.role}).` });
        return;
      }
      if (raw.role === 'partner') {
        const partner = netStore.partners.find((p) => p.id === raw.partnerId);
        if (!partner) {
          res.status(403).json({ error: 'Compte partenaire introuvable.' });
          return;
        }
      }
      req.netSession = raw;
      next();
    };
  }

  function createOfferForOrder(
    order: NetworkOrderRecord,
    candidateIds: string[],
    attemptOrder: number,
    nowMs: number = Date.now()
  ): DispatchOfferRecord | null {
    const maxIdx = Math.min(candidateIds.length, netStore.config.maxCascadeAttempts);
    let chosenPartner: PartnerRecord | null = null;
    let chosenAttempt = attemptOrder;
    let chosenQuote: ReturnType<typeof computePartnerQuote> = null;

    for (let idx = attemptOrder - 1; idx < maxIdx; idx++) {
      const pid = candidateIds[idx];
      if (!pid) continue;
      const partner = netStore.partners.find((p) => p.id === pid);
      if (
        !partner ||
        partner.status !== 'ACTIVE_PARTNER' ||
        partner.dispatchPaused ||
        !partner.isOpenManual ||
        partner.todayOrderCount >= partner.dailyCapacity
      ) {
        continue;
      }
      const quote = computePartnerQuote(
        partner,
        order.plate.format,
        order.plate.quantityMode,
        order.fulfillmentService
      );
      if (!quote) continue;
      chosenPartner = partner;
      chosenAttempt = idx + 1;
      chosenQuote = quote;
      break;
    }

    if (!chosenPartner || !chosenQuote) return null;
    const partner = chosenPartner;
    const quote = chosenQuote;
    attemptOrder = chosenAttempt;

    const dist = order.customerLocation
      ? haversineDistanceKm(order.customerLocation, partner.location)
      : 0;
    const ttlMs = Math.max(30, netStore.config.defaultOfferTtlSeconds) * 1000;
    const offeredAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ttlMs).toISOString();

    const offer: DispatchOfferRecord = {
      id: `OFR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      orderId: order.id,
      partnerId: partner.id,
      partnerTradeName: partner.tradeName,
      attemptOrder,
      rankScore: Math.max(50, 96 - (attemptOrder - 1) * 7),
      distanceKm: dist,
      quotedTotalDh: quote.totalDh,
      estimatedEtaMinutes: quote.etaMinutes,
      status: 'OFFERED',
      offeredAt,
      expiresAt,
      respondedAt: null,
      declineReason: null,
    };
    netStore.offers.unshift(offer);
    order.status = 'OFFERED';
    order.assignedPartnerId = null;
    order.assignedPartnerTradeName = null;
    order.updatedAt = offeredAt;
    order.transitionHistory.push({
      from: 'REQUESTED',
      to: 'OFFERED',
      at: offeredAt,
      actor: 'Dispatch BLAKTY',
      role: 'system',
      note: `Offre #${attemptOrder} proposée à ${partner.tradeName} (expiration ${netStore.config.defaultOfferTtlSeconds}s).`,
    });
    return offer;
  }

  function sweepExpiredOffers(nowMs: number = Date.now()) {
    let changed = false;
    const openOffers = netStore.offers.filter(
      (o) => o.status === 'OFFERED' && new Date(o.expiresAt).getTime() <= nowMs
    );
    for (const offer of openOffers) {
      offer.status = 'EXPIRED';
      offer.respondedAt = new Date(nowMs).toISOString();
      changed = true;
      const order = netStore.orders.find((ord) => ord.id === offer.orderId);
      if (!order || order.status !== 'OFFERED') continue;
      order.transitionHistory.push({
        from: 'OFFERED',
        to: 'EXPIRED',
        at: new Date(nowMs).toISOString(),
        actor: 'Horloge Dispatch',
        role: 'system',
        note: `Offre #${offer.attemptOrder} (${offer.partnerTradeName}) expirée automatiquement.`,
      });
      // Cascade to next eligible candidate
      const nextAttempt = offer.attemptOrder + 1;
      const nextOffer = createOfferForOrder(order, order.rankedCandidateIds, nextAttempt, nowMs);
      if (!nextOffer) {
        order.status = 'EXPIRED';
        order.updatedAt = new Date(nowMs).toISOString();
        order.transitionHistory.push({
          from: 'EXPIRED',
          to: 'EXPIRED',
          at: new Date(nowMs).toISOString(),
          actor: 'Horloge Dispatch',
          role: 'system',
          note: 'Aucun autre partenaire éligible disponible pour la cascade.',
        });
      }
    }
    if (changed) persist();
    return changed;
  }

  /** Idempotently appends one immutable commission_ledger entry upon order completion. */
  function lockLedgerOnce(order: NetworkOrderRecord, actor: string): CommissionLedgerEntry | null {
    if (!order.assignedPartnerId) return null;
    const existing = netStore.ledger.find((l) => l.orderId === order.id);
    if (existing) {
      order.commissionSnapshot = existing;
      return existing;
    }
    const partner = netStore.partners.find((p) => p.id === order.assignedPartnerId);
    const rate = partner?.commissionRatePct ?? netStore.config.defaultCommissionRatePct;
    const lockedAt = new Date().toISOString();
    const ledgerId = `LDG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const snap = computeImmutableCommissionSnapshot({
      ledgerId,
      orderId: order.id,
      partnerId: order.assignedPartnerId,
      orderTotalDh: order.pricingSnapshot.orderTotalDh,
      commissionRatePct: rate,
      lockedAt,
    });
    const entry: CommissionLedgerEntry = {
      ...snap,
      dataOrigin: order.dataOrigin,
      orderRef: order.id,
      partnerTradeName: order.assignedPartnerTradeName ?? partner?.tradeName ?? 'Atelier',
      settlementStatus: 'accrued',
      settledAt: null,
      settledBy: null,
      disputeNote: null,
      createdAt: lockedAt,
    };
    netStore.ledger.unshift(entry);
    order.commissionSnapshot = snap;
    recordAudit({
      actor,
      role: 'system',
      category: 'pricing',
      action: 'Snapshot commission verrouillé',
      target: order.id,
      details: `Commission ${snap.commissionRatePct}% (${snap.commissionAmountDh} DH), net partenaire ${snap.partnerPayoutDh} DH (hash ${snap.snapshotHash}).`,
      severity: 'info',
    });
    return entry;
  }

  // ---- PUBLIC BROWSE (NO CARTE GRISE REQUIRED TO SEARCH PARTNERS) ----
  app.get('/api/network/config', (_req, res) => {
    res.json({ config: netStore.config });
  });

  app.get('/api/network/partners', (req, res) => {
    const city = String(req.query.city ?? '').trim().toLowerCase();
    const q = String(req.query.q ?? '').trim().toLowerCase();
    const format = String(req.query.format ?? '').trim() as PlateFormatId | '';
    const quantityMode = (String(req.query.quantityMode ?? 'pair') as 'single' | 'pair' | 'moto');
    const rawService = String(req.query.service ?? '').trim() as PartnerServiceFlag | '';
    const service: PartnerServiceFlag =
      rawService === 'delivery' || rawService === 'installation' ? rawService : 'pickup';
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const customerLocation = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;

    const list = netStore.partners
      .filter((p) => p.status === 'ACTIVE_PARTNER')
      .filter((p) => {
        if (city && city !== 'all' && p.city.trim().toLowerCase() !== city) return false;
        if (q) {
          const hay = `${p.tradeName} ${p.city} ${p.address}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (format && !p.formatRates.some((r) => r.format === format && r.enabled)) return false;
        if (rawService && !p.services[service]) return false;
        return true;
      })
      .map((p) =>
        buildPublicPartnerCard(p, {
          customerLocation,
          format: format || undefined,
          quantityMode,
          service,
          ignoreHoursForPilotDisplay: true,
        })
      )
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

    res.json({ partners: list, pilotConfig: netStore.config });
  });

  // ---- SELF-SERVE PARTNER ONBOARDING (FREE PILOT -> REGISTERED) ----
  app.post('/api/network/partners/register', async (req, res) => {
    const body = req.body ?? {};
    const tradeName = String(body.tradeName ?? '').trim();
    const legalName = String(body.legalName ?? '').trim();
    const registrationRef = String(body.registrationRef ?? '').trim();
    const city = String(body.city ?? '').trim();
    const address = String(body.address ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const whatsapp = String(body.whatsapp ?? phone).trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    const location = validLatLng(body.location);

    if (!tradeName || !legalName || !city || !address || !phone || !email) {
      res.status(400).json({ error: 'Identité atelier, ville, adresse, téléphone et e-mail requis.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Mot de passe requis (minimum 8 caractères).' });
      return;
    }
    if (!location) {
      res.status(400).json({ error: 'Coordonnées GPS valides au Maroc requises.' });
      return;
    }
    if (netStore.partners.some((p) => p.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Un atelier avec cet e-mail existe déjà.' });
      return;
    }

    const docs: PartnerRecord['verificationDocs'] = [];
    if (body.verificationDoc?.base64 && body.verificationDoc?.mimeType) {
      const saved = saveBase64DocToVault({
        base64: String(body.verificationDoc.base64),
        originalName: String(body.verificationDoc.fileName ?? 'justificatif-atelier'),
        mimeType: String(body.verificationDoc.mimeType),
        prefix: 'pdoc',
        allowDisk,
        resolveVaultPath,
      });
      if (!saved.ok) {
        res.status(400).json({ error: saved.error });
        return;
      }
      docs.push({
        id: `PDOC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        label: String(body.verificationDoc.label ?? 'Pièce d’identification entreprise').slice(0, 120),
        originalName: saved.originalName,
        mimeType: String(body.verificationDoc.mimeType).toLowerCase(),
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        uploadedAt: new Date().toISOString(),
        status: 'uploaded',
        reviewedBy: null,
        reviewedAt: null,
        rejectionReason: null,
      });
    }

    const partnerId = `prt-${crypto.randomBytes(4).toString('hex')}`;
    const formatRates: PartnerRecord['formatRates'] = Array.isArray(body.formatRates) && body.formatRates.length > 0
      ? body.formatRates.map((r: Partial<PartnerRecord['formatRates'][0]>) => ({
          format: r.format as PlateFormatId,
          manufacturingPriceDh: Math.max(40, Number(r.manufacturingPriceDh) || 95),
          estimatedEtaMinutes: Math.max(15, Number(r.estimatedEtaMinutes) || 60),
          enabled: Boolean(r.enabled),
        }))
      : [
          { format: 'car-front', manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
          { format: 'car-rear', manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
          { format: 'moto', manufacturingPriceDh: 85, estimatedEtaMinutes: 60, enabled: true },
          { format: 'special', manufacturingPriceDh: 120, estimatedEtaMinutes: 120, enabled: false },
        ];

    const partner: PartnerRecord = {
      id: partnerId,
      dataOrigin: 'LIVE',
      status: 'REGISTERED', // Strict gate: never auto-activated!
      tradeName: tradeName.slice(0, 120),
      legalName: legalName.slice(0, 120),
      registrationRef: registrationRef.slice(0, 80) || 'À vérifier',
      googlePlaceId:
        typeof body.googlePlaceId === 'string' && body.googlePlaceId.trim()
          ? body.googlePlaceId.trim().slice(0, 200)
          : null,
      city: city.slice(0, 60),
      address: address.slice(0, 200),
      location,
      coverageRadiusKm: Math.max(3, Math.min(100, Number(body.coverageRadiusKm) || 15)),
      phone: phone.slice(0, 30),
      whatsapp: whatsapp.slice(0, 30),
      email,
      hours: {
        openTime: String(body.hours?.openTime ?? '09:00'),
        closeTime: String(body.hours?.closeTime ?? '18:30'),
        closedDays: Array.isArray(body.hours?.closedDays) ? body.hours.closedDays : [0],
      },
      services: {
        pickup: body.services?.pickup !== false,
        delivery: Boolean(body.services?.delivery),
        installation: Boolean(body.services?.installation),
      },
      formatRates,
      deliveryFeeDh: Math.max(0, Number(body.deliveryFeeDh) || 0),
      installationFeeDh: Math.max(0, Number(body.installationFeeDh) || 0),
      dailyCapacity: Math.max(1, Math.min(200, Number(body.dailyCapacity) || 10)),
      todayOrderCount: 0,
      isOpenManual: true,
      dispatchPaused: true, // Paused until verified & activated by Admin
      commissionRatePct: netStore.config.defaultCommissionRatePct,
      portfolioNotes: Array.isArray(body.portfolioNotes)
        ? body.portfolioNotes.map((n: unknown) => String(n).slice(0, 140)).slice(0, 6)
        : [],
      ratingAvg: 0,
      ratingCount: 0,
      acceptanceRatePct: 100,
      slaOnTimePct: 100,
      verificationDocs: docs,
      createdAt: new Date().toISOString(),
      verifiedAt: null,
      activatedAt: null,
      suspendedReason: null,
    };

    const { salt, hash } = hashPassword(password);
    const cred: NetworkCredential = {
      userId: `usr-${partnerId}`,
      email,
      displayName: partner.tradeName,
      role: 'partner',
      partnerId,
      salt,
      passwordHash: hash,
    };

    netStore.partners.unshift(partner);
    netStore.credentials.push(cred);
    persist();

    recordAudit({
      actor: partner.tradeName,
      role: 'system',
      category: 'rbac',
      action: 'Inscription partenaire pilote (REGISTERED)',
      target: partner.id,
      details: `${partner.city} · ${docs.length} justificatif(s) privé(s) déposé(s) · invisible sur la carte jusqu’à validation Admin.`,
      severity: 'info',
    });

    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: 'partner',
      partnerId: partner.id,
      typ: 'network',
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });

    res.status(201).json({
      token,
      user: { id: cred.userId, email: cred.email, displayName: cred.displayName, role: 'partner', partnerId: partner.id },
      partner,
    });
  });

  // ---- NETWORK AUTH (CUSTOMER & PARTNER) ----
  app.post('/api/network/auth/register-customer', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const displayName = String(req.body?.displayName ?? '').trim();
    if (!email || !displayName || password.length < 8) {
      res.status(400).json({ error: 'Nom, e-mail et mot de passe (min 8 car.) requis.' });
      return;
    }
    if (netStore.credentials.some((c) => c.email === email)) {
      res.status(409).json({ error: 'Cet e-mail est déjà enregistré.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    const cred: NetworkCredential = {
      userId: `usr-cust-${crypto.randomBytes(4).toString('hex')}`,
      email,
      displayName: displayName.slice(0, 100),
      role: 'customer',
      partnerId: null,
      salt,
      passwordHash: hash,
    };
    netStore.credentials.push(cred);
    persist();
    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: 'customer',
      partnerId: null,
      typ: 'network',
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    res.status(201).json({
      token,
      user: { id: cred.userId, email: cred.email, displayName: cred.displayName, role: 'customer', partnerId: null },
    });
  });

  app.post('/api/network/auth/login', async (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const cred = netStore.credentials.find((c) => c.email === email);
    if (!cred) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const { hash } = hashPassword(password, cred.salt);
    if (!safeEqual(hash, cred.passwordHash)) {
      res.status(401).json({ error: 'Identifiants invalides.' });
      return;
    }
    const token = await signToken({
      sub: cred.userId,
      email: cred.email,
      displayName: cred.displayName,
      role: cred.role,
      partnerId: cred.partnerId,
      typ: 'network',
      exp: Date.now() + 8 * 60 * 60 * 1000,
    });
    res.json({
      token,
      user: {
        id: cred.userId,
        email: cred.email,
        displayName: cred.displayName,
        role: cred.role,
        partnerId: cred.partnerId,
      },
    });
  });

  // Explicitly labeled sandbox demo login for MOCK_PILOT_DATA partners ONLY (never live accounts)
  app.post('/api/network/auth/pilot-partner-session', async (req, res) => {
    if (!allowPilotDemoAuth) {
      res.status(403).json({ error: 'Mode pilote désactivé en production.' });
      return;
    }
    const partnerId = String(req.body?.partnerId ?? '');
    const partner = netStore.partners.find((p) => p.id === partnerId && p.dataOrigin === 'MOCK_PILOT_DATA');
    if (!partner) {
      res.status(404).json({ error: 'Atelier MOCK_PILOT_DATA introuvable.' });
      return;
    }
    const userId = `pilot-${partner.id}`;
    const token = await signToken({
      sub: userId,
      email: partner.email,
      displayName: partner.tradeName,
      role: 'partner',
      partnerId: partner.id,
      typ: 'network',
      exp: Date.now() + 4 * 60 * 60 * 1000,
    });
    res.json({
      token,
      demoMode: true,
      user: {
        id: userId,
        email: partner.email,
        displayName: partner.tradeName,
        role: 'partner',
        partnerId: partner.id,
      },
      partner,
    });
  });

  // ---- CUSTOMER 3-WAY ORDER CREATION & DISPATCH ----
  app.post('/api/network/orders', async (req: NetReq, res) => {
    sweepExpiredOffers();
    const body = req.body ?? {};
    const idempotencyKey = String(req.headers['idempotency-key'] ?? body.idempotencyKey ?? '').trim() || `idem-${crypto.randomUUID()}`;
    const existing = netStore.orders.find((o) => o.idempotencyKey === idempotencyKey);
    if (existing) {
      res.status(200).json({ order: existing, deduplicated: true });
      return;
    }

    // Optional customer auth token (allows guest POC checkout while binding owner ID)
    let customerUserId = `guest-${crypto.randomBytes(3).toString('hex')}`;
    const authHeader = req.headers.authorization ?? '';
    const m = authHeader.match(/^Bearer\s+(.+)$/i);
    if (m) {
      const payload = await verifyToken<NetworkSessionPayload>(m[1]);
      if (payload?.sub) customerUserId = payload.sub;
    }

    const routingMode = (String(body.routingMode ?? 'smart_match') as OrderRoutingMode);
    if (!['nearest_partner', 'smart_match', 'direct_blakty'].includes(routingMode)) {
      res.status(400).json({ error: 'Mode de routage invalide.' });
      return;
    }
    const customerName = String(body.customerName ?? '').trim();
    const customerPhone = String(body.customerPhone ?? '').trim();
    const city = String(body.city ?? '').trim();
    const address = String(body.address ?? '').trim();
    if (!customerName || !customerPhone || !city) {
      res.status(400).json({ error: 'Nom, téléphone et ville requis.' });
      return;
    }

    const plateFormat = (String(body.plate?.format ?? 'car-front') as PlateFormatId);
    const quantityMode = (String(body.plate?.quantityMode ?? 'pair') as 'single' | 'pair' | 'moto');
    const fulfillmentService = (String(body.fulfillmentService ?? 'pickup') as PartnerServiceFlag);
    const customerLocation = validLatLng(body.customerLocation) ?? { lat: 34.6814, lng: -1.9086 };
    const preferredPartnerId = body.selectedPartnerId ? String(body.selectedPartnerId) : null;

    let ranked = rankEligiblePartnersForOrder(
      netStore.partners,
      {
        customerLocation,
        city,
        format: plateFormat,
        quantityMode,
        fulfillmentService,
        ignoreHoursWindow: true,
      },
      netStore.config
    );

    if (routingMode === 'nearest_partner' && preferredPartnerId) {
      const chosen = ranked.find((r) => r.partner.id === preferredPartnerId);
      if (!chosen) {
        const raw = netStore.partners.find((p) => p.id === preferredPartnerId);
        if (
          !raw ||
          raw.status !== 'ACTIVE_PARTNER' ||
          raw.dispatchPaused ||
          !raw.isOpenManual ||
          raw.todayOrderCount >= raw.dailyCapacity
        ) {
          res.status(400).json({ error: 'Le partenaire sélectionné n’est pas disponible pour recevoir une commande.' });
          return;
        }
        const pilotSet = new Set(netStore.config.pilotCities.map((c) => c.trim().toLowerCase()));
        if (netStore.config.restrictToPilotCities && !pilotSet.has(raw.city.trim().toLowerCase())) {
          res.status(400).json({ error: 'Cet atelier se trouve hors de la zone pilote active.' });
          return;
        }
        const quote = computePartnerQuote(raw, plateFormat, quantityMode, fulfillmentService);
        if (!quote) {
          res.status(400).json({ error: 'Ce partenaire ne supporte pas le format ou service choisi.' });
          return;
        }
        ranked = [
          {
            partner: raw,
            distanceKm: haversineDistanceKm(customerLocation, raw.location),
            estimatedEtaMinutes: quote.etaMinutes,
            quotedTotalDh: quote.totalDh,
            plateManufacturingDh: quote.plateManufacturingDh,
            serviceFeeDh: quote.serviceFeeDh,
            rankScore: 100,
            breakdown: { distanceScore: 30, availabilityScore: 20, etaScore: 15, qualityScore: 20, priceScore: 15 },
          },
          ...ranked,
        ];
      } else {
        ranked = [chosen, ...ranked.filter((r) => r.partner.id !== preferredPartnerId)];
      }
    }

    // Optional private KYC document upload (never required to browse partners!)
    let kycDoc: NetworkOrderRecord['kycDocument'] = null;
    if (body.kycDocument?.base64 && body.kycDocument?.mimeType) {
      const saved = saveBase64DocToVault({
        base64: String(body.kycDocument.base64),
        originalName: String(body.kycDocument.fileName ?? 'carte-grise'),
        mimeType: String(body.kycDocument.mimeType),
        prefix: 'netkyc',
        allowDisk,
        resolveVaultPath,
      });
      if (!saved.ok) {
        res.status(400).json({ error: saved.error });
        return;
      }
      kycDoc = {
        id: `KYC-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        originalName: saved.originalName,
        mimeType: String(body.kycDocument.mimeType).toLowerCase(),
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
        status: 'uploaded',
      };
    }

    const nowIso = new Date().toISOString();
    let orderId = `NET-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    while (netStore.orders.some((o) => o.id === orderId)) {
      orderId = `NET-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    }
    const top = ranked[0];
    const plateManufacturingDh = top?.plateManufacturingDh ?? (quantityMode === 'pair' ? 189 : quantityMode === 'moto' ? 89 : 99);
    const serviceFeeDh = top?.serviceFeeDh ?? (fulfillmentService === 'delivery' ? 35 : fulfillmentService === 'installation' ? 40 : 0);
    const orderTotalDh = plateManufacturingDh + serviceFeeDh;

    const order: NetworkOrderRecord = {
      id: orderId,
      idempotencyKey,
      dataOrigin: top?.partner.dataOrigin === 'MOCK_PILOT_DATA' ? 'MOCK_PILOT_DATA' : 'LIVE',
      routingMode,
      status: 'REQUESTED',
      customerUserId,
      customerName: customerName.slice(0, 120),
      customerPhone: customerPhone.slice(0, 30),
      city: city.slice(0, 60),
      address: address.slice(0, 200),
      customerLocation,
      plate: {
        format: plateFormat,
        number: String(body.plate?.number ?? '48120').slice(0, 8),
        arabicLetter: String(body.plate?.arabicLetter ?? 'أ').slice(0, 4),
        prefectureCode: Number(body.plate?.prefectureCode ?? 48),
        quantityMode,
      },
      fulfillmentService,
      kycRequired: Boolean(body.kycRequired),
      kycDocument: kycDoc,
      assignedPartnerId: null,
      assignedPartnerTradeName: null,
      rankedCandidateIds: ranked.map((r) => r.partner.id),
      ...(() => {
        const plainPin = String(1000 + crypto.randomInt(0, 9000));
        const { salt, hash } = hashSecretScrypt(plainPin);
        (req as unknown as { __issuedHandoffPin?: string }).__issuedHandoffPin = plainPin;
        return { handoffPin: null, handoffPinHash: hash, handoffPinSalt: salt };
      })(),
      pricingSnapshot: {
        plateManufacturingDh,
        serviceFeeDh,
        orderTotalDh,
        currency: 'MAD',
        pricingVersion: 1,
        snapshotHash: deterministicSnapshotHash(`${orderId}|${plateManufacturingDh}|${serviceFeeDh}|${orderTotalDh}|${nowIso}`),
        lockedAt: nowIso,
      },
      commissionSnapshot: null,
      transitionHistory: [
        {
          from: null,
          to: 'REQUESTED',
          at: nowIso,
          actor: customerName,
          role: 'customer',
          note: `Mode : ${routingMode}`,
        },
      ],
      dispute: null,
      reviewId: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      completedAt: null,
    };

    netStore.orders.unshift(order);

    let initialOffer: DispatchOfferRecord | null = null;
    if (routingMode !== 'direct_blakty' && order.rankedCandidateIds.length > 0) {
      initialOffer = createOfferForOrder(order, order.rankedCandidateIds, 1);
    }

    persist();
    recordAudit({
      actor: customerName,
      role: 'system',
      category: 'orders',
      action: `Commande réseau créée (${routingMode})`,
      target: order.id,
      details: `${order.city} · ${order.pricingSnapshot.orderTotalDh} DH figé · ${ranked.length} candidat(s) éligible(s).`,
      severity: 'info',
    });

    const isGuestOrder = customerUserId.startsWith('guest-');
    const customerToken = isGuestOrder
      ? await signToken({
          sub: customerUserId,
          email: '',
          displayName: order.customerName,
          role: 'customer',
          partnerId: null,
          typ: 'network',
          exp: Date.now() + 24 * 60 * 60 * 1000,
        })
      : undefined;

    const issuedPin = (req as unknown as { __issuedHandoffPin?: string }).__issuedHandoffPin ?? null;
    const { handoffPinHash: _h, handoffPinSalt: _s, ...safeOrder } = order;

    res.status(201).json({
      order: { ...safeOrder, handoffPin: issuedPin },
      initialOffer,
      customerToken,
      rankedCandidates: ranked.map((r) => ({
        partnerId: r.partner.id,
        tradeName: r.partner.tradeName,
        distanceKm: r.distanceKm,
        rankScore: r.rankScore,
        quotedTotalDh: r.quotedTotalDh,
        estimatedEtaMinutes: r.estimatedEtaMinutes,
      })),
    });
  });

  app.get('/api/network/orders/mine', requireNetworkAuth(['customer', 'admin']), (req: NetReq, res) => {
    sweepExpiredOffers();
    const list =
      req.netSession!.role === 'admin'
        ? netStore.orders
        : netStore.orders.filter((o) => o.customerUserId === req.netSession!.sub);
    res.json({ orders: list.map(stripOrderSecrets) });
  });

  // Read-only status endpoint (NO sweepExpiredOffers mutation!) used by TrackingPortalSection
  app.get('/api/network/orders/:id/status', async (req, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const rawOffers = netStore.offers.filter((o) => o.orderId === order.id);
    const publicOrder = {
      id: order.id,
      dataOrigin: order.dataOrigin,
      routingMode: order.routingMode,
      status: order.status,
      city: order.city,
      plate: order.plate,
      fulfillmentService: order.fulfillmentService,
      assignedPartnerTradeName: order.assignedPartnerTradeName,
      pricingSnapshot: order.pricingSnapshot,
      transitionHistory: order.transitionHistory.map((t) => ({
        from: t.from,
        to: t.to,
        at: t.at,
        role: t.role,
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      completedAt: order.completedAt,
    };
    const publicOffers = rawOffers.map((o) => ({
      id: o.id,
      orderId: o.orderId,
      partnerTradeName: o.partnerTradeName,
      attemptOrder: o.attemptOrder,
      status: o.status,
      offeredAt: o.offeredAt,
      expiresAt: o.expiresAt,
      respondedAt: o.respondedAt,
    }));
    res.json({ order: publicOrder, offers: publicOffers, redacted: true });
  });

  app.post('/api/network/orders/:id/advance-cascade', async (req, res) => {
    const expiredChanged = sweepExpiredOffers();
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }

    // Authenticate optional caller; unauthenticated tracking gets a PII-redacted view
    let isAuthorizedOwnerOrAdmin = false;
    const authHeader = req.headers.authorization ?? '';
    const m = authHeader.match(/^Bearer\s+(.+)$/i);
    if (m) {
      const payload = await verifyToken<NetworkSessionPayload & { role?: string }>(m[1]);
      if (payload) {
        if (payload.role === 'admin' && isAdminTokenActive(payload)) {
          isAuthorizedOwnerOrAdmin = true;
        } else if (payload.typ === 'network' && payload.sub === order.customerUserId) {
          isAuthorizedOwnerOrAdmin = true;
        }
      }
    }

    const rawOffers = netStore.offers.filter((o) => o.orderId === order.id);
    if (isAuthorizedOwnerOrAdmin) {
      const { handoffPinHash: _h, handoffPinSalt: _s, ...safeAuthOrder } = order;
      res.json({ order: safeAuthOrder, offers: rawOffers, expiredChanged });
      return;
    }

    const publicOrder = {
      id: order.id,
      dataOrigin: order.dataOrigin,
      routingMode: order.routingMode,
      status: order.status,
      city: order.city,
      plate: order.plate,
      fulfillmentService: order.fulfillmentService,
      assignedPartnerTradeName: order.assignedPartnerTradeName,
      pricingSnapshot: order.pricingSnapshot,
      transitionHistory: order.transitionHistory.map((t) => ({
        from: t.from,
        to: t.to,
        at: t.at,
        role: t.role,
      })),
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      completedAt: order.completedAt,
    };
    const publicOffers = rawOffers.map((o) => ({
      id: o.id,
      orderId: o.orderId,
      partnerTradeName: o.partnerTradeName,
      attemptOrder: o.attemptOrder,
      status: o.status,
      offeredAt: o.offeredAt,
      expiresAt: o.expiresAt,
      respondedAt: o.respondedAt,
    }));
    res.json({ order: publicOrder, offers: publicOffers, expiredChanged, redacted: true });
  });

  app.post('/api/network/orders/:id/dispute', requireNetworkAuth(['customer', 'partner', 'admin']), (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    const session = req.netSession!;
    if (session.role === 'customer' && order.customerUserId !== session.sub) {
      res.status(403).json({ error: 'Accès interdit à cette commande.' });
      return;
    }
    if (session.role === 'partner' && order.assignedPartnerId !== session.partnerId) {
      res.status(403).json({ error: 'Accès interdit : cette commande appartient à un autre atelier.' });
      return;
    }
    const reason = String(req.body?.reason ?? '').trim();
    const check = validateNetworkTransition(order, 'DISPUTED', session.role, reason);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }
    const nowIso = new Date().toISOString();
    order.transitionHistory.push({ from: order.status, to: 'DISPUTED', at: nowIso, actor: session.displayName, role: session.role, note: reason });
    order.status = 'DISPUTED';
    order.updatedAt = nowIso;
    order.dispute = {
      reason,
      openedByRole: session.role,
      openedAt: nowIso,
      status: 'open',
      resolutionNote: null,
      resolvedAt: null,
      resolvedBy: null,
    };
    const ldg = netStore.ledger.find((l) => l.orderId === order.id);
    if (ldg && ldg.settlementStatus !== 'settled') {
      ldg.settlementStatus = 'disputed';
      ldg.disputeNote = reason;
    }
    persist();
    res.json({ order: stripOrderSecrets(order) });
  });

  app.post('/api/network/orders/:id/review', requireNetworkAuth(['customer', 'admin']), (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    if (req.netSession!.role === 'customer' && order.customerUserId !== req.netSession!.sub) {
      res.status(403).json({ error: 'Seul le client de cette commande peut laisser un avis.' });
      return;
    }
    if (order.status !== 'COMPLETED' || !order.assignedPartnerId) {
      res.status(400).json({ error: 'Les avis sont autorisés uniquement après une commande TERMINÉE vérifiée.' });
      return;
    }
    if (order.reviewId) {
      res.status(409).json({ error: 'Un avis a déjà été publié pour cette commande.' });
      return;
    }
    const rating = Math.round(Number(req.body?.rating));
    const comment = String(req.body?.comment ?? '').trim().slice(0, 400);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Note invalide (1 à 5 étoiles).' });
      return;
    }
    const review: PartnerReviewRecord = {
      id: `REV-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      orderId: order.id,
      partnerId: order.assignedPartnerId,
      customerName: req.netSession!.displayName,
      rating,
      comment,
      createdAt: new Date().toISOString(),
    };
    netStore.reviews.unshift(review);
    order.reviewId = review.id;
    const partner = netStore.partners.find((p) => p.id === order.assignedPartnerId);
    if (partner) {
      const pReviews = netStore.reviews.filter((r) => r.partnerId === partner.id);
      const total = pReviews.reduce((s, r) => s + r.rating, 0);
      partner.ratingCount = pReviews.length;
      partner.ratingAvg = Number((total / pReviews.length).toFixed(2));
    }
    persist();
    res.status(201).json({ review, partnerRatingAvg: partner?.ratingAvg ?? rating });
  });

  // ---- ESPACE GRAVEUR (STRICTLY PARTNER-SCOPED RBAC) ----
  app.get('/api/partner/me', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    sweepExpiredOffers();
    const partner = netStore.partners.find((p) => p.id === req.netSession!.partnerId)!;
    const myOffers = netStore.offers.filter((o) => o.partnerId === partner.id && o.status === 'OFFERED');
    const myOrders = netStore.orders.filter((o) => o.assignedPartnerId === partner.id);
    const myLedger = netStore.ledger.filter((l) => l.partnerId === partner.id);
    const myReviews = netStore.reviews.filter((r) => r.partnerId === partner.id);
    const revenueDh = myLedger.reduce((sum, e) => sum + e.partnerPayoutDh, 0);
    const feesDh = myLedger.reduce((sum, e) => sum + e.commissionAmountDh, 0);
    res.json({
      partner,
      stats: {
        pendingOffers: myOffers.length,
        activeOrders: myOrders.filter((o) => ['ACCEPTED', 'IN_PRODUCTION', 'READY'].includes(o.status)).length,
        completedOrders: myOrders.filter((o) => o.status === 'COMPLETED').length,
        netRevenueDh: Number(revenueDh.toFixed(2)),
        accruedFeesDh: Number(feesDh.toFixed(2)),
      },
      reviews: myReviews,
    });
  });

  app.patch('/api/partner/me', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    const partner = netStore.partners.find((p) => p.id === req.netSession!.partnerId)!;
    const b = req.body ?? {};
    if (typeof b.isOpenManual === 'boolean') partner.isOpenManual = b.isOpenManual;
    if (typeof b.dispatchPaused === 'boolean') partner.dispatchPaused = b.dispatchPaused;
    if (Number.isFinite(Number(b.dailyCapacity))) {
      partner.dailyCapacity = Math.max(1, Math.min(200, Number(b.dailyCapacity)));
    }
    if (Number.isFinite(Number(b.coverageRadiusKm))) {
      partner.coverageRadiusKm = Math.max(3, Math.min(100, Number(b.coverageRadiusKm)));
    }
    if (b.location) {
      const loc = validLatLng(b.location);
      if (loc) partner.location = loc;
    }
    if (b.services && typeof b.services === 'object') {
      partner.services = {
        pickup: Boolean(b.services.pickup),
        delivery: Boolean(b.services.delivery),
        installation: Boolean(b.services.installation),
      };
    }
    if (Array.isArray(b.formatRates)) {
      const allowedFormats: PlateFormatId[] = ['car-front', 'car-rear', 'moto', 'special'];
      partner.formatRates = b.formatRates
        .filter((r: PartnerRecord['formatRates'][0]) => allowedFormats.includes(r.format))
        .map((r: PartnerRecord['formatRates'][0]) => ({
          format: r.format,
          manufacturingPriceDh: Math.max(40, Number(r.manufacturingPriceDh) || 95),
          estimatedEtaMinutes: Math.max(15, Number(r.estimatedEtaMinutes) || 60),
          enabled: Boolean(r.enabled),
        }));
    }
    if (Number.isFinite(Number(b.deliveryFeeDh))) partner.deliveryFeeDh = Math.max(0, Number(b.deliveryFeeDh));
    if (Number.isFinite(Number(b.installationFeeDh))) partner.installationFeeDh = Math.max(0, Number(b.installationFeeDh));
    if (b.hours?.openTime && b.hours?.closeTime) {
      const hhmm = /^\d{2}:\d{2}$/;
      if (hhmm.test(String(b.hours.openTime)) && hhmm.test(String(b.hours.closeTime))) {
        partner.hours = {
          openTime: String(b.hours.openTime),
          closeTime: String(b.hours.closeTime),
          closedDays: Array.isArray(b.hours.closedDays) ? b.hours.closedDays : partner.hours.closedDays,
        };
      }
    }
    persist();
    res.json({ partner });
  });

  app.get('/api/partner/offers', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    sweepExpiredOffers();
    const myId = req.netSession!.partnerId!;
    const offers = netStore.offers
      .filter((o) => o.partnerId === myId)
      .map((o) => {
        const order = netStore.orders.find((ord) => ord.id === o.orderId);
        // Never leak full customer address or KYC before accepting!
        return {
          ...o,
          city: order?.city ?? '',
          plateFormat: order?.plate.format ?? 'car-front',
          quantityMode: order?.plate.quantityMode ?? 'pair',
          fulfillmentService: order?.fulfillmentService ?? 'pickup',
        };
      });
    res.json({ offers });
  });

  app.post('/api/partner/offers/:offerId/respond', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    sweepExpiredOffers();
    const offer = netStore.offers.find((o) => o.id === req.params.offerId);
    if (!offer) {
      res.status(404).json({ error: 'Offre introuvable.' });
      return;
    }
    // Strict isolation: partner cannot respond to another partner's offer!
    if (offer.partnerId !== req.netSession!.partnerId) {
      res.status(403).json({ error: 'Isolation RBAC : cette offre appartient à un autre atelier.' });
      return;
    }
    if (offer.status !== 'OFFERED') {
      res.status(409).json({ error: `Cette offre n’est plus active (statut : ${offer.status}).` });
      return;
    }
    const order = netStore.orders.find((o) => o.id === offer.orderId);
    if (!order) {
      res.status(404).json({ error: 'Commande associée introuvable.' });
      return;
    }
    const action = req.body?.action === 'accept' ? 'accept' : req.body?.action === 'decline' ? 'decline' : '';
    if (!action) {
      res.status(400).json({ error: 'Action invalide (accept ou decline).' });
      return;
    }

    const nowIso = new Date().toISOString();
    const partner = netStore.partners.find((p) => p.id === offer.partnerId)!;

    if (action === 'accept') {
      if (order.status !== 'OFFERED') {
        res.status(409).json({ error: `Commande déjà traitée (statut : ${order.status}).` });
        return;
      }
      if (
        partner.status !== 'ACTIVE_PARTNER' ||
        partner.dispatchPaused ||
        !partner.isOpenManual ||
        partner.todayOrderCount >= partner.dailyCapacity
      ) {
        res.status(409).json({ error: 'Votre atelier n’est plus disponible pour accepter cette offre.' });
        return;
      }
      offer.status = 'ACCEPTED';
      offer.respondedAt = nowIso;
      // Supersede any other open offers on the same order
      for (const other of netStore.offers) {
        if (other.orderId === order.id && other.id !== offer.id && other.status === 'OFFERED') {
          other.status = 'SUPERSEDED';
        }
      }
      order.status = 'ACCEPTED';
      order.assignedPartnerId = partner.id;
      order.assignedPartnerTradeName = partner.tradeName;
      order.updatedAt = nowIso;
      order.transitionHistory.push({
        from: 'OFFERED',
        to: 'ACCEPTED',
        at: nowIso,
        actor: partner.tradeName,
        role: 'partner',
        note: `Offre #${offer.attemptOrder} acceptée.`,
      });
      partner.todayOrderCount += 1;
      persist();
      res.json({ offer, order: stripOrderSecrets(order), cascadedOffer: null });
      return;
    }

    // Decline -> cascade immediately to next eligible partner!
    const reason = String(req.body?.reason ?? 'Atelier indisponible').trim().slice(0, 160);
    offer.status = 'DECLINED';
    offer.respondedAt = nowIso;
    offer.declineReason = reason;
    order.transitionHistory.push({
      from: 'OFFERED',
      to: 'REJECTED',
      at: nowIso,
      actor: partner.tradeName,
      role: 'partner',
      note: `Offre #${offer.attemptOrder} refusée : ${reason}`,
    });

    const nextOffer = createOfferForOrder(order, order.rankedCandidateIds, offer.attemptOrder + 1);
    if (!nextOffer) {
      order.status = 'EXPIRED';
      order.updatedAt = nowIso;
    }
    persist();
    res.json({ offer, order: stripOrderSecrets(order), cascadedOffer: nextOffer });
  });

  app.get('/api/partner/orders', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    const myId = req.netSession!.partnerId!;
    const orders = netStore.orders.filter((o) => o.assignedPartnerId === myId);
    res.json({ orders: orders.map(stripOrderSecrets) });
  });

  app.post('/api/partner/orders/:id/transition', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    // Strict RBAC isolation
    if (order.assignedPartnerId !== req.netSession!.partnerId) {
      res.status(403).json({ error: 'Isolation RBAC : commande non assignée à votre atelier.' });
      return;
    }
    const nextStatus = String(req.body?.status ?? '') as NetworkOrderStatus;
    const note = String(req.body?.note ?? '').trim();

    // Idempotent completion: if already COMPLETED, return existing immutable ledger entry safely!
    if (nextStatus === 'COMPLETED' && order.status === 'COMPLETED') {
      const existingLedger = netStore.ledger.find((l) => l.orderId === order.id) ?? null;
      res.json({ order: stripOrderSecrets(order), ledgerEntry: existingLedger, idempotentReplay: true });
      return;
    }

    const check = validateNetworkTransition(order, nextStatus, 'partner', note);
    if (!check.allowed) {
      res.status(400).json({ error: check.error });
      return;
    }

    if (nextStatus === 'COMPLETED' && netStore.config.requirePinOnHandoff && (order.handoffPinHash && order.handoffPinSalt)) {
      const partnerId = req.netSession!.partnerId!;
      if (pinLimiter.isLocked(partnerId, order.id)) {
        res.status(429).json({ error: 'Trop de tentatives PIN erronées. Compte verrouillé 15 minutes.' });
        return;
      }
      const providedPin = String(req.body?.handoffPin ?? '').trim();
      const ok = verifySecretScrypt(providedPin, order.handoffPinSalt, order.handoffPinHash);
      if (!ok) {
        const fail = pinLimiter.recordFailure(partnerId, order.id);
        if (fail.locked) {
          res.status(429).json({ error: '5 tentatives erronées : validation PIN bloquée 15 minutes.' });
          return;
        }
        res.status(400).json({ error: `Code PIN de remise incorrect (${fail.remaining} essai(s) restant(s)).` });
        return;
      }
      pinLimiter.reset(partnerId, order.id);
    }

    const nowIso = new Date().toISOString();
    order.transitionHistory.push({
      from: order.status,
      to: nextStatus,
      at: nowIso,
      actor: req.netSession!.displayName,
      role: 'partner',
      note: note || undefined,
    });
    order.status = nextStatus;
    order.updatedAt = nowIso;

    let ledgerEntry: CommissionLedgerEntry | null = null;
    if (nextStatus === 'COMPLETED') {
      order.completedAt = nowIso;
      ledgerEntry = lockLedgerOnce(order, req.netSession!.displayName);
    }

    persist();
    res.json({
      order: stripOrderSecrets(order),
      ledgerEntry,
      whatsappNotify: makeOrderWaLink(
        order.customerPhone,
        `Bonjour ${order.customerName}, votre commande BLAKTY ${order.id} est maintenant : ${nextStatus}.`
      ),
    });
  });

  app.get('/api/partner/ledger', requireNetworkAuth(['partner']), (req: NetReq, res) => {
    const myId = req.netSession!.partnerId!;
    res.json({ entries: netStore.ledger.filter((l) => l.partnerId === myId) });
  });

  // Strict partner-only signed URL for KYC on their OWN assigned order
  app.post('/api/partner/orders/:id/kyc/signed-url', requireNetworkAuth(['partner']), async (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Commande introuvable.' });
      return;
    }
    if (order.assignedPartnerId !== req.netSession!.partnerId) {
      res.status(403).json({ error: 'Isolation RBAC : accès KYC interdit pour un autre atelier.' });
      return;
    }
    if (!order.kycDocument || order.kycDocument.status === 'purged') {
      res.status(404).json({ error: 'Aucun document KYC actif sur cette commande.' });
      return;
    }
    const ttlSeconds = 120;
    const token = await signToken({
      kind: 'network_kyc',
      orderId: order.id,
      docId: order.kycDocument.id,
      storageKey: order.kycDocument.storageKey,
      exp: Date.now() + ttlSeconds * 1000,
    });
    res.json({ url: `/api/kyc/signed/${encodeURIComponent(token)}`, ttlSeconds });
  });

  // ---- ADMIN PARTNER, PILOT & DISPUTE CONTROLS ----
  app.get('/api/admin/network/partners', requireNetworkAuth(['admin']), (_req, res) => {
    res.json({ partners: netStore.partners, config: netStore.config });
  });

  app.post('/api/admin/network/partners/:id/status', requireNetworkAuth(['admin']), (req: NetReq, res) => {
    const partner = netStore.partners.find((p) => p.id === req.params.id);
    if (!partner) {
      res.status(404).json({ error: 'Partenaire introuvable.' });
      return;
    }
    const next = String(req.body?.status ?? '') as PartnerStatus;
    const reason = String(req.body?.reason ?? '').trim();
    if (!['REGISTERED', 'VERIFIED', 'ACTIVE_PARTNER', 'SUSPENDED'].includes(next)) {
      res.status(400).json({ error: 'Statut partenaire invalide.' });
      return;
    }
    // Enforce strict gate: never activate a partner who has never passed VERIFIED!
    if (next === 'ACTIVE_PARTNER' && (partner.status === 'REGISTERED' || !partner.verifiedAt)) {
      res.status(400).json({
        error: 'Validation obligatoire : un partenaire doit d’abord passer par VERIFIED avant ACTIVE_PARTNER.',
      });
      return;
    }
    if (next === 'SUSPENDED' && reason.length < 4) {
      res.status(400).json({ error: 'Motif obligatoire (4 caractères min.) pour suspendre un partenaire.' });
      return;
    }
    const nowIso = new Date().toISOString();
    partner.status = next;
    if (next === 'VERIFIED') partner.verifiedAt = nowIso;
    if (next === 'ACTIVE_PARTNER') {
      partner.activatedAt = nowIso;
      partner.dispatchPaused = false;
      partner.suspendedReason = null;
    }
    if (next === 'SUSPENDED') {
      partner.dispatchPaused = true;
      partner.suspendedReason = reason;
    }
    if (Number.isFinite(Number(req.body?.commissionRatePct))) {
      partner.commissionRatePct = Math.max(0, Math.min(50, Number(req.body.commissionRatePct)));
    }
    persist();
    recordAudit({
      actor: req.netSession!.displayName,
      role: 'admin',
      category: 'rbac',
      action: `Partenaire -> ${next}`,
      target: partner.id,
      details: `${partner.tradeName}${reason ? ` — ${reason}` : ''}`,
      severity: next === 'SUSPENDED' ? 'warning' : 'info',
    });
    res.json({ partner });
  });

  app.post('/api/admin/network/partners/:id/doc-signed-url', requireNetworkAuth(['admin']), async (req, res) => {
    const partner = netStore.partners.find((p) => p.id === req.params.id);
    const docId = String(req.body?.docId ?? '');
    const doc = partner?.verificationDocs.find((d) => d.id === docId);
    if (!partner || !doc || doc.status === 'purged') {
      res.status(404).json({ error: 'Justificatif partenaire introuvable.' });
      return;
    }
    const token = await signToken({
      kind: 'partner_doc',
      orderId: partner.id,
      docId: doc.id,
      storageKey: doc.storageKey,
      exp: Date.now() + 120 * 1000,
    });
    res.json({ url: `/api/kyc/signed/${encodeURIComponent(token)}`, ttlSeconds: 120 });
  });

  app.get('/api/admin/network/orders', requireNetworkAuth(['admin']), (_req, res) => {
    sweepExpiredOffers();
    res.json({ orders: netStore.orders.map(stripOrderSecrets), offers: netStore.offers });
  });

  app.post('/api/admin/network/orders/:id/override-partner', requireNetworkAuth(['admin']), (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    const partnerId = String(req.body?.partnerId ?? '');
    const partner = netStore.partners.find((p) => p.id === partnerId);
    if (!order || !partner) {
      res.status(404).json({ error: 'Commande ou partenaire introuvable.' });
      return;
    }
    if (partner.status !== 'ACTIVE_PARTNER') {
      res.status(400).json({ error: 'Seul un partenaire ACTIVE_PARTNER peut recevoir une commande forcée.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const prevPartner = order.assignedPartnerTradeName ?? 'aucun';
    const prevStatus = order.status;
    // Supersede any pending offers so the previous partner cannot accept a stale offer
    for (const offer of netStore.offers) {
      if (offer.orderId === order.id && offer.status === 'OFFERED') {
        offer.status = 'SUPERSEDED';
        offer.respondedAt = nowIso;
      }
    }
    order.assignedPartnerId = partner.id;
    order.assignedPartnerTradeName = partner.tradeName;
    if (order.status === 'REQUESTED' || order.status === 'OFFERED' || order.status === 'EXPIRED' || order.status === 'REJECTED') {
      order.status = 'ACCEPTED';
    }
    order.updatedAt = nowIso;
    order.transitionHistory.push({
      from: prevStatus,
      to: order.status,
      at: nowIso,
      actor: req.netSession!.displayName,
      role: 'admin',
      note: `Routage forcé Admin : ${prevPartner} → ${partner.tradeName}.`,
    });
    persist();
    recordAudit({
      actor: req.netSession!.displayName,
      role: 'admin',
      category: 'orders',
      action: 'Override partenaire Admin',
      target: order.id,
      details: `${prevPartner} → ${partner.tradeName} (${prevStatus} → ${order.status})`,
      severity: 'warning',
    });
    res.json({ order: stripOrderSecrets(order) });
  });

  app.post('/api/admin/network/orders/:id/resolve-dispute', requireNetworkAuth(['admin']), (req: NetReq, res) => {
    const order = netStore.orders.find((o) => o.id === req.params.id);
    if (!order || !order.dispute) {
      res.status(404).json({ error: 'Litige introuvable sur cette commande.' });
      return;
    }
    if (order.dispute.status !== 'open') {
      res.status(409).json({ error: `Ce litige est déjà résolu (${order.dispute.status}).` });
      return;
    }
    const resolution = String(req.body?.resolution ?? 'resolved_partner');
    const note = String(req.body?.note ?? '').trim();
    if (note.length < 4) {
      res.status(400).json({ error: 'Note de résolution obligatoire (4 caractères min.).' });
      return;
    }
    const nowIso = new Date().toISOString();
    const prevStatus = order.status;
    order.dispute.status =
      resolution === 'refunded'
        ? 'refunded'
        : resolution === 'resolved_customer'
          ? 'resolved_customer'
          : 'resolved_partner';
    order.dispute.resolutionNote = note;
    order.dispute.resolvedAt = nowIso;
    order.dispute.resolvedBy = req.netSession!.displayName;
    order.status = resolution === 'refunded' ? 'REFUNDED' : 'COMPLETED';
    order.updatedAt = nowIso;
    order.transitionHistory.push({
      from: prevStatus,
      to: order.status,
      at: nowIso,
      actor: req.netSession!.displayName,
      role: 'admin',
      note: `Litige résolu (${order.dispute.status}) : ${note}`,
    });
    if (order.status === 'COMPLETED') {
      if (!order.completedAt) order.completedAt = nowIso;
      lockLedgerOnce(order, req.netSession!.displayName);
    }
    const ldg = netStore.ledger.find((l) => l.orderId === order.id);
    if (ldg) {
      ldg.settlementStatus = resolution === 'refunded' ? 'refunded' : ldg.settlementStatus === 'settled' ? 'settled' : 'accrued';
      ldg.disputeNote = note;
    }
    persist();
    recordAudit({
      actor: req.netSession!.displayName,
      role: 'admin',
      category: 'orders',
      action: `Litige résolu (${order.dispute.status})`,
      target: order.id,
      details: note,
      severity: resolution === 'refunded' ? 'warning' : 'success',
    });
    res.json({ order: stripOrderSecrets(order) });
  });

  app.get('/api/admin/network/ledger', requireNetworkAuth(['admin']), (_req, res) => {
    res.json({ entries: netStore.ledger });
  });

  app.post('/api/admin/network/ledger/:id/settle', requireNetworkAuth(['admin']), (req: NetReq, res) => {
    const entry = netStore.ledger.find((l) => l.ledgerId === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Écriture ledger introuvable.' });
      return;
    }
    if (entry.settlementStatus === 'settled') {
      res.status(409).json({ error: 'Cette écriture est déjà réglée.' });
      return;
    }
    if (entry.settlementStatus === 'refunded' || entry.settlementStatus === 'disputed') {
      res.status(409).json({ error: `Impossible de régler une écriture au statut ${entry.settlementStatus}.` });
      return;
    }
    entry.settlementStatus = 'settled';
    entry.settledAt = new Date().toISOString();
    entry.settledBy = req.netSession!.displayName;
    persist();
    recordAudit({
      actor: req.netSession!.displayName,
      role: 'admin',
      category: 'pricing',
      action: 'Règlement ledger partenaire',
      target: entry.ledgerId,
      details: `Commande ${entry.orderRef} · net ${entry.partnerPayoutDh} DH / frais ${entry.commissionAmountDh} DH`,
      severity: 'success',
    });
    res.json({ entry });
  });

  app.put('/api/admin/network/config', requireNetworkAuth(['admin']), (req: NetReq, res) => {
    const b = req.body ?? {};
    if (Array.isArray(b.pilotCities)) {
      netStore.config.pilotCities = b.pilotCities.map((c: unknown) => String(c).trim()).filter(Boolean);
    }
    if (typeof b.restrictToPilotCities === 'boolean') {
      netStore.config.restrictToPilotCities = b.restrictToPilotCities;
    }
    if (Number.isFinite(Number(b.defaultOfferTtlSeconds))) {
      netStore.config.defaultOfferTtlSeconds = Math.max(30, Math.min(3600, Number(b.defaultOfferTtlSeconds)));
    }
    if (Number.isFinite(Number(b.maxCascadeAttempts))) {
      netStore.config.maxCascadeAttempts = Math.max(1, Math.min(10, Number(b.maxCascadeAttempts)));
    }
    if (Number.isFinite(Number(b.defaultCommissionRatePct))) {
      netStore.config.defaultCommissionRatePct = Math.max(0, Math.min(50, Number(b.defaultCommissionRatePct)));
    }
    if (typeof b.requirePinOnHandoff === 'boolean') {
      netStore.config.requirePinOnHandoff = b.requirePinOnHandoff;
    }
    netStore.config.updatedAt = new Date().toISOString();
    netStore.config.updatedBy = req.netSession!.displayName;
    persist();
    res.json({ config: netStore.config });
  });

  app.get('/api/admin/network/export/:resource', requireNetworkAuth(['admin']), (req, res) => {
    const format = req.query.format === 'json' ? 'json' : 'csv';
    if (req.params.resource === 'ledger') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-commission-ledger.json"');
        res.json(netStore.ledger);
        return;
      }
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-commission-ledger.csv"');
      res.send(exportCommissionLedgerToCsv(netStore.ledger));
      return;
    }
    if (req.params.resource === 'partners') {
      if (format === 'json') {
        res.setHeader('Content-Disposition', 'attachment; filename="blakty-partners.json"');
        res.json(netStore.partners);
        return;
      }
      const headers = ['ID', 'Origine', 'Statut', 'Nom commercial', 'Ville', 'Commission %', 'Capacité', 'Note'];
      const rows = [
        headers.map(sanitizeCsvCell).join(';'),
        ...netStore.partners.map((p) =>
          [p.id, p.dataOrigin, p.status, p.tradeName, p.city, p.commissionRatePct, p.dailyCapacity, p.ratingAvg]
            .map(sanitizeCsvCell)
            .join(';')
        ),
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="blakty-partners.csv"');
      res.send(rows.join('\n'));
      return;
    }
    res.status(404).json({ error: 'Ressource exportable inconnue.' });
  });

  return { netStore, sweepExpiredOffers };
}
