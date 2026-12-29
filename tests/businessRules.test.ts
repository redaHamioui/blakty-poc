import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PRICING_CONFIG,
  computeOrderPricingSnapshot,
  getDeliveryFeeForCity,
  getInstallationAvailability,
  getManagedPrice,
  getPlatePrice,
} from '../src/data/pricingConfig.ts';
import {
  PLATE_GEOMETRY_SPECS,
  getPlateColorSpec,
  isValidStatusTransition,
  validateKycUploadFile,
  validatePlateConfig,
} from '../src/data/plateValidation.ts';
import { ARABIC_SERIES_LETTERS, MOROCCO_PREFECTURES } from '../src/data/moroccoData.ts';
import { MOROCCO_REGIONS_12 } from '../src/data/regulatoryData.ts';

test('PricingConfig resolves live plate prices for front, rear, pair, and moto', () => {
  assert.equal(getManagedPrice(DEFAULT_PRICING_CONFIG, 'plate-car-front'), 99);
  assert.equal(getManagedPrice(DEFAULT_PRICING_CONFIG, 'plate-car-rear'), 99);
  assert.equal(getManagedPrice(DEFAULT_PRICING_CONFIG, 'plate-car-pair'), 189);
  assert.equal(getManagedPrice(DEFAULT_PRICING_CONFIG, 'plate-moto'), 89);

  assert.equal(
    getPlatePrice(DEFAULT_PRICING_CONFIG, {
      format: 'car-front',
      quantityMode: 'unit',
      specialKind: 'remorque',
      extraPairs: 0,
    }),
    99
  );
  assert.equal(
    getPlatePrice(DEFAULT_PRICING_CONFIG, {
      format: 'car-front',
      quantityMode: 'pair',
      specialKind: 'remorque',
      extraPairs: 1,
    }),
    378
  );
});

test('Delivery fees match Oriental, major cities, and Southern provinces', () => {
  assert.equal(getDeliveryFeeForCity(DEFAULT_PRICING_CONFIG, 'Oujda').feeDh, 20);
  assert.equal(getDeliveryFeeForCity(DEFAULT_PRICING_CONFIG, 'Casablanca').feeDh, 30);
  assert.equal(getDeliveryFeeForCity(DEFAULT_PRICING_CONFIG, 'Dakhla').feeDh, 40);
});

test('Installation availability is strictly enabled for Oujda and blocked outside Oujda', () => {
  const oujda = getInstallationAvailability(DEFAULT_PRICING_CONFIG, 'Oujda');
  const rabat = getInstallationAvailability(DEFAULT_PRICING_CONFIG, 'Rabat');

  assert.equal(oujda.available, true);
  assert.equal(oujda.feeDh, 40);
  assert.equal(rabat.available, false);
  assert.equal(rabat.feeDh, 0);
});

test('computeOrderPricingSnapshot applies volume discount, ignores installation outside Oujda, and locks snapshot', () => {
  const snapshotOujda = computeOrderPricingSnapshot({
    pricing: DEFAULT_PRICING_CONFIG,
    plate: { format: 'car-front', quantityMode: 'pair', specialKind: 'remorque', extraPairs: 4 },
    rivetsTotalDh: 25,
    antiVibrationTotalDh: 0,
    extraAccessoriesTotalDh: 0,
    cartItems: [{ priceDh: 79, quantity: 1 }],
    city: 'Oujda',
    installationRequested: true,
    lockedAt: '2026-12-28T10:00:00.000Z',
  });

  assert.equal(snapshotOujda.plateSubtotalDh, 945);
  assert.equal(snapshotOujda.volumeDiscountPct, 8);
  assert.equal(snapshotOujda.discountDh, 76);
  assert.equal(snapshotOujda.installationRequested, true);
  assert.equal(snapshotOujda.installationFeeDh, 40);
  assert.equal(snapshotOujda.totalDh, 945 + 25 + 79 - 76 + 20 + 40);

  const snapshotCasa = computeOrderPricingSnapshot({
    pricing: DEFAULT_PRICING_CONFIG,
    plate: { format: 'car-front', quantityMode: 'pair', specialKind: 'remorque', extraPairs: 0 },
    rivetsTotalDh: 0,
    antiVibrationTotalDh: 0,
    extraAccessoriesTotalDh: 0,
    cartItems: [],
    city: 'Casablanca',
    installationRequested: true,
    lockedAt: '2026-12-28T10:00:00.000Z',
  });
  assert.equal(snapshotCasa.installationRequested, false);
  assert.equal(snapshotCasa.installationFeeDh, 0);
  assert.equal(snapshotCasa.totalDh, 219);

  const updatedPricing = {
    ...DEFAULT_PRICING_CONFIG,
    items: DEFAULT_PRICING_CONFIG.items.map((item) =>
      item.id === 'plate-car-pair' ? { ...item, basePriceDh: 250 } : item
    ),
  };
  assert.equal(snapshotCasa.totalDh, 219);
  assert.equal(getManagedPrice(updatedPricing, 'plate-car-pair'), 250);
});

test('Regulatory dataset contains 12 regions and removes fabricated codes 88 and 89', () => {
  assert.equal(MOROCCO_REGIONS_12.length, 12);
  const codes = MOROCCO_PREFECTURES.map((p) => p.code);
  assert.equal(codes.includes(88), false);
  assert.equal(codes.includes(89), false);
  assert.equal(codes.includes(48), true);
  assert.equal(codes.includes(1), true);
});

test('Plate geometry specs match exact official millimeter dimensions', () => {
  assert.equal(PLATE_GEOMETRY_SPECS['car-front'].widthMm, 520);
  assert.equal(PLATE_GEOMETRY_SPECS['car-front'].heightMm, 110);
  assert.equal(PLATE_GEOMETRY_SPECS['car-rear'].widthMm, 300);
  assert.equal(PLATE_GEOMETRY_SPECS['car-rear'].heightMm, 210);
  assert.equal(PLATE_GEOMETRY_SPECS.moto.widthMm, 180);
  assert.equal(PLATE_GEOMETRY_SPECS.moto.heightMm, 200);
});

test('Plate color specs enforce red/white remorque and flag W18/collection as unverified', () => {
  const normal = getPlateColorSpec('car-front', 'remorque');
  assert.equal(normal.bgStart, '#FFFFFF');
  assert.equal(normal.verificationStatus, 'verified');

  const remorque = getPlateColorSpec('special', 'remorque');
  assert.equal(remorque.ink, '#FFFFFF');
  assert.equal(remorque.bgStart, '#A61E24');
  assert.equal(remorque.verificationStatus, 'verified');

  const w18 = getPlateColorSpec('special', 'w18');
  assert.equal(w18.verificationStatus, 'unverified');
  assert.ok(w18.warningNote);

  const collection = getPlateColorSpec('special', 'collection');
  assert.equal(collection.verificationStatus, 'unverified');
  assert.ok(collection.warningNote);
});

test('Arabic to Latin series letter mapping matches verified core 7 letters and excludes uncorroborated letters', () => {
  const map = Object.fromEntries(ARABIC_SERIES_LETTERS.map((l) => [l.arabic, l]));
  assert.equal(map['أ']?.latin, 'A');
  assert.equal(map['ب']?.latin, 'B');
  assert.equal(map['د']?.latin, 'D');
  assert.equal(map['هـ']?.latin, 'H');
  assert.equal(map['و']?.latin, 'E');
  assert.equal(map['ط']?.latin, 'T');
  assert.equal(map['ي']?.latin, 'Y');
  assert.equal(map['أ']?.verificationStatus, 'verified');
  assert.equal(map['و']?.verificationStatus, 'verified');
  // Secondary letters present with unverified status
  assert.equal(map['ل']?.latin, 'L');
  assert.equal(map['ف']?.latin, 'F');
  assert.equal(map['ل']?.verificationStatus, 'unverified');
  // Uncorroborated letters removed
  assert.equal(map['ح'], undefined);
  assert.equal(map['ج'], undefined);
  assert.equal(map['ق'], undefined);
});

test('validatePlateConfig enforces number range, category restrictions, and emits warnings for unverified entries', () => {
  const validCore = validatePlateConfig({
    format: 'car-front',
    specialKind: 'remorque',
    number: '48120',
    arabicLetter: 'أ',
    prefectureCode: 48,
    internationalBand: true,
    showRivets: true,
    quantityMode: 'pair',
    extraPairs: 0,
  });
  assert.equal(validCore.valid, true);
  assert.equal(validCore.errors.length, 0);
  assert.equal(validCore.warnings.length, 0);

  const badMotoPair = validatePlateConfig({
    format: 'moto',
    specialKind: 'remorque',
    number: '1234',
    arabicLetter: 'أ',
    prefectureCode: 1,
    internationalBand: true,
    showRivets: false,
    quantityMode: 'pair',
    extraPairs: 0,
  });
  assert.equal(badMotoPair.valid, false);

  const badCode = validatePlateConfig({
    format: 'car-front',
    specialKind: 'remorque',
    number: '0',
    arabicLetter: 'أ',
    prefectureCode: 89,
    internationalBand: true,
    showRivets: false,
    quantityMode: 'unit',
    extraPairs: 0,
  });
  assert.equal(badCode.valid, false);
  assert.ok(badCode.errors.length >= 2);

  const unverifiedWarn = validatePlateConfig({
    format: 'special',
    specialKind: 'collection',
    number: '500',
    arabicLetter: 'ل',
    prefectureCode: 83,
    internationalBand: true,
    showRivets: false,
    quantityMode: 'unit',
    extraPairs: 0,
  });
  assert.equal(unverifiedWarn.valid, true);
  assert.equal(unverifiedWarn.warnings.length, 3);
});

test('validateKycUploadFile blocks empty, oversized, executable, and mismatched MIME files while accepting valid JPG/PNG/PDF', () => {
  assert.equal(validateKycUploadFile({ name: 'cg.jpg', type: 'image/jpeg', size: 250000 }).valid, true);
  assert.equal(validateKycUploadFile({ name: 'cg.png', type: 'image/png', size: 500000 }).valid, true);
  assert.equal(validateKycUploadFile({ name: 'cg.pdf', type: '', size: 400000 }).kind, 'pdf');
  assert.equal(validateKycUploadFile({ name: 'empty.pdf', type: 'application/pdf', size: 0 }).valid, false);
  assert.equal(validateKycUploadFile({ name: 'huge.jpg', type: 'image/jpeg', size: 12 * 1024 * 1024 }).valid, false);
  assert.equal(validateKycUploadFile({ name: 'malware.exe', type: 'application/octet-stream', size: 1024 }).valid, false);
  assert.equal(validateKycUploadFile({ name: 'fake.jpg', type: 'text/html', size: 1024 }).valid, false);
});

test('isValidStatusTransition enforces order lifecycle integrity', () => {
  assert.equal(isValidStatusTransition('received', 'kyc_validated'), true);
  assert.equal(isValidStatusTransition('kyc_validated', 'production'), true);
  assert.equal(isValidStatusTransition('production', 'installation_scheduled'), true);
  assert.equal(isValidStatusTransition('installation_scheduled', 'delivered'), true);
  assert.equal(isValidStatusTransition('delivered', 'production'), false);
  assert.equal(isValidStatusTransition('cancelled', 'kyc_validated'), false);
  assert.equal(isValidStatusTransition('received', 'delivered'), false);
});

test('MOROCCO_REGIONS_HIERARCHY contains 12 real geoBoundaries ADM1 regions with ISO codes and SVG paths', async () => {
  const { MOROCCO_REGIONS_HIERARCHY } = await import('../src/data/moroccoRegionsHierarchy.ts');
  assert.equal(MOROCCO_REGIONS_HIERARCHY.length, 12);
  const isoSet = new Set(MOROCCO_REGIONS_HIERARCHY.map((r) => r.iso));
  assert.equal(isoSet.size, 12);
  for (let i = 1; i <= 12; i++) {
    const iso = `MA-${String(i).padStart(2, '0')}`;
    assert.equal(isoSet.has(iso), true, `Missing ISO region ${iso}`);
  }
  for (const region of MOROCCO_REGIONS_HIERARCHY) {
    assert.ok(region.svgPath.startsWith('M'), `Invalid SVG path for ${region.id}`);
    assert.ok(region.svgPath.length > 80, `SVG path unexpectedly short for ${region.id}`);
    assert.ok(region.nameAr.length > 0, `Missing Arabic name for ${region.id}`);
    assert.ok(region.sourceUrl.includes('geoBoundaries'), `Missing geoBoundaries source for ${region.id}`);
  }
});

test('Region -> Prefecture -> Code hierarchy resolves cleanly and flags stale cross-region codes', async () => {
  const {
    MOROCCO_REGIONS_HIERARCHY,
    MOROCCO_PREFECTURES_HIERARCHY,
    getPrefecturesForRegion,
    findRegionForPrefectureCode,
  } = await import('../src/data/moroccoRegionsHierarchy.ts');

  const regionIds = new Set(MOROCCO_REGIONS_HIERARCHY.map((r) => r.id));
  assert.ok(MOROCCO_PREFECTURES_HIERARCHY.length >= 75);

  for (const pref of MOROCCO_PREFECTURES_HIERARCHY) {
    assert.equal(regionIds.has(pref.regionId), true, `Unknown regionId ${pref.regionId} on code ${pref.code}`);
  }

  // Multiple codes exist per region (12 regions != 12 codes)
  const orientalPrefs = getPrefecturesForRegion('oriental');
  assert.ok(orientalPrefs.length >= 6);
  assert.equal(orientalPrefs.some((p) => p.code === 48), true);
  assert.equal(orientalPrefs.some((p) => p.code === 50), true);

  const casaPrefs = getPrefecturesForRegion('casablanca-settat');
  assert.ok(casaPrefs.length >= 10);
  assert.equal(findRegionForPrefectureCode(48)?.id, 'oriental');
  assert.equal(findRegionForPrefectureCode(6)?.id, 'casablanca-settat');
  assert.equal(findRegionForPrefectureCode(89), undefined);

  // Ambiguous code 57 stays explicitly unverified
  const pref57 = MOROCCO_PREFECTURES_HIERARCHY.find((p) => p.code === 57);
  assert.equal(pref57?.verificationStatus, 'unverified');
});

test('Accessory catalogue spans 6 categories, has zero fake reviews, marks planned items, and carries Loi 52-05 legal note', async () => {
  const { DROPSHIPPING_PRODUCTS, ESHOP_CATEGORIES } = await import('../src/data/eshopData.ts');
  const { isCatalogProductPublishable } = await import('../src/lib/catalogueRules.ts');
  const expectedCategories = [
    'Plaques & Fixations',
    'Porte-vélos & Transport',
    'Extérieur & Protection',
    'Films solaires & Vitres',
    'Intérieur & Confort',
    'Sécurité & Urgence',
  ];

  assert.equal(ESHOP_CATEGORIES.length, 7); // 'Tous' + 6 categories
  for (const cat of expectedCategories) {
    assert.equal(ESHOP_CATEGORIES.includes(cat as never), true, `Missing category ${cat}`);
    assert.equal(
      DROPSHIPPING_PRODUCTS.some((p) => p.category === cat),
      true,
      `No product in category ${cat}`
    );
  }

  for (const product of DROPSHIPPING_PRODUCTS) {
    assert.equal(product.reviews.length, 0, `Unexpected fabricated review on ${product.id}`);
    assert.equal(product.supplier.confirmedContract, false, `Supplier should not be marked confirmed on ${product.id}`);
    assert.ok(getManagedPrice(DEFAULT_PRICING_CONFIG, product.id) > 0, `Missing pricing entry for ${product.id}`);
    assert.equal(isCatalogProductPublishable(product), true);
  }

  assert.equal(isCatalogProductPublishable({ publicationStatus: 'draft', regulatoryCompliant: true }), false);
  assert.equal(isCatalogProductPublishable({ regulatoryCompliant: true }), false);
  assert.equal(isCatalogProductPublishable({ publicationStatus: 'published', regulatoryCompliant: false }), false);

  const film = DROPSHIPPING_PRODUCTS.find((p) => p.id === 'film-uv-transparent-290');
  assert.ok(film);
  assert.equal(film.availability, 'planned');
  assert.ok(film.legalNote?.includes('52-05'));
  assert.ok(film.legalNote?.includes('70 %'));
});

