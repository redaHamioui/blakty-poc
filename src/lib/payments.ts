import type {
  OrderRecord,
  PaymentMethod,
  PaymentProviderId,
  PaymentTransaction,
  PaymentTransactionStatus,
  PaymentWebhookEvent,
  ReconciliationStatus,
  RefundRecord,
} from '../types/order.ts';

export interface PaymentMethodAvailability {
  id: PaymentMethod;
  provider: PaymentProviderId;
  labelFr: string;
  labelAr: string;
  descriptionFr: string;
  descriptionAr: string;
  instructionsFr: string;
  conditionsFr: string;
  operational: boolean;
  requiresBackend: boolean;
  initialTxStatus: PaymentTransactionStatus;
  badgeFr?: string;
}

/**
 * Source de vérité unique sur l'état opérationnel réel des moyens de paiement.
 * - Aucun paiement carte en ligne n'est présenté comme actif tant que le contrat marchand,
 *   les credentials serveur et les webhooks signés ne sont pas activés.
 */
export const PAYMENT_METHODS_CONFIG: PaymentMethodAvailability[] = [
  {
    id: 'cod',
    provider: 'cod_manual',
    labelFr: 'Paiement à la livraison (COD)',
    labelAr: 'الدفع عند الاستلام',
    descriptionFr: 'Règlement en espèces lors de la remise du colis au Maroc.',
    descriptionAr: 'الأداء نقداً عند تسليم الطلبية داخل المغرب.',
    instructionsFr: 'Préparez le montant exact TTC en dirhams lors du passage du livreur. Aucun paiement en ligne n’est prélevé.',
    conditionsFr: 'Disponible sur l’ensemble des zones de livraison configurées (après vérification documentaire).',
    operational: true,
    requiresBackend: false,
    initialTxStatus: 'pending',
    badgeFr: 'Opérationnel (démo)',
  },
  {
    id: 'transfer',
    provider: 'bank_transfer_manual',
    labelFr: 'Virement / Lien de paiement manuel',
    labelAr: 'تحويل بنكي / رابط أداء يدوي',
    descriptionFr: 'Demande de règlement manuel confirmé par l’équipe avant fabrication.',
    descriptionAr: 'يتم تأكيد الأداء يدوياً من طرف الفريق بعد استلام التحويل.',
    instructionsFr: 'Le RIB ou le lien de paiement officiel vous est transmis manuellement après validation du dossier. La commande reste « en attente » jusqu’à rapprochement bancaire.',
    conditionsFr: 'Idéal pour flottes B2B ou commandes groupées (aucun prélèvement automatique).',
    operational: true,
    requiresBackend: false,
    initialTxStatus: 'requires_action',
    badgeFr: 'Validation manuelle',
  },
  {
    id: 'cmi',
    provider: 'cmi_switch',
    labelFr: 'Carte bancaire en ligne (CMI / Naps ePay / Payzone)',
    labelAr: 'الأداء بالبطاقة البنكية عبر الإنترنت',
    descriptionFr: 'Intégration non active en production (contrat marchand & serveur requis).',
    descriptionAr: 'غير مفعل حالياً — يتطلب تفعيل عقد التاجر والخادم الآمن.',
    instructionsFr: 'Aucune carte bancaire n’est acceptée ni stockée sur cette version MVP.',
    conditionsFr: 'Bloqué tant que le prestataire acquéreur n’est pas activé avec webhooks signés côté serveur.',
    operational: false,
    requiresBackend: true,
    initialTxStatus: 'pending',
    badgeFr: 'Indisponible (activation requise)',
  },
];

export interface MoroccanPaymentProviderSpec {
  id: PaymentProviderId;
  name: string;
  role: string;
  eligibility: string;
  hostedCheckout: string;
  threeDs: string;
  cards: string;
  refunds: string;
  sandbox: string;
  feesNote: string;
  onboardingStatus: 'not_contracted';
  referenceNote: string;
}

export const MOROCCAN_PAYMENT_PROVIDERS: MoroccanPaymentProviderSpec[] = [
  {
    id: 'naps_epay',
    name: 'Naps ePay',
    role: 'Établissement de paiement / Acquéreur & PSP',
    eligibility: 'Société (RC, RIB, statuts, CIN gérant) ou auto-entrepreneur selon offre',
    hostedCheckout: 'Oui (page hébergée, plugins WooCommerce/PrestaShop, API/SDK)',
    threeDs: 'Oui (3-D Secure natif)',
    cards: 'Cartes marocaines et internationales',
    refunds: 'Selon contrat marchand & back-office Naps',
    sandbox: 'Oui (clés de test délivrées après ouverture dossier)',
    feesNote: 'Grille publique indicative : ePay Go ~6 900 DH activation + 2 900 DH/an ; comm. ~1,65 % national, ~3,2 % international + ~1 DH/tx (à confirmer sur devis officiel).',
    onboardingStatus: 'not_contracted',
    referenceNote: 'Source publique naps.ma consultée le 2026-12-28.',
  },
  {
    id: 'cmi_switch',
    name: 'Switch CMI + Acquéreurs agréés',
    role: 'Infrastructure switch neutre (Décision Conseil de la Concurrence n° 152/D/2024)',
    eligibility: 'Contrat commercial à signer désormais auprès d’une banque/EP acquéreur agréé (ex. M2T, Attijari Payment, CDM Pay, Naps, Lana Cash…)',
    hostedCheckout: 'Oui (passerelle e-commerce mutualisée opérée en arrière-plan)',
    threeDs: 'Oui (3-D Secure)',
    cards: 'Cartes marocaines et internationales',
    refunds: 'Selon contrat de l’acquéreur partenaire',
    sandbox: 'Délivré par l’acquéreur choisi après signature du dossier',
    feesNote: 'Interchange encadré par Bank Al-Maghrib ; commissions commerciales négociées auprès de l’acquéreur.',
    onboardingStatus: 'not_contracted',
    referenceNote: 'Contexte migratoire 2025–2026 (délai privé prolongé au 31/01/2026 selon Conseil de la Concurrence).',
  },
  {
    id: 'payzone_vps',
    name: 'Payzone (Vantage Payment Systems)',
    role: 'Passerelle de paiement agréée (PSP)',
    eligibility: 'Entreprises et e-commerçants marocains (dossier juridique complet)',
    hostedCheckout: 'Oui (checkout hébergé, liens de paiement, API)',
    threeDs: 'Oui (3-D Secure)',
    cards: 'Cartes marocaines et internationales',
    refunds: 'Oui via portail marchand / API selon contrat',
    sandbox: 'À demander lors du cadrage technique VPS',
    feesNote: 'Tarification sur devis selon volume et profil de risque (non publiée publiquement).',
    onboardingStatus: 'not_contracted',
    referenceNote: 'Sources publiques Payzone/VPS consultées le 2026-12-28.',
  },
];

export const PAYMENT_STATUS_META: Record<
  PaymentTransactionStatus,
  { labelFr: string; labelAr: string; badgeClass: string }
> = {
  pending: {
    labelFr: 'En attente',
    labelAr: 'قيد الانتظار',
    badgeClass: 'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/45',
  },
  requires_action: {
    labelFr: 'Action requise',
    labelAr: 'يتطلب إجراء',
    badgeClass: 'bg-terracotta/15 text-terracotta-deep dark:text-brass-pale border-terracotta/45',
  },
  authorized: {
    labelFr: 'Autorisé',
    labelAr: 'مرخص به',
    badgeClass: 'bg-brass/25 text-brass-deep dark:text-brass-pale border-brass/55',
  },
  paid: {
    labelFr: 'Payé',
    labelAr: 'مدفوع',
    badgeClass: 'bg-olive/15 text-olive dark:text-olive-light border-olive/45',
  },
  failed: {
    labelFr: 'Échoué',
    labelAr: 'فاشل',
    badgeClass: 'bg-burgundy/12 text-burgundy dark:text-alert-soft border-burgundy/35',
  },
  cancelled: {
    labelFr: 'Annulé',
    labelAr: 'ملغى',
    badgeClass: 'bg-sand text-stone dark:bg-walnut-surface dark:text-sand-soft border-sand-strong',
  },
  expired: {
    labelFr: 'Expiré',
    labelAr: 'منتهي الصلاحية',
    badgeClass: 'bg-sand text-stone dark:bg-walnut dark:text-sand-strong border-sand-strong',
  },
  partially_refunded: {
    labelFr: 'Remb. partiel',
    labelAr: 'استرجاع جزئي',
    badgeClass: 'bg-terracotta/15 text-terracotta dark:text-terracotta-pale border-terracotta/45',
  },
  refunded: {
    labelFr: 'Remboursé',
    labelAr: 'مسترجع',
    badgeClass: 'bg-burgundy/15 text-burgundy dark:text-alert-soft border-burgundy/40',
  },
};

export const RECONCILIATION_META: Record<
  ReconciliationStatus,
  { labelFr: string; badgeClass: string }
> = {
  not_applicable: {
    labelFr: 'N/A',
    badgeClass: 'text-stone dark:text-sand-soft',
  },
  unreconciled: {
    labelFr: 'À rapprocher',
    badgeClass: 'text-terracotta dark:text-terracotta-pale font-semibold',
  },
  matched: {
    labelFr: 'Rapproché',
    badgeClass: 'text-olive dark:text-olive-light font-semibold',
  },
  mismatch: {
    labelFr: 'Écart détecté',
    badgeClass: 'text-burgundy dark:text-alert-soft font-bold',
  },
};

const VALID_PAYMENT_TRANSITIONS: Record<PaymentTransactionStatus, PaymentTransactionStatus[]> = {
  pending: ['requires_action', 'authorized', 'paid', 'failed', 'cancelled', 'expired'],
  requires_action: ['authorized', 'paid', 'failed', 'cancelled', 'expired'],
  authorized: ['paid', 'failed', 'cancelled', 'expired'],
  paid: ['partially_refunded', 'refunded'],
  failed: [],
  cancelled: [],
  expired: [],
  partially_refunded: ['partially_refunded', 'refunded'],
  refunded: [],
};

export function isValidPaymentTransition(
  from: PaymentTransactionStatus,
  to: PaymentTransactionStatus
): boolean {
  if (from === to) return true;
  return VALID_PAYMENT_TRANSITIONS[from].includes(to);
}

export function getActiveCustomerPaymentMethods(): PaymentMethodAvailability[] {
  return PAYMENT_METHODS_CONFIG.filter((m) => m.operational);
}

export function getProviderForMethod(method: PaymentMethod): PaymentProviderId {
  return PAYMENT_METHODS_CONFIG.find((m) => m.id === method)?.provider ?? 'cod_manual';
}

export function generateMerchantTransactionRef(orderId: string): string {
  const cleanOrder = orderId.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `TX-${cleanOrder}-${suffix}`;
}

export function createPaymentTransaction(params: {
  orderId: string;
  amountDh: number;
  paymentMethod: PaymentMethod;
  provider?: PaymentProviderId;
  merchantTransactionRef?: string;
  nowIso?: string;
}): PaymentTransaction {
  if (!Number.isFinite(params.amountDh) || params.amountDh <= 0) {
    throw new Error('Montant de transaction invalide (doit être > 0 MAD).');
  }
  const now = params.nowIso ?? new Date().toISOString();
  const methodSpec = PAYMENT_METHODS_CONFIG.find((m) => m.id === params.paymentMethod);
  const provider = params.provider ?? methodSpec?.provider ?? 'cod_manual';
  const ref = params.merchantTransactionRef ?? generateMerchantTransactionRef(params.orderId);

  return {
    id: `pay-${params.orderId}`,
    orderId: params.orderId,
    provider,
    merchantTransactionRef: ref,
    providerTransactionRef: null,
    amountDh: Math.round(params.amountDh * 100) / 100,
    currency: 'MAD',
    paymentMethod: params.paymentMethod,
    status: methodSpec?.initialTxStatus ?? 'pending',
    reconciliationStatus: params.paymentMethod === 'cod' ? 'unreconciled' : 'unreconciled',
    refundedAmountDh: 0,
    refunds: [],
    processedWebhookIds: [],
    createdAt: now,
    updatedAt: now,
    paidAt: null,
  };
}

export interface WebhookProcessResult {
  ok: boolean;
  reason?:
    | 'invalid_signature'
    | 'unknown_transaction'
    | 'duplicate_event'
    | 'amount_mismatch'
    | 'currency_mismatch'
    | 'invalid_transition'
    | 'delayed_ignored';
  transaction?: PaymentTransaction;
}

/**
 * Pure server-side webhook processor boundary.
 * Enforces:
 * - signed/authenticated webhook verification;
 * - idempotent event deduplication;
 * - server-side amount & currency consistency;
 * - safe handling of delayed callbacks (never downgrades paid/refunded);
 * - transaction auditability.
 */
export function processPaymentWebhook(
  transactions: PaymentTransaction[],
  event: PaymentWebhookEvent
): WebhookProcessResult {
  if (!event.signatureValid) {
    return { ok: false, reason: 'invalid_signature' };
  }

  const target = transactions.find(
    (tx) => tx.merchantTransactionRef === event.merchantTransactionRef
  );
  if (!target) {
    return { ok: false, reason: 'unknown_transaction' };
  }

  if (target.processedWebhookIds.includes(event.eventId)) {
    return { ok: true, reason: 'duplicate_event', transaction: target };
  }

  if (event.currency !== target.currency) {
    return {
      ok: false,
      reason: 'currency_mismatch',
      transaction: {
        ...target,
        reconciliationStatus: 'mismatch',
        updatedAt: event.occurredAt,
      },
    };
  }

  if (Math.abs(event.amountDh - target.amountDh) > 0.01) {
    return {
      ok: false,
      reason: 'amount_mismatch',
      transaction: {
        ...target,
        providerTransactionRef: event.providerTransactionRef,
        reconciliationStatus: 'mismatch',
        failureReason: `Écart montant webhook : reçu ${event.amountDh} DH au lieu de ${target.amountDh} DH.`,
        processedWebhookIds: [...target.processedWebhookIds, event.eventId],
        updatedAt: event.occurredAt,
      },
    };
  }

  // Delayed callback guard: never downgrade terminal paid/refunded states
  const protectedStates: PaymentTransactionStatus[] = ['paid', 'partially_refunded', 'refunded'];
  const incomingLowerStates: PaymentTransactionStatus[] = ['pending', 'requires_action', 'authorized', 'failed', 'expired', 'cancelled'];
  if (protectedStates.includes(target.status) && incomingLowerStates.includes(event.mappedStatus)) {
    return {
      ok: true,
      reason: 'delayed_ignored',
      transaction: {
        ...target,
        processedWebhookIds: [...target.processedWebhookIds, event.eventId],
      },
    };
  }

  if (!isValidPaymentTransition(target.status, event.mappedStatus)) {
    return {
      ok: false,
      reason: 'invalid_transition',
      transaction: target,
    };
  }

  return {
    ok: true,
    transaction: {
      ...target,
      status: event.mappedStatus,
      providerTransactionRef: event.providerTransactionRef || target.providerTransactionRef,
      reconciliationStatus:
        event.mappedStatus === 'paid' ? 'matched' : target.reconciliationStatus,
      processedWebhookIds: [...target.processedWebhookIds, event.eventId],
      updatedAt: event.occurredAt,
      paidAt: event.mappedStatus === 'paid' ? event.occurredAt : target.paidAt,
      failureReason: event.mappedStatus === 'failed' ? event.rawSummary ?? 'Refus prestataire' : undefined,
    },
  };
}

export function initiateTransactionRefund(
  tx: PaymentTransaction,
  amountDh: number,
  reason: string,
  actor: string,
  nowIso?: string
): { ok: boolean; error?: string; transaction?: PaymentTransaction; refund?: RefundRecord } {
  if (tx.status !== 'paid' && tx.status !== 'partially_refunded') {
    return {
      ok: false,
      error: `Remboursement impossible sur une transaction au statut « ${tx.status} ».`,
    };
  }
  const remaining = Math.round((tx.amountDh - tx.refundedAmountDh) * 100) / 100;
  if (!Number.isFinite(amountDh) || amountDh <= 0 || amountDh > remaining) {
    return {
      ok: false,
      error: `Montant invalide : maximum remboursable ${remaining} DH.`,
    };
  }
  const now = nowIso ?? new Date().toISOString();
  const nextRefunded = Math.round((tx.refundedAmountDh + amountDh) * 100) / 100;
  const nextStatus: PaymentTransactionStatus =
    nextRefunded >= tx.amountDh ? 'refunded' : 'partially_refunded';

  const refund: RefundRecord = {
    id: `RFD-${Date.now().toString(36).toUpperCase()}`,
    amountDh,
    reason: reason.trim() || 'Demande admin autorisée',
    actor,
    status: 'completed',
    createdAt: now,
  };

  return {
    ok: true,
    refund,
    transaction: {
      ...tx,
      status: nextStatus,
      refundedAmountDh: nextRefunded,
      refunds: [refund, ...tx.refunds],
      updatedAt: now,
    },
  };
}

export function reconcileTransactionRecord(
  tx: PaymentTransaction,
  providerReportedAmountDh: number,
  nowIso?: string
): PaymentTransaction {
  const matched = Math.abs(providerReportedAmountDh - tx.amountDh) <= 0.01;
  return {
    ...tx,
    reconciliationStatus: matched ? 'matched' : 'mismatch',
    failureReason: matched
      ? undefined
      : `Écart rapprochement : prestataire ${providerReportedAmountDh} DH vs commande ${tx.amountDh} DH.`,
    updatedAt: nowIso ?? new Date().toISOString(),
  };
}

export function buildSeedTransactionsFromOrders(orders: OrderRecord[]): PaymentTransaction[] {
  return orders.map((o) => {
    const base = createPaymentTransaction({
      orderId: o.id,
      amountDh: o.totalDh,
      paymentMethod: o.paymentMethod,
      merchantTransactionRef: o.merchantTransactionRef ?? `TX-${o.id}`,
    });
    if (o.status === 'delivered') {
      return {
        ...base,
        status: 'paid',
        providerTransactionRef: o.paymentMethod === 'cod' ? `COD-${o.parcelNumber}` : `VIR-${o.id.slice(-4)}`,
        reconciliationStatus: 'matched',
        paidAt: base.updatedAt,
      };
    }
    if (o.status === 'cancelled') {
      return { ...base, status: 'cancelled', reconciliationStatus: 'not_applicable' };
    }
    if (o.status === 'rejected') {
      return { ...base, status: 'failed', failureReason: o.rejectionReason ?? 'Dossier rejeté' };
    }
    return base;
  });
}

function sanitizeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

export function exportTransactionsCsv(transactions: PaymentTransaction[]): string {
  const headers = [
    'merchantTransactionRef',
    'providerTransactionRef',
    'orderId',
    'provider',
    'paymentMethod',
    'amountDh',
    'currency',
    'status',
    'reconciliationStatus',
    'refundedAmountDh',
    'createdAt',
    'updatedAt',
  ];
  const rows = transactions.map((tx) =>
    [
      tx.merchantTransactionRef,
      tx.providerTransactionRef ?? '',
      tx.orderId,
      tx.provider,
      tx.paymentMethod,
      tx.amountDh,
      tx.currency,
      tx.status,
      tx.reconciliationStatus,
      tx.refundedAmountDh,
      tx.createdAt,
      tx.updatedAt,
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
