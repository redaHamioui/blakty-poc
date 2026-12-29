import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiClientError, apiRequest } from '../src/lib/api/client.ts';
import {
  createOrder,
  getOrderById,
  getOrders,
  mapOrderRecordToCreatePayload,
} from '../src/lib/api/orders.ts';
import type { OrderRecord } from '../packages/contracts/types/order.ts';

test('apiClient: normalizes JSON errors and handles successful typed responses', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ orders: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const listRes = await getOrders({ baseUrl: 'http://localhost:3000' });
    assert.deepEqual(listRes.orders, []);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Commande introuvable.', requestId: 'req-123' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => getOrderById('BK-2026-0000', { baseUrl: 'http://localhost:3000' }),
      (err: unknown) =>
        err instanceof ApiClientError &&
        err.status === 404 &&
        err.requestId === 'req-123' &&
        err.message === 'Commande introuvable.'
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ order: { id: 'BK-2026-1111' } }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const sampleOrder: OrderRecord = {
      id: 'BK-2026-1111',
      createdAt: '2026-12-29T12:00:00.000Z',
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
      options: { rivetsKit: false, rivetColor: 'black', antiVibration: false, extraAccessoryIds: [] },
      paymentMethod: 'cod',
      totalDh: 209,
      kycDocName: 'specimen.png',
      kycStatus: 'en cours de contrôle',
      customer: { fullName: 'Client Démo', whatsapp: '0600000001', city: 'Oujda', address: 'Centre' },
    };
    const created = await createOrder(mapOrderRecordToCreatePayload(sampleOrder), {
      baseUrl: 'http://localhost:3000',
    });
    assert.equal(created.order.id, 'BK-2026-1111');

    // Timeout normalization check
    globalThis.fetch = ((_url: unknown, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      })) as typeof fetch;

    await assert.rejects(
      () => apiRequest('/api/health', { timeoutMs: 10, baseUrl: 'http://localhost:3000' }),
      (err: unknown) => err instanceof ApiClientError && err.status === 408
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
