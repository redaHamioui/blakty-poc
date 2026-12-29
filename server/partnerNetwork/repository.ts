/**
 * Partner network JSON-backed store initialization, loading, and persistence.
 */
import fs from "node:fs";
import path from "node:path";
import { hashSecretScrypt } from "../security.ts";
import {
  DEFAULT_PILOT_CONFIG,
  MOCK_PILOT_PARTNERS,
  computeImmutableCommissionSnapshot,
  deterministicSnapshotHash,
} from "../../packages/contracts/partnerNetworkEngine.ts";
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  NetworkOrderRecord,
  NetworkUserRole,
  PartnerRecord,
  PartnerReviewRecord,
  PilotRolloutConfig,
} from "../../packages/contracts/types/partnerNetwork.ts";

export interface NetworkCredential {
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

export function createInitialNetworkStore(): NetworkStore {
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


export function loadNetworkStore(dataDir: string, allowDisk: boolean): NetworkStore {
  let netStore: NetworkStore = createInitialNetworkStore();
  const storePath = path.resolve(dataDir, "network-store.json");
  if (allowDisk && fs.existsSync(storePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(storePath, "utf8")) as Partial<NetworkStore>;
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
  return netStore;
}

export function persistNetworkStore(dataDir: string, allowDisk: boolean, netStore: NetworkStore): void {
  if (!allowDisk) return;
  const storePath = path.resolve(dataDir, "network-store.json");
  fs.writeFileSync(storePath, JSON.stringify(netStore, null, 2), "utf8");
}
