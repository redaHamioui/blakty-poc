import type { PlateFormatId } from '../types/order.ts';
import type {
  CommissionLedgerEntry,
  GeoPoint,
  ImmutableCommissionSnapshot,
  NetworkOrderRecord,
  NetworkOrderStatus,
  NetworkRankedCandidate,
  NetworkUserRole,
  PartnerRecord,
  PartnerServiceFlag,
  PilotRolloutConfig,
  PublicPartnerCard,
} from '../types/partnerNetwork.ts';
import { sanitizeCsvCell } from './orderWorkflow.ts';

export const DEFAULT_PILOT_CONFIG: PilotRolloutConfig = {
  pilotCities: ['Oujda', 'Berkane', 'Nador', 'Casablanca'],
  restrictToPilotCities: false,
  defaultOfferTtlSeconds: 300, // 5 minutes TTL per cascading offer
  maxCascadeAttempts: 5,
  defaultCommissionRatePct: 12,
  requireVerifiedDocsForActive: true,
  requirePinOnHandoff: false,
  updatedAt: '2026-12-28T09:00:00.000Z',
  updatedBy: 'Système initial (PILOT)',
};

export const NETWORK_STATUS_META: Record<
  NetworkOrderStatus,
  { labelFr: string; labelAr: string; badgeClass: string }
> = {
  REQUESTED: {
    labelFr: 'Demandée',
    labelAr: 'مطلوبة',
    badgeClass: 'bg-sand text-stone border-sand-strong dark:bg-walnut-surface dark:text-sand-soft',
  },
  OFFERED: {
    labelFr: 'Proposée au partenaire',
    labelAr: 'معروضة على الورشة',
    badgeClass: 'bg-brass/15 text-brass-text border-brass/50 dark:text-brass-pale',
  },
  ACCEPTED: {
    labelFr: 'Acceptée',
    labelAr: 'مقبولة',
    badgeClass: 'bg-olive/15 text-olive border-olive/45 dark:text-olive-light',
  },
  IN_PRODUCTION: {
    labelFr: 'En gravure',
    labelAr: 'قيد التصنيع',
    badgeClass: 'bg-brass/20 text-brass-deep border-brass/55 dark:text-brass-pale',
  },
  READY: {
    labelFr: 'Prête (retrait/livraison)',
    labelAr: 'جاهزة للتسليم',
    badgeClass: 'bg-olive/20 text-olive-dark border-olive/55 dark:text-olive-light',
  },
  COMPLETED: {
    labelFr: 'Terminée',
    labelAr: 'مكتملة',
    badgeClass: 'bg-olive text-ivory border-olive',
  },
  REJECTED: {
    labelFr: 'Refusée',
    labelAr: 'مرفوضة',
    badgeClass: 'bg-burgundy/15 text-burgundy border-burgundy/40 dark:text-alert-soft',
  },
  EXPIRED: {
    labelFr: 'Expirée',
    labelAr: 'منتهية الصلاحية',
    badgeClass: 'bg-terracotta/15 text-terracotta-deep border-terracotta/45 dark:text-brass-pale',
  },
  CANCELLED: {
    labelFr: 'Annulée',
    labelAr: 'ملغاة',
    badgeClass: 'bg-charcoal/10 text-charcoal-soft border-sand-strong dark:bg-walnut-border/60 dark:text-sand-soft',
  },
  DISPUTED: {
    labelFr: 'En litige',
    labelAr: 'نزاع مفتوح',
    badgeClass: 'bg-burgundy text-ivory border-burgundy',
  },
  REFUNDED: {
    labelFr: 'Remboursée',
    labelAr: 'مستردة',
    badgeClass: 'bg-stone text-ivory border-stone',
  },
};

export const ALLOWED_NETWORK_TRANSITIONS: Record<NetworkOrderStatus, NetworkOrderStatus[]> = {
  REQUESTED: ['OFFERED', 'ACCEPTED', 'CANCELLED', 'REJECTED'],
  OFFERED: ['ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
  ACCEPTED: ['IN_PRODUCTION', 'CANCELLED', 'DISPUTED'],
  IN_PRODUCTION: ['READY', 'CANCELLED', 'DISPUTED'],
  READY: ['COMPLETED', 'DISPUTED', 'CANCELLED'],
  COMPLETED: ['DISPUTED', 'REFUNDED'],
  REJECTED: ['OFFERED', 'CANCELLED'],
  EXPIRED: ['OFFERED', 'CANCELLED'],
  CANCELLED: ['REFUNDED'],
  DISPUTED: ['COMPLETED', 'REFUNDED', 'CANCELLED'],
  REFUNDED: [],
};

export function validateNetworkTransition(
  order: Pick<NetworkOrderRecord, 'status'>,
  nextStatus: NetworkOrderStatus,
  role: NetworkUserRole,
  note?: string
): { allowed: boolean; error?: string } {
  if (order.status === nextStatus) {
    return { allowed: false, error: 'La commande est déjà dans ce statut.' };
  }
  const allowedTargets = ALLOWED_NETWORK_TRANSITIONS[order.status] ?? [];
  if (!allowedTargets.includes(nextStatus)) {
    return {
      allowed: false,
      error: `Transition interdite : ${order.status} → ${nextStatus}.`,
    };
  }
  if (role === 'customer') {
    if (nextStatus === 'CANCELLED' && (order.status === 'REQUESTED' || order.status === 'OFFERED')) {
      return { allowed: true };
    }
    if (nextStatus === 'DISPUTED' && ['ACCEPTED', 'IN_PRODUCTION', 'READY', 'COMPLETED'].includes(order.status)) {
      if (!note || note.trim().length < 4) {
        return { allowed: false, error: 'Motif obligatoire (4 caractères min.) pour ouvrir un litige.' };
      }
      return { allowed: true };
    }
    return { allowed: false, error: 'Action réservée à l’atelier partenaire ou à l’administration.' };
  }
  if (role === 'partner') {
    if (!['ACCEPTED', 'IN_PRODUCTION', 'READY', 'COMPLETED', 'REJECTED', 'DISPUTED'].includes(nextStatus)) {
      return { allowed: false, error: 'Le partenaire ne peut pas effectuer cette transition.' };
    }
    if ((nextStatus === 'REJECTED' || nextStatus === 'DISPUTED') && (!note || note.trim().length < 4)) {
      return { allowed: false, error: 'Motif obligatoire (4 caractères min.).' };
    }
    return { allowed: true };
  }
  if (['REJECTED', 'CANCELLED', 'DISPUTED', 'REFUNDED'].includes(nextStatus) && (!note || note.trim().length < 4)) {
    return { allowed: false, error: 'Motif explicite obligatoire (4 caractères min.).' };
  }
  return { allowed: true };
}

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return Number((2 * R * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(2));
}

export function getPartnerAvailability(
  partner: Pick<PartnerRecord, 'status' | 'isOpenManual' | 'dispatchPaused' | 'todayOrderCount' | 'dailyCapacity' | 'hours'>,
  atDate: Date = new Date()
): 'open' | 'closed' | 'unavailable' {
  if (partner.status !== 'ACTIVE_PARTNER') return 'unavailable';
  if (partner.dispatchPaused || !partner.isOpenManual) return 'unavailable';
  if (partner.todayOrderCount >= partner.dailyCapacity) return 'unavailable';

  // Use Africa/Casablanca local time when available, fallback to UTC+1
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Casablanca',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  }).formatToParts(atDate);
  const hh = Number(hourStr.find((p) => p.type === 'hour')?.value ?? atDate.getUTCHours());
  const mm = Number(hourStr.find((p) => p.type === 'minute')?.value ?? atDate.getUTCMinutes());
  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = hourStr.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const dayIdx = dayMap[weekday] ?? atDate.getUTCDay();

  if (partner.hours.closedDays.includes(dayIdx)) return 'closed';
  const [oh, om] = partner.hours.openTime.split(':').map(Number);
  const [ch, cm] = partner.hours.closeTime.split(':').map(Number);
  const nowMin = hh * 60 + mm;
  if (nowMin < oh * 60 + om || nowMin > ch * 60 + cm) return 'closed';
  return 'open';
}

export function getPartnerFormatRate(partner: PartnerRecord, format: PlateFormatId) {
  return partner.formatRates.find((r) => r.format === format && r.enabled) ?? null;
}

export function computePartnerQuote(
  partner: PartnerRecord,
  format: PlateFormatId,
  quantityMode: 'single' | 'pair' | 'moto',
  fulfillmentService: PartnerServiceFlag
): { plateManufacturingDh: number; serviceFeeDh: number; totalDh: number; etaMinutes: number } | null {
  const rate = getPartnerFormatRate(partner, format);
  if (!rate) return null;
  if (!partner.services[fulfillmentService]) return null;
  const qtyMultiplier = quantityMode === 'pair' ? 1.85 : 1; // Derived from partner's unit format rate
  const plateManufacturingDh = Math.round(rate.manufacturingPriceDh * qtyMultiplier);
  const serviceFeeDh =
    fulfillmentService === 'delivery'
      ? partner.deliveryFeeDh
      : fulfillmentService === 'installation'
        ? partner.installationFeeDh
        : 0;
  return {
    plateManufacturingDh,
    serviceFeeDh,
    totalDh: plateManufacturingDh + serviceFeeDh,
    etaMinutes: rate.estimatedEtaMinutes + (fulfillmentService === 'delivery' ? 45 : 0),
  };
}

export function buildPublicPartnerCard(
  partner: PartnerRecord,
  options: {
    customerLocation?: GeoPoint | null;
    format?: PlateFormatId;
    quantityMode?: 'single' | 'pair' | 'moto';
    service?: PartnerServiceFlag;
    now?: Date;
    ignoreHoursForPilotDisplay?: boolean;
  } = {}
): PublicPartnerCard {
  const distanceKm = options.customerLocation
    ? haversineDistanceKm(options.customerLocation, partner.location)
    : null;
  const quote =
    options.format && options.quantityMode && options.service
      ? computePartnerQuote(partner, options.format, options.quantityMode, options.service)
      : null;
  const fallbackRate = options.format ? getPartnerFormatRate(partner, options.format) : partner.formatRates.find((r) => r.enabled);
  const availability = getPartnerAvailability(partner, options.now);

  return {
    id: partner.id,
    dataOrigin: partner.dataOrigin,
    status: partner.status,
    tradeName: partner.tradeName,
    city: partner.city,
    address: partner.address,
    location: partner.location,
    coverageRadiusKm: partner.coverageRadiusKm,
    whatsapp: partner.whatsapp,
    hours: partner.hours,
    services: partner.services,
    formatRates: partner.formatRates,
    deliveryFeeDh: partner.deliveryFeeDh,
    installationFeeDh: partner.installationFeeDh,
    ratingAvg: partner.ratingAvg,
    ratingCount: partner.ratingCount,
    slaOnTimePct: partner.slaOnTimePct,
    distanceKm,
    estimatedEtaMinutes: quote?.etaMinutes ?? fallbackRate?.estimatedEtaMinutes ?? null,
    availability:
      options.ignoreHoursForPilotDisplay && partner.status === 'ACTIVE_PARTNER' && !partner.dispatchPaused && partner.isOpenManual && partner.todayOrderCount < partner.dailyCapacity
        ? 'open'
        : availability,
    matchingPriceDh: quote?.totalDh ?? fallbackRate?.manufacturingPriceDh ?? null,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${partner.location.lat},${partner.location.lng}`,
  };
}

/**
 * Smart Match ranking engine:
 * Filters to ACTIVE_PARTNER with capability, service flag, pilot city rule, capacity & radius,
 * then scores by distance (30%), availability (20%), ETA (15%), quality/rating (20%), price (15%).
 */
export function rankEligiblePartnersForOrder(
  partners: PartnerRecord[],
  input: {
    customerLocation: GeoPoint;
    city: string;
    format: PlateFormatId;
    quantityMode: 'single' | 'pair' | 'moto';
    fulfillmentService: PartnerServiceFlag;
    excludePartnerIds?: string[];
    now?: Date;
    ignoreHoursWindow?: boolean;
  },
  pilotConfig: PilotRolloutConfig
): NetworkRankedCandidate[] {
  const excluded = new Set(input.excludePartnerIds ?? []);
  const normCity = input.city.trim().toLowerCase();
  const pilotSet = new Set(pilotConfig.pilotCities.map((c) => c.trim().toLowerCase()));

  const candidates: Array<{
    partner: PartnerRecord;
    distanceKm: number;
    etaMinutes: number;
    plateManufacturingDh: number;
    serviceFeeDh: number;
    totalDh: number;
    avail: 'open' | 'closed' | 'unavailable';
  }> = [];

  for (const partner of partners) {
    if (excluded.has(partner.id)) continue;
    if (partner.status !== 'ACTIVE_PARTNER') continue;
    if (partner.dispatchPaused || !partner.isOpenManual) continue;
    if (partner.todayOrderCount >= partner.dailyCapacity) continue;
    if (pilotConfig.restrictToPilotCities && !pilotSet.has(partner.city.trim().toLowerCase())) {
      continue;
    }

    const quote = computePartnerQuote(partner, input.format, input.quantityMode, input.fulfillmentService);
    if (!quote) continue;

    const distanceKm = haversineDistanceKm(input.customerLocation, partner.location);
    if (distanceKm > partner.coverageRadiusKm && partner.city.trim().toLowerCase() !== normCity) {
      continue;
    }

    const avail = input.ignoreHoursWindow
      ? 'open'
      : getPartnerAvailability(partner, input.now);
    if (avail === 'unavailable') continue;

    candidates.push({
      partner,
      distanceKm,
      etaMinutes: quote.etaMinutes,
      plateManufacturingDh: quote.plateManufacturingDh,
      serviceFeeDh: quote.serviceFeeDh,
      totalDh: quote.totalDh,
      avail,
    });
  }

  if (candidates.length === 0) return [];

  const maxDist = Math.max(5, ...candidates.map((c) => c.distanceKm));
  const maxEta = Math.max(60, ...candidates.map((c) => c.etaMinutes));
  const minPrice = Math.min(...candidates.map((c) => c.totalDh));
  const maxPrice = Math.max(minPrice + 1, ...candidates.map((c) => c.totalDh));

  return candidates
    .map((c) => {
      const distanceScore = Math.round((1 - c.distanceKm / (maxDist + 1)) * 30);
      const availabilityScore = c.avail === 'open' ? 20 : 8;
      const etaScore = Math.round((1 - c.etaMinutes / (maxEta + 30)) * 15);
      const qualityRaw = (c.partner.ratingAvg / 5) * 0.6 + (c.partner.slaOnTimePct / 100) * 0.4;
      const qualityScore = Math.round(qualityRaw * 20);
      const priceScore = Math.round((1 - (c.totalDh - minPrice) / (maxPrice - minPrice)) * 15);
      const rankScore = distanceScore + availabilityScore + etaScore + qualityScore + priceScore;

      return {
        partner: c.partner,
        distanceKm: c.distanceKm,
        estimatedEtaMinutes: c.etaMinutes,
        quotedTotalDh: c.totalDh,
        plateManufacturingDh: c.plateManufacturingDh,
        serviceFeeDh: c.serviceFeeDh,
        rankScore,
        breakdown: {
          distanceScore,
          availabilityScore,
          etaScore,
          qualityScore,
          priceScore,
        },
      };
    })
    .sort((a, b) => b.rankScore - a.rankScore || a.distanceKm - b.distanceKm);
}

/** Deterministic non-cryptographic checksum for client-safe preview / frozen snapshot identity. */
export function deterministicSnapshotHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function computeImmutableCommissionSnapshot(params: {
  ledgerId: string;
  orderId: string;
  partnerId: string;
  orderTotalDh: number;
  commissionRatePct: number;
  lockedAt?: string;
}): Readonly<ImmutableCommissionSnapshot> {
  const lockedAt = params.lockedAt ?? new Date().toISOString();
  const safeRate = Math.max(0, Math.min(50, Number(params.commissionRatePct)));
  const commissionAmountDh = Number(((params.orderTotalDh * safeRate) / 100).toFixed(2));
  const partnerPayoutDh = Number((params.orderTotalDh - commissionAmountDh).toFixed(2));
  const hashInput = `${params.ledgerId}|${params.orderId}|${params.partnerId}|${params.orderTotalDh}|${safeRate}|${commissionAmountDh}|${partnerPayoutDh}|${lockedAt}`;
  return Object.freeze({
    ledgerId: params.ledgerId,
    orderId: params.orderId,
    partnerId: params.partnerId,
    orderTotalDh: Number(params.orderTotalDh.toFixed(2)),
    commissionRatePct: safeRate,
    commissionAmountDh,
    partnerPayoutDh,
    currency: 'MAD',
    snapshotHash: deterministicSnapshotHash(hashInput),
    lockedAt,
  });
}

export function exportCommissionLedgerToCsv(entries: CommissionLedgerEntry[]): string {
  const headers = [
    'Ledger ID',
    'Origine',
    'Commande',
    'Partenaire',
    'Total (DH)',
    'Commission (%)',
    'Frais BLAKTY (DH)',
    'Net Partenaire (DH)',
    'Statut',
    'Hash Snapshot',
    'Date Verrouillage',
  ];
  const lines = [headers.map(sanitizeCsvCell).join(';')];
  for (const e of entries) {
    lines.push(
      [
        e.ledgerId,
        e.dataOrigin,
        e.orderRef,
        e.partnerTradeName,
        e.orderTotalDh,
        e.commissionRatePct,
        e.commissionAmountDh,
        e.partnerPayoutDh,
        e.settlementStatus,
        e.snapshotHash,
        e.lockedAt,
      ]
        .map(sanitizeCsvCell)
        .join(';')
    );
  }
  return lines.join('\n');
}

/**
 * Pilot mock fixtures clearly tagged MOCK_PILOT_DATA.
 * Zero "NARSA-certified" or state-approved claims.
 */
export const MOCK_PILOT_PARTNERS: PartnerRecord[] = [
  {
    id: 'prt-oujda-oriental',
    dataOrigin: 'MOCK_PILOT_DATA',
    status: 'ACTIVE_PARTNER',
    tradeName: 'Atelier Gravure Al-Maghreb (PILOT)',
    legalName: 'Al-Maghreb Signalétique SARL — MOCK',
    registrationRef: 'MOCK-RC-OUJ-1042',
    city: 'Oujda',
    address: 'Boulevard Mohammed V, près Rond-Point Lazaret, Oujda',
    location: { lat: 34.6814, lng: -1.9086 },
    coverageRadiusKm: 20,
    phone: '+212600001001',
    whatsapp: '+212600001001',
    email: 'atelier.oriental@mock.blakty.local',
    hours: { openTime: '08:30', closeTime: '19:30', closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: 'car-front', manufacturingPriceDh: 95, estimatedEtaMinutes: 45, enabled: true },
      { format: 'car-rear', manufacturingPriceDh: 95, estimatedEtaMinutes: 45, enabled: true },
      { format: 'moto', manufacturingPriceDh: 80, estimatedEtaMinutes: 40, enabled: true },
      { format: 'special', manufacturingPriceDh: 115, estimatedEtaMinutes: 90, enabled: true },
    ],
    deliveryFeeDh: 20,
    installationFeeDh: 35,
    dailyCapacity: 18,
    todayOrderCount: 4,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ['Aluminium embouti standard', 'Pose rapide sur rendez-vous à Oujda'],
    ratingAvg: 4.8,
    ratingCount: 19,
    acceptanceRatePct: 96,
    slaOnTimePct: 95,
    verificationDocs: [
      {
        id: 'pdoc-ouj-1',
        label: 'Registre de commerce (spécimen fictif)',
        originalName: 'rc-mock-oujda.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 12400,
        storageKey: 'specimen-demo-missing',
        uploadedAt: '2026-12-20T09:00:00.000Z',
        status: 'verified',
        reviewedBy: 'Admin Pilot',
        reviewedAt: '2026-12-20T12:00:00.000Z',
        rejectionReason: null,
      },
    ],
    createdAt: '2026-12-20T09:00:00.000Z',
    verifiedAt: '2026-12-20T12:00:00.000Z',
    activatedAt: '2026-12-20T13:00:00.000Z',
    suspendedReason: null,
  },
  {
    id: 'prt-oujda-elqods',
    dataOrigin: 'MOCK_PILOT_DATA',
    status: 'ACTIVE_PARTNER',
    tradeName: 'Signalétique El Qods (PILOT)',
    legalName: 'El Qods Auto Services — MOCK',
    registrationRef: 'MOCK-AE-OUJ-2201',
    city: 'Oujda',
    address: 'Quartier El Qods, Avenue Allal El Fassi, Oujda',
    location: { lat: 34.6712, lng: -1.8945 },
    coverageRadiusKm: 15,
    phone: '+212600001002',
    whatsapp: '+212600001002',
    email: 'elqods@mock.blakty.local',
    hours: { openTime: '09:00', closeTime: '18:30', closedDays: [0] },
    services: { pickup: true, delivery: true, installation: false },
    formatRates: [
      { format: 'car-front', manufacturingPriceDh: 89, estimatedEtaMinutes: 60, enabled: true },
      { format: 'car-rear', manufacturingPriceDh: 89, estimatedEtaMinutes: 60, enabled: true },
      { format: 'moto', manufacturingPriceDh: 79, estimatedEtaMinutes: 50, enabled: true },
      { format: 'special', manufacturingPriceDh: 120, estimatedEtaMinutes: 120, enabled: false },
    ],
    deliveryFeeDh: 25,
    installationFeeDh: 0,
    dailyCapacity: 12,
    todayOrderCount: 3,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ['Tarif compétitif paire voiture', 'Retrait atelier sans attente'],
    ratingAvg: 4.5,
    ratingCount: 11,
    acceptanceRatePct: 91,
    slaOnTimePct: 90,
    verificationDocs: [],
    createdAt: '2026-12-21T09:00:00.000Z',
    verifiedAt: '2026-12-21T11:30:00.000Z',
    activatedAt: '2026-12-21T12:00:00.000Z',
    suspendedReason: null,
  },
  {
    id: 'prt-berkane-rif',
    dataOrigin: 'MOCK_PILOT_DATA',
    status: 'ACTIVE_PARTNER',
    tradeName: 'Plaque Express Berkane (PILOT)',
    legalName: 'Berkane Gravure Individuelle — MOCK',
    registrationRef: 'MOCK-AE-BRK-3304',
    city: 'Berkane',
    address: 'Avenue Mohammed V, centre-ville, Berkane',
    location: { lat: 34.9200, lng: -2.3200 },
    coverageRadiusKm: 25,
    phone: '+212600001003',
    whatsapp: '+212600001003',
    email: 'berkane@mock.blakty.local',
    hours: { openTime: '08:30', closeTime: '18:00', closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: 'car-front', manufacturingPriceDh: 99, estimatedEtaMinutes: 75, enabled: true },
      { format: 'car-rear', manufacturingPriceDh: 99, estimatedEtaMinutes: 75, enabled: true },
      { format: 'moto', manufacturingPriceDh: 85, estimatedEtaMinutes: 60, enabled: true },
      { format: 'special', manufacturingPriceDh: 125, estimatedEtaMinutes: 120, enabled: true },
    ],
    deliveryFeeDh: 30,
    installationFeeDh: 40,
    dailyCapacity: 10,
    todayOrderCount: 2,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 14,
    portfolioNotes: ['Couverture Berkane / Saïdia / Ahfir'],
    ratingAvg: 4.6,
    ratingCount: 8,
    acceptanceRatePct: 88,
    slaOnTimePct: 92,
    verificationDocs: [],
    createdAt: '2026-12-22T09:00:00.000Z',
    verifiedAt: '2026-12-22T14:00:00.000Z',
    activatedAt: '2026-12-22T15:00:00.000Z',
    suspendedReason: null,
  },
  {
    id: 'prt-casa-maarif',
    dataOrigin: 'MOCK_PILOT_DATA',
    status: 'VERIFIED',
    tradeName: 'Atelier Maârif Métal (PILOT — non activé)',
    legalName: 'Maârif Metal Design — MOCK',
    registrationRef: 'MOCK-RC-CAS-7720',
    city: 'Casablanca',
    address: 'Rue Abou El Alaa El Maâri, Maârif, Casablanca',
    location: { lat: 33.5883, lng: -7.6311 },
    coverageRadiusKm: 18,
    phone: '+212600001004',
    whatsapp: '+212600001004',
    email: 'maarif@mock.blakty.local',
    hours: { openTime: '09:00', closeTime: '19:00', closedDays: [0] },
    services: { pickup: true, delivery: true, installation: true },
    formatRates: [
      { format: 'car-front', manufacturingPriceDh: 109, estimatedEtaMinutes: 60, enabled: true },
      { format: 'car-rear', manufacturingPriceDh: 109, estimatedEtaMinutes: 60, enabled: true },
      { format: 'moto', manufacturingPriceDh: 95, estimatedEtaMinutes: 60, enabled: true },
      { format: 'special', manufacturingPriceDh: 135, estimatedEtaMinutes: 150, enabled: true },
    ],
    deliveryFeeDh: 30,
    installationFeeDh: 45,
    dailyCapacity: 20,
    todayOrderCount: 0,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ['En attente activation pilote Casablanca'],
    ratingAvg: 0,
    ratingCount: 0,
    acceptanceRatePct: 100,
    slaOnTimePct: 100,
    verificationDocs: [],
    createdAt: '2026-12-23T10:00:00.000Z',
    verifiedAt: '2026-12-24T10:00:00.000Z',
    activatedAt: null,
    suspendedReason: null,
  },
  {
    id: 'prt-oujda-pending',
    dataOrigin: 'MOCK_PILOT_DATA',
    status: 'REGISTERED',
    tradeName: 'Gravure Hay Andalous (En attente vérif.)',
    legalName: 'Hay Andalous Atelier — MOCK',
    registrationRef: 'MOCK-AE-OUJ-9901',
    city: 'Oujda',
    address: 'Hay Andalous, Oujda',
    location: { lat: 34.6915, lng: -1.9255 },
    coverageRadiusKm: 10,
    phone: '+212600001005',
    whatsapp: '+212600001005',
    email: 'andalous@mock.blakty.local',
    hours: { openTime: '09:00', closeTime: '18:00', closedDays: [0] },
    services: { pickup: true, delivery: false, installation: false },
    formatRates: [
      { format: 'car-front', manufacturingPriceDh: 90, estimatedEtaMinutes: 90, enabled: true },
      { format: 'car-rear', manufacturingPriceDh: 90, estimatedEtaMinutes: 90, enabled: true },
      { format: 'moto', manufacturingPriceDh: 80, estimatedEtaMinutes: 90, enabled: true },
      { format: 'special', manufacturingPriceDh: 110, estimatedEtaMinutes: 180, enabled: false },
    ],
    deliveryFeeDh: 0,
    installationFeeDh: 0,
    dailyCapacity: 8,
    todayOrderCount: 0,
    isOpenManual: true,
    dispatchPaused: false,
    commissionRatePct: 12,
    portfolioNotes: ['Inscription pilote soumise — documents à vérifier'],
    ratingAvg: 0,
    ratingCount: 0,
    acceptanceRatePct: 100,
    slaOnTimePct: 100,
    verificationDocs: [],
    createdAt: '2026-12-27T11:00:00.000Z',
    verifiedAt: null,
    activatedAt: null,
    suspendedReason: null,
  },
];

export const PILOT_CITY_CENTERS: Record<string, { label: string; center: GeoPoint; zoomKm: number }> = {
  Oujda: { label: 'Oujda (Pilote)', center: { lat: 34.6765, lng: -1.9015 }, zoomKm: 5.5 },
  Berkane: { label: 'Berkane / Oriental', center: { lat: 34.92, lng: -2.32 }, zoomKm: 14 },
  Casablanca: { label: 'Casablanca', center: { lat: 33.5883, lng: -7.6311 }, zoomKm: 12 },
  All: { label: 'Toutes villes', center: { lat: 34.35, lng: -4.2 }, zoomKm: 360 },
};
