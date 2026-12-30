import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createPersistenceAdapter } from '../server/persistence/index.ts';
import { createInitialNetworkStore } from '../server/partnerNetwork/repository.ts';
import { buildSeedDossiers } from '../server/carteGrise/service.ts';
import { defaultPlatformSettings, type ServerStore } from '../server/services/storeService.ts';
import { DEFAULT_EXTENDED_PRICING } from '../packages/contracts/pricingEngine.ts';

function makeMinimalAdminStore(): ServerStore {
  return {
    initialized: true,
    pricing: structuredClone(DEFAULT_EXTENDED_PRICING),
    settings: defaultPlatformSettings(),
    accounts: [],
    credentials: [],
    orders: [],
    auditLogs: [],
  };
}

test('persistenceRoundtrip: admin, orders, partners, carteGrise, and vault repositories roundtrip cleanly', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blakty-persist-'));
  const vaultDir = path.join(tmpDir, 'kyc-vault');
  try {
    const repos = createPersistenceAdapter({
      dataDir: tmpDir,
      vaultDir,
      allowDisk: true,
      initialNetworkStoreFactory: createInitialNetworkStore,
    });
    repos.vault.ensureDir();

    // Admin + Order roundtrip
    const initialAdmin = makeMinimalAdminStore();
    const loadedAdmin = repos.admin.load(() => initialAdmin);
    assert.equal(loadedAdmin.orders.length, 0);

    const sampleOrder = {
      id: 'BK-2026-9901',
      createdAt: '2026-12-29T12:00:00.000Z',
      updatedAt: '2026-12-29T12:00:00.000Z',
      status: 'submitted' as const,
      statusHistory: [],
      isB2b: false,
      customer: { fullName: 'Client Démo', phone: '+212600000001', city: 'Oujda', address: 'Centre' },
      plate: {
        format: 'car-front' as const,
        specialKind: 'remorque' as const,
        number: '12345',
        arabicLetter: 'أ',
        prefectureCode: 48,
        quantityMode: 'pair' as const,
        extraPairs: 0,
        internationalBand: true,
      },
      accessoryIds: [],
      paymentMethod: 'cod' as const,
      carrier: 'AMANA' as const,
      parcelNumber: 'EN-ATTENTE',
      kycRequired: true,
      kycDocument: null,
      priceSnapshot: {
        version: 1,
        currency: 'MAD' as const,
        effectiveFrom: '2026-01-01',
        effectiveTo: null,
        plateUnitPriceDh: 189,
        plateQuantity: 2,
        plateSubtotalDh: 189,
        finishSurchargeDh: 0,
        accessoriesSubtotalDh: 0,
        subtotalBeforeDiscountDh: 189,
        b2bDiscountPct: 0,
        promoCodeApplied: null,
        promoDiscountPct: 0,
        discountTotalDh: 0,
        deliveryZoneId: 'oriental',
        deliveryZoneLabel: 'Oriental',
        deliveryDelay: '24h',
        deliveryFeeDh: 20,
        installationApplied: false,
        installationFeeDh: 0,
        vatRatePct: 20,
        vatIncludedDh: 34.83,
        totalDh: 209,
        lockedAt: '2026-12-29T12:00:00.000Z',
        pricingSnapshotHash: 'hash-1',
      },
    };
    repos.orders.prepend(sampleOrder);
    repos.admin.persist(loadedAdmin);

    const reloadedAdmin = repos.admin.load(() => makeMinimalAdminStore());
    assert.equal(reloadedAdmin.orders.length, 1);
    assert.equal(repos.orders.findById('BK-2026-9901')?.priceSnapshot.totalDh, 209);

    // Partner store roundtrip
    const netStore = repos.partners.load();
    const initialCount = netStore.partners.length;
    netStore.config.defaultOfferTtlSeconds = 420;
    repos.partners.persist(netStore);
    const reloadedNet = repos.partners.load();
    assert.equal(reloadedNet.partners.length, initialCount);
    assert.equal(reloadedNet.config.defaultOfferTtlSeconds, 420);

    // CarteGrise repository roundtrip
    const seedDossier = buildSeedDossiers(30)[0];
    repos.carteGrise.prepend(seedDossier);
    assert.equal(repos.carteGrise.list().length, 1);
    assert.equal(repos.carteGrise.findById(seedDossier.id)?.id, seedDossier.id);

    // Vault async roundtrip
    const filePath = path.join(vaultDir, 'specimen.bin');
    await repos.vault.writeFile(filePath, Buffer.from('hello-vault'));
    assert.equal(await repos.vault.exists(filePath), true);
    await repos.vault.deleteFile(filePath);
    assert.equal(await repos.vault.exists(filePath), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
