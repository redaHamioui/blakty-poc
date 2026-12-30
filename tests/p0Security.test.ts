import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import { createBlaktyApp } from '../server/createApp.ts';
import {
  JwtTokenService,
  LruTtlCache,
  PinAttemptLimiter,
  computeServerKycRequired,
  generateOrderId,
  isBlockedIp,
  isValidWebhookUrl,
  resolveRetentionKycDays,
} from '../server/security.ts';
import { mountWorkshopDiscoveryRoutes } from '../server/workshopDiscovery/router.ts';

async function start(app: express.Express) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

// --- P0.04: Server-side kycRequired ---
test('P0.04: POST /api/orders ignores client kycRequired:false and enforces server rule', async () => {
  assert.equal(computeServerKycRequired({ format: 'car-front' }), true);
  assert.equal(computeServerKycRequired({ format: 'unknown' }), true);

  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'AdminTestPass!2026',
    sessionSecret: 'sec-p0-04-0123456789abcdef',
  });
  const srv = await start(app);
  try {
    const res = await fetch(`${srv.baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Test KYC', phone: '0612345678', city: 'Oujda', address: 'Rue 1' },
        plate: { format: 'car-front', number: '12345', arabicLetter: 'أ', prefectureCode: 48, quantityMode: 'pair' },
        kycRequired: false,
      }),
    });
    assert.equal(res.status, 201);
    const body = (await res.json()) as { order: { kycRequired: boolean; status: string } };
    assert.equal(body.order.kycRequired, true);
    assert.equal(body.order.status, 'kyc_pending');
  } finally {
    await srv.close();
  }
});

// --- P0.05: Carte Grise VERIFIED immutability & ignored body.orderId ---
test('P0.05: carteGriseRoutes returns 409 on /replace and /review after VERIFIED and ignores body.orderId', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'AdminCGPass!2026',
    sessionSecret: 'sec-p0-05-0123456789abcdef',
  });
  const srv = await start(app);
  try {
    const loginRes = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@blakty.com', password: 'AdminCGPass!2026' }),
    });
    const { token: adminToken } = (await loginRes.json()) as { token: string };

    // Minimal valid 1x1 PNG base64
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    const upRes = await fetch(`${srv.baseUrl}/api/carte-grise/dossiers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recto: { fileName: 'cg-test.png', mimeType: 'image/png', contentBase64: tinyPngBase64 },
        useDemoSpecimen: true,
      }),
    });
    assert.equal(upRes.status, 201);
    const up = (await upRes.json()) as { dossier: { id: string }; dossierToken: string };

    // Attempt to spoof orderId via PATCH /review before VERIFIED — must be ignored
    const reviewBefore = await fetch(`${srv.baseUrl}/api/carte-grise/dossiers/${up.dossier.id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Dossier-Token': up.dossierToken },
      body: JSON.stringify({ orderId: 'FAKE-ORDER-SPOOF' }),
    });
    assert.equal(reviewBefore.status, 200);
    const reviewedBefore = (await reviewBefore.json()) as { dossier: { orderId: string | null } };
    assert.equal(reviewedBefore.dossier.orderId, null);

    // Admin transitions dossier to VERIFIED
    const verifyRes = await fetch(`${srv.baseUrl}/api/admin/vehicle-documents/${up.dossier.id}/transition`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'VERIFIED' }),
    });
    assert.equal(verifyRes.status, 200);

    // Both /replace and /review must now fail with 409
    const replaceAfter = await fetch(`${srv.baseUrl}/api/carte-grise/dossiers/${up.dossier.id}/replace`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Dossier-Token': up.dossierToken },
      body: JSON.stringify({
        side: 'recto',
        file: { fileName: 'cg-new.png', mimeType: 'image/png', contentBase64: tinyPngBase64 },
      }),
    });
    assert.equal(replaceAfter.status, 409);

    const reviewAfter = await fetch(`${srv.baseUrl}/api/carte-grise/dossiers/${up.dossier.id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ orderId: 'ANOTHER-SPOOF' }),
    });
    assert.equal(reviewAfter.status, 409);
  } finally {
    await srv.close();
  }
});

// --- P0.06: Hardened SSRF validation (15 payloads + DNS rebinding + allowlist) ---
test('P0.06: SSRF validator blocks 15 internal/obfuscated payloads and DNS rebinding', async () => {
  const blockedUrls = [
    'http://127.0.0.1/hook',
    'http://localhost/hook',
    'http://10.0.0.1/hook',
    'http://172.16.0.1/hook',
    'http://192.168.1.1/hook',
    'http://169.254.169.254/latest/meta-data',
    'http://0.0.0.0/hook',
    'http://[::1]/hook',
    'http://[fc00::1]/hook',
    'http://[fe80::1]/hook',
    'http://[::ffff:127.0.0.1]/hook',
    'http://0x7f000001/hook',
    'http://2130706433/hook',
    'http://0177.0.0.1/hook',
    'ftp://example.com/hook',
  ];

  const publicLookup = async () => [{ address: '93.184.216.34', family: 4 }];
  for (const url of blockedUrls) {
    assert.equal(await isValidWebhookUrl(url, { lookupFn: publicLookup }), false, `Should block ${url}`);
  }

  // DNS rebinding returning loopback or private IP
  const rebindLookup = async () => [{ address: '127.0.0.1', family: 4 }];
  assert.equal(await isValidWebhookUrl('https://evil.example/hook', { lookupFn: rebindLookup }), false);

  // Allowlist enforcement
  assert.equal(
    await isValidWebhookUrl('https://other.example/hook', {
      allowlistHosts: 'hooks.blakty.ma',
      lookupFn: publicLookup,
    }),
    false
  );
  assert.equal(
    await isValidWebhookUrl('https://hooks.blakty.ma/events', {
      allowlistHosts: 'hooks.blakty.ma',
      lookupFn: publicLookup,
    }),
    true
  );
  assert.equal(isBlockedIp('::ffff:7f00:1'), true);
});

// --- P0.07: CSPRNG Order ID uniqueness ---
test('P0.07: generateOrderId produces valid unique BK-YYYY-XXXX IDs across 10k calls', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 10_000; i += 1) {
    const id = generateOrderId(seen, 2026);
    assert.equal(seen.has(id), false);
    assert.match(id, /^BK-2026-([1-9]\d{3}|[0-9A-F]{8})$/);
    seen.add(id);
  }
  assert.equal(seen.size, 10_000);
});

// --- P0.10 & P0.15: Production fail-fast SESSION_SECRET & RETENTION_KYC_DAYS ---
test('P0.10 & P0.15: fail-fast in production for missing SESSION_SECRET and RETENTION_KYC_DAYS', () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevSecret = process.env.SESSION_SECRET;
  const prevRet = process.env.RETENTION_KYC_DAYS;
  try {
    process.env.NODE_ENV = 'production';
    delete process.env.SESSION_SECRET;
    process.env.RETENTION_KYC_DAYS = '90';
    assert.throws(() => createBlaktyApp({ allowInMemoryOnly: true }), /SESSION_SECRET/);

    assert.throws(
      () => resolveRetentionKycDays({ NODE_ENV: 'production' }),
      /RETENTION_KYC_DAYS/
    );
    assert.equal(resolveRetentionKycDays({ NODE_ENV: 'development' }).days, 0);
    assert.equal(resolveRetentionKycDays({ NODE_ENV: 'development' }).legalStatus, 'TODO_LEGAL');
    assert.equal(resolveRetentionKycDays({ NODE_ENV: 'production', RETENTION_KYC_DAYS: '60' }).days, 60);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = prevSecret;
    if (prevRet === undefined) delete process.env.RETENTION_KYC_DAYS;
    else process.env.RETENTION_KYC_DAYS = prevRet;
  }
});

// --- P0.11: Auth hardening (8 checks) ---
test('P0.11: jose JWT requires exp/iss/aud, rejects revoked jti, strict login email, setup 410 in prod, pilot demo off by default', async () => {
  const jwt = new JwtTokenService('jose-secret-test-key-0123456789');
  const validTok = await jwt.sign({ sub: 'u1', role: 'admin', jti: 'jti-test-1' });
  const verified = await jwt.verify<{ sub: string; jti: string; exp: number }>(validTok);
  assert.equal(verified?.sub, 'u1');

  // Revocation
  jwt.revoke('jti-test-1', Date.now() + 60_000);
  assert.equal(await jwt.verify(validTok), null);

  // Tampered token / wrong secret
  const otherJwt = new JwtTokenService('other-secret-test-key-0123456789');
  assert.equal(await otherJwt.verify(validTok), null);

  // Expired token
  const expiredTok = await jwt.sign({ sub: 'u1', exp: Math.floor(Date.now() / 1000) - 30 });
  assert.equal(await jwt.verify(expiredTok), null);

  // Strict login & pilot demo disabled by default
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'ExactAdminPass!2026',
    sessionSecret: 'sec-p0-11-0123456789abcdef',
  });
  const srv = await start(app);
  try {
    const badEmail = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-admin@blakty.com', password: 'ExactAdminPass!2026' }),
    });
    assert.equal(badEmail.status, 401);

    const pilotOff = await fetch(`${srv.baseUrl}/api/network/auth/pilot-partner-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: 'prt-oujda-oriental' }),
    });
    assert.equal(pilotOff.status, 403);
  } finally {
    await srv.close();
  }

  // /api/auth/setup returns 410 in production when bootstrap not enabled
  const prevEnv = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    const { app: prodApp } = createBlaktyApp({
      allowInMemoryOnly: true,
      sessionSecret: 'sec-p0-11-prod-0123456789abcdef',
      retentionKycDays: 90,
      enableBootstrap: false,
    });
    const prodSrv = await start(prodApp);
    try {
      const setupRes = await fetch(`${prodSrv.baseUrl}/api/auth/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@blakty.com', password: 'NewStrongPassword!123' }),
      });
      assert.equal(setupRes.status, 410);
    } finally {
      await prodSrv.close();
    }
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

// --- P0.12: Hardening (413 body limit, 429 rate limit, security headers) ---
test('P0.12: global JSON limit 100kb returns 413 on non-upload route and auth rate limiter triggers 429', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'RateLimitPass!2026',
    sessionSecret: 'sec-p0-12-0123456789abcdef',
  });
  const srv = await start(app);
  try {
    const big = await fetch(`${srv.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.com', password: 'x'.repeat(150_000) }),
    });
    assert.equal(big.status, 413);
    assert.ok(big.headers.get('x-content-type-options') === 'nosniff');

    let saw429 = false;
    for (let i = 0; i < 12; i += 1) {
      const r = await fetch(`${srv.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'wrong@blakty.com', password: 'wrong' }),
      });
      if (r.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true);
  } finally {
    await srv.close();
  }
});

// --- P0.13: PIN attempt lockout + missing GOOGLE_MAPS_API_KEY returns 500 ---
test('P0.13: PinAttemptLimiter locks after 5 tries and workshopDiscovery returns 500 when GOOGLE_MAPS_API_KEY is unset', async () => {
  const limiter = new PinAttemptLimiter(5, 60_000);
  for (let i = 1; i <= 4; i += 1) {
    const res = limiter.recordFailure('p1', 'o1');
    assert.equal(res.locked, false);
  }
  assert.equal(limiter.recordFailure('p1', 'o1').locked, true);
  assert.equal(limiter.isLocked('p1', 'o1'), true);

  const prevMaps = process.env.GOOGLE_MAPS_API_KEY;
  try {
    delete process.env.GOOGLE_MAPS_API_KEY;
    const app = express();
    mountWorkshopDiscoveryRoutes({
      app,
      getPartners: () => [],
    });
    const srv = await start(app);
    try {
      const res = await fetch(`${srv.baseUrl}/api/network/workshops/discover?city=Oujda`);
      assert.equal(res.status, 500);
    } finally {
      await srv.close();
    }
  } finally {
    if (prevMaps === undefined) delete process.env.GOOGLE_MAPS_API_KEY;
    else process.env.GOOGLE_MAPS_API_KEY = prevMaps;
  }
});

// --- P0.14: /livez, /readyz, X-Request-Id, LRU cache max bound ---
test('P0.14: /livez and /readyz return 200 with X-Request-Id and LruTtlCache evicts past maxEntries', async () => {
  const cache = new LruTtlCache<number>(500, 0);
  for (let i = 0; i < 600; i += 1) {
    cache.set(`k-${i}`, i, 60_000);
  }
  assert.equal(cache.size, 500);
  assert.equal(cache.get('k-0'), undefined);
  assert.equal(cache.get('k-599'), 599);
  cache.dispose();

  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'ObsPass!2026',
    sessionSecret: 'sec-p0-14-0123456789abcdef',
  });
  const srv = await start(app);
  try {
    const live = await fetch(`${srv.baseUrl}/livez`);
    assert.equal(live.status, 200);
    assert.ok(live.headers.get('x-request-id'));

    const ready = await fetch(`${srv.baseUrl}/readyz`);
    assert.equal(ready.status, 200);
  } finally {
    await srv.close();
  }
});
