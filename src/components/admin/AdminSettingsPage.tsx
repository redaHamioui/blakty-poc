import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Download,
  FileText,
  History,
  KeyRound,
  LogOut,
  Save,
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
import { AdminOrderOpsPanel } from './AdminOrderOpsPanel';
import { AdminPartnerNetworkPanel } from './AdminPartnerNetworkPanel';
import { AdminVehicleDocumentsPanel } from './AdminVehicleDocumentsPanel';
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

        {section === 'vehicle_docs' && (
          <AdminVehicleDocumentsPanel
            token={token}
            role={user.role}
            onNotify={onNotify}
            onMutated={() => void handleRefreshAudit()}
          />
        )}

        {section === 'network' && (
          <AdminPartnerNetworkPanel token={token} isAdmin={isAdmin} onNotify={onNotify} />
        )}

        {/* 1. TARIFICATION COMMERCIALE (MAD) */}
        {!loading && section === 'pricing' && pricing && (
          <div className="space-y-5">
            <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-brass/55 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-extrabold">
                  Tarification autoritaire serveur — Version v{pricing.version} ({pricing.currency})
                </h2>
                <p className="text-xs text-stone dark:text-sand-soft">
                  Aucun prix n’est modifiable rétroactivement : chaque commande conserve son snapshot figé et hashé.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePricing()}
                  className="min-h-[42px] px-5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Enregistrement…' : 'Enregistrer la grille serveur'}
                </button>
              )}
            </div>

            {/* Dates d'effet + Pose Oujda */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Date d’effet début (effective_from)
                </label>
                <input
                  type="date"
                  disabled={!isAdmin}
                  value={pricing.effectiveFrom}
                  onChange={(e) => setPricing({ ...pricing, effectiveFrom: e.target.value })}
                  className="w-full h-9 px-2.5 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Date d’effet fin (effective_to)
                </label>
                <input
                  type="date"
                  disabled={!isAdmin}
                  value={pricing.effectiveTo ?? ''}
                  onChange={(e) => setPricing({ ...pricing, effectiveTo: e.target.value || null })}
                  className="w-full h-9 px-2.5 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Pose Oujda (DH)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={pricing.installationOujdaFeeDh}
                  onChange={(e) =>
                    setPricing({ ...pricing, installationOujdaFeeDh: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full h-9 px-2.5 font-mono text-xs font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut tabular-nums"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex items-center justify-between">
                <span className="text-xs font-semibold">Pose Oujda active</span>
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={pricing.installationOujdaActive}
                  onChange={(e) => setPricing({ ...pricing, installationOujdaActive: e.target.checked })}
                  className="h-4 w-4 accent-burgundy"
                />
              </div>
            </div>

            {/* Plaques voiture, moto & spéciales */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border">
                <h3 className="text-xs font-bold">Plaques Voiture, Moto &amp; Formats Spéciaux (DH TTC)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[640px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-3 py-2.5">Format</th>
                      <th className="px-3 py-2.5 text-end">Base (DH)</th>
                      <th className="px-3 py-2.5 text-end">Supplément finition (DH)</th>
                      <th className="px-3 py-2.5 text-end">Total TTC</th>
                      <th className="px-4 py-2.5 text-center">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.plates.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-2.5 uppercase font-mono text-[11px] text-brass-text dark:text-brass-pale">
                          {p.vehicleKind}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold">{p.label}</p>
                          <p className="text-[11px] text-stone dark:text-sand-soft">{p.sublabel}</p>
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <input
                            type="number"
                            min={0}
                            disabled={!isAdmin}
                            value={p.basePriceDh}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id ? { ...x, basePriceDh: Math.max(0, Number(e.target.value) || 0) } : x
                                ),
                              })
                            }
                            aria-label={`Prix base ${p.label}`}
                            className="w-24 h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <input
                            type="number"
                            min={0}
                            disabled={!isAdmin}
                            value={p.finishSurchargeDh}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id
                                    ? { ...x, finishSurchargeDh: Math.max(0, Number(e.target.value) || 0) }
                                    : x
                                ),
                              })
                            }
                            aria-label={`Supplément finition ${p.label}`}
                            className="w-20 h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-end font-mono font-bold text-burgundy dark:text-brass-pale">
                          {p.basePriceDh + p.finishSurchargeDh} DH
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            disabled={!isAdmin}
                            checked={p.active}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id ? { ...x, active: e.target.checked } : x
                                ),
                              })
                            }
                            aria-label={`Activer ${p.label}`}
                            className="h-4 w-4 accent-olive"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Accessoires & Dropshipping (achat réf. / vente / bundles) */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border">
                <h3 className="text-xs font-bold">Accessoires, Dropshipping &amp; Bundles (achat réf. / vente)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[660px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">SKU</th>
                      <th className="px-3 py-2.5">Produit / Bundle</th>
                      <th className="px-3 py-2.5 text-end">Achat réf. (DH)</th>
                      <th className="px-3 py-2.5 text-end">Vente TTC (DH)</th>
                      <th className="px-3 py-2.5 text-end">Marge brute</th>
                      <th className="px-4 py-2.5 text-center">Actif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.accessories.map((a) => {
                      const margin = a.salePriceDh - a.costRefDh;
                      return (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5 font-mono text-[11px]">{a.sku}</td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold">
                              {a.label} {a.isBundle ? '· Bundle' : ''}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <input
                              type="number"
                              min={0}
                              disabled={!isAdmin}
                              value={a.costRefDh}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, costRefDh: Math.max(0, Number(e.target.value) || 0) } : x
                                  ),
                                })
                              }
                              className="w-20 h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <input
                              type="number"
                              min={0}
                              disabled={!isAdmin}
                              value={a.salePriceDh}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, salePriceDh: Math.max(0, Number(e.target.value) || 0) } : x
                                  ),
                                })
                              }
                              className="w-20 h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                            />
                          </td>
                          <td
                            className={`px-3 py-2.5 text-end font-mono font-semibold ${
                              margin >= 0 ? 'text-olive dark:text-olive-light' : 'text-burgundy'
                            }`}
                          >
                            {margin} DH
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!isAdmin}
                              checked={a.active}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, active: e.target.checked } : x
                                  ),
                                })
                              }
                              className="h-4 w-4 accent-olive"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Zones de livraison + B2B + Codes promo */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 space-y-3">
                <h3 className="text-xs font-bold">Zones de livraison &amp; délais</h3>
                {pricing.deliveryZones.map((z) => (
                  <div
                    key={z.id}
                    className="grid grid-cols-1 sm:grid-cols-[1fr_90px_110px_auto] gap-2 items-center border-b border-sand dark:border-walnut-border pb-2.5 last:border-b-0 last:pb-0 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{z.label}</p>
                      <p className="text-[11px] text-stone dark:text-sand-soft">{z.citiesHint}</p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={z.feeDh}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, feeDh: Math.max(0, Number(e.target.value) || 0) } : x
                          ),
                        })
                      }
                      aria-label={`Frais livraison ${z.label}`}
                      className="h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={z.estimatedDelay}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, estimatedDelay: e.target.value } : x
                          ),
                        })
                      }
                      aria-label={`Délai ${z.label}`}
                      className="h-8 px-2 text-[11px] rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                    <input
                      type="checkbox"
                      disabled={!isAdmin}
                      checked={z.active}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, active: e.target.checked } : x
                          ),
                        })
                      }
                      aria-label={`Activer zone ${z.label}`}
                      className="h-4 w-4 accent-olive"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold">Paliers Pro / B2B</h3>
                  {pricing.b2bTiers.map((t) => (
                    <div key={t.id} className="grid grid-cols-[1fr_76px_76px] gap-2 items-center text-xs">
                      <span className="font-medium truncate">{t.label}</span>
                      <input
                        type="number"
                        min={1}
                        disabled={!isAdmin}
                        value={t.minUnits}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            b2bTiers: pricing.b2bTiers.map((x) =>
                              x.id === t.id ? { ...x, minUnits: Math.max(1, Number(e.target.value) || 1) } : x
                            ),
                          })
                        }
                        aria-label={`Seuil unités ${t.label}`}
                        className="h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                      <input
                        type="number"
                        min={0}
                        max={60}
                        disabled={!isAdmin}
                        value={t.discountPct}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            b2bTiers: pricing.b2bTiers.map((x) =>
                              x.id === t.id
                                ? { ...x, discountPct: Math.max(0, Math.min(60, Number(e.target.value) || 0)) }
                                : x
                            ),
                          })
                        }
                        aria-label={`Remise % ${t.label}`}
                        className="h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-2.5">
                  <h3 className="text-xs font-bold">Codes promotionnels</h3>
                  {pricing.promoCodes.map((pr) => (
                    <div key={pr.id} className="grid grid-cols-[1fr_70px_auto] gap-2 items-center text-xs">
                      <span className="font-mono font-bold">
                        {pr.code}{' '}
                        <span className="font-sans font-normal text-[11px] text-stone dark:text-sand-soft">
                          ({pr.effectiveFrom} → {pr.effectiveTo})
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-end">-{pr.discountPct}%</span>
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={pr.active}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            promoCodes: pricing.promoCodes.map((x) =>
                              x.id === pr.id ? { ...x, active: e.target.checked } : x
                            ),
                          })
                        }
                        aria-label={`Activer code ${pr.code}`}
                        className="h-4 w-4 accent-olive"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Historique tarifaire */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border flex items-center gap-2">
                <History className="h-4 w-4 text-brass-text" />
                <h3 className="text-xs font-bold">Historique &amp; audit des prix ({pricing.history.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[640px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Auteur</th>
                      <th className="px-3 py-2.5">Ligne</th>
                      <th className="px-3 py-2.5">Ancien</th>
                      <th className="px-3 py-2.5">Nouveau</th>
                      <th className="px-4 py-2.5">Effet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.history.slice(0, 20).map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-2 font-mono text-[11px]">
                          {new Date(h.timestamp).toLocaleString('fr-FR')}
                        </td>
                        <td className="px-3 py-2">{h.actor}</td>
                        <td className="px-3 py-2 font-semibold">{h.targetLabel}</td>
                        <td className="px-3 py-2 font-mono text-stone dark:text-sand-soft">{h.previousValue}</td>
                        <td className="px-3 py-2 font-mono font-bold text-olive dark:text-olive-light">
                          {h.newValue}
                        </td>
                        <td className="px-4 py-2 font-mono text-[11px]">
                          {h.effectiveFrom}
                          {h.effectiveTo ? ` → ${h.effectiveTo}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 2. COMMANDES & KYC */}
        {section === 'orders' && (
          <AdminOrderOpsPanel
            token={token}
            role={user.role}
            onNotify={onNotify}
            onOrderMutated={() => void handleRefreshAudit()}
          />
        )}

        {/* 3. GÉNÉRAL & IDENTITÉ */}
        {!loading && section === 'general' && settings && (
          <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4 max-w-3xl">
            <h2 className="text-sm font-extrabold">Général &amp; Identité commerciale</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold">Nom commercial</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.general.tradeName}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, tradeName: e.target.value } })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Téléphone officiel</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.general.officialPhone}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, officialPhone: e.target.value } })
                  }
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">WhatsApp officiel</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.general.officialWhatsapp}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, officialWhatsapp: e.target.value } })
                  }
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">E-mail officiel</span>
                <input
                  type="email"
                  disabled={!isAdmin}
                  value={settings.general.officialEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, officialEmail: e.target.value } })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">Adresse atelier</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.general.workshopAddress}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, workshopAddress: e.target.value } })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Fuseau horaire</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.general.timezone}
                  onChange={(e) =>
                    setSettings({ ...settings, general: { ...settings.general, timezone: e.target.value } })
                  }
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Devise</span>
                <input
                  type="text"
                  disabled
                  value="MAD (Dirham marocain)"
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-sand dark:bg-walnut/60"
                />
              </label>
            </div>
            <label className="flex items-center gap-2.5 text-xs font-semibold pt-2">
              <input
                type="checkbox"
                disabled={!isAdmin}
                checked={settings.general.maintenanceMode}
                onChange={(e) =>
                  setSettings({ ...settings, general: { ...settings.general, maintenanceMode: e.target.checked } })
                }
                className="h-4 w-4 accent-burgundy"
              />
              Activer le mode maintenance
            </label>
            {isAdmin && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSettings()}
                className="min-h-[42px] px-5 rounded-lg bg-burgundy text-ivory text-xs font-semibold inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Enregistrer
              </button>
            )}
          </div>
        )}

        {/* 4. PAIEMENT & FACTURATION */}
        {!loading && section === 'billing' && settings && (
          <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4 max-w-3xl text-xs">
            <h2 className="text-sm font-extrabold">Paiement &amp; Facturation</h2>
            <div className="space-y-2.5">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={settings.billing.codEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, billing: { ...settings.billing, codEnabled: e.target.checked } })
                  }
                  className="h-4 w-4 accent-olive"
                />
                Paiement à la livraison (COD) actif
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={settings.billing.bankTransferEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      billing: { ...settings.billing, bankTransferEnabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-olive"
                />
                Virement bancaire manuel actif
              </label>
              <p className="p-2.5 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-stone dark:text-sand-soft">
                Passerelle carte en ligne : <strong>non activée</strong> (nécessite contrat CMI / Naps / Payzone et validation webhook serveur).
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-semibold">ICE</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.billing.ice}
                  onChange={(e) => setSettings({ ...settings, billing: { ...settings.billing, ice: e.target.value } })}
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold">Taux TVA (%)</span>
                <input
                  type="number"
                  min={0}
                  max={30}
                  disabled={!isAdmin}
                  value={settings.billing.vatRatePct}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      billing: { ...settings.billing, vatRatePct: Math.max(0, Math.min(30, Number(e.target.value) || 0)) },
                    })
                  }
                  className="w-full h-10 px-3 font-mono font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold">RIB virement</span>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={settings.billing.bankTransferRib}
                  onChange={(e) =>
                    setSettings({ ...settings, billing: { ...settings.billing, bankTransferRib: e.target.value } })
                  }
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
            </div>
            {isAdmin && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSettings()}
                className="min-h-[42px] px-5 rounded-lg bg-burgundy text-ivory text-xs font-semibold inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Enregistrer
              </button>
            )}
          </div>
        )}

        {/* 5. LÉGAL & CONFORMITÉ */}
        {!loading && section === 'legal' && settings && (
          <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4 max-w-3xl text-xs">
            <h2 className="text-sm font-extrabold">Légal &amp; Conformité (Loi 09-08 / NARSA)</h2>
            <label className="block space-y-1 max-w-xs">
              <span className="font-semibold">Durée de conservation KYC (jours)</span>
              <input
                type="number"
                min={7}
                max={365}
                disabled={!isAdmin}
                value={settings.legal.kycRetentionDays || ''}
                placeholder="RETENTION_KYC_DAYS (TODO_LEGAL)"
                onChange={(e) => {
                  const parsed = Number(e.target.value);
                  setSettings({
                    ...settings,
                    legal: {
                      ...settings.legal,
                      kycRetentionDays: Number.isFinite(parsed) && parsed > 0 ? Math.max(7, Math.min(365, Math.round(parsed))) : 0,
                    },
                  });
                }}
                className="w-full h-10 px-3 font-mono font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
              {settings.legal.kycRetentionDays === 0 && (
                <span className="block text-[11px] font-semibold text-terracotta-dark dark:text-terracotta-pale">
                  TODO_LEGAL : définir RETENTION_KYC_DAYS (7 à 365 j) après validation CNDP / Loi n° 09-08.
                </span>
              )}
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Avertissement de non-affiliation officielle (NARSA)</span>
              <textarea
                rows={2}
                disabled={!isAdmin}
                value={settings.legal.nonAffiliationWarning}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    legal: { ...settings.legal, nonAffiliationWarning: e.target.value },
                  })
                }
                className="w-full p-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Résumé CGV</span>
              <textarea
                rows={3}
                disabled={!isAdmin}
                value={settings.legal.cgvSummary}
                onChange={(e) =>
                  setSettings({ ...settings, legal: { ...settings.legal, cgvSummary: e.target.value } })
                }
                className="w-full p-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold">Politique de confidentialité (Loi 09-08)</span>
              <textarea
                rows={3}
                disabled={!isAdmin}
                value={settings.legal.privacySummary}
                onChange={(e) =>
                  setSettings({ ...settings, legal: { ...settings.legal, privacySummary: e.target.value } })
                }
                className="w-full p-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </label>
            {isAdmin && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveSettings()}
                className="min-h-[42px] px-5 rounded-lg bg-burgundy text-ivory text-xs font-semibold inline-flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Enregistrer
              </button>
            )}
          </div>
        )}

        {/* 6. COMPTES, RÔLES & SÉCURITÉ (RBAC) + JOURNAL D'AUDIT */}
        {!loading && section === 'rbac' && (
          <div className="space-y-5">
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 sm:p-5 space-y-4">
              <h2 className="text-sm font-extrabold">Comptes &amp; Rôles Back-Office (RBAC)</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[580px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5">Opérateur</th>
                      <th className="px-3 py-2.5">E-mail</th>
                      <th className="px-3 py-2.5">Rôle</th>
                      <th className="px-3 py-2.5">Accès</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {accounts.map((acc) => (
                      <tr key={acc.id}>
                        <td className="px-3 py-2.5 font-semibold">{acc.displayName}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">{acc.email}</td>
                        <td className="px-3 py-2.5">
                          <select
                            disabled={!isAdmin}
                            value={acc.role}
                            onChange={(e) =>
                              void handlePatchAccount(acc.id, { role: e.target.value as AdminRole })
                            }
                            aria-label={`Rôle de ${acc.displayName}`}
                            className="h-8 px-2 rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs"
                          >
                            <option value="admin">Admin</option>
                            <option value="operator_kyc">Opérateur KYC / Atelier</option>
                            <option value="readonly">Lecture seule</option>
                          </select>
                        </td>
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            disabled={!isAdmin || acc.id === user.id}
                            onClick={() => void handlePatchAccount(acc.id, { active: !acc.active })}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border disabled:opacity-50 ${
                              acc.active
                                ? 'border-burgundy/40 text-burgundy dark:text-alert-soft'
                                : 'border-olive/50 text-olive dark:text-olive-light'
                            }`}
                          >
                            {acc.active ? 'Révoquer' : 'Réactiver'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {isAdmin && (
                <form
                  onSubmit={handleAddAccount}
                  className="pt-3 border-t border-sand dark:border-walnut-border grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="text"
                    required
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    placeholder="Nom opérateur"
                    className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  />
                  <input
                    type="email"
                    required
                    value={newAccEmail}
                    onChange={(e) => setNewAccEmail(e.target.value)}
                    placeholder="email@blakty.com"
                    className="h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  />
                  <select
                    value={newAccRole}
                    onChange={(e) => setNewAccRole(e.target.value as AdminRole)}
                    className="h-10 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="operator_kyc">Opérateur KYC / Atelier</option>
                    <option value="readonly">Lecture seule</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-10 px-4 rounded-lg bg-burgundy text-ivory text-xs font-semibold"
                  >
                    Ajouter le compte
                  </button>
                </form>
              )}
            </div>

            {/* Journal d'audit filtrable */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold">Journal d’audit filtrable</h3>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={auditCategory}
                    onChange={(e) => setAuditCategory(e.target.value)}
                    aria-label="Catégorie d'audit"
                    className="h-9 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="all">Toutes catégories</option>
                    <option value="pricing">Tarification</option>
                    <option value="orders">Commandes</option>
                    <option value="kyc">KYC</option>
                    <option value="settings">Paramètres</option>
                    <option value="rbac">RBAC</option>
                    <option value="auth">Auth</option>
                    <option value="export">Exports</option>
                  </select>
                  <input
                    type="text"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Filtrer..."
                    className="h-9 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  />
                  <button
                    type="button"
                    onClick={() => void handleRefreshAudit()}
                    className="h-9 px-3 rounded-lg border border-sand-strong dark:border-walnut-border text-xs font-semibold"
                  >
                    Filtrer
                  </button>
                </div>
              </div>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pe-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs space-y-0.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        [{log.category}] {log.action}
                      </span>
                      <span className="font-mono text-[11px] text-stone dark:text-sand-soft">
                        {new Date(log.timestamp).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <p className="text-stone dark:text-sand-soft">{log.details}</p>
                    <p className="text-[11px] font-mono text-brass-text dark:text-brass-pale">
                      {log.actor} ({log.role}) · {log.target}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 7. INTÉGRATIONS & EXPORTS */}
        {!loading && section === 'integrations' && settings && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4">
              <h2 className="text-sm font-extrabold">Webhooks (serveur uniquement)</h2>
              <label className="block space-y-1">
                <span className="font-semibold">URL Webhook Notifications (HTTP/HTTPS public)</span>
                <input
                  type="url"
                  disabled={!isAdmin}
                  value={settings.integrations.notificationsWebhookUrl}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      integrations: { ...settings.integrations, notificationsWebhookUrl: e.target.value },
                    })
                  }
                  placeholder="https://votre-domaine.ma/webhooks/notifications"
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold">URL Webhook Dropshipping</span>
                <input
                  type="url"
                  disabled={!isAdmin}
                  value={settings.integrations.dropshippingWebhookUrl}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      integrations: { ...settings.integrations, dropshippingWebhookUrl: e.target.value },
                    })
                  }
                  placeholder="https://votre-domaine.ma/webhooks/fournisseur"
                  className="w-full h-10 px-3 font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </label>
              <p className="text-[11px] text-terracotta-deep dark:text-brass-pale">
                Envoi automatique WhatsApp Business API : non câblé dans ce build (seuls les liens pré-remplis manuels sont utilisés).
              </p>
              {isAdmin && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveSettings()}
                  className="min-h-[40px] px-4 rounded-lg bg-burgundy text-ivory font-semibold inline-flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Enregistrer webhooks
                </button>
              )}
            </div>

            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-3">
              <h2 className="text-sm font-extrabold">Exports CSV &amp; JSON</h2>
              <p className="text-stone dark:text-sand-soft">
                Exports journalisés avec protection contre l’injection de formules tableur.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void handleExport('orders', 'csv')}
                  className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-semibold inline-flex items-center justify-center gap-1.5 hover:border-burgundy"
                >
                  <Download className="h-4 w-4" /> Commandes (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport('orders', 'json')}
                  className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-semibold inline-flex items-center justify-center gap-1.5 hover:border-burgundy"
                >
                  <Download className="h-4 w-4" /> Commandes (JSON)
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport('pricing-history', 'csv')}
                  className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-semibold inline-flex items-center justify-center gap-1.5 hover:border-burgundy"
                >
                  <Download className="h-4 w-4" /> Historique tarifs (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport('pricing-history', 'json')}
                  className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-semibold inline-flex items-center justify-center gap-1.5 hover:border-burgundy"
                >
                  <Download className="h-4 w-4" /> Historique tarifs (JSON)
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
