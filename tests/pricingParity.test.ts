import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_EXTENDED_PRICING,
  DEFAULT_PRICING_CONFIG,
  calculateAuthoritativePriceSnapshot,
  computeOrderPricingSnapshot,
} from '../packages/contracts/pricingEngine.ts';
import {
  DEFAULT_PRICING_CONFIG as SHIM_PRICING_CONFIG,
  computeOrderPricingSnapshot as shimComputeSnapshot,
} from '../src/data/pricingConfig.ts';

test('pricingParity: storefront shim re-exports canonical packages/contracts/pricingEngine', () => {
  assert.equal(SHIM_PRICING_CONFIG, DEFAULT_PRICING_CONFIG);
  assert.equal(shimComputeSnapshot, computeOrderPricingSnapshot);
});

test('pricingParity: storefront and server pricing engines agree on plate, volume discount, and installation', () => {
  const plate = {
    format: 'car-front' as const,
    specialKind: 'remorque' as const,
    quantityMode: 'pair' as const,
    extraPairs: 0,
  };

  // Standard pair in Oujda with installation
  const clientOujda = computeOrderPricingSnapshot({
    pricing: DEFAULT_PRICING_CONFIG,
    plate,
    rivetsTotalDh: 0,
    antiVibrationTotalDh: 0,
    extraAccessoriesTotalDh: 0,
    cartItems: [],
    city: 'Oujda',
    installationRequested: true,
    lockedAt: '2026-12-29T12:00:00.000Z',
  });
  const serverOujda = calculateAuthoritativePriceSnapshot({
    pricing: DEFAULT_EXTENDED_PRICING,
    vatRatePct: 20,
    plate,
    accessoryIds: [],
    city: 'Oujda',
    isB2b: false,
    installationRequested: true,
  });

  assert.equal(clientOujda.plateSubtotalDh, serverOujda.plateSubtotalDh);
  assert.equal(clientOujda.installationFeeDh, serverOujda.installationFeeDh);
  assert.equal(clientOujda.volumeDiscountPct, serverOujda.b2bDiscountPct);

  // Volume tier (5 pairs = 10 plates -> 8% discount) in Casablanca (installation ignored)
  const bulkPlate = { ...plate, extraPairs: 4 };
  const clientBulk = computeOrderPricingSnapshot({
    pricing: DEFAULT_PRICING_CONFIG,
    plate: bulkPlate,
    rivetsTotalDh: 0,
    antiVibrationTotalDh: 0,
    extraAccessoriesTotalDh: 0,
    cartItems: [],
    city: 'Casablanca',
    installationRequested: true,
    lockedAt: '2026-12-29T12:00:00.000Z',
  });
  const serverBulk = calculateAuthoritativePriceSnapshot({
    pricing: DEFAULT_EXTENDED_PRICING,
    vatRatePct: 20,
    plate: bulkPlate,
    accessoryIds: [],
    city: 'Casablanca',
    isB2b: true,
    installationRequested: true,
  });

  assert.equal(clientBulk.plateSubtotalDh, serverBulk.plateSubtotalDh);
  assert.equal(clientBulk.volumeDiscountPct, serverBulk.b2bDiscountPct);
  assert.equal(clientBulk.discountDh, serverBulk.discountTotalDh);
  assert.equal(clientBulk.installationFeeDh, serverBulk.installationFeeDh);
  assert.equal(clientBulk.installationFeeDh, 0);
});
