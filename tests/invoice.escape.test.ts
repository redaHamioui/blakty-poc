import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeHtml } from '../src/lib/escapeHtml.ts';
import { buildInvoiceHtml } from '../src/components/TrackingPortalSection.tsx';
import type { OrderRecord } from '../src/types/order.ts';

function makeOrder(overrides?: Partial<OrderRecord>): OrderRecord {
  return {
    id: 'BK-2026-1001',
    createdAt: '2026-12-29T10:00:00.000Z',
    plate: {
      format: 'car-front',
      number: '12345',
      arabicLetter: 'أ',
      prefectureCode: 48,
      quantityMode: 'pair',
      material: 'plexi',
    },
    customer: {
      fullName: 'Karim Benali',
      whatsapp: '0611223344',
      city: 'Oujda',
      address: '12 Boulevard Mohammed V',
    },
    kycStatus: 'validated',
    kycDocName: 'carte-grise.pdf',
    carrier: 'Amana Express',
    parcelNumber: 'AM-9988',
    totalDh: 240,
    status: 'shipped',
    ...overrides,
  } as OrderRecord;
}

test('escapeHtml escapes all five HTML special characters', () => {
  assert.equal(
    escapeHtml(`<script>alert("1") & '2'</script>`),
    '&lt;script&gt;alert(&quot;1&quot;) &amp; &#39;2&#39;&lt;/script&gt;'
  );
});

test('buildInvoiceHtml neutralizes XSS payloads across every interpolated field', () => {
  const payloads = [
    '<script>alert(1)</script>',
    '"><svg/onload=alert(1)>',
    '<img src=x onerror=alert(1)>',
  ];

  for (const payload of payloads) {
    const html = buildInvoiceHtml(
      makeOrder({
        id: payload,
        createdAt: payload,
        customer: {
          fullName: payload,
          whatsapp: payload,
          city: payload,
          address: payload,
        },
        kycDocName: payload,
        carrier: payload as OrderRecord['carrier'],
        parcelNumber: payload,
      })
    );
    assert.equal(html.includes(payload), false, `Raw payload leaked: ${payload}`);
    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('<svg/onload='), false);
    assert.equal(html.includes('<img src=x'), false);
    assert.ok(html.includes(escapeHtml(payload)));
  }
});

test('buildInvoiceHtml keeps benign invoice output readable and intact', () => {
  const html = buildInvoiceHtml(makeOrder());
  assert.ok(html.includes('BLAKTY · Bon de Commande & Facture'));
  assert.ok(html.includes('BK-2026-1001'));
  assert.ok(html.includes('Karim Benali'));
  assert.ok(html.includes('12 Boulevard Mohammed V, Oujda'));
  assert.ok(html.includes('12345 | أ | 48'));
  assert.ok(html.includes('Total TTC : 240 DH'));
});
