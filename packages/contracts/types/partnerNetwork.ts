import type { PlateFormatId } from './order.ts';

export type PartnerStatus = 'REGISTERED' | 'VERIFIED' | 'ACTIVE_PARTNER' | 'SUSPENDED';

export type PartnerDataOrigin = 'MOCK_PILOT_DATA' | 'LIVE';

export type OrderRoutingMode = 'nearest_partner' | 'smart_match' | 'direct_blakty';

export type NetworkOrderStatus =
  | 'REQUESTED'
  | 'OFFERED'
  | 'ACCEPTED'
  | 'IN_PRODUCTION'
  | 'READY'
  | 'COMPLETED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'DISPUTED'
  | 'REFUNDED';

export type DispatchOfferStatus = 'OFFERED' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'SUPERSEDED';

export type NetworkUserRole = 'customer' | 'partner' | 'admin';

export type SettlementStatus = 'accrued' | 'pending_payout' | 'settled' | 'disputed' | 'refunded';

export type PartnerServiceFlag = 'pickup' | 'delivery' | 'installation';

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface PartnerWeeklyHours {
  openTime: string; // HH:MM (24h Africa/Casablanca)
  closeTime: string; // HH:MM
  closedDays: number[]; // 0=Sunday .. 6=Saturday
}

export interface PartnerFormatRate {
  format: PlateFormatId;
  manufacturingPriceDh: number;
  estimatedEtaMinutes: number;
  enabled: boolean;
}

export interface PartnerVerificationDoc {
  id: string;
  label: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  uploadedAt: string;
  status: 'uploaded' | 'verified' | 'rejected' | 'purged';
  reviewedBy: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
}

export interface PartnerRecord {
  id: string;
  dataOrigin: PartnerDataOrigin;
  status: PartnerStatus;
  tradeName: string;
  legalName: string;
  registrationRef: string; // RC / Auto-entrepreneur ref (not presented as NARSA cert)
  googlePlaceId?: string | null;
  city: string;
  address: string;
  location: GeoPoint;
  coverageRadiusKm: number;
  phone: string;
  whatsapp: string;
  email: string;
  hours: PartnerWeeklyHours;
  services: Record<PartnerServiceFlag, boolean>;
  formatRates: PartnerFormatRate[];
  deliveryFeeDh: number;
  installationFeeDh: number;
  dailyCapacity: number;
  todayOrderCount: number;
  isOpenManual: boolean;
  dispatchPaused: boolean;
  commissionRatePct: number; // Partner override or platform default
  portfolioNotes: string[];
  ratingAvg: number; // Calculated only from completed order reviews
  ratingCount: number;
  acceptanceRatePct: number;
  slaOnTimePct: number;
  verificationDocs: PartnerVerificationDoc[];
  createdAt: string;
  verifiedAt: string | null;
  activatedAt: string | null;
  suspendedReason: string | null;
}

/** Public-safe partner projection (never leaks legal docs, private email, or internal notes). */
export interface PublicPartnerCard {
  id: string;
  dataOrigin: PartnerDataOrigin;
  status: PartnerStatus;
  tradeName: string;
  city: string;
  address: string;
  location: GeoPoint;
  coverageRadiusKm: number;
  whatsapp: string;
  hours: PartnerWeeklyHours;
  services: Record<PartnerServiceFlag, boolean>;
  formatRates: PartnerFormatRate[];
  deliveryFeeDh: number;
  installationFeeDh: number;
  ratingAvg: number;
  ratingCount: number;
  slaOnTimePct: number;
  distanceKm: number | null;
  estimatedEtaMinutes: number | null;
  availability: 'open' | 'closed' | 'unavailable';
  matchingPriceDh: number | null;
  directionsUrl: string;
}

export interface DispatchOfferRecord {
  id: string;
  orderId: string;
  partnerId: string;
  partnerTradeName: string;
  attemptOrder: number;
  rankScore: number;
  distanceKm: number;
  quotedTotalDh: number;
  estimatedEtaMinutes: number;
  status: DispatchOfferStatus;
  offeredAt: string;
  expiresAt: string;
  respondedAt: string | null;
  declineReason: string | null;
}

export interface ImmutableCommissionSnapshot {
  ledgerId: string;
  orderId: string;
  partnerId: string;
  orderTotalDh: number;
  commissionRatePct: number;
  commissionAmountDh: number;
  partnerPayoutDh: number;
  currency: 'MAD';
  snapshotHash: string;
  lockedAt: string;
}

export interface CommissionLedgerEntry extends ImmutableCommissionSnapshot {
  dataOrigin: PartnerDataOrigin;
  orderRef: string;
  partnerTradeName: string;
  settlementStatus: SettlementStatus;
  settledAt: string | null;
  settledBy: string | null;
  disputeNote: string | null;
  createdAt: string;
}

export interface NetworkOrderTransition {
  from: NetworkOrderStatus | null;
  to: NetworkOrderStatus;
  at: string;
  actor: string;
  role: NetworkUserRole | 'system';
  note?: string;
}

export interface NetworkOrderDispute {
  reason: string;
  openedByRole: NetworkUserRole;
  openedAt: string;
  status: 'open' | 'resolved_partner' | 'resolved_customer' | 'refunded';
  resolutionNote: string | null;
  resolvedAt: string | null;
  resolvedBy: string | null;
}

export interface PartnerReviewRecord {
  id: string;
  orderId: string;
  partnerId: string;
  customerName: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}

export interface NetworkOrderRecord {
  id: string;
  idempotencyKey: string;
  dataOrigin: PartnerDataOrigin;
  routingMode: OrderRoutingMode;
  status: NetworkOrderStatus;
  customerUserId: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  customerLocation: GeoPoint | null;
  plate: {
    format: PlateFormatId;
    number: string;
    arabicLetter: string;
    prefectureCode: number;
    quantityMode: 'single' | 'pair' | 'moto';
  };
  fulfillmentService: PartnerServiceFlag;
  kycRequired: boolean;
  kycDocument: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
    status: 'uploaded' | 'verified' | 'rejected' | 'purged';
  } | null;
  assignedPartnerId: string | null;
  assignedPartnerTradeName: string | null;
  rankedCandidateIds: string[];
  handoffPin: string | null; // Never persisted in plaintext; returned once at order creation
  handoffPinHash?: string | null;
  handoffPinSalt?: string | null;
  pricingSnapshot: {
    plateManufacturingDh: number;
    serviceFeeDh: number;
    orderTotalDh: number;
    currency: 'MAD';
    pricingVersion: number;
    snapshotHash: string;
    lockedAt: string;
  };
  commissionSnapshot: ImmutableCommissionSnapshot | null;
  transitionHistory: NetworkOrderTransition[];
  dispute: NetworkOrderDispute | null;
  reviewId: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export interface PilotRolloutConfig {
  pilotCities: string[];
  restrictToPilotCities: boolean;
  defaultOfferTtlSeconds: number;
  maxCascadeAttempts: number;
  defaultCommissionRatePct: number;
  requireVerifiedDocsForActive: boolean;
  requirePinOnHandoff: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface NetworkRankedCandidate {
  partner: PartnerRecord;
  distanceKm: number;
  estimatedEtaMinutes: number;
  quotedTotalDh: number;
  plateManufacturingDh: number;
  serviceFeeDh: number;
  rankScore: number;
  breakdown: {
    distanceScore: number;
    availabilityScore: number;
    etaScore: number;
    qualityScore: number;
    priceScore: number;
  };
}
