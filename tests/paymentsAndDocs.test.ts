import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildDefaultDocumentMetadata,
  canEnterProduction,
  isValidDocumentTransition,
  resolveOrderDocumentStatus,
} from '../src/lib/documentWorkflow.ts';
import {
  MOROCCAN_PAYMENT_PROVIDERS,
  PAYMENT_METHODS_CONFIG,
  createPaymentTransaction,
  exportTransactionsCsv,
  getActiveCustomerPaymentMethods,
  initiateTransactionRefund,
  isValidPaymentTransition,
  processPaymentWebhook,
  reconcileTransactionRecord,
} from '../src/lib/payments.ts';
import type { OrderRecord, PaymentTransaction } from '../src/types/order.ts';

function makeOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: 'BK-2026-9999',
    createdAt: '28/12/2026 · 12:00',
    status: 'received',
    carrier: 'AMANA',
    parcelNumber: 'EN-ATTENTE',
    timeline: [],
    plate: {
      format: 'car-front',
      specialKind: 'remorque',
      number: '48120',
      arabicLetter: 'أ',
      prefectureCode: 48,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Client Test',
      whatsapp: '0661000000',
      city: 'Oujda',
      address: 'Quartier Test, Oujda',
    },
    kycDocName: 'cg.jpg',
    kycStatus: 'en cours de contrôle',
    documentStatus: 'uploaded',
    options: {
      rivetsKit: false,
      rivetColor: 'black',
      antiVibration: false,
      extraAccessoryIds: [],
    },
    paymentMethod: 'cod',
    totalDh: 209,
    ...overrides,
  };
}

test('Document workflow enforces 8 states and blocks production until explicitly verified', () => {
  const uploadedOrder = makeOrder({ orderingMode: 'express', documentStatus: 'uploaded' });
  assert.equal(resolveOrderDocumentStatus(uploadedOrder), 'uploaded');
  assert.equal(canEnterProduction(uploadedOrder).allowed, false);

  const underReview = makeOrder({ documentStatus: 'under_review' });
  assert.equal(canEnterProduction(underReview).allowed, false);

  const replacement = makeOrder({ documentStatus: 'replacement_requested' });
  assert.equal(canEnterProduction(replacement).allowed, false);

  const verified = makeOrder({ documentStatus: 'verified', paymentStatus: 'pending' });
  assert.equal(canEnterProduction(verified).allowed, true);

  const verifiedFailedPay = makeOrder({ documentStatus: 'verified', paymentStatus: 'failed' });
  assert.equal(canEnterProduction(verifiedFailedPay).allowed, false);

  assert.equal(isValidDocumentTransition('uploaded', 'under_review'), true);
  assert.equal(isValidDocumentTransition('under_review', 'verified'), true);
  assert.equal(isValidDocumentTransition('uploaded', 'verified'), false);
  assert.equal(isValidDocumentTransition('deleted', 'verified'), false);

  const meta = buildDefaultDocumentMetadata('2026-12-28T12:00:00.000Z');
  assert.ok(meta.cndpFormRef.includes('F211'));
  assert.ok(meta.cndpFormRef.includes('F112'));
  assert.ok(meta.cndpFormRef.includes('F118'));
});

test('Payment methods keep unactivated online card unavailable in customer checkout', () => {
  const activeMethods = getActiveCustomerPaymentMethods();
  assert.equal(activeMethods.some((m) => m.id === 'cmi'), false);
  assert.equal(activeMethods.some((m) => m.id === 'cod'), true);
  const cmi = PAYMENT_METHODS_CONFIG.find((m) => m.id === 'cmi');
  assert.equal(cmi?.operational, false);
  assert.equal(MOROCCAN_PAYMENT_PROVIDERS.length, 3);
  assert.ok(MOROCCAN_PAYMENT_PROVIDERS.every((p) => p.onboardingStatus === 'not_contracted'));
});

test('Payment webhook lifecycle handles success, decline, 3DS failure, timeout, cancellation, duplicate, delayed, mismatch and unknown ref', () => {
  const baseTx = createPaymentTransaction({
    orderId: 'BK-2026-1001',
    amountDh: 209,
    paymentMethod: 'cmi',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    nowIso: '2026-12-28T10:00:00.000Z',
  });
  let store: PaymentTransaction[] = [baseTx];

  // Invalid signature blocked
  const badSig = processPaymentWebhook(store, {
    eventId: 'evt-bad',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    providerTransactionRef: 'NP-1',
    amountDh: 209,
    currency: 'MAD',
    mappedStatus: 'paid',
    signatureValid: false,
    occurredAt: '2026-12-28T10:01:00.000Z',
  });
  assert.equal(badSig.ok, false);
  assert.equal(badSig.reason, 'invalid_signature');

  // Unknown transaction reference
  const unknown = processPaymentWebhook(store, {
    eventId: 'evt-unk',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-DOES-NOT-EXIST',
    providerTransactionRef: 'NP-2',
    amountDh: 209,
    currency: 'MAD',
    mappedStatus: 'paid',
    signatureValid: true,
    occurredAt: '2026-12-28T10:01:00.000Z',
  });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, 'unknown_transaction');

  // Amount mismatch flagged and blocked from paid
  const mismatch = processPaymentWebhook(store, {
    eventId: 'evt-mis',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    providerTransactionRef: 'NP-3',
    amountDh: 199,
    currency: 'MAD',
    mappedStatus: 'paid',
    signatureValid: true,
    occurredAt: '2026-12-28T10:02:00.000Z',
  });
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.reason, 'amount_mismatch');
  assert.equal(mismatch.transaction?.reconciliationStatus, 'mismatch');
  assert.equal(mismatch.transaction?.status, 'pending');

  // Successful payment
  const paid = processPaymentWebhook(store, {
    eventId: 'evt-paid',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    providerTransactionRef: 'NP-OK',
    amountDh: 209,
    currency: 'MAD',
    mappedStatus: 'paid',
    signatureValid: true,
    occurredAt: '2026-12-28T10:03:00.000Z',
  });
  assert.equal(paid.ok, true);
  assert.equal(paid.transaction?.status, 'paid');
  assert.equal(paid.transaction?.reconciliationStatus, 'matched');
  store = [paid.transaction!];

  // Duplicate webhook is idempotent
  const dup = processPaymentWebhook(store, {
    eventId: 'evt-paid',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    providerTransactionRef: 'NP-OK',
    amountDh: 209,
    currency: 'MAD',
    mappedStatus: 'paid',
    signatureValid: true,
    occurredAt: '2026-12-28T10:04:00.000Z',
  });
  assert.equal(dup.ok, true);
  assert.equal(dup.reason, 'duplicate_event');

  // Delayed failed webhook cannot downgrade paid
  const delayed = processPaymentWebhook(store, {
    eventId: 'evt-late-fail',
    provider: 'naps_epay',
    merchantTransactionRef: 'TX-BK-1001',
    providerTransactionRef: 'NP-OK',
    amountDh: 209,
    currency: 'MAD',
    mappedStatus: 'failed',
    signatureValid: true,
    occurredAt: '2026-12-28T10:05:00.000Z',
  });
  assert.equal(delayed.ok, true);
  assert.equal(delayed.reason, 'delayed_ignored');
  assert.equal(delayed.transaction?.status, 'paid');

  // Declined / auth failure / timeout / cancellation transitions from pending
  assert.equal(isValidPaymentTransition('pending', 'requires_action'), true);
  assert.equal(isValidPaymentTransition('requires_action', 'failed'), true);
  assert.equal(isValidPaymentTransition('pending', 'expired'), true);
  assert.equal(isValidPaymentTransition('pending', 'cancelled'), true);
  assert.equal(isValidPaymentTransition('failed', 'paid'), false);
});

test('Refunds (partial & full), reconciliation mismatch, and safe CSV export work accurately', () => {
  let tx = createPaymentTransaction({
    orderId: 'BK-2026-2002',
    amountDh: 200,
    paymentMethod: 'cmi',
    provider: 'payzone_vps',
    merchantTransactionRef: 'TX-BK-2002',
    nowIso: '2026-12-28T11:00:00.000Z',
  });
  // Unpaid refund blocked
  assert.equal(initiateTransactionRefund(tx, 50, 'Test', 'Admin').ok, false);

  tx = { ...tx, status: 'paid', providerTransactionRef: '=HYPERLINK("bad")' };

  // Partial refund
  const part = initiateTransactionRefund(tx, 80, 'Accessoire annulé', 'Admin', '2026-12-28T11:05:00.000Z');
  assert.equal(part.ok, true);
  assert.equal(part.transaction?.status, 'partially_refunded');
  assert.equal(part.transaction?.refundedAmountDh, 80);

  // Over-refund blocked
  assert.equal(initiateTransactionRefund(part.transaction!, 150, 'Trop élevé', 'Admin').ok, false);

  // Remaining full refund
  const full = initiateTransactionRefund(part.transaction!, 120, 'Solde annulé', 'Admin', '2026-12-28T11:10:00.000Z');
  assert.equal(full.ok, true);
  assert.equal(full.transaction?.status, 'refunded');
  assert.equal(full.transaction?.refundedAmountDh, 200);

  // Reconciliation mismatch
  const recMismatch = reconcileTransactionRecord(full.transaction!, 190);
  assert.equal(recMismatch.reconciliationStatus, 'mismatch');
  const recOk = reconcileTransactionRecord(full.transaction!, 200);
  assert.equal(recOk.reconciliationStatus, 'matched');

  // CSV formula injection neutralized
  const csv = exportTransactionsCsv([tx]);
  assert.ok(csv.includes('"\'=HYPERLINK(""bad"")"'));
});
