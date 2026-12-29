import assert from 'node:assert/strict';
import test from 'node:test';
import { createBlaktyApp } from '../server/createApp.ts';

test('GET /health, /health/ready, and /health/metrics respond with expected payloads', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'HealthTestPass!2026',
    sessionSecret: 'sec-health-test-0123456789abcdef',
  });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = typeof addr === 'object' && addr ? `http://127.0.0.1:${addr.port}` : '';

  try {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { status: string; uptime: number; timestamp: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(typeof healthJson.uptime, 'number');
    assert.ok(healthJson.timestamp);

    const readyRes = await fetch(`${baseUrl}/health/ready`);
    assert.equal(readyRes.status, 200);
    const readyJson = (await readyRes.json()) as { status: string; repoReady: boolean };
    assert.equal(readyJson.status, 'ready');
    assert.equal(readyJson.repoReady, true);

    const metricsRes = await fetch(`${baseUrl}/health/metrics`);
    assert.equal(metricsRes.status, 200);
    const metricsText = await metricsRes.text();
    assert.match(metricsText, /blakty_http_requests_total/);
    assert.match(metricsText, /blakty_http_errors_total/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
