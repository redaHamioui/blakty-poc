import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Download,
  RefreshCw,
  ShieldAlert,
  Store,
  UserCheck,
} from 'lucide-react';
import { partnerApi } from '../../lib/partnerApiClient';
import { NETWORK_STATUS_META } from '../../lib/partnerNetworkEngine';
import type {
  CommissionLedgerEntry,
  NetworkOrderRecord,
  PartnerRecord,
  PartnerStatus,
  PilotRolloutConfig,
} from '../../types/partnerNetwork';
import { SkeletonTable } from '../ui/Skeleton';

interface AdminPartnerNetworkPanelProps {
  token: string;
  isAdmin: boolean;
  onNotify: (msg: string) => void;
}

export function AdminPartnerNetworkPanel({
  token,
  isAdmin,
  onNotify,
}: AdminPartnerNetworkPanelProps) {
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [orders, setOrders] = useState<NetworkOrderRecord[]>([]);
  const [ledger, setLedger] = useState<CommissionLedgerEntry[]>([]);
  const [config, setConfig] = useState<PilotRolloutConfig | null>(null);
  const [pilotCitiesInput, setPilotCitiesInput] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [overridePick, setOverridePick] = useState<Record<string, string>>({});
  const [disputeNote, setDisputeNote] = useState<Record<string, string>>({});
  const [signedDocUrls, setSignedDocUrls] = useState<Record<string, { url: string; ttlSeconds: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    setError(null);
    try {
      const [pRes, oRes, lRes] = await Promise.all([
        partnerApi.adminGetPartners(token),
        partnerApi.adminGetOrders(token),
        partnerApi.adminGetLedger(token),
      ]);
      setPartners(pRes.partners);
      setConfig(pRes.config);
      setPilotCitiesInput(pRes.config.pilotCities.join(', '));
      setOrders(oRes.orders);
      setLedger(lRes.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement réseau partenaire.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handlePartnerStatus(partnerId: string, next: PartnerStatus) {
    try {
      await partnerApi.adminUpdatePartnerStatus(
        token,
        partnerId,
        next,
        next === 'SUSPENDED' ? suspendReason || 'Suspension préventive Admin' : undefined
      );
      onNotify(`Partenaire mis à jour → ${next}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action refusée.');
    }
  }

  async function handleOverride(orderId: string) {
    const partnerId = overridePick[orderId];
    if (!partnerId) return;
    try {
      await partnerApi.adminOverridePartner(token, orderId, partnerId);
      onNotify(`Routage forcé sur ${orderId}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Override impossible.');
    }
  }

  async function handleResolveDispute(
    orderId: string,
    resolution: 'resolved_partner' | 'resolved_customer' | 'refunded'
  ) {
    const note = disputeNote[orderId] || 'Litige arbitré par l’administration';
    try {
      await partnerApi.adminResolveDispute(token, orderId, resolution, note);
      onNotify(`Litige résolu (${resolution})`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Résolution impossible.');
    }
  }

  async function handleExport(resource: 'ledger' | 'partners') {
    setError(null);
    try {
      await partnerApi.adminExport(token, resource, 'csv');
      onNotify(`Export CSV ${resource} généré.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export impossible.');
    }
  }

  async function handleOpenPartnerDoc(partnerId: string, docId: string) {
    setError(null);
    try {
      const res = await partnerApi.adminGetPartnerDocSignedUrl(token, partnerId, docId);
      setSignedDocUrls((prev) => ({
        ...prev,
        [docId]: { url: res.url, ttlSeconds: res.ttlSeconds },
      }));
      onNotify(`Lien privé temporaire prêt (${res.ttlSeconds}s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’ouvrir le justificatif.');
    }
  }

  async function handleSettle(ledgerId: string) {
    try {
      await partnerApi.adminSettleLedger(token, ledgerId);
      onNotify(`Écriture ${ledgerId} marquée réglée.`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Règlement impossible.');
    }
  }

  async function handleSaveConfig() {
    if (!config) return;
    try {
      const pilotCities = pilotCitiesInput
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await partnerApi.adminUpdateConfig(token, {
        ...config,
        pilotCities,
      });
      setConfig(res.config);
      onNotify('Paramètres pilote sauvegardés.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sauvegarde config impossible.');
    }
  }

  if (!isAdmin) {
    return (
      <div className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border text-sm text-stone">
        La gestion du réseau partenaire, des litiges et du ledger commissions est réservée au rôle <strong>admin</strong>.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-charcoal dark:text-ivory">
            Réseau local, pilotes, litiges & ledger commissions
          </h2>
          <p className="text-xs text-stone dark:text-sand-soft">
            Les ateliers MOCK_PILOT_DATA sont explicitement identifiés. Aucune activation directe sans passage par VERIFIED.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refresh()}
            className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Actualiser
          </button>
          <button
            type="button"
            onClick={() => void handleExport('ledger')}
            className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Ledger CSV
          </button>
          <button
            type="button"
            onClick={() => void handleExport('partners')}
            className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Partenaires CSV
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-burgundy/10 border border-burgundy/40 text-xs font-semibold text-burgundy">
          {error}
        </div>
      )}

      {loading && <SkeletonTable rows={4} cols={5} />}

      {/* Pilot Rollout Controls */}
      {config && (
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-brass/55 space-y-3">
          <h3 className="text-sm font-extrabold flex items-center gap-2">
            <Store className="h-4 w-4 text-burgundy" /> Contrôle de déploiement pilote
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1 font-semibold">
              <span>Villes pilotes (séparées par virgule)</span>
              <input value={pilotCitiesInput} onChange={(e) => setPilotCitiesInput(e.target.value)} className="w-full min-h-[38px] px-2.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut" />
            </label>
            <label className="space-y-1 font-semibold">
              <span>TTL offre dispatch (sec)</span>
              <input type="number" min={30} max={3600} value={config.defaultOfferTtlSeconds} onChange={(e) => setConfig({ ...config, defaultOfferTtlSeconds: Number(e.target.value) })} className="w-full min-h-[38px] px-2.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut font-mono" />
            </label>
            <label className="space-y-1 font-semibold">
              <span>Commission défaut (%)</span>
              <input type="number" min={0} max={50} value={config.defaultCommissionRatePct} onChange={(e) => setConfig({ ...config, defaultCommissionRatePct: Number(e.target.value) })} className="w-full min-h-[38px] px-2.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut font-mono" />
            </label>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={config.restrictToPilotCities} onChange={(e) => setConfig({ ...config, restrictToPilotCities: e.target.checked })} />
                Restreindre aux villes pilotes
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input type="checkbox" checked={config.requirePinOnHandoff} onChange={(e) => setConfig({ ...config, requirePinOnHandoff: e.target.checked })} />
                Exiger le PIN à la remise
              </label>
              <button type="button" onClick={() => void handleSaveConfig()} className="min-h-[36px] px-3 rounded-lg bg-burgundy text-ivory font-bold">
                Appliquer pilote
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Partner Approvals */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="p-3.5 border-b border-sand dark:border-walnut-border flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <UserCheck className="h-4 w-4 text-burgundy" /> Partenaires ({partners.length})
          </h3>
          <input
            type="text"
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Motif si suspension…"
            className="min-h-[34px] px-2.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut text-xs"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-sand dark:bg-walnut">
              <tr>
                <th className="p-3">Atelier</th>
                <th className="p-3">Ville</th>
                <th className="p-3">Origine</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Comm.</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {partners.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <p className="font-bold">{p.tradeName}</p>
                    <p className="text-[11px] text-stone">{p.registrationRef}</p>
                    {p.verificationDocs.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {p.verificationDocs.map((doc) => {
                          const issued = signedDocUrls[doc.id];
                          return issued ? (
                            <a
                              key={doc.id}
                              href={issued.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-semibold underline text-olive dark:text-olive-light"
                            >
                              Ouvrir {doc.originalName} ({issued.ttlSeconds}s)
                            </a>
                          ) : (
                            <button
                              key={doc.id}
                              type="button"
                              onClick={() => void handleOpenPartnerDoc(p.id, doc.id)}
                              className="text-[11px] font-semibold underline text-burgundy dark:text-brass-pale"
                            >
                              Voir {doc.originalName}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </td>
                  <td className="p-3">{p.city}</td>
                  <td className="p-3 font-mono text-[11px]">{p.dataOrigin}</td>
                  <td className="p-3 font-mono font-bold">{p.status}</td>
                  <td className="p-3 font-mono">{p.commissionRatePct}%</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {p.status === 'REGISTERED' && (
                        <button type="button" onClick={() => void handlePartnerStatus(p.id, 'VERIFIED')} className="px-2.5 py-1 rounded bg-brass text-ivory font-semibold">
                          → VERIFIED
                        </button>
                      )}
                      {(p.status === 'VERIFIED' || (p.status === 'SUSPENDED' && p.verifiedAt)) && (
                        <button type="button" onClick={() => void handlePartnerStatus(p.id, 'ACTIVE_PARTNER')} className="px-2.5 py-1 rounded bg-olive text-ivory font-semibold">
                          → ACTIVE
                        </button>
                      )}
                      {p.status !== 'SUSPENDED' && (
                        <button type="button" onClick={() => void handlePartnerStatus(p.id, 'SUSPENDED')} className="px-2.5 py-1 rounded border border-burgundy/50 text-burgundy font-semibold">
                          Suspendre
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Orders routing override & Disputes */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="p-3.5 border-b border-sand dark:border-walnut-border">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <ShieldAlert className="h-4 w-4 text-burgundy" /> Commandes réseau & Litiges ({orders.length})
          </h3>
        </div>
        <div className="divide-y divide-sand dark:divide-walnut-border">
          {orders.map((o) => (
            <div key={o.id} className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <p className="font-mono font-bold">
                  {o.id} · <span className={`px-1.5 py-0.5 rounded border text-[11px] ${NETWORK_STATUS_META[o.status].badgeClass}`}>{o.status}</span> · {o.routingMode}
                </p>
                <p className="text-stone dark:text-sand-soft">
                  {o.customerName} ({o.city}) · Assigné : {o.assignedPartnerTradeName ?? 'Aucun'} · {o.pricingSnapshot.orderTotalDh} DH
                </p>
                {o.dispute && (
                  <p className="text-burgundy font-semibold">Litige : {o.dispute.reason} ({o.dispute.status})</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Forcer partenaire"
                  value={overridePick[o.id] ?? ''}
                  onChange={(e) => setOverridePick({ ...overridePick, [o.id]: e.target.value })}
                  className="min-h-[34px] px-2 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut"
                >
                  <option value="">Override atelier…</option>
                  {partners.filter((p) => p.status === 'ACTIVE_PARTNER').map((p) => (
                    <option key={p.id} value={p.id}>{p.tradeName}</option>
                  ))}
                </select>
                <button type="button" onClick={() => void handleOverride(o.id)} className="min-h-[34px] px-2.5 rounded-lg border border-burgundy/50 text-burgundy font-semibold">
                  Affecter
                </button>
                {o.dispute?.status === 'open' && (
                  <>
                    <input value={disputeNote[o.id] ?? ''} onChange={(e) => setDisputeNote({ ...disputeNote, [o.id]: e.target.value })} placeholder="Décision litige…" className="min-h-[34px] px-2 rounded border border-sand-strong" />
                    <button type="button" onClick={() => void handleResolveDispute(o.id, 'resolved_partner')} className="min-h-[34px] px-2.5 rounded bg-olive text-ivory font-semibold">Clôturer (atelier)</button>
                    <button type="button" onClick={() => void handleResolveDispute(o.id, 'resolved_customer')} className="min-h-[34px] px-2.5 rounded bg-brass text-ivory font-semibold">Clôturer (client)</button>
                    <button type="button" onClick={() => void handleResolveDispute(o.id, 'refunded')} className="min-h-[34px] px-2.5 rounded bg-burgundy text-ivory font-semibold">Rembourser</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Commission Ledger */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="p-3.5 border-b border-sand dark:border-walnut-border">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-burgundy" /> Ledger commissions (snapshots figés : {ledger.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-sand dark:bg-walnut">
              <tr>
                <th className="p-3">ID / Hash</th>
                <th className="p-3">Commande</th>
                <th className="p-3">Atelier</th>
                <th className="p-3">Total</th>
                <th className="p-3">Comm.</th>
                <th className="p-3">Net</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {ledger.map((e) => (
                <tr key={e.ledgerId}>
                  <td className="p-3 font-mono text-[11px]">{e.ledgerId}<br />#{e.snapshotHash}</td>
                  <td className="p-3 font-mono">{e.orderRef}</td>
                  <td className="p-3">{e.partnerTradeName}</td>
                  <td className="p-3 font-mono">{e.orderTotalDh} DH</td>
                  <td className="p-3 font-mono">{e.commissionRatePct}% ({e.commissionAmountDh} DH)</td>
                  <td className="p-3 font-mono font-bold text-olive">{e.partnerPayoutDh} DH</td>
                  <td className="p-3">{e.settlementStatus}</td>
                  <td className="p-3">
                    {e.settlementStatus !== 'settled' ? (
                      <button type="button" onClick={() => void handleSettle(e.ledgerId)} className="px-2.5 py-1 rounded bg-olive text-ivory font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Régler
                      </button>
                    ) : (
                      <span className="text-olive font-semibold">Réglé</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
