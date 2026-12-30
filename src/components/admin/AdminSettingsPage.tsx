import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  FileText,
  KeyRound,
  LogOut,
  Settings,
  ShieldCheck,
  Store,
  Users,
  Webhook,
} from 'lucide-react';
import { adminApi, type AuthUser } from '../../lib/adminApiClient';
import type {
  AdminAccountRecord,
  AdminRole,
  ExtendedPricingConfig,
  PlatformSettings,
  ServerAuditEntry,
} from '../../types/adminPlatform';
import { AdminPartnerNetworkPanel } from './AdminPartnerNetworkPanel';
import { KycSection } from './sections/KycSection';
import { OrdersSection } from './sections/OrdersSection';
import { PricingSection } from './sections/PricingSection';
import { SettingsSection as AdminSettingsSection } from './sections/SettingsSection';
import { SecondaryHeader } from '../layout/SecondaryHeader';
import { ErrorState } from '../ui/ErrorState';
import { SkeletonTable } from '../ui/Skeleton';

type SettingsSection =
  | 'pricing'
  | 'vehicle_docs'
  | 'orders'
  | 'network'
  | 'general'
  | 'billing'
  | 'legal'
  | 'rbac'
  | 'integrations';

interface AdminSettingsPageProps {
  token: string;
  user: AuthUser;
  onLogout: () => void;
  onBackToStore: () => void;
  onNotify: (msg: string) => void;
  initialSection?: SettingsSection;
}

export function AdminSettingsPage({
  token,
  user,
  onLogout,
  onBackToStore,
  onNotify,
  initialSection = 'pricing',
}: AdminSettingsPageProps) {
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pricing, setPricing] = useState<ExtendedPricingConfig | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [accounts, setAccounts] = useState<AdminAccountRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<ServerAuditEntry[]>([]);
  const [auditCategory, setAuditCategory] = useState('all');
  const [auditQuery, setAuditQuery] = useState('');

  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccName, setNewAccName] = useState('');
  const [newAccRole, setNewAccRole] = useState<AdminRole>('operator_kyc');

  const isAdmin = user.role === 'admin';

  async function refreshAll() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, sRes, aRes] = await Promise.all([
        adminApi.getPricing(token),
        adminApi.getSettings(token),
        adminApi.getAuditLogs(token, auditCategory, auditQuery),
      ]);
      setPricing(pRes.pricing);
      setSettings(sRes.settings);
      setAuditLogs(aRes.logs);
      if (user.role === 'admin' || user.role === 'readonly') {
        const accRes = await adminApi.getAccounts(token);
        setAccounts(accRes.accounts);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement paramètres.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleRefreshAudit() {
    try {
      const res = await adminApi.getAuditLogs(token, auditCategory, auditQuery);
      setAuditLogs(res.logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement audit.');
    }
  }

  async function handleSavePricing() {
    if (!pricing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminApi.savePricing(token, pricing);
      setPricing(res.pricing);
      onNotify(`Tarification enregistrée (v${res.pricing.version}, ${res.changedCount} changement(s))`);
      await handleRefreshAudit();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur sauvegarde tarifs.';
      setError(msg);
      onNotify(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveSettings() {
    if (!settings) return;
    setSaving(true);
    setError(null);
    try {
      const res = await adminApi.saveSettings(token, settings);
      setSettings(res.settings);
      onNotify('Paramètres plateforme enregistrés');
      await handleRefreshAudit();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erreur sauvegarde paramètres.';
      setError(msg);
      onNotify(msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await adminApi.createAccount(token, {
        email: newAccEmail,
        displayName: newAccName,
        role: newAccRole,
      });
      setAccounts((prev) => [...prev, res.account]);
      setNewAccEmail('');
      setNewAccName('');
      onNotify(`Compte créé (${res.account.role})`);
      await handleRefreshAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur création compte.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePatchAccount(id: string, patch: { role?: AdminRole; active?: boolean }) {
    setError(null);
    try {
      const res = await adminApi.updateAccount(token, id, patch);
      setAccounts((prev) => prev.map((a) => (a.id === id ? res.account : a)));
      onNotify('Accès RBAC mis à jour');
      await handleRefreshAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Modification refusée.');
    }
  }

  async function handleExport(resource: 'orders' | 'pricing-history', format: 'csv' | 'json') {
    setError(null);
    try {
      await adminApi.downloadExport(token, resource, format);
      onNotify(`Export ${resource} (${format.toUpperCase()}) généré`);
      await handleRefreshAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur export.');
    }
  }

  const tabs: Array<{ id: SettingsSection; label: string; icon: typeof Coins }> = [
    { id: 'pricing', label: 'Tarification (MAD)', icon: Coins },
    { id: 'vehicle_docs', label: 'Documents du véhicule', icon: FileText },
    { id: 'orders', label: 'Commandes & KYC', icon: ShieldCheck },
    { id: 'network', label: 'Réseau & Litiges', icon: Store },
    { id: 'general', label: 'Général', icon: Settings },
    { id: 'billing', label: 'Paiement & Facturation', icon: FileText },
    { id: 'legal', label: 'Légal (09-08 / NARSA)', icon: KeyRound },
    { id: 'rbac', label: 'Comptes & RBAC', icon: Users },
    { id: 'integrations', label: 'Intégrations & Exports', icon: Webhook },
  ];

  return (
    <div className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory">
      <SecondaryHeader
        eyebrow={
          <>
            Administration <span className="mx-1 text-brass">/</span> Paramètres{' '}
            <span className="font-mono text-[11px]">(/admin/settings)</span>
          </>
        }
        title="BLAKTY — Gouvernance, Tarification & Opérations"
        actions={
          <>
            <span className="hidden md:inline-block text-xs font-semibold text-brass-text dark:text-brass-pale">
              {user.displayName} · {user.role}
            </span>
            <button
              type="button"
              onClick={onBackToStore}
              className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5 focus-ring"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Boutique</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-3 rounded-lg border border-burgundy/40 text-burgundy dark:text-alert-soft text-xs font-semibold inline-flex items-center gap-1.5 focus-ring"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quitter</span>
            </button>
          </>
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Onglets responsives sans débordement */}
        <nav aria-label="Sections Administration Paramètres" className="overflow-x-auto pb-1">
          <div className="flex items-center gap-2 min-w-max">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = section === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-burgundy text-ivory border-burgundy'
                      : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border text-charcoal dark:text-ivory hover:border-brass'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>

        {error && <ErrorState message={error} onRetry={() => void handleRefreshAudit()} />}

        {loading && section !== 'orders' && section !== 'network' && section !== 'vehicle_docs' ? (
          <SkeletonTable rows={5} cols={4} />
        ) : null}

        {section === "vehicle_docs" && (
          <KycSection
            token={token}
            role={user.role}
            onNotify={onNotify}
            onMutated={() => void handleRefreshAudit()}
          />
        )}

        {section === "network" && (
          <AdminPartnerNetworkPanel token={token} isAdmin={isAdmin} onNotify={onNotify} />
        )}

        {!loading && section === "pricing" && pricing && (
          <PricingSection
            pricing={pricing}
            setPricing={setPricing}
            isAdmin={isAdmin}
            saving={saving}
            onSavePricing={handleSavePricing}
          />
        )}

        {section === "orders" && (
          <OrdersSection
            token={token}
            role={user.role}
            onNotify={onNotify}
            onOrderMutated={() => void handleRefreshAudit()}
          />
        )}

        {!loading && (section === "general" || section === "billing" || section === "legal" || section === "rbac" || section === "integrations") && (
          <AdminSettingsSection
            section={section}
            currentUserId={user.id}
            settings={settings}
            setSettings={setSettings}
            accounts={accounts}
            auditLogs={auditLogs}
            auditCategory={auditCategory}
            setAuditCategory={setAuditCategory}
            auditQuery={auditQuery}
            setAuditQuery={setAuditQuery}
            isAdmin={isAdmin}
            saving={saving}
            newAccName={newAccName}
            setNewAccName={setNewAccName}
            newAccEmail={newAccEmail}
            setNewAccEmail={setNewAccEmail}
            newAccRole={newAccRole}
            setNewAccRole={setNewAccRole}
            onSaveSettings={handleSaveSettings}
            onAddAccount={handleAddAccount}
            onPatchAccount={handlePatchAccount}
            onRefreshAudit={handleRefreshAudit}
            onExport={handleExport}
          />
        )}
      </main>
    </div>
  );
}
