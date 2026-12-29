/**
 * Partner network business helpers: credentials, vault uploads, dispatch cascade, and commission ledger.
 */
import crypto from "node:crypto";
import path from "node:path";
import type { Express } from "express";
import type { PersistenceRepositories } from "../persistence/index.ts";
import {
  ALLOWED_KYC_MIME_TYPES,
  MAX_KYC_BYTES,
  verifyMagicBytes,
} from "../../packages/contracts/orderWorkflow.ts";
import {
  computeImmutableCommissionSnapshot,
  computePartnerQuote,
  haversineDistanceKm,
} from "../../packages/contracts/partnerNetworkEngine.ts";
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  NetworkOrderRecord,
  PartnerRecord,
} from "../../packages/contracts/types/partnerNetwork.ts";
import type { NetworkStore } from "./repository.ts";

export interface PartnerNetworkMountDeps {
  app: Express;
  dataDir: string;
  vaultDir: string;
  allowDisk: boolean;
  repos: PersistenceRepositories;
  allowPilotDemoAuth: boolean;
  signToken: (payload: object) => Promise<string>;
  verifyToken: <T extends object>(token: string) => Promise<T | null>;
  resolveVaultPath: (storageKey: string) => string | null;
  recordAudit: (entry: {
    actor: string;
    role: "admin" | "operator_kyc" | "readonly" | "system";
    category: "orders" | "kyc" | "pricing" | "settings" | "rbac" | "export";
    action: string;
    target: string;
    details: string;
    severity: "info" | "warning" | "danger" | "success";
  }) => unknown;
  isAdminTokenActive: (payload: { sub: string; role?: string }) => boolean;
}

export function stripOrderSecrets(
  order: NetworkOrderRecord
): Omit<NetworkOrderRecord, "handoffPinHash" | "handoffPinSalt"> {
  const { handoffPinHash: _h, handoffPinSalt: _s, ...safe } = order;
  return safe;
}

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const realSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, realSalt, 64).toString('hex');
  return { salt: realSalt, hash };
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, 'utf8');
  const bb = Buffer.from(b, 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function safePhoneDigits(raw: string): string {
  return raw.replace(/[^\d]/g, '');
}

export function makeOrderWaLink(phone: string, text: string): { url: string; autoSent: false } {
  let digits = safePhoneDigits(phone);
  if (digits.startsWith('00212')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = `212${digits.slice(1)}`;
  return {
    url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}`,
    autoSent: false,
  };
}


export function validLatLng(loc: unknown): { lat: number; lng: number } | null {
  if (!loc || typeof loc !== 'object') return null;
  const lat = Number((loc as { lat?: unknown }).lat);
  const lng = Number((loc as { lng?: unknown }).lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < 20 || lat > 37 || lng < -18 || lng > 0) return null; // Morocco bounds
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

export async function saveBase64DocToVault(params: {
  base64: string;
  originalName: string;
  mimeType: string;
  prefix: string;
  allowDisk: boolean;
  resolveVaultPath: (key: string) => string | null;
  writeVaultFile?: (dest: string, bytes: Buffer) => Promise<void>;
}): Promise<{ ok: true; storageKey: string; sizeBytes: number; originalName: string } | { ok: false; error: string }> {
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
    if (params.writeVaultFile) {
      await params.writeVaultFile(dest, buf);
    }
  }
  return {
    ok: true,
    storageKey,
    sizeBytes: buf.length,
    originalName: path.basename(params.originalName || `doc${ext}`).slice(0, 120),
  };
}


export function createOfferForOrder(
  netStore: NetworkStore,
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

export function sweepExpiredOffers(
  netStore: NetworkStore,
  persist: () => void,
  nowMs: number = Date.now()
): boolean {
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
      const nextOffer = createOfferForOrder(netStore, order, order.rankedCandidateIds, nextAttempt, nowMs);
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

export function lockLedgerOnce(
  netStore: NetworkStore,
  recordAudit: PartnerNetworkMountDeps["recordAudit"],
  order: NetworkOrderRecord,
  actor: string
): CommissionLedgerEntry | null {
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
