import type { PlateFormatId } from '../types/order';
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  GeoPoint,
  NetworkOrderRecord,
  NetworkOrderStatus,
  NetworkUserRole,
  OrderRoutingMode,
  PartnerRecord,
  PartnerReviewRecord,
  PartnerServiceFlag,
  PartnerStatus,
  PilotRolloutConfig,
  PublicPartnerCard,
} from '../types/partnerNetwork';
import type { ApiErrorResponse } from '../../packages/contracts/http';

export interface NetworkAuthUser {
  id: string;
  email: string;
  displayName: string;
  role: NetworkUserRole;
  partnerId: string | null;
}

async function reqJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let msg = `Erreur serveur (${res.status})`;
    try {
      const data = (await res.json()) as Partial<ApiErrorResponse>;
      if (data?.error) msg = data.error;
    } catch {
      // Keep HTTP fallback
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const partnerApi = {
  getConfig: () => reqJson<{ config: PilotRolloutConfig }>('/api/network/config'),

  searchPublicPartners: (params: {
    city?: string;
    q?: string;
    format?: PlateFormatId;
    quantityMode?: 'single' | 'pair' | 'moto';
    service?: PartnerServiceFlag;
    lat?: number;
    lng?: number;
  }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return reqJson<{ partners: PublicPartnerCard[]; pilotConfig: PilotRolloutConfig }>(
      `/api/network/partners?${qs.toString()}`
    );
  },

  registerPartner: (payload: {
    tradeName: string;
    legalName: string;
    registrationRef: string;
    googlePlaceId?: string;
    city: string;
    address: string;
    location: GeoPoint;
    coverageRadiusKm: number;
    phone: string;
    whatsapp: string;
    email: string;
    password: string;
    services: Record<PartnerServiceFlag, boolean>;
    formatRates: PartnerRecord['formatRates'];
    deliveryFeeDh: number;
    installationFeeDh: number;
    dailyCapacity: number;
    hours: PartnerRecord['hours'];
    portfolioNotes: string[];
    verificationDoc?: { label: string; fileName: string; mimeType: string; base64: string };
  }) =>
    reqJson<{ token: string; user: NetworkAuthUser; partner: PartnerRecord }>(
      '/api/network/partners/register',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  loginNetwork: (email: string, password: string) =>
    reqJson<{ token: string; user: NetworkAuthUser }>('/api/network/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  startPilotPartnerSession: (partnerId: string) =>
    reqJson<{ token: string; demoMode: boolean; user: NetworkAuthUser; partner: PartnerRecord }>(
      '/api/network/auth/pilot-partner-session',
      { method: 'POST', body: JSON.stringify({ partnerId }) }
    ),

  createNetworkOrder: (payload: {
    idempotencyKey: string;
    routingMode: OrderRoutingMode;
    selectedPartnerId?: string | null;
    customerName: string;
    customerPhone: string;
    city: string;
    address: string;
    customerLocation?: GeoPoint | null;
    plate: NetworkOrderRecord['plate'];
    fulfillmentService: PartnerServiceFlag;
    kycRequired?: boolean;
  }) =>
    reqJson<{
      order: NetworkOrderRecord;
      initialOffer: DispatchOfferRecord | null;
      rankedCandidates: Array<{
        partnerId: string;
        tradeName: string;
        distanceKm: number;
        rankScore: number;
        quotedTotalDh: number;
        estimatedEtaMinutes: number;
      }>;
    }>('/api/network/orders', { method: 'POST', body: JSON.stringify(payload) }) as Promise<{
      order: NetworkOrderRecord;
      initialOffer: DispatchOfferRecord | null;
      customerToken?: string;
      rankedCandidates: Array<{
        partnerId: string;
        tradeName: string;
        distanceKm: number;
        rankScore: number;
        quotedTotalDh: number;
        estimatedEtaMinutes: number;
      }>;
    }>,

  getOrderStatus: (orderId: string, token?: string | null) =>
    reqJson<{
      order: NetworkOrderRecord;
      offers: DispatchOfferRecord[];
      redacted?: boolean;
    }>(
      `/api/network/orders/${encodeURIComponent(orderId)}/status`,
      { method: 'GET' },
      token
    ),

  advanceCascade: (orderId: string, token?: string | null) =>
    reqJson<{
      order: NetworkOrderRecord;
      offers: DispatchOfferRecord[];
      expiredChanged: boolean;
      redacted?: boolean;
    }>(
      `/api/network/orders/${encodeURIComponent(orderId)}/advance-cascade`,
      { method: 'POST' },
      token
    ),

  openDispute: (token: string, orderId: string, reason: string) =>
    reqJson<{ order: NetworkOrderRecord }>(
      `/api/network/orders/${encodeURIComponent(orderId)}/dispute`,
      { method: 'POST', body: JSON.stringify({ reason }) },
      token
    ),

  // Partner portal
  getPartnerMe: (token: string) =>
    reqJson<{
      partner: PartnerRecord;
      stats: {
        pendingOffers: number;
        activeOrders: number;
        completedOrders: number;
        netRevenueDh: number;
        accruedFeesDh: number;
      };
      reviews: PartnerReviewRecord[];
    }>('/api/partner/me', {}, token),

  updatePartnerMe: (token: string, patch: Partial<PartnerRecord>) =>
    reqJson<{ partner: PartnerRecord }>(
      '/api/partner/me',
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    ),

  getPartnerOffers: (token: string) =>
    reqJson<{
      offers: Array<
        DispatchOfferRecord & {
          city: string;
          plateFormat: PlateFormatId;
          quantityMode: string;
          fulfillmentService: PartnerServiceFlag;
        }
      >;
    }>('/api/partner/offers', {}, token),

  respondToOffer: (token: string, offerId: string, action: 'accept' | 'decline', reason?: string) =>
    reqJson<{ offer: DispatchOfferRecord; order: NetworkOrderRecord; cascadedOffer: DispatchOfferRecord | null }>(
      `/api/partner/offers/${encodeURIComponent(offerId)}/respond`,
      { method: 'POST', body: JSON.stringify({ action, reason }) },
      token
    ),

  getPartnerOrders: (token: string) =>
    reqJson<{ orders: NetworkOrderRecord[] }>('/api/partner/orders', {}, token),

  transitionPartnerOrder: (
    token: string,
    orderId: string,
    status: NetworkOrderStatus,
    note?: string,
    handoffPin?: string
  ) =>
    reqJson<{
      order: NetworkOrderRecord;
      ledgerEntry: CommissionLedgerEntry | null;
      idempotentReplay?: boolean;
      whatsappNotify?: { url: string; autoSent: boolean };
    }>(
      `/api/partner/orders/${encodeURIComponent(orderId)}/transition`,
      { method: 'POST', body: JSON.stringify({ status, note, handoffPin }) },
      token
    ),

  getPartnerLedger: (token: string) =>
    reqJson<{ entries: CommissionLedgerEntry[] }>('/api/partner/ledger', {}, token),

  // Admin controls
  adminGetPartners: (token: string) =>
    reqJson<{ partners: PartnerRecord[]; config: PilotRolloutConfig }>(
      '/api/admin/network/partners',
      {},
      token
    ),

  adminUpdatePartnerStatus: (
    token: string,
    partnerId: string,
    status: PartnerStatus,
    reason?: string,
    commissionRatePct?: number
  ) =>
    reqJson<{ partner: PartnerRecord }>(
      `/api/admin/network/partners/${encodeURIComponent(partnerId)}/status`,
      { method: 'POST', body: JSON.stringify({ status, reason, commissionRatePct }) },
      token
    ),

  adminGetPartnerDocSignedUrl: (token: string, partnerId: string, docId: string) =>
    reqJson<{ url: string; ttlSeconds: number }>(
      `/api/admin/network/partners/${encodeURIComponent(partnerId)}/doc-signed-url`,
      { method: 'POST', body: JSON.stringify({ docId }) },
      token
    ),

  adminGetOrders: (token: string) =>
    reqJson<{ orders: NetworkOrderRecord[]; offers: DispatchOfferRecord[] }>(
      '/api/admin/network/orders',
      {},
      token
    ),

  adminOverridePartner: (token: string, orderId: string, partnerId: string) =>
    reqJson<{ order: NetworkOrderRecord }>(
      `/api/admin/network/orders/${encodeURIComponent(orderId)}/override-partner`,
      { method: 'POST', body: JSON.stringify({ partnerId }) },
      token
    ),

  adminResolveDispute: (token: string, orderId: string, resolution: string, note: string) =>
    reqJson<{ order: NetworkOrderRecord }>(
      `/api/admin/network/orders/${encodeURIComponent(orderId)}/resolve-dispute`,
      { method: 'POST', body: JSON.stringify({ resolution, note }) },
      token
    ),

  adminGetLedger: (token: string) =>
    reqJson<{ entries: CommissionLedgerEntry[] }>('/api/admin/network/ledger', {}, token),

  adminSettleLedger: (token: string, ledgerId: string) =>
    reqJson<{ entry: CommissionLedgerEntry }>(
      `/api/admin/network/ledger/${encodeURIComponent(ledgerId)}/settle`,
      { method: 'POST' },
      token
    ),

  adminUpdateConfig: (token: string, patch: Partial<PilotRolloutConfig>) =>
    reqJson<{ config: PilotRolloutConfig }>(
      '/api/admin/network/config',
      { method: 'PUT', body: JSON.stringify(patch) },
      token
    ),

  adminExport: async (token: string, resource: 'ledger' | 'partners', format: 'csv' | 'json') => {
    const res = await fetch(`/api/admin/network/export/${resource}?format=${format}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Export impossible.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blakty-${resource}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
