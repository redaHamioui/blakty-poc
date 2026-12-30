import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import { createBlaktyApp } from '../server/createApp.ts';
import { mountWorkshopDiscoveryRoutes } from '../server/workshopDiscovery/router.ts';
import { MOCK_PILOT_PARTNERS } from '../src/lib/partnerNetworkEngine.ts';
import type { PartnerRecord } from '../src/types/partnerNetwork.ts';
import type { WorkshopSearchResponse } from '../src/types/workshopListing.ts';

async function startServer(app: express.Express) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
  return {
    baseUrl,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

function makePartnerCopy(): PartnerRecord[] {
  return MOCK_PILOT_PARTNERS.map((p) => ({
    ...p,
    location: { ...p.location },
    services: { ...p.services },
    hours: { ...p.hours, closedDays: [...p.hours.closedDays] },
  }));
}

test('Discovery fallback mode returns ACTIVE_PARTNER first, DEMO / NON VÉRIFIÉ public listings with null rating, and excludes non-active partners', async () => {
  const app = express();
  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => makePartnerCopy(),
    apiKeyOverride: '',
  });
  const { baseUrl, close } = await startServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as WorkshopSearchResponse;

    assert.equal(body.meta.mode, 'fallback');
    assert.equal(body.meta.googleConfigured, false);
    assert.ok(body.meta.fallbackReason?.includes('DEMO / NON VÉRIFIÉ'));

    const partners = body.listings.filter((l) => l.kind === 'ACTIVE_PARTNER');
    const publics = body.listings.filter((l) => l.kind === 'PUBLIC_LISTING');
    assert.ok(partners.length >= 2);
    assert.ok(publics.length >= 1);

    // All ACTIVE_PARTNER items appear before PUBLIC_LISTING items
    const firstPublicIdx = body.listings.findIndex((l) => l.kind === 'PUBLIC_LISTING');
    const lastPartnerIdx = body.listings.reduce(
      (acc, item, idx) => (item.kind === 'ACTIVE_PARTNER' ? idx : acc),
      -1
    );
    assert.ok(lastPartnerIdx < firstPublicIdx);

    // REGISTERED and VERIFIED partners are strictly excluded
    assert.equal(
      partners.some((p) => p.partnerId === 'prt-oujda-pending' || p.partnerId === 'prt-casa-maarif'),
      false
    );

    // Every fallback public listing must be DEMO / NON VÉRIFIÉ, rating: null, and make zero partner/NARSA claims
    for (const pub of publics) {
      assert.equal(pub.source, 'SEED_PILOT_DATA');
      assert.equal(pub.rating, null);
      assert.ok(pub.verificationNote.includes('DEMO / NON VÉRIFIÉ'));
      const text = `${pub.name} ${pub.verificationNote}`;
      assert.equal(/blakty\s*partner|partenaire\s*blakty|v[eé]rifi[eé](?!\s*)|\bnarsa[- ]?(certif|agr)/i.test(text.replace(/NON VÉRIFIÉ/gi, '')), false);
    }
  } finally {
    await close();
  }
});

test('Discovery filters exclude PUBLIC_LISTING entries for delivery/installation and respect openNow', async () => {
  const app = express();
  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => makePartnerCopy(),
    apiKeyOverride: '',
  });
  const { baseUrl, close } = await startServer(app);
  try {
    for (const svc of ['delivery', 'installation'] as const) {
      const res = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda&service=${svc}`);
      const body = (await res.json()) as WorkshopSearchResponse;
      assert.equal(body.listings.some((l) => l.kind === 'PUBLIC_LISTING'), false);
      assert.equal(body.meta.publicCount, 0);
      for (const l of body.listings) {
        if (l.kind === 'ACTIVE_PARTNER') {
          assert.equal(l.services[svc], true);
        }
      }
    }

    const openRes = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda&openNow=true`);
    const openBody = (await openRes.json()) as WorkshopSearchResponse;
    for (const l of openBody.listings) {
      assert.equal(l.isOpenNow, true);
    }
  } finally {
    await close();
  }
});

test('Discovery live proxy calls Places API (New) with required headers, explicit field mask, and deduplicates claimed googlePlaceId', async () => {
  const partners = makePartnerCopy();
  const active = partners.find((p) => p.status === 'ACTIVE_PARTNER' && p.city === 'Oujda');
  assert.ok(active);
  active.googlePlaceId = 'ChIJ_CLAIMED_PLACE_001';

  let capturedUrl = '';
  let capturedMethod = '';
  let capturedHeaders: Record<string, string> = {};
  let callCount = 0;

  const mockFetch: typeof fetch = async (input, init) => {
    callCount += 1;
    capturedUrl = String(input);
    capturedMethod = String(init?.method ?? 'GET');
    const hdrs = new Headers(init?.headers);
    capturedHeaders = {};
    hdrs.forEach((value, key) => {
      capturedHeaders[key.toLowerCase()] = value;
    });
    return new Response(
      JSON.stringify({
        places: [
          {
            id: 'ChIJ_CLAIMED_PLACE_001',
            displayName: { text: 'Duplicate Claimed Workshop' },
            formattedAddress: 'Bd Mohammed V, Oujda',
            location: { latitude: 34.682, longitude: -1.908 },
            rating: 4.9,
            userRatingCount: 40,
            currentOpeningHours: { openNow: true },
          },
          {
            id: 'ChIJ_PUBLIC_OPEN_002',
            displayName: { text: 'Gravure Express Oujda' },
            formattedAddress: 'Avenue Derfoufi, Oujda',
            location: { latitude: 34.685, longitude: -1.912 },
            rating: 4.2,
            userRatingCount: 15,
            currentOpeningHours: { openNow: true },
            internationalPhoneNumber: '+212 536 00 00 00',
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const app = express();
  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => partners,
    fetchFn: mockFetch,
    apiKeyOverride: 'test-places-key-only',
  });
  const { baseUrl, close } = await startServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as WorkshopSearchResponse;

    assert.equal(callCount, 1);
    assert.equal(capturedUrl, 'https://places.googleapis.com/v1/places:searchText');
    assert.equal(capturedMethod, 'POST');
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-places-key-only');
    assert.equal(capturedHeaders['x-goog-maps-solution-id'], undefined);
    assert.ok(capturedHeaders['x-goog-fieldmask'].length > 0);
    assert.equal(capturedHeaders['x-goog-fieldmask'].includes('*'), false);

    assert.equal(body.meta.mode, 'live');
    assert.equal(body.meta.googleConfigured, true);

    const publics = body.listings.filter((l) => l.kind === 'PUBLIC_LISTING');
    assert.equal(publics.length, 1);
    assert.equal(publics[0].placeId, 'ChIJ_PUBLIC_OPEN_002');
    assert.equal(publics[0].source, 'google_places');
    assert.equal(publics[0].rating, 4.2);
    assert.equal(publics[0].isOpenNow, true);
    assert.equal(
      /blakty\s*partner|partenaire\s*blakty|verified|v[eé]rifi[eé]|narsa[- ]?(certif|agr)/i.test(
        `${publics[0].name} ${publics[0].verificationNote}`
      ),
      false
    );

    // Claimed duplicate must NOT appear as a PUBLIC_LISTING
    assert.equal(publics.some((p) => p.placeId === 'ChIJ_CLAIMED_PLACE_001'), false);

    // Second identical call hits the 5-minute in-memory cache without re-fetching Google
    const resCached = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda`);
    assert.equal(resCached.status, 200);
    assert.equal(callCount, 1);
  } finally {
    await close();
  }
});

test('Discovery handles 429 RESOURCE_EXHAUSTED gracefully without retrying', async () => {
  let callCount = 0;
  const mockFetch: typeof fetch = async () => {
    callCount += 1;
    return new Response(
      JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const app = express();
  mountWorkshopDiscoveryRoutes({
    app,
    getPartners: () => makePartnerCopy(),
    fetchFn: mockFetch,
    apiKeyOverride: 'test-places-key-quota',
  });
  const { baseUrl, close } = await startServer(app);
  try {
    const res = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as WorkshopSearchResponse;

    assert.equal(callCount, 1);
    assert.equal(body.meta.mode, 'fallback');
    assert.equal(body.meta.quotaExceeded, true);
    assert.ok(body.meta.fallbackReason?.includes('Quota Google Places API'));
    assert.ok(body.listings.some((l) => l.kind === 'PUBLIC_LISTING' && l.source === 'SEED_PILOT_DATA'));

    // Negative cache stops subsequent burst retries
    const res2 = await fetch(`${baseUrl}/api/network/workshops/discover?city=Oujda`);
    assert.equal(res2.status, 200);
    assert.equal(callCount, 1);
  } finally {
    await close();
  }
});

test('Partner onboarding persists optional googlePlaceId for future claim deduplication', async () => {
  const { app, netStore } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'admin-claim-secret-2026',
    sessionSecret: 'claim-session-secret-0123456789',
  });
  const { baseUrl, close } = await startServer(app);
  try {
    const regRes = await fetch(`${baseUrl}/api/network/partners/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tradeName: 'Atelier Claimed Oriental',
        legalName: 'Atelier Claimed SARL',
        registrationRef: 'RC-OUJDA-9911',
        city: 'Oujda',
        address: 'Bd Zerktouni, Oujda',
        location: { lat: 34.682, lng: -1.911 },
        phone: '+212600112233',
        whatsapp: '+212600112233',
        email: 'karim.claim@example.test',
        password: 'SecurePassword123!',
        googlePlaceId: 'ChIJ_CLAIM_TEST_999',
        services: { pickup: true, delivery: false, installation: true },
        coverageRadiusKm: 15,
      }),
    });
    assert.equal(regRes.status, 201);
    const created = (await regRes.json()) as { partner: PartnerRecord };
    assert.equal(created.partner.status, 'REGISTERED');
    assert.equal(created.partner.googlePlaceId, 'ChIJ_CLAIM_TEST_999');

    const stored = netStore.partners.find((p) => p.id === created.partner.id);
    assert.equal(stored?.googlePlaceId, 'ChIJ_CLAIM_TEST_999');
  } finally {
    await close();
  }
});
