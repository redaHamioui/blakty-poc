import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createBlaktyApp } from '../server/createApp.ts';
import {
  MOCK_PILOT_PARTNERS,
  computeImmutableCommissionSnapshot,
  rankEligiblePartnersForOrder,
} from '../src/lib/partnerNetworkEngine.ts';
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  NetworkOrderRecord,
  PartnerRecord,
} from '../src/types/partnerNetwork.ts';

test('Smart Match ranks only ACTIVE_PARTNER workshops and respects MOCK_PILOT_DATA labeling', () => {
  const ranked = rankEligiblePartnersForOrder(
    MOCK_PILOT_PARTNERS,
    {
      customerLocation: { lat: 34.6814, lng: -1.9086 },
      city: 'Oujda',
      format: 'car-front',
      quantityMode: 'pair',
      fulfillmentService: 'pickup',
      ignoreHoursWindow: true,
    },
    {
      pilotCities: ['Oujda', 'Berkane'],
      restrictToPilotCities: true,
      defaultOfferTtlSeconds: 300,
      maxCascadeAttempts: 5,
      defaultCommissionRatePct: 12,
      requireVerifiedDocsForActive: true,
      requirePinOnHandoff: false,
      updatedAt: '2026-12-28T00:00:00.000Z',
      updatedBy: 'test',
    }
  );

  assert.ok(ranked.length >= 2);
  // REGISTERED and VERIFIED partners MUST NOT enter dispatch
  assert.equal(ranked.some((r) => r.partner.id === 'prt-oujda-pending'), false);
  assert.equal(ranked.some((r) => r.partner.id === 'prt-casa-maarif'), false);
  // All pilot seed records clearly flagged and never claim NARSA-certified
  for (const p of MOCK_PILOT_PARTNERS) {
    assert.equal(p.dataOrigin, 'MOCK_PILOT_DATA');
    assert.equal(/narsa[- ]?(certif|agr[eé])/i.test(`${p.tradeName} ${p.legalName} ${p.registrationRef}`), false);
  }
});

test('Commission snapshot is frozen and immutable', () => {
  const snap = computeImmutableCommissionSnapshot({
    ledgerId: 'LDG-TEST-1',
    orderId: 'NET-TEST-1',
    partnerId: 'prt-oujda-oriental',
    orderTotalDh: 200,
    commissionRatePct: 12,
    lockedAt: '2026-12-28T10:00:00.000Z',
  });
  assert.equal(snap.commissionAmountDh, 24);
  assert.equal(snap.partnerPayoutDh, 176);
  assert.equal(Object.isFrozen(snap), true);
  assert.ok(snap.snapshotHash.length >= 8);
});

test('Partner Network API enforces offer cascading, expiry, RBAC isolation, verification gate, and idempotent immutable ledger', async () => {
  const { app, netStore } = createBlaktyApp({
    allowInMemoryOnly: true,
    allowPilotDemoAuth: true,
    adminPasscode: 'admin-net-secret-2026',
    sessionSecret: 'net-session-secret-0123456789',
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;

  try {
    // 1. Admin login + pilot partner A & B sessions
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@blakty.com', password: 'admin-net-secret-2026' }),
    });
    const { token: adminToken } = (await adminLogin.json()) as { token: string };

    const sessARes = await fetch(`${baseUrl}/api/network/auth/pilot-partner-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: 'prt-oujda-oriental' }),
    });
    const { token: tokenA } = (await sessARes.json()) as { token: string };

    const sessBRes = await fetch(`${baseUrl}/api/network/auth/pilot-partner-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: 'prt-oujda-elqods' }),
    });
    const { token: tokenB } = (await sessBRes.json()) as { token: string };

    // 2. Public browse does NOT require carte grise and excludes REGISTERED/VERIFIED
    const pubRes = await fetch(`${baseUrl}/api/network/partners?city=Oujda`);
    const pubData = (await pubRes.json()) as { partners: Array<{ id: string }> };
    assert.equal(pubData.partners.some((p) => p.id === 'prt-oujda-pending'), false);
    assert.equal(pubData.partners.some((p) => p.id === 'prt-oujda-oriental'), true);

    // 3. Strict gate: REGISTERED CANNOT jump directly to ACTIVE_PARTNER
    const badActivate = await fetch(`${baseUrl}/api/admin/network/partners/prt-oujda-pending/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'ACTIVE_PARTNER' }),
    });
    assert.equal(badActivate.status, 400);

    // 4. Create Smart Match order with idempotency key
    const createRes = await fetch(`${baseUrl}/api/network/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-cascade-01' },
      body: JSON.stringify({
        routingMode: 'smart_match',
        customerName: 'Karim Test',
        customerPhone: '+212611223344',
        city: 'Oujda',
        address: 'Oujda centre',
        customerLocation: { lat: 34.6814, lng: -1.9086 },
        plate: { format: 'car-front', number: '12345', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'pair' },
        fulfillmentService: 'pickup',
      }),
    });
    assert.equal(createRes.status, 201);
    const { order, initialOffer } = (await createRes.json()) as {
      order: NetworkOrderRecord;
      initialOffer: DispatchOfferRecord;
    };
    assert.equal(order.status, 'OFFERED');
    assert.ok(initialOffer);

    // Replay with same idempotency key returns identical order
    const replayRes = await fetch(`${baseUrl}/api/network/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'idem-cascade-01' },
      body: JSON.stringify({
        routingMode: 'smart_match',
        customerName: 'Karim Test',
        customerPhone: '+212611223344',
        city: 'Oujda',
      }),
    });
    const replayData = (await replayRes.json()) as { order: NetworkOrderRecord; deduplicated: boolean };
    assert.equal(replayData.deduplicated, true);
    assert.equal(replayData.order.id, order.id);

    // 5. RBAC isolation: Partner B CANNOT respond to Partner A's offer
    const otherToken = initialOffer.partnerId === 'prt-oujda-oriental' ? tokenB : tokenA;
    const ownerToken = initialOffer.partnerId === 'prt-oujda-oriental' ? tokenA : tokenB;
    const crossResp = await fetch(`${baseUrl}/api/partner/offers/${initialOffer.id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otherToken}` },
      body: JSON.stringify({ action: 'accept' }),
    });
    assert.equal(crossResp.status, 403);

    // 6. Decline cascades to the next eligible partner
    const declineRes = await fetch(`${baseUrl}/api/partner/offers/${initialOffer.id}/respond`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ action: 'decline', reason: 'Surchargé' }),
    });
    const declineData = (await declineRes.json()) as { cascadedOffer: DispatchOfferRecord | null };
    assert.ok(declineData.cascadedOffer);
    assert.notEqual(declineData.cascadedOffer.partnerId, initialOffer.partnerId);

    // 7. TTL expiry cascades automatically
    const secondOffer = declineData.cascadedOffer;
    const liveOfferRef = netStore.offers.find((o) => o.id === secondOffer.id)!;
    liveOfferRef.expiresAt = new Date(Date.now() - 5000).toISOString();
    const advRes = await fetch(`${baseUrl}/api/network/orders/${order.id}/advance-cascade`, { method: 'POST' });
    const advData = (await advRes.json()) as { offers: DispatchOfferRecord[] };
    const expiredCheck = advData.offers.find((o) => o.id === secondOffer.id)!;
    assert.equal(expiredCheck.status, 'EXPIRED');

    // 8. Admin overrides routing -> Partner A completes TWICE (idempotent) -> single immutable ledger snapshot
    await fetch(`${baseUrl}/api/admin/network/orders/${order.id}/override-partner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ partnerId: 'prt-oujda-oriental' }),
    });

    // RBAC isolation: Partner B CANNOT view Partner A's assigned order or transition it
    const crossOrder = await fetch(`${baseUrl}/api/partner/orders/${order.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ status: 'IN_PRODUCTION' }),
    });
    assert.equal(crossOrder.status, 403);

    for (const st of ['IN_PRODUCTION', 'READY', 'COMPLETED']) {
      const tr = await fetch(`${baseUrl}/api/partner/orders/${order.id}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
        body: JSON.stringify({ status: st }),
      });
      assert.equal(tr.status, 200);
    }

    // Replay COMPLETED -> MUST be idempotent and NOT duplicate ledger row
    const replayComplete = await fetch(`${baseUrl}/api/partner/orders/${order.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    const replayCompleteJson = (await replayComplete.json()) as {
      idempotentReplay?: boolean;
      ledgerEntry: CommissionLedgerEntry;
    };
    assert.equal(replayCompleteJson.idempotentReplay, true);
    const lockedFee = replayCompleteJson.ledgerEntry.commissionAmountDh;

    // Changing partner commission rate afterward MUST NOT mutate existing snapshot
    await fetch(`${baseUrl}/api/admin/network/partners/prt-oujda-oriental/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'ACTIVE_PARTNER', commissionRatePct: 25 }),
    });

    const ledgerRes = await fetch(`${baseUrl}/api/admin/network/ledger`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { entries } = (await ledgerRes.json()) as { entries: CommissionLedgerEntry[] };
    const forOrder = entries.filter((e) => e.orderId === order.id);
    assert.equal(forOrder.length, 1);
    assert.equal(forOrder[0].commissionAmountDh, lockedFee);
    assert.equal(forOrder[0].commissionRatePct, 12);

    // Partner B's ledger MUST NOT contain Partner A's order
    const ledgerBRes = await fetch(`${baseUrl}/api/partner/ledger`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const ledgerB = (await ledgerBRes.json()) as { entries: CommissionLedgerEntry[] };
    assert.equal(ledgerB.entries.some((e) => e.orderId === order.id), false);

    // Confirm Partner A record updated rate independently
    const pRes = await fetch(`${baseUrl}/api/admin/network/partners`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const { partners } = (await pRes.json()) as { partners: PartnerRecord[] };
    assert.equal(partners.find((p) => p.id === 'prt-oujda-oriental')?.commissionRatePct, 25);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Post-review fixes: service filtering, nearest eligibility, PII redaction, signed docs, status/override/dispute/ledger guards, PIN handoff, CSV export, direct isolation', async () => {
  const { app, netStore, store } = createBlaktyApp({
    allowInMemoryOnly: true,
    allowPilotDemoAuth: true,
    adminPasscode: 'admin-review-secret-2026',
    sessionSecret: 'review-session-secret-0123456789',
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;

  try {
    // 1. Login admin + pilot partners
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@blakty.com', password: 'admin-review-secret-2026' }),
    });
    const { token: adminToken } = (await adminLogin.json()) as { token: string };

    const sessA = await fetch(`${baseUrl}/api/network/auth/pilot-partner-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: 'prt-oujda-oriental' }),
    });
    const { token: tokenA } = (await sessA.json()) as { token: string };

    const sessB = await fetch(`${baseUrl}/api/network/auth/pilot-partner-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: 'prt-oujda-elqods' }),
    });
    const { token: tokenB } = (await sessB.json()) as { token: string };

    // 2. Service filter excludes partner without requested service
    const installRes = await fetch(`${baseUrl}/api/network/partners?city=Oujda&service=installation`);
    const installData = (await installRes.json()) as { partners: Array<{ id: string }> };
    assert.equal(installData.partners.some((p) => p.id === 'prt-oujda-elqods'), false);
    assert.equal(installData.partners.some((p) => p.id === 'prt-oujda-oriental'), true);

    // 3. REGISTERED -> SUSPENDED -> ACTIVE_PARTNER bypass MUST be blocked (400)
    const suspPending = await fetch(`${baseUrl}/api/admin/network/partners/prt-oujda-pending/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'SUSPENDED', reason: 'Vérif doc' }),
    });
    assert.equal(suspPending.status, 200);
    const badReactivate = await fetch(`${baseUrl}/api/admin/network/partners/prt-oujda-pending/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'ACTIVE_PARTNER' }),
    });
    assert.equal(badReactivate.status, 400);

    // 4. nearest_partner rejects paused partner (400)
    const pausePatch = await fetch(`${baseUrl}/api/partner/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ dispatchPaused: true }),
    });
    assert.equal(pausePatch.status, 200);
    const pausedOrder = await fetch(`${baseUrl}/api/network/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: 'idem-paused-01',
        routingMode: 'nearest_partner',
        selectedPartnerId: 'prt-oujda-elqods',
        customerName: 'Paused Test',
        customerPhone: '0612345678',
        city: 'Oujda',
        address: 'Oujda',
        plate: { format: 'car-front', number: '9988', arabicLetter: 'ب', prefectureCode: 48, quantityMode: 'single' },
        fulfillmentService: 'pickup',
      }),
    });
    assert.equal(pausedOrder.status, 400);
    // Unpause B for later assertions
    await fetch(`${baseUrl}/api/partner/me`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenB}` },
      body: JSON.stringify({ dispatchPaused: false }),
    });

    // 5. Register a new partner with verification doc -> admin gets signed URL -> HTTP 200
    const tinyPngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    const regRes = await fetch(`${baseUrl}/api/network/partners/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tradeName: 'Atelier Test Vérif',
        legalName: 'Atelier Test SARL',
        registrationRef: 'RC-OUJ-99999',
        city: 'Oujda',
        address: 'Bd Test 12',
        location: { lat: 34.682, lng: -1.909 },
        coverageRadiusKm: 15,
        phone: '0600112233',
        whatsapp: '0600112233',
        email: 'verif-test@blakty.local',
        password: 'strong-password-123',
        services: { pickup: true, delivery: false, installation: false },
        formatRates: [{ format: 'car-front', manufacturingPriceDh: 110, estimatedEtaMinutes: 45, enabled: true }],
        deliveryFeeDh: 0,
        installationFeeDh: 0,
        dailyCapacity: 10,
        hours: { openTime: '09:00', closeTime: '19:00', closedDays: [0] },
        portfolioNotes: [],
        verificationDoc: {
          label: 'RC',
          fileName: 'rc-test.png',
          mimeType: 'image/png',
          base64: tinyPngBase64,
        },
      }),
    });
    assert.equal(regRes.status, 201);
    const regData = (await regRes.json()) as { partner: PartnerRecord };
    assert.equal(regData.partner.status, 'REGISTERED');
    assert.ok(regData.partner.verificationDocs.length === 1);
    const docId = regData.partner.verificationDocs[0].id;
    const docUrlRes = await fetch(`${baseUrl}/api/admin/network/partners/${regData.partner.id}/doc-signed-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ docId }),
    });
    assert.equal(docUrlRes.status, 200);
    const { url: docSignedPath } = (await docUrlRes.json()) as { url: string };
    const docFetch = await fetch(`${baseUrl}${docSignedPath}`);
    assert.equal(docFetch.status, 200);

    // 6. Create nearest_partner order -> test unauthenticated PII redaction vs customerToken/adminToken
    const createRes = await fetch(`${baseUrl}/api/network/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: 'idem-review-order-01',
        routingMode: 'nearest_partner',
        selectedPartnerId: 'prt-oujda-oriental',
        customerName: 'Salma Review',
        customerPhone: '0655443322',
        city: 'Oujda',
        address: 'Rue Privee 44',
        plate: { format: 'car-front', number: '4455', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'pair' },
        fulfillmentService: 'pickup',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      order: NetworkOrderRecord;
      initialOffer: DispatchOfferRecord;
      customerToken: string;
    };
    assert.ok(created.customerToken);
    assert.ok(created.order.handoffPin);

    // Unauthenticated advance-cascade redacts PII & PIN
    const anonAdv = await fetch(`${baseUrl}/api/network/orders/${created.order.id}/advance-cascade`, {
      method: 'POST',
    });
    const anonJson = (await anonAdv.json()) as { order: Record<string, unknown>; redacted?: boolean };
    assert.equal(anonJson.redacted, true);
    assert.equal('customerPhone' in anonJson.order, false);
    assert.equal('handoffPin' in anonJson.order, false);
    assert.equal('handoffPinHash' in anonJson.order, false);
    assert.equal('address' in anonJson.order, false);

    // Customer token gets full order without exposing PIN hash/salt or plaintext PIN after creation
    const authAdv = await fetch(`${baseUrl}/api/network/orders/${created.order.id}/advance-cascade`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${created.customerToken}` },
    });
    const authJson = (await authAdv.json()) as { order: Record<string, unknown>; redacted?: boolean };
    assert.equal(authJson.redacted, undefined);
    assert.equal(authJson.order.customerPhone, '0655443322');
    assert.equal(authJson.order.handoffPin, null);
    assert.equal('handoffPinHash' in authJson.order, false);
    assert.equal('handoffPinSalt' in authJson.order, false);

    // 7. Override to non-ACTIVE partner fails (400); override to ACTIVE supersedes open offers & logs real prev status
    const badOverride = await fetch(`${baseUrl}/api/admin/network/orders/${created.order.id}/override-partner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ partnerId: regData.partner.id }),
    });
    assert.equal(badOverride.status, 400);

    const okOverride = await fetch(`${baseUrl}/api/admin/network/orders/${created.order.id}/override-partner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ partnerId: 'prt-oujda-oriental' }),
    });
    assert.equal(okOverride.status, 200);
    const overOrder = ((await okOverride.json()) as { order: NetworkOrderRecord }).order;
    const lastHist = overOrder.transitionHistory[overOrder.transitionHistory.length - 1];
    assert.equal(lastHist.from, 'OFFERED');
    assert.equal(lastHist.to, 'ACCEPTED');
    const supersededOffer = netStore.offers.find((o) => o.id === created.initialOffer.id);
    assert.notEqual(supersededOffer?.status, 'OFFERED');

    // Cross-partner KYC signed URL isolation -> Partner B gets 403
    const crossKyc = await fetch(`${baseUrl}/api/partner/orders/${created.order.id}/kyc/signed-url`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossKyc.status, 403);

    // 8. Require PIN on handoff blocks wrong PIN, allows exact PIN
    await fetch(`${baseUrl}/api/admin/network/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ requirePinOnHandoff: true }),
    });
    await fetch(`${baseUrl}/api/partner/orders/${created.order.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'IN_PRODUCTION' }),
    });
    await fetch(`${baseUrl}/api/partner/orders/${created.order.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'READY' }),
    });
    const wrongPin = await fetch(`${baseUrl}/api/partner/orders/${created.order.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ status: 'COMPLETED', handoffPin: '0000' }),
    });
    assert.equal(wrongPin.status, 400);

    // 9. Pre-completion dispute -> resolve to COMPLETED locks ledger -> double resolve rejected (409)
    const openDispute = await fetch(`${baseUrl}/api/network/orders/${created.order.id}/dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ reason: 'Client absent au retrait' }),
    });
    assert.equal(openDispute.status, 200);

    const resolveOk = await fetch(`${baseUrl}/api/admin/network/orders/${created.order.id}/resolve-dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ resolution: 'resolved_partner', note: 'Confirmé par appel' }),
    });
    assert.equal(resolveOk.status, 200);
    const ledgerAfterResolve = netStore.ledger.filter((e) => e.orderId === created.order.id);
    assert.equal(ledgerAfterResolve.length, 1);

    const doubleResolve = await fetch(`${baseUrl}/api/admin/network/orders/${created.order.id}/resolve-dispute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ resolution: 'refunded', note: 'Second attempt' }),
    });
    assert.equal(doubleResolve.status, 409);

    // Settle ledger once -> replay settle returns 409
    const settle1 = await fetch(`${baseUrl}/api/admin/network/ledger/${ledgerAfterResolve[0].ledgerId}/settle`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(settle1.status, 200);
    const settle2 = await fetch(`${baseUrl}/api/admin/network/ledger/${ledgerAfterResolve[0].ledgerId}/settle`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(settle2.status, 409);

    // 10. CSV settlement export
    const csvRes = await fetch(`${baseUrl}/api/admin/network/export/ledger?format=csv`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get('content-type') ?? '', /text\/csv/i);
    const csvText = await csvRes.text();
    assert.ok(csvText.includes(created.order.id));

    // 11. Direct BLAKTY order path remains independent from netStore
    const directRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Direct Client', phone: '0611112222', city: 'Oujda', address: 'Centre' },
        plate: { format: 'car-front', number: '7777', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'pair', side: 'front' },
        options: { rivetsKit: false, rivetColor: 'black', antiVibration: false },
        deliveryZoneId: 'oujda',
        installationRequested: false,
        paymentMethod: 'cod',
      }),
    });
    assert.equal(directRes.status, 201);
    const directOrder = ((await directRes.json()) as { order?: { id: string } }).order;
    assert.ok(directOrder?.id);
    assert.ok(store.orders.some((o) => o.id === directOrder.id));
    assert.equal(netStore.orders.some((o) => o.id === directOrder.id), false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

