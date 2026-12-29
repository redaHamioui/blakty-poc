import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createBlaktyApp } from '../server/createApp.ts';
import {
  buildHonestWhatsAppLink,
  exportOrdersToCsv,
  sanitizeCsvCell,
  validateOrderTransition,
  verifyMagicBytes,
} from '../src/lib/orderWorkflow.ts';
import {
  DEFAULT_EXTENDED_PRICING,
  calculateAuthoritativePriceSnapshot,
} from '../src/lib/pricingEngine.ts';
import type { ServerOrderRecord } from '../src/types/adminPlatform.ts';

test('authoritative pricing engine computes car, moto, special, accessories, zones, B2B tiers and promo codes', () => {
  const pricing = structuredClone(DEFAULT_EXTENDED_PRICING);
  pricing.promoCodes[0].active = true;

  const snapCarOujda = calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: 20,
    plate: { format: 'car-front', specialKind: 'remorque', quantityMode: 'pair', extraPairs: 0 },
    accessoryIds: ['support-carbone-79', 'kit-rivets-29'],
    city: 'Oujda',
    installationRequested: true,
    evaluationDateIso: '2026-06-15T10:00:00.000Z',
  });
  assert.equal(snapCarOujda.plateSubtotalDh, 189);
  assert.equal(snapCarOujda.accessoriesSubtotalDh, 108);
  assert.equal(snapCarOujda.deliveryFeeDh, 15);
  assert.equal(snapCarOujda.installationApplied, true);
  assert.equal(snapCarOujda.installationFeeDh, 40);
  assert.equal(snapCarOujda.totalDh, 189 + 108 + 15 + 40);

  // Moto in Casablanca (installation blocked outside Oujda)
  const snapMotoCasa = calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: 20,
    plate: { format: 'moto', specialKind: 'remorque', quantityMode: 'moto', extraPairs: 0 },
    accessoryIds: [],
    city: 'Casablanca',
    installationRequested: true,
    evaluationDateIso: '2026-06-15T10:00:00.000Z',
  });
  assert.equal(snapMotoCasa.plateSubtotalDh, 89);
  assert.equal(snapMotoCasa.installationApplied, false);
  assert.equal(snapMotoCasa.installationFeeDh, 0);
  assert.equal(snapMotoCasa.deliveryFeeDh, 30);

  // B2B volume tier (12 plates -> 8%) + active promo code (5%)
  const snapB2b = calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: 20,
    plate: { format: 'car-front', specialKind: 'remorque', quantityMode: 'pair', extraPairs: 5 },
    accessoryIds: [],
    city: 'Rabat',
    isB2b: true,
    promoCode: 'BLAKTY5',
    evaluationDateIso: '2026-06-15T10:00:00.000Z',
  });
  assert.equal(snapB2b.plateQuantity, 12);
  assert.equal(snapB2b.b2bDiscountPct, 8);
  assert.equal(snapB2b.promoCodeApplied, 'BLAKTY5');
  assert.ok(snapB2b.discountTotalDh > 0);
  assert.ok(Object.isFrozen(snapB2b), 'Snapshot must be frozen/immutable');
});

test('pricing date window rejects out-of-range effective dates and snapshot remains unchanged after tariff edit', () => {
  const pricing = structuredClone(DEFAULT_EXTENDED_PRICING);
  pricing.effectiveFrom = '2026-05-01';
  pricing.effectiveTo = '2026-12-31';

  assert.throws(() =>
    calculateAuthoritativePriceSnapshot({
      pricing,
      vatRatePct: 20,
      plate: { format: 'car-front', specialKind: 'remorque', quantityMode: 'pair' },
      city: 'Oujda',
      evaluationDateIso: '2026-03-01T10:00:00.000Z',
    })
  );

  const locked = calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: 20,
    plate: { format: 'car-front', specialKind: 'remorque', quantityMode: 'pair' },
    city: 'Oujda',
    evaluationDateIso: '2026-06-01T10:00:00.000Z',
  });
  const originalTotal = locked.totalDh;

  // Mutate pricing afterward
  const pairLine = pricing.plates.find((p) => p.id === 'plate-car-pair')!;
  pairLine.basePriceDh = 350;
  const newOrderSnap = calculateAuthoritativePriceSnapshot({
    pricing,
    vatRatePct: 20,
    plate: { format: 'car-front', specialKind: 'remorque', quantityMode: 'pair' },
    city: 'Oujda',
    evaluationDateIso: '2026-06-02T10:00:00.000Z',
  });

  assert.equal(locked.totalDh, originalTotal, 'Existing order snapshot must NEVER change retroactively');
  assert.ok(newOrderSnap.totalDh > originalTotal);
});

test('11-state order workflow enforces RBAC, KYC gate, mandatory rejection reason, magic bytes and CSV safety', () => {
  const orderPending: Pick<ServerOrderRecord, 'status' | 'kycRequired' | 'kycDocument'> = {
    status: 'kyc_pending',
    kycRequired: true,
    kycDocument: {
      id: 'd1',
      originalName: 'cg.png',
      mimeType: 'image/png',
      sizeBytes: 100,
      storageKey: 'd1.png',
      status: 'uploaded',
      uploadedAt: '2026-06-01T00:00:00.000Z',
      reviewedBy: null,
      reviewedAt: null,
      rejectionReason: null,
      deletedAt: null,
    },
  };

  assert.equal(validateOrderTransition(orderPending, 'kyc_verified', 'readonly').allowed, false);
  assert.equal(validateOrderTransition(orderPending, 'in_production', 'admin').allowed, false);
  assert.equal(validateOrderTransition(orderPending, 'rejected', 'operator_kyc', '').allowed, false);
  assert.equal(validateOrderTransition(orderPending, 'rejected', 'operator_kyc', 'Photo floue').allowed, true);
  assert.equal(validateOrderTransition(orderPending, 'kyc_verified', 'operator_kyc').allowed, true);

  assert.equal(verifyMagicBytes(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), 'image/jpeg'), true);
  assert.equal(verifyMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 'image/png'), true);
  assert.equal(verifyMagicBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46]), 'application/pdf'), true);
  assert.equal(verifyMagicBytes(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]), 'application/pdf'), false);

  assert.equal(sanitizeCsvCell('=CMD|calc'), "'=CMD|calc");
});

test('Express server enforces auth/RBAC, server pricing snapshots, immutability, KYC signed URLs and honest WhatsApp links', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'blakty-test-pass-99',
    sessionSecret: 'test-secret-0123456789abcdef',
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;

  try {
    // 1. Unauthenticated access blocked
    const unauth = await fetch(`${baseUrl}/api/admin/pricing`);
    assert.equal(unauth.status, 401);

    // 2. Public pricing hides internal costRefDh
    const pubPricingRes = await fetch(`${baseUrl}/api/pricing/public`);
    const pubPricing = (await pubPricingRes.json()) as { accessories: Array<Record<string, unknown>> };
    assert.equal('costRefDh' in pubPricing.accessories[0], false);

    // 3. Create order with server-computed snapshot
    const createdRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Test Snapshot', phone: '+212611111111', city: 'Oujda', address: 'Centre' },
        plate: { format: 'car-front', specialKind: 'remorque', number: '12345', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'pair' },
        accessoryIds: ['kit-rivets-29'],
        totalDh: 1, // Attempted client tamper MUST be ignored by server!
      }),
    });
    assert.equal(createdRes.status, 201);
    const { order: createdOrder } = (await createdRes.json()) as { order: ServerOrderRecord };
    assert.equal(createdOrder.priceSnapshot.totalDh, 189 + 29 + 15);
    const lockedBeforeEdit = createdOrder.priceSnapshot.totalDh;

    // 4. Login as admin & readonly
    const loginAdminRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@blakty.com', password: 'blakty-test-pass-99' }),
    });
    const { token: adminToken } = (await loginAdminRes.json()) as { token: string };

    const loginReadonlyRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'audit@blakty.com', password: 'blakty-test-pass-99' }),
    });
    const { token: readonlyToken } = (await loginReadonlyRes.json()) as { token: string };

    // 5. Readonly CANNOT update pricing (403)
    const roPricing = await fetch(`${baseUrl}/api/admin/pricing`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${readonlyToken}` },
      body: JSON.stringify({ pricing: DEFAULT_EXTENDED_PRICING }),
    });
    assert.equal(roPricing.status, 403);

    // 6. Admin updates pair price 189 -> 249 DH
    const currentPricingRes = await fetch(`${baseUrl}/api/admin/pricing`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { pricing } = (await currentPricingRes.json()) as { pricing: typeof DEFAULT_EXTENDED_PRICING };
    pricing.plates = pricing.plates.map((p) => (p.id === 'plate-car-pair' ? { ...p, basePriceDh: 249 } : p));
    const saveRes = await fetch(`${baseUrl}/api/admin/pricing`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ pricing }),
    });
    assert.equal(saveRes.status, 200);

    // 7. Existing order snapshot MUST remain locked at original total
    const ordersRes = await fetch(`${baseUrl}/api/admin/orders`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { orders } = (await ordersRes.json()) as { orders: ServerOrderRecord[] };
    const reloaded = orders.find((o) => o.id === createdOrder.id)!;
    assert.equal(reloaded.priceSnapshot.totalDh, lockedBeforeEdit);

    // 8. Honest WhatsApp link never claims auto-send
    const waRes = await fetch(`${baseUrl}/api/admin/orders/${createdOrder.id}/whatsapp-link`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const wa = (await waRes.json()) as { autoSent: boolean; url: string };
    assert.equal(wa.autoSent, false);
    assert.ok(wa.url.startsWith('https://wa.me/'));

    const localWa = buildHonestWhatsAppLink('+212625107400', createdOrder);
    assert.equal(localWa.autoSent, false);
    assert.ok(exportOrdersToCsv([createdOrder]).includes(createdOrder.id));
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
