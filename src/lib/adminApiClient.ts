import type {
  AdminAccountRecord,
  AdminRole,
  ExtendedPricingConfig,
  OrderOpsStatus,
  PlatformSettings,
  ServerAuditEntry,
  ServerOrderRecord,
} from '../types/adminPlatform';
import type { ApiErrorResponse } from '../../packages/contracts/http';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let msg = `Erreur serveur (${res.status})`;
    try {
      const data = (await res.json()) as Partial<ApiErrorResponse>;
      if (data?.error) msg = data.error;
    } catch {
      // Keep generic HTTP message
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

export const adminApi = {
  getAuthStatus: () =>
    apiRequest<{ setupRequired: boolean; envConfigured: boolean }>('/api/auth/status'),

  setupAdmin: (email: string, password: string) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email: string, password: string, role: AdminRole = 'admin') =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    }),

  getPricing: (token: string) =>
    apiRequest<{ pricing: ExtendedPricingConfig }>('/api/admin/pricing', {}, token),

  savePricing: (token: string, pricing: ExtendedPricingConfig) =>
    apiRequest<{ pricing: ExtendedPricingConfig; changedCount: number }>(
      '/api/admin/pricing',
      { method: 'PUT', body: JSON.stringify({ pricing }) },
      token
    ),

  getSettings: (token: string) =>
    apiRequest<{ settings: PlatformSettings }>('/api/admin/settings', {}, token),

  saveSettings: (token: string, settings: PlatformSettings) =>
    apiRequest<{ settings: PlatformSettings }>(
      '/api/admin/settings',
      { method: 'PUT', body: JSON.stringify({ settings }) },
      token
    ),

  getAccounts: (token: string) =>
    apiRequest<{ accounts: AdminAccountRecord[] }>('/api/admin/accounts', {}, token),

  createAccount: (token: string, payload: { email: string; displayName: string; role: AdminRole }) =>
    apiRequest<{ account: AdminAccountRecord }>(
      '/api/admin/accounts',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateAccount: (token: string, id: string, patch: { role?: AdminRole; active?: boolean }) =>
    apiRequest<{ account: AdminAccountRecord }>(
      `/api/admin/accounts/${encodeURIComponent(id)}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
      token
    ),

  getOrders: (
    token: string,
    params: { status?: string; city?: string; type?: string; q?: string } = {}
  ) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.city) qs.set('city', params.city);
    if (params.type) qs.set('type', params.type);
    if (params.q) qs.set('q', params.q);
    return apiRequest<{ orders: ServerOrderRecord[]; totalCount: number }>(
      `/api/admin/orders?${qs.toString()}`,
      {},
      token
    );
  },

  transitionOrder: (token: string, id: string, status: OrderOpsStatus, note?: string) =>
    apiRequest<{ order: ServerOrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}/transition`,
      { method: 'POST', body: JSON.stringify({ status, note }) },
      token
    ),

  updateTracking: (
    token: string,
    id: string,
    payload: { carrier?: ServerOrderRecord['carrier']; parcelNumber?: string }
  ) =>
    apiRequest<{ order: ServerOrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}/tracking`,
      { method: 'PATCH', body: JSON.stringify(payload) },
      token
    ),

  getWhatsAppLink: (token: string, id: string, target: 'customer' | 'workshop' = 'customer') =>
    apiRequest<{
      url: string;
      message: string;
      autoSent: false;
      webhookConfigured: boolean;
      notice: string;
    }>(`/api/admin/orders/${encodeURIComponent(id)}/whatsapp-link?target=${target}`, {}, token),

  issueSignedKycUrl: (token: string, id: string) =>
    apiRequest<{ url: string; expiresAt: string; ttlSeconds: number }>(
      `/api/admin/orders/${encodeURIComponent(id)}/kyc/signed-url`,
      { method: 'POST' },
      token
    ),

  decideKyc: (token: string, id: string, decision: 'verified' | 'rejected', reason?: string) =>
    apiRequest<{ order: ServerOrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}/kyc/decision`,
      { method: 'POST', body: JSON.stringify({ decision, reason }) },
      token
    ),

  purgeKyc: (token: string, id: string) =>
    apiRequest<{ order: ServerOrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(id)}/kyc/purge`,
      { method: 'POST' },
      token
    ),

  getAuditLogs: (token: string, category = 'all', q = '') => {
    const qs = new URLSearchParams({ category, q });
    return apiRequest<{ logs: ServerAuditEntry[] }>(`/api/admin/audit?${qs.toString()}`, {}, token);
  },

  downloadExport: async (
    token: string,
    resource: 'orders' | 'pricing-history',
    format: 'csv' | 'json'
  ) => {
    const res = await fetch(`/api/admin/export/${resource}?format=${format}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Échec de l’export (${res.status})`);
    const text = await res.text();
    const mime = format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8';
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `blakty-${resource}.${format}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
