/**
 * Admin platform settings section (general, billing, legal, RBAC, and integrations).
 */
import { Download, Save } from "lucide-react";
import type {
  AdminAccountRecord,
  AdminRole,
  PlatformSettings,
  ServerAuditEntry,
} from "../../../types/adminPlatform";

export type SettingsSubSection = "general" | "billing" | "legal" | "rbac" | "integrations";

interface SettingsSectionProps {
  section: SettingsSubSection;
  currentUserId: string;
  settings: PlatformSettings | null;
  setSettings: (next: PlatformSettings) => void;
  accounts: AdminAccountRecord[];
  auditLogs: ServerAuditEntry[];
  auditCategory: string;
  setAuditCategory: (v: string) => void;
  auditQuery: string;
  setAuditQuery: (v: string) => void;
  isAdmin: boolean;
  saving: boolean;
  newAccName: string;
  setNewAccName: (v: string) => void;
  newAccEmail: string;
  setNewAccEmail: (v: string) => void;
  newAccRole: AdminRole;
  setNewAccRole: (v: AdminRole) => void;
  onSaveSettings: () => Promise<void>;
  onAddAccount: (e: React.FormEvent) => Promise<void>;
  onPatchAccount: (id: string, patch: { role?: AdminRole; active?: boolean }) => Promise<void>;
  onRefreshAudit: () => Promise<void>;
  onExport: (resource: "orders" | "pricing-history", format: "csv" | "json") => Promise<void>;
}

export function SettingsSection({
  section,
  currentUserId,
  settings,
  setSettings,
  accounts,
  auditLogs,
  auditCategory,
  setAuditCategory,
  auditQuery,
  setAuditQuery,
  isAdmin,
  saving,
  newAccName,
  setNewAccName,
  newAccEmail,
  setNewAccEmail,
  newAccRole,
  setNewAccRole,
  onSaveSettings,
  onAddAccount,
  onPatchAccount,
  onRefreshAudit,
  onExport,
}: SettingsSectionProps) {
  const user = { id: currentUserId };
  const handleSaveSettings = onSaveSettings;
  const handleAddAccount = onAddAccount;
  const handlePatchAccount = onPatchAccount;
  const handleRefreshAudit = onRefreshAudit;
  const handleExport = onExport;
  return (
    <>
      {section === 'general' && settings && (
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
        {section === 'billing' && settings && (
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
        {section === 'legal' && settings && (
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
        {section === 'rbac' && (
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
        {section === 'integrations' && settings && (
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
    </>
  );
}
