import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  RefreshCcw,
  Search,
} from 'lucide-react';
import {
  MOROCCAN_PAYMENT_PROVIDERS,
  PAYMENT_STATUS_META,
  RECONCILIATION_META,
  exportTransactionsCsv,
  initiateTransactionRefund,
  reconcileTransactionRecord,
} from '../../lib/payments';
import type {
  AdminAuditEntry,
  OrderRecord,
  PaymentTransaction,
  PaymentTransactionStatus,
} from '../../types/order';

interface AdminPaymentsPanelProps {
  transactions: PaymentTransaction[];
  orders: OrderRecord[];
  onUpdateTransactions: (updater: (prev: PaymentTransaction[]) => PaymentTransaction[]) => void;
  onUpdateOrders: (updater: (prev: OrderRecord[]) => OrderRecord[]) => void;
  onAddAuditLog: (entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
  onNotify: (msg: string) => void;
}

const ALL_STATUSES: Array<'all' | PaymentTransactionStatus> = [
  'all',
  'pending',
  'requires_action',
  'authorized',
  'paid',
  'failed',
  'cancelled',
  'expired',
  'partially_refunded',
  'refunded',
];

export function AdminPaymentsPanel({
  transactions,
  orders,
  onUpdateTransactions,
  onUpdateOrders,
  onAddAuditLog,
  onDownload,
  onNotify,
}: AdminPaymentsPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentTransactionStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedTxId, setSelectedTxId] = useState<string | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('Annulation avant gravure');
  const [reconcileAmount, setReconcileAmount] = useState('');

  const selectedTx = useMemo(
    () => transactions.find((t) => t.id === selectedTxId) ?? null,
    [transactions, selectedTxId]
  );

  const summary = useMemo(() => {
    const pending = transactions.filter((t) => t.status === 'pending' || t.status === 'requires_action').length;
    const failed = transactions.filter((t) => t.status === 'failed' || t.status === 'expired').length;
    const paidTotal = transactions
      .filter((t) => t.status === 'paid' || t.status === 'partially_refunded')
      .reduce((sum, t) => sum + (t.amountDh - t.refundedAmountDh), 0);
    const mismatches = transactions.filter((t) => t.reconciliationStatus === 'mismatch').length;
    return { pending, failed, paidTotal, mismatches };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (!q) return true;
      return (
        tx.orderId.toLowerCase().includes(q) ||
        tx.merchantTransactionRef.toLowerCase().includes(q) ||
        (tx.providerTransactionRef ?? '').toLowerCase().includes(q) ||
        tx.provider.toLowerCase().includes(q)
      );
    });
  }, [transactions, statusFilter, search]);

  function openTx(tx: PaymentTransaction) {
    setSelectedTxId(tx.id);
    const remaining = Math.max(0, tx.amountDh - tx.refundedAmountDh);
    setRefundAmount(remaining > 0 ? String(remaining) : '');
    setReconcileAmount(String(tx.amountDh));
  }

  function handleRefund() {
    if (!selectedTx) return;
    const amt = Number(refundAmount);
    const result = initiateTransactionRefund(selectedTx, amt, refundReason, 'Admin BLAKTY (démo)');
    if (!result.ok || !result.transaction || !result.refund) {
      onNotify(result.error ?? 'Remboursement refusé');
      return;
    }
    const updatedTx = result.transaction;
    onUpdateTransactions((prev) => prev.map((t) => (t.id === updatedTx.id ? updatedTx : t)));
    onUpdateOrders((prev) =>
      prev.map((o) =>
        o.id === updatedTx.orderId ? { ...o, paymentStatus: updatedTx.status } : o
      )
    );
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Remboursement enregistré',
      target: updatedTx.orderId,
      details: `${result.refund.amountDh} DH (${updatedTx.status}) — Motif : ${result.refund.reason}. Action locale démo (aucun virement réel déclenché).`,
      severity: 'warning',
    });
    onNotify(`Remboursement ${result.refund.amountDh} DH enregistré (statut : ${updatedTx.status})`);
  }

  function handleReconcile() {
    if (!selectedTx) return;
    const amt = Number(reconcileAmount);
    if (!Number.isFinite(amt) || amt < 0) {
      onNotify('Montant de rapprochement invalide');
      return;
    }
    const updatedTx = reconcileTransactionRecord(selectedTx, amt);
    onUpdateTransactions((prev) => prev.map((t) => (t.id === updatedTx.id ? updatedTx : t)));
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Rapprochement transaction',
      target: updatedTx.orderId,
      details: `Montant déclaré ${amt} DH vs attendu ${updatedTx.amountDh} DH → ${updatedTx.reconciliationStatus}.`,
      severity: updatedTx.reconciliationStatus === 'matched' ? 'success' : 'danger',
    });
    onNotify(`Rapprochement : ${RECONCILIATION_META[updatedTx.reconciliationStatus].labelFr}`);
  }

  function handleExportCsv() {
    const csv = exportTransactionsCsv(filtered);
    onDownload(csv, 'blakty-transactions-paiements.csv', 'text/csv;charset=utf-8');
    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Export CSV Paiements',
      target: `${filtered.length} tx`,
      details: 'Export des transactions filtrées (cellules protégées contre l’injection de formule CSV).',
      severity: 'info',
    });
  }

  return (
    <div className="space-y-6">
      {/* Alerte transparence intégration */}
      <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-terracotta/45 flex items-start gap-3 text-xs">
        <AlertTriangle className="h-4 w-4 text-terracotta dark:text-terracotta-pale shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-charcoal dark:text-ivory">
            Aucun prestataire carte en ligne activé — mode gouvernance &amp; test local
          </p>
          <p className="text-stone dark:text-sand-soft leading-relaxed">
            Les transactions affichées correspondent au registre de commandes local (COD et virement manuel). Le paiement par carte en ligne reste bloqué côté checkout jusqu’à contractualisation marchand (Naps ePay, acquéreur switch CMI ou Payzone VPS), validation webhook signée côté serveur et contrôle RBAC.
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <p className="text-[11px] text-stone dark:text-sand-soft">Net encaissé (payé)</p>
          <p className="text-2xl font-extrabold font-tabular mt-1 text-olive dark:text-olive-light">
            {summary.paidTotal} DH
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <p className="text-[11px] text-stone dark:text-sand-soft">En attente / Action requise</p>
          <p className="text-2xl font-extrabold font-tabular mt-1 text-brass-text dark:text-brass-pale">
            {summary.pending}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <p className="text-[11px] text-stone dark:text-sand-soft">Échouées / Expirées</p>
          <p className="text-2xl font-extrabold font-tabular mt-1 text-burgundy dark:text-alert-soft">
            {summary.failed}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <p className="text-[11px] text-stone dark:text-sand-soft">Écarts rapprochement</p>
          <p className="text-2xl font-extrabold font-tabular mt-1 text-terracotta dark:text-terracotta-pale">
            {summary.mismatches}
          </p>
        </div>
      </div>

      {/* Filtres + Export */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-brass-text absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Réf. commande ou tx..."
              aria-label="Rechercher une transaction"
              className="h-9 ps-8 pe-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentTransactionStatus)}
            aria-label="Filtrer par statut paiement"
            className="h-9 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface"
          >
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'all' ? 'Tous les statuts' : PAYMENT_STATUS_META[st].labelFr}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-9 px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface hover:border-burgundy text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Download className="h-3.5 w-3.5" />
          Exporter CSV ({filtered.length})
        </button>
      </div>

      {/* Tableau transactions */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start">
            <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Commande</th>
                <th className="px-4 py-3">Réf. Marchand / Provider</th>
                <th className="px-4 py-3">Méthode</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Rapprochement</th>
                <th className="px-4 py-3 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {filtered.map((tx) => {
                const order = orders.find((o) => o.id === tx.orderId);
                return (
                  <tr key={tx.id} className="hover:bg-ivory/60 dark:hover:bg-walnut/50">
                    <td className="px-4 py-3 font-mono font-bold whitespace-nowrap">
                      {tx.orderId}
                      {order && (
                        <span className="block font-sans text-[11px] font-normal text-stone dark:text-sand-soft">
                          {order.customer.fullName}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">
                      <span className="block">{tx.merchantTransactionRef}</span>
                      <span className="block text-[11px] text-stone dark:text-sand-soft">
                        {tx.providerTransactionRef ?? 'Réf. prestataire : aucune'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="uppercase font-mono text-[11px] font-semibold">{tx.paymentMethod}</span>
                      <span className="block text-[11px] text-stone dark:text-sand-soft">{tx.provider}</span>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold whitespace-nowrap font-tabular">
                      {tx.amountDh} {tx.currency}
                      {tx.refundedAmountDh > 0 && (
                        <span className="block text-[11px] text-burgundy">
                          Remb. : -{tx.refundedAmountDh} DH
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-semibold ${PAYMENT_STATUS_META[tx.status].badgeClass}`}>
                        {PAYMENT_STATUS_META[tx.status].labelFr}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`text-[11px] ${RECONCILIATION_META[tx.reconciliationStatus].badgeClass}`}>
                        {RECONCILIATION_META[tx.reconciliationStatus].labelFr}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openTx(tx)}
                        className="px-2.5 py-1 rounded border border-sand-strong dark:border-walnut-border hover:border-burgundy text-[11px] font-semibold"
                      >
                        Gérer
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Détail transaction : rapprochement & remboursement */}
      {selectedTx && (
        <div className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-brass/55 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold inline-flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-brass-text" />
                Transaction {selectedTx.merchantTransactionRef}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTxId(null)}
                className="text-[11px] underline text-stone"
              >
                Fermer
              </button>
            </div>
            <p className="text-stone dark:text-sand-soft">
              Commande : <strong className="font-mono">{selectedTx.orderId}</strong> · Prestataire : <strong>{selectedTx.provider}</strong>
            </p>
            <p className="text-stone dark:text-sand-soft">
              Webhooks traités (idempotence) : <strong className="font-mono">{selectedTx.processedWebhookIds.length}</strong>
            </p>
            {selectedTx.failureReason && (
              <p className="p-2.5 rounded-lg bg-burgundy/10 text-burgundy dark:text-alert-soft">
                {selectedTx.failureReason}
              </p>
            )}
            <div className="pt-2 border-t border-sand dark:border-walnut-border space-y-2">
              <p className="font-semibold">Rapprochement bancaire / prestataire</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  value={reconcileAmount}
                  onChange={(e) => setReconcileAmount(e.target.value)}
                  className="h-9 w-32 px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                  aria-label="Montant rapporté par le prestataire"
                />
                <button
                  type="button"
                  onClick={handleReconcile}
                  className="h-9 px-3 rounded-lg bg-olive text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Vérifier rapprochement
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <p className="font-semibold">Remboursement autorisé (total ou partiel)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Montant DH"
                className="h-9 px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
              <input
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Motif du remboursement"
                className="h-9 px-3 text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </div>
            <button
              type="button"
              onClick={handleRefund}
              className="h-9 px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-white font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Enregistrer remboursement (journalisé)
            </button>
            {selectedTx.refunds.length > 0 && (
              <ul className="space-y-1.5 pt-2 border-t border-sand dark:border-walnut-border">
                {selectedTx.refunds.map((r) => (
                  <li key={r.id} className="text-[11px] text-stone dark:text-sand-soft">
                    <strong className="font-mono text-burgundy">-{r.amountDh} DH</strong> · {r.reason} ({r.status})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Comparatif prestataires marocains */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold">Prestataires de paiement marocains évalués (aucun compte actif)</h3>
          <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
            Architecture abstraite : la commande ne dépend jamais directement d’un PSP unique.
          </p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          {MOROCCAN_PAYMENT_PROVIDERS.map((p) => (
            <div key={p.id} className="p-4 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut space-y-1.5">
              <p className="font-bold text-charcoal dark:text-ivory">{p.name}</p>
              <p className="text-[11px] text-brass-text dark:text-brass-pale">{p.role}</p>
              <p className="text-stone dark:text-sand-soft"><strong>3DS :</strong> {p.threeDs}</p>
              <p className="text-stone dark:text-sand-soft"><strong>Cartes :</strong> {p.cards}</p>
              <p className="text-stone dark:text-sand-soft"><strong>Sandbox :</strong> {p.sandbox}</p>
              <p className="text-stone dark:text-sand-soft"><strong>Tarifs :</strong> {p.feesNote}</p>
              <p className="text-[11px] font-mono text-burgundy dark:text-alert-soft pt-1">
                Statut : non contractualisé
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
