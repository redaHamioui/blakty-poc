import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { filterOrdersByContact } from '../src/components/TrackingPortalSection.tsx';
import type { OrderRecord } from '../src/types/order.ts';

const sampleOrders = [
  {
    id: 'BK-2026-1111',
    customer: { fullName: 'Client A', whatsapp: '0611111111', city: 'Oujda', address: 'Rue 1' },
  },
  {
    id: 'BK-2026-2222',
    customer: { fullName: 'Client B', whatsapp: '0622222222', city: 'Rabat', address: 'Rue 2' },
  },
] as OrderRecord[];

test('filterOrdersByContact returns empty array for unknown or empty contact (no fallback leak)', () => {
  assert.deepEqual(filterOrdersByContact(sampleOrders, ''), []);
  assert.deepEqual(filterOrdersByContact(sampleOrders, '   '), []);
  assert.deepEqual(filterOrdersByContact(sampleOrders, '0699999999'), []);
  const hit = filterOrdersByContact(sampleOrders, '06 22 22 22 22');
  assert.equal(hit.length, 1);
  assert.equal(hit[0].id, 'BK-2026-2222');
});

test('TrackingPortalSection source contains no hardcoded OTP 6402, no orders fallback, and uses read-only GET', () => {
  const srcPath = path.resolve(process.cwd(), 'src/components/TrackingPortalSection.tsx');
  const content = fs.readFileSync(srcPath, 'utf8');
  assert.equal(content.includes('6402'), false);
  assert.equal(content.includes('matches.length > 0 ? matches : orders'), false);
  assert.equal(content.includes('partnerApi.advanceCascade('), false);
  assert.ok(content.includes('partnerApi.getOrderStatus('));
  assert.ok(content.includes("import.meta.env?.VITE_DEMO_OTP === 'true'"));
});
