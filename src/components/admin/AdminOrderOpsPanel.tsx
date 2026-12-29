import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileX2,
  Lock,
  MessageCircle,
  Search,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { adminApi } from '../../lib/adminApiClient';
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_OPS_LIFECYCLE,
  ORDER_OPS_STATUS_META,
} from '../../lib/orderWorkflow';
import type {
  AdminRole,
  OrderOpsStatus,
  ServerOrderRecord,
} from '../../types/adminPlatform';

interface AdminOrderOpsPanelProps {
  token: string;
  role: AdminRole;
  onNotify: (msg: string) => void;
  onOrderMutated?: () => void;
}

export function AdminOrderOpsPanel({
  token,
  role,
  onNotify,
  onOrderMutated,
}: AdminOrderOpsPanelProps) {
  const [orders, setOrders] = useState<ServerOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | OrderOpsStatus>('all');
  const [cityFilter, setCityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'b2c' | 'b2b'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transitionNote, setTransitionNote] = useState('');
  const [kycReason, setKycReason] = useState('');
  const [carrier, setCarrier] = useState<ServerOrderRecord['carrier']>('AMANA');
  const [parcelNumber, setParcelNumber] = useState('');
  const [signedPreview, setSignedPreview] = useState<{
    url: string;
    expiresAt: string;
    ttlSeconds: number;
  } | null>(null);
  const [waResult, setWaResult] = useState<{
    url: string;
    message: string;
    notice: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const canMutate = role === 'admin' || role === 'operator_kyc';
  const canPurge = role === 'admin';

  async function loadOrders() {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getOrders(token, {
        status: statusFilter,
        city: cityFilter,
        type: typeFilter,
        q: searchQuery,
      });
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement commandes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter, cityFilter, typeFilter]);

  const cities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.customer.city))).sort(),
    [orders]
  );

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? null,
    [orders, selectedId]
  );

  function openOrder(order: ServerOrderRecord) {
    setSelectedId(order.id);
    setCarrier(order.carrier);
    setParcelNumber(order.parcelNumber === 'EN-ATTENTE' ? '' : order.parcelNumber);
    setTransitionNote('');
    setKycReason('');
    setSignedPreview(null);
    setWaResult(null);
  }

  function replaceOrderInList(updated: ServerOrderRecord) {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    onOrderMutated?.();
  }

  async function handleTransition(order: ServerOrderRecord, nextStatus: OrderOpsStatus) {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.transitionOrder(token, order.id, nextStatus, transitionNote);
      replaceOrderInList(res.order);
      setTransitionNote('');
      onNotify(`${order.id} → ${ORDER_OPS_STATUS_META[nextStatus].labelFr}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Transition refusée.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveTracking(order: ServerOrderRecord) {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.updateTracking(token, order.id, {
        carrier,
        parcelNumber: parcelNumber.trim() || 'EN-ATTENTE',
      });
      replaceOrderInList(res.order);
      onNotify(`Suivi mis à jour (${carrier})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Échec mise à jour suivi.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleIssueSignedUrl(order: ServerOrderRecord) {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.issueSignedKycUrl(token, order.id);
      setSignedPreview(res);
      onNotify(`URL privée signée émise (${res.ttlSeconds}s)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Accès KYC refusé.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleKycDecision(order: ServerOrderRecord, decision: 'verified' | 'rejected') {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.decideKyc(token, order.id, decision, kycReason);
      replaceOrderInList(res.order);
      setKycReason('');
      onNotify(
        decision === 'verified'
          ? `${order.id} : carte grise vérifiée`
          : `${order.id} : carte grise rejetée`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Action KYC refusée.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handlePurgeKyc(order: ServerOrderRecord) {
    setBusy(true);
    setError(null);
    try {
      const res = await adminApi.purgeKyc(token, order.id);
      replaceOrderInList(res.order);
      setSignedPreview(null);
      onNotify(`${order.id} : pièce purgée (Loi 09-08)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Purge refusée.';
      setError(msg);
      onNotify(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateWa(order: ServerOrderRecord, target: 'customer' | 'workshop') {
    setError(null);
    try {
      const res = await adminApi.getWhatsAppLink(token, order.id, target);
      setWaResult({ url: res.url, message: res.message, notice: res.notice });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de préparer le lien WhatsApp.');
    }
  }

  return (
    <div className="space-y-5">
      {/* Filtres */}
      <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <form
            className="relative sm:col-span-2"
            onSubmit={(e) => {
              e.preventDefault();
              void loadOrders();
            }}
          >
            <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Référence BK-... ou téléphone"
              aria-label="Rechercher par référence BK ou téléphone"
              className="w-full h-10 ps-9 pe-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
            />
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderOpsStatus)}
            aria-label="Filtrer par statut"
            className="h-10 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            <option value="all">Tous les statuts (11)</option>
            {ORDER_OPS_LIFECYCLE.map((st) => (
              <option key={st} value={st}>
                {ORDER_OPS_STATUS_META[st].labelFr}
              </option>
            ))}
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filtrer par ville"
            className="h-10 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            <option value="all">Toutes les villes</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | 'b2c' | 'b2b')}
            aria-label="Filtrer par type client"
            className="h-10 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            <option value="all">Tous clients (B2C + B2B)</option>
            <option value="b2c">Particuliers (B2C)</option>
            <option value="b2b">Professionnels (B2B)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone dark:text-sand-soft">
          <span>
            {loading ? 'Chargement…' : `${orders.length} commande(s) serveur`} · Rôle actif :{' '}
            <strong className="text-charcoal dark:text-ivory">{role}</strong>
          </span>
          <button
            type="button"
            onClick={() => void loadOrders()}
            className="font-semibold text-burgundy dark:text-brass-pale underline underline-offset-4"
          >
            Actualiser
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-burgundy/40 bg-burgundy/10 text-xs font-semibold text-burgundy dark:text-alert-soft"
        >
          {error}
        </div>
      )}

      {/* Tableau */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start min-w-[740px]">
            <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Référence</th>
                <th className="px-3 py-3 font-semibold">Client / Ville</th>
                <th className="px-3 py-3 font-semibold">Type</th>
                <th className="px-3 py-3 font-semibold">Plaque</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-3 py-3 font-semibold">KYC</th>
                <th className="px-3 py-3 font-semibold text-end">Total figé</th>
                <th className="px-4 py-3 font-semibold text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-stone dark:text-sand-soft">
                    Aucune commande ne correspond à ces filtres.
                  </td>
                </tr>
              )}
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className={
                    selectedId === o.id
                      ? 'bg-burgundy/6 dark:bg-burgundy/15'
                      : 'hover:bg-ivory/70 dark:hover:bg-walnut/50'
                  }
                >
                  <td className="px-4 py-3 font-mono font-bold whitespace-nowrap">{o.id}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{o.customer.fullName}</p>
                    <p className="text-[11px] text-stone dark:text-sand-soft">
                      {o.customer.city} · {o.customer.phone}
                    </p>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap font-semibold">
                    {o.isB2b ? 'B2B' : 'B2C'}
                  </td>
                  <td className="px-3 py-3 font-mono whitespace-nowrap" dir="ltr">
                    {o.plate.number} | {o.plate.arabicLetter} | {o.plate.prefectureCode}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${ORDER_OPS_STATUS_META[o.status].badgeClass}`}
                    >
                      {ORDER_OPS_STATUS_META[o.status].shortFr}
                    </span>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-[11px] font-mono">
                    {o.kycDocument?.status ?? 'none'}
                  </td>
                  <td className="px-3 py-3 text-end font-mono font-bold tabular-nums whitespace-nowrap">
                    {o.priceSnapshot.totalDh} DH
                  </td>
                  <td className="px-4 py-3 text-end whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openOrder(o)}
                      className="min-h-[34px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border hover:border-burgundy font-semibold text-burgundy dark:text-brass-pale"
                    >
                      Ouvrir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Panneau détaillé commande */}
      {selectedOrder && (
        <div className="rounded-xl bg-white dark:bg-walnut-surface border border-brass/60 p-4 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand dark:border-walnut-border pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-extrabold font-mono">{selectedOrder.id}</h3>
                <span
                  className={`inline-flex px-2 py-0.5 rounded border text-xs font-semibold ${ORDER_OPS_STATUS_META[selectedOrder.status].badgeClass}`}
                >
                  {ORDER_OPS_STATUS_META[selectedOrder.status].labelFr}
                </span>
              </div>
              <p className="text-xs text-stone dark:text-sand-soft">
                {selectedOrder.customer.fullName} · {selectedOrder.customer.city} · Snapshot verrouillé v
                {selectedOrder.priceSnapshot.version} (hash{' '}
                <code className="font-mono">{selectedOrder.priceSnapshot.pricingSnapshotHash}</code>) :{' '}
                <strong>{selectedOrder.priceSnapshot.totalDh} DH TTC</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              aria-label="Fermer le détail de commande"
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-sand-border dark:border-walnut-border"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Colonne 1 : Transitions & Suivi */}
            <div className="space-y-5">
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold text-charcoal dark:text-ivory">
                  Machine à états &amp; transitions autorisées
                </h4>
                <input
                  type="text"
                  value={transitionNote}
                  onChange={(e) => setTransitionNote(e.target.value)}
                  disabled={!canMutate || busy}
                  placeholder="Note / motif (obligatoire pour Rejetée ou Annulée)"
                  className="w-full h-10 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
                <div className="flex flex-wrap gap-2">
                  {(ALLOWED_ORDER_TRANSITIONS[selectedOrder.status] ?? []).length === 0 ? (
                    <p className="text-xs text-stone dark:text-sand-soft">
                      État terminal — aucune transition supplémentaire.
                    </p>
                  ) : (
                    ALLOWED_ORDER_TRANSITIONS[selectedOrder.status].map((nextSt) => {
                      const isDanger = nextSt === 'rejected' || nextSt === 'cancelled';
                      return (
                        <button
                          key={nextSt}
                          type="button"
                          disabled={!canMutate || busy}
                          onClick={() => void handleTransition(selectedOrder, nextSt)}
                          className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold border disabled:opacity-50 transition-colors ${
                            isDanger
                              ? 'border-burgundy/50 text-burgundy dark:text-alert-soft hover:bg-burgundy/10'
                              : 'bg-burgundy text-ivory border-burgundy hover:bg-burgundy-dark'
                          }`}
                        >
                          → {ORDER_OPS_STATUS_META[nextSt].labelFr}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Suivi transporteur */}
              <div className="pt-4 border-t border-sand dark:border-walnut-border space-y-2.5">
                <h4 className="text-xs font-bold inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5 text-brass-text" />
                  Transporteur &amp; N° de suivi
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={carrier}
                    disabled={!canMutate || busy}
                    onChange={(e) => setCarrier(e.target.value as ServerOrderRecord['carrier'])}
                    className="h-10 px-2.5 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  >
                    <option value="AMANA">AMANA</option>
                    <option value="Cathedis (Cat)">Cathedis (Cat)</option>
                    <option value="Lux Livraison">Lux Livraison</option>
                  </select>
                  <input
                    type="text"
                    value={parcelNumber}
                    disabled={!canMutate || busy}
                    onChange={(e) => setParcelNumber(e.target.value)}
                    placeholder="Ex. CAT-MA-84920"
                    className="h-10 px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  />
                </div>
                <button
                  type="button"
                  disabled={!canMutate || busy}
                  onClick={() => void handleSaveTracking(selectedOrder)}
                  className="min-h-[38px] px-4 rounded-lg bg-olive text-ivory text-xs font-semibold disabled:opacity-50"
                >
                  Enregistrer le suivi
                </button>
              </div>

              {/* WhatsApp honnête */}
              <div className="pt-4 border-t border-sand dark:border-walnut-border space-y-2.5">
                <h4 className="text-xs font-bold inline-flex items-center gap-1.5">
                  <MessageCircle className="h-3.5 w-3.5 text-olive" />
                  Lien WhatsApp pré-rempli (manuel, sans envoi auto)
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleGenerateWa(selectedOrder, 'customer')}
                    className="min-h-[36px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border text-xs font-semibold hover:border-olive"
                  >
                    Préparer lien client ({selectedOrder.customer.phone})
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleGenerateWa(selectedOrder, 'workshop')}
                    className="min-h-[36px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border text-xs font-semibold hover:border-olive"
                  >
                    Ligne officielle (+212625107400)
                  </button>
                </div>
                {waResult && (
                  <div className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs space-y-2">
                    <p className="text-[11px] font-semibold text-terracotta-deep dark:text-brass-pale">
                      {waResult.notice}
                    </p>
                    <p className="text-charcoal-soft dark:text-sand-border leading-relaxed">{waResult.message}</p>
                    <a
                      href={waResult.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-olive dark:text-olive-light underline underline-offset-4"
                    >
                      Ouvrir dans WhatsApp <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Colonne 2 : Coffre-fort KYC + Historique */}
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
                    Coffre-fort KYC (Carte grise)
                  </h4>
                  <span className="font-mono text-[11px] font-bold">
                    {selectedOrder.kycDocument?.status ?? 'none'}
                  </span>
                </div>

                {selectedOrder.kycDocument ? (
                  <>
                    <p className="text-[11px] text-stone dark:text-sand-soft">
                      Fichier : <strong className="font-mono">{selectedOrder.kycDocument.originalName}</strong> ·{' '}
                      {selectedOrder.kycDocument.mimeType} · Stockage privé (aucun bucket public).
                    </p>
                    {selectedOrder.kycDocument.rejectionReason && (
                      <p className="text-[11px] text-burgundy dark:text-alert-soft font-semibold">
                        Motif rejet : {selectedOrder.kycDocument.rejectionReason}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!canMutate || busy || selectedOrder.kycDocument.status === 'deleted'}
                        onClick={() => void handleIssueSignedUrl(selectedOrder)}
                        className="min-h-[36px] px-3 rounded-lg border border-brass text-xs font-semibold hover:bg-brass/10 disabled:opacity-50"
                      >
                        Obtenir URL signée temporaire (120s)
                      </button>
                      {canPurge && selectedOrder.kycDocument.status !== 'deleted' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handlePurgeKyc(selectedOrder)}
                          className="min-h-[36px] px-3 rounded-lg border border-burgundy/50 text-burgundy dark:text-alert-soft text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Purger (Loi 09-08)
                        </button>
                      )}
                    </div>

                    {signedPreview && (
                      <div className="p-2.5 rounded-lg bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border text-[11px] space-y-1">
                        <p className="font-semibold text-olive dark:text-olive-light">
                          Lien privé temporaire émis (expire à {new Date(signedPreview.expiresAt).toLocaleTimeString('fr-FR')})
                        </p>
                        <a
                          href={signedPreview.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono underline break-all text-burgundy dark:text-brass-pale"
                        >
                          Ouvrir la pièce privée (session signée)
                        </a>
                      </div>
                    )}

                    {canMutate && selectedOrder.kycDocument.status !== 'deleted' && (
                      <div className="pt-2 border-t border-sand-border dark:border-walnut-border space-y-2">
                        <input
                          type="text"
                          value={kycReason}
                          onChange={(e) => setKycReason(e.target.value)}
                          placeholder="Motif obligatoire si rejet de la carte grise"
                          className="w-full h-9 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleKycDecision(selectedOrder, 'verified')}
                            className="min-h-[36px] px-3 rounded-lg bg-olive text-ivory text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            Valider KYC
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleKycDecision(selectedOrder, 'rejected')}
                            className="min-h-[36px] px-3 rounded-lg bg-burgundy text-ivory text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <FileX2 className="h-3.5 w-3.5" />
                            Rejeter KYC
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-stone dark:text-sand-soft">
                    Aucune pièce déposée pour cette commande.
                  </p>
                )}
              </div>

              {/* Historique horodaté des transitions */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-brass-text" />
                  Historique horodaté des transitions
                </h4>
                <ol className="space-y-2 max-h-[240px] overflow-y-auto pe-1">
                  {selectedOrder.statusHistory.map((h, i) => (
                    <li
                      key={`${h.to}-${h.at}-${i}`}
                      className="p-2.5 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-olive" />
                          {ORDER_OPS_STATUS_META[h.to].labelFr}
                        </span>
                        <span className="font-mono text-[11px] text-stone dark:text-sand-soft">
                          {new Date(h.at).toLocaleString('fr-FR')}
                        </span>
                      </div>
                      <p className="text-stone dark:text-sand-soft mt-0.5">
                        {h.actor} ({h.role}){h.note ? ` — ${h.note}` : ''}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
