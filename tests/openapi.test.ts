import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import express from 'express';
import { createBlaktyApp } from '../server/createApp.ts';
import { mountOpenApiDocs } from '../server/routes/openapiDocs.ts';

async function start(app: express.Express) {
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test('Swagger UI and OpenAPI JSON are served only when local docs are enabled', async () => {
  const localApp = express();
  mountOpenApiDocs(localApp, true);
  const localServer = await start(localApp);
  try {
    const ui = await fetch(`${localServer.baseUrl}/api-docs`);
    assert.equal(ui.status, 200);
    assert.match(ui.headers.get('content-security-policy') ?? '', /cdn\.jsdelivr\.net/);
    assert.match(await ui.text(), /SwaggerUIBundle/);

    const document = await fetch(`${localServer.baseUrl}/api-docs/openapi.json`);
    assert.equal(document.status, 200);
    assert.equal(document.headers.get('cache-control'), 'no-store');
    const spec = (await document.json()) as { openapi: string; paths: Record<string, unknown> };
    assert.equal(spec.openapi, '3.1.0');
    assert.ok(spec.paths['/api/orders']);
  } finally {
    await localServer.close();
  }

  const productionApp = express();
  mountOpenApiDocs(productionApp, false);
  const productionServer = await start(productionApp);
  try {
    assert.equal((await fetch(`${productionServer.baseUrl}/api-docs`)).status, 404);
    assert.equal((await fetch(`${productionServer.baseUrl}/api-docs/openapi.json`)).status, 404);
  } finally {
    await productionServer.close();
  }
});

test('implemented API success and error responses follow the documented JSON envelope', async () => {
  const { app } = createBlaktyApp({
    allowInMemoryOnly: true,
    sessionSecret: 'openapi-contract-test-secret-0123456789',
  });
  const server = await start(app);
  try {
    const health = await fetch(`${server.baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(typeof (await health.json()).ok, 'boolean');

    const invalidOrder = await fetch(`${server.baseUrl}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(invalidOrder.status, 400);
    const invalidOrderBody = (await invalidOrder.json()) as { error?: unknown };
    assert.equal(typeof invalidOrderBody.error, 'string');

    const unauthorized = await fetch(`${server.baseUrl}/api/admin/pricing`);
    assert.equal(unauthorized.status, 401);
    const unauthorizedBody = (await unauthorized.json()) as { error?: unknown };
    assert.equal(typeof unauthorizedBody.error, 'string');
  } finally {
    await server.close();
  }
});
