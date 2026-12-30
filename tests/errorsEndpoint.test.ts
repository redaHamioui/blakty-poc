import assert from 'node:assert/strict';
import test from 'node:test';
import { createBlaktyApp } from '../server/createApp.ts';
import { sanitizeClientErrorPayload } from '../server/routes/errors.ts';

test('sanitizeClientErrorPayload drops cookies/headers and bounds lengths', () => {
  const sanitized = sanitizeClientErrorPayload({
    message: 'x'.repeat(800),
    stack: 'stack-trace',
    route: '/admin/settings',
    headers: { authorization: 'Bearer secret' },
    cookies: 'session=abc',
  });
  assert.equal(sanitized.message.length, 500);
  assert.equal(sanitized.route, '/admin/settings');
  assert.equal('headers' in sanitized, false);
  assert.equal('cookies' in sanitized, false);
});

test('POST /api/errors accepts client error telemetry and returns 204', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    adminPasscode: 'ErrTestPass!2026',
    sessionSecret: 'sec-err-test-0123456789abcdef',
  });
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address();
  const baseUrl = typeof addr === 'object' && addr ? `http://127.0.0.1:${addr.port}` : '';

  try {
    const res = await fetch(`${baseUrl}/api/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Test client exception',
        stack: 'Error: Test\n  at App.tsx:1',
        route: '/',
      }),
    });
    assert.equal(res.status, 204);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
