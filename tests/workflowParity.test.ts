import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canEnterProduction,
  mapLegacyStatusToOps,
  validateOrderTransition,
} from '../packages/contracts/orderWorkflow.ts';
import { canEnterProduction as shimCanEnterProduction } from '../src/lib/documentWorkflow.ts';
import type { OrderRecord } from '../packages/contracts/types/order.ts';

function makeOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: 'BK-2026-9999',
    createdAt: '2026-12-29T12:00:00.000Z',
    status: 'received',
    carrier: 'AMANA',
    parcelNumber: 'EN-ATTENTE',
    timeline: [],
    plate: {
      format: 'car-front',
      specialKind: 'remorque',
      number: '12345',
      arabicLetter: 'أ',
      prefectureCode: 48,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
    options: { rivetsKit: false, rivetColor: 'black', antiVibration: false, extraAccessoryIds: [] },
    paymentMethod: 'cod',
    totalDh: 209,
    kycDocName: 'specimen.png',
    kycStatus: 'en cours de contrôle',
    customer: { fullName: 'Test Client', whatsapp: '0600000000', city: 'Oujda', address: 'Centre' },
    ...overrides,
  };
}

test('workflowParity: documentWorkflow shim re-exports canonical packages/contracts/orderWorkflow', () => {
  assert.equal(shimCanEnterProduction, canEnterProduction);
});

test('workflowParity: storefront canEnterProduction and server validateOrderTransition enforce identical KYC gates', () => {
  const uploaded = makeOrder({ documentStatus: 'uploaded' });
  assert.equal(canEnterProduction(uploaded).allowed, false);
  assert.equal(
    validateOrderTransition(
      {
        status: mapLegacyStatusToOps(uploaded.status),
        kycRequired: true,
        kycDocument: {
          id: 'k1',
          originalName: 'specimen.png',
          mimeType: 'image/png',
          sizeBytes: 100,
          storageKey: 'k1',
          status: 'uploaded',
          uploadedAt: '2026-12-29T12:00:00.000Z',
          reviewedBy: null,
          reviewedAt: null,
          rejectionReason: null,
          deletedAt: null,
        },
      },
      'in_production',
      'admin'
    ).allowed,
    false
  );

  const verified = makeOrder({ status: 'kyc_validated', documentStatus: 'verified' });
  assert.equal(canEnterProduction(verified).allowed, true);
  assert.equal(
    validateOrderTransition(
      {
        status: mapLegacyStatusToOps(verified.status),
        kycRequired: true,
        kycDocument: {
          id: 'k1',
          originalName: 'specimen.png',
          mimeType: 'image/png',
          sizeBytes: 100,
          storageKey: 'k1',
          status: 'verified',
          uploadedAt: '2026-12-29T12:00:00.000Z',
          reviewedBy: 'Admin',
          reviewedAt: '2026-12-29T12:05:00.000Z',
          rejectionReason: null,
          deletedAt: null,
        },
      },
      'in_production',
      'admin'
    ).allowed,
    true
  );
});
