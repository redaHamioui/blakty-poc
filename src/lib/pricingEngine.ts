import type {
  ExtendedPricingConfig,
  ImmutableOrderPriceSnapshot,
  PromoCodeRule,
} from '../types/adminPlatform.ts';

export const DEFAULT_EXTENDED_PRICING: ExtendedPricingConfig = {
  version: 1,
  currency: 'MAD',
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  installationOujdaFeeDh: 40,
  installationOujdaActive: true,
  plates: [
    {
      id: 'plate-car-front',
      vehicleKind: 'car',
      label: 'Voiture Avant (520 × 110 mm)',
      sublabel: 'Format unifié 1 ligne aluminium embouti',
      basePriceDh: 99,
      finishSurchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-car-rear',
      vehicleKind: 'car',
      label: 'Voiture Arrière (300 × 210 mm)',
      sublabel: 'Format unifié 2 lignes aluminium embouti',
      basePriceDh: 99,
      finishSurchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-car-pair',
      vehicleKind: 'car',
      label: 'Paire Voiture (Avant + Arrière)',
      sublabel: 'Pack duo standard',
      basePriceDh: 189,
      finishSurchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-moto',
      vehicleKind: 'moto',
      label: 'Moto / Cyclomoteur (180 × 200 mm)',
      sublabel: 'Format 2 lignes compatible',
      basePriceDh: 89,
      finishSurchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-moto-option-rivets',
      vehicleKind: 'moto',
      label: 'Option Moto — Kit fixation inox',
      sublabel: 'Visserie & cabochons compatibles 2 roues',
      basePriceDh: 25,
      finishSurchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-special-remorque',
      vehicleKind: 'special',
      label: 'Spéciale — Remorque',
      sublabel: 'Attelage / utilitaire léger (à valider selon annexe)',
      basePriceDh: 99,
      finishSurchargeDh: 15,
      active: true,
    },
    {
      id: 'plate-special-w18',
      vehicleKind: 'special',
      label: 'Spéciale — Série W18 Garage',
      sublabel: 'Circulation provisoire pro (vérification requise)',
      basePriceDh: 119,
      finishSurchargeDh: 20,
      active: true,
    },
    {
      id: 'plate-special-collection',
      vehicleKind: 'special',
      label: 'Spéciale — Collection',
      sublabel: 'Série historique (validation manuelle requise)',
      basePriceDh: 129,
      finishSurchargeDh: 25,
      active: true,
    },
  ],
  accessories: [
    {
      id: 'support-carbone-79',
      sku: 'CA-SUP-CARB-520',
      label: 'Support anti-vibration finition carbone',
      costRefDh: 34,
      salePriceDh: 79,
      active: true,
    },
    {
      id: 'kit-rivets-29',
      sku: 'OF-RIV-UNI-04',
      label: 'Kit 4 rivets + caches noirs/blancs',
      costRefDh: 9,
      salePriceDh: 29,
      active: true,
    },
    {
      id: 'cadre-inox-119',
      sku: 'TM-INOX-304-S',
      label: 'Cadre acier inoxydable brossé',
      costRefDh: 58,
      salePriceDh: 119,
      active: true,
    },
    {
      id: 'etui-cuir-cg-59',
      sku: 'AMF-CG-EMR-59',
      label: 'Étui cuir pour Carte Grise & Assurance',
      costRefDh: 22,
      salePriceDh: 59,
      active: true,
    },
    {
      id: 'bundle-duo-pose',
      sku: 'BK-BUNDLE-POSE',
      label: 'Bundle Pose Complète (Support + Rivets)',
      costRefDh: 40,
      salePriceDh: 95,
      active: true,
      isBundle: true,
      bundleItems: ['support-carbone-79', 'kit-rivets-29'],
    },
  ],
  deliveryZones: [
    {
      id: 'zone-oujda',
      label: 'Oujda (locale)',
      citiesHint: 'Oujda-Angad',
      keywords: ['oujda'],
      feeDh: 15,
      estimatedDelay: '24h ouvrées',
      active: true,
    },
    {
      id: 'zone-oriental',
      label: 'Région Oriental',
      citiesHint: 'Berkane, Nador, Taourirt, Guercif, Jerada, Figuig',
      keywords: ['berkane', 'nador', 'taourirt', 'guercif', 'jerada', 'figuig'],
      feeDh: 20,
      estimatedDelay: '24h ouvrées',
      active: true,
    },
    {
      id: 'zone-national',
      label: 'Villes nationales',
      citiesHint: 'Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir...',
      keywords: [],
      feeDh: 30,
      estimatedDelay: '24–48h ouvrées',
      active: true,
    },
    {
      id: 'zone-sud',
      label: 'Provinces du Sud',
      citiesHint: 'Guelmim, Laâyoune, Dakhla, Smara, Boujdour',
      keywords: ['laâyoune', 'laayoune', 'dakhla', 'guelmim', 'tan-tan', 'smara', 'boujdour'],
      feeDh: 40,
      estimatedDelay: '48–72h ouvrées',
      active: true,
    },
  ],
  b2bTiers: [
    { id: 'tier-10', minUnits: 10, discountPct: 8, label: 'Pack Atelier (10+ plaques)' },
    { id: 'tier-50', minUnits: 50, discountPct: 15, label: 'Flotte / Concession (50+ plaques)' },
  ],
  promoCodes: [
    {
      id: 'promo-welcome',
      code: 'BLAKTY5',
      discountPct: 5,
      effectiveFrom: '2026-01-01',
      effectiveTo: '2027-12-31',
      active: false,
      minSubtotalDh: 150,
    },
  ],
  history: [
    {
      id: 'PRC-INIT-01',
      timestamp: '2026-01-01T09:00:00.000Z',
      actor: 'Système initial (référence démo)',
      role: 'admin',
      field: 'basePriceDh',
      targetId: 'plate-car-pair',
      targetLabel: 'Paire Voiture (Avant + Arrière)',
      previousValue: '198 DH',
      newValue: '189 DH',
      effectiveFrom: '2026-01-01',
      effectiveTo: null,
    },
  ],
};

export function isDateWithinWindow(
  targetIsoDate: string,
  effectiveFrom: string,
  effectiveTo: string | null
): boolean {
  const day = targetIsoDate.slice(0, 10);
  if (effectiveFrom && day < effectiveFrom.slice(0, 10)) return false;
  if (effectiveTo && day > effectiveTo.slice(0, 10)) return false;
  return true;
}

export function resolvePromoCode(
  pricing: ExtendedPricingConfig,
  rawCode: string | undefined,
  subtotalDh: number,
  evaluationDateIso: string
): PromoCodeRule | null {
  if (!rawCode) return null;
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return null;
  const found = pricing.promoCodes.find(
    (p) =>
      p.active &&
      p.code.trim().toUpperCase() === normalized &&
      isDateWithinWindow(evaluationDateIso, p.effectiveFrom, p.effectiveTo) &&
      (!p.minSubtotalDh || subtotalDh >= p.minSubtotalDh)
  );
  return found ?? null;
}

export function resolveDeliveryZone(
  pricing: ExtendedPricingConfig,
  city: string
) {
  const normalized = city.trim().toLowerCase();
  const specificMatch = pricing.deliveryZones.find(
    (z) => z.active && z.keywords.length > 0 && z.keywords.some((k) => normalized.includes(k))
  );
  if (specificMatch) return specificMatch;
  const fallback =
    pricing.deliveryZones.find((z) => z.active && z.id === 'zone-national') ??
    pricing.deliveryZones.find((z) => z.active && z.keywords.length === 0) ??
    pricing.deliveryZones[0];
  return fallback;
}

export interface AuthoritativeQuoteInput {
  pricing: ExtendedPricingConfig;
  vatRatePct: number;
  plate: {
    format: 'car-front' | 'car-rear' | 'moto' | 'special';
    specialKind: 'remorque' | 'w18' | 'collection';
    quantityMode: 'unit' | 'pair' | 'moto';
    extraPairs?: number;
  };
  accessoryIds?: string[];
  city: string;
  isB2b?: boolean;
  promoCode?: string;
  installationRequested?: boolean;
  evaluationDateIso?: string;
}

function deterministicHash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function calculateAuthoritativePriceSnapshot(
  input: AuthoritativeQuoteInput
): ImmutableOrderPriceSnapshot {
  const nowIso = input.evaluationDateIso ?? new Date().toISOString();
  const { pricing } = input;

  if (!isDateWithinWindow(nowIso, pricing.effectiveFrom, pricing.effectiveTo)) {
    throw new Error(
      `La grille tarifaire active (du ${pricing.effectiveFrom}${pricing.effectiveTo ? ` au ${pricing.effectiveTo}` : ''}) n’est pas applicable à la date du ${nowIso.slice(0, 10)}.`
    );
  }

  let plateId = 'plate-car-front';
  if (input.plate.quantityMode === 'moto' || input.plate.format === 'moto') {
    plateId = 'plate-moto';
  } else if (input.plate.format === 'special') {
    plateId = `plate-special-${input.plate.specialKind}`;
  } else if (input.plate.quantityMode === 'pair') {
    plateId = 'plate-car-pair';
  } else if (input.plate.format === 'car-rear') {
    plateId = 'plate-car-rear';
  }

  const plateLine = pricing.plates.find((p) => p.id === plateId && p.active);
  if (!plateLine) {
    throw new Error(`Tarif plaque introuvable ou inactif (${plateId}).`);
  }

  const pairLine = pricing.plates.find((p) => p.id === 'plate-car-pair' && p.active);
  const extraPairs = Math.max(0, Math.floor(input.plate.extraPairs ?? 0));

  const plateUnitPriceDh = Math.max(0, plateLine.basePriceDh);
  const finishSurchargeDh = Math.max(0, plateLine.finishSurchargeDh);
  const extraPairUnit = pairLine ? Math.max(0, pairLine.basePriceDh + pairLine.finishSurchargeDh) : plateUnitPriceDh * 2;
  const plateSubtotalDh = plateUnitPriceDh + finishSurchargeDh + extraPairs * extraPairUnit;
  const plateQuantity = (input.plate.quantityMode === 'pair' ? 2 : 1) + extraPairs * 2;

  const accessoriesSubtotalDh = (input.accessoryIds ?? []).reduce((sum, id) => {
    const acc = pricing.accessories.find((a) => a.id === id && a.active);
    return acc ? sum + Math.max(0, acc.salePriceDh) : sum;
  }, 0);

  const subtotalBeforeDiscountDh = plateSubtotalDh + accessoriesSubtotalDh;

  // B2B / volume tier discount
  const applicableTiers = [...pricing.b2bTiers]
    .filter((t) => plateQuantity >= t.minUnits)
    .sort((a, b) => b.minUnits - a.minUnits);
  const b2bDiscountPct = applicableTiers.length > 0 ? Math.max(0, applicableTiers[0].discountPct) : 0;

  // Optional promo code discount
  const promoRule = resolvePromoCode(pricing, input.promoCode, subtotalBeforeDiscountDh, nowIso);
  const promoDiscountPct = promoRule ? Math.max(0, promoRule.discountPct) : 0;

  const b2bDiscountDh = Math.round((plateSubtotalDh * b2bDiscountPct) / 100);
  const promoDiscountDh = Math.round(((subtotalBeforeDiscountDh - b2bDiscountDh) * promoDiscountPct) / 100);
  const discountTotalDh = Math.min(subtotalBeforeDiscountDh, b2bDiscountDh + promoDiscountDh);

  const zone = resolveDeliveryZone(pricing, input.city);
  const deliveryFeeDh = zone ? Math.max(0, zone.feeDh) : 0;

  const isOujda = input.city.trim().toLowerCase().includes('oujda');
  const installationApplied = Boolean(
    input.installationRequested && isOujda && pricing.installationOujdaActive
  );
  const installationFeeDh = installationApplied
    ? Math.max(0, pricing.installationOujdaFeeDh)
    : 0;

  const totalDh = Math.max(0, subtotalBeforeDiscountDh - discountTotalDh + deliveryFeeDh + installationFeeDh);
  const vatRatePct = Math.max(0, Math.min(30, input.vatRatePct));
  const vatIncludedDh =
    vatRatePct > 0 ? Math.round((totalDh - totalDh / (1 + vatRatePct / 100)) * 100) / 100 : 0;

  const hashPayload = JSON.stringify({
    v: pricing.version,
    ef: pricing.effectiveFrom,
    p: plateSubtotalDh,
    a: accessoriesSubtotalDh,
    d: discountTotalDh,
    dl: deliveryFeeDh,
    ins: installationFeeDh,
    tot: totalDh,
    at: nowIso,
  });

  return Object.freeze({
    version: pricing.version,
    currency: 'MAD',
    effectiveFrom: pricing.effectiveFrom,
    effectiveTo: pricing.effectiveTo,
    plateUnitPriceDh,
    plateQuantity,
    plateSubtotalDh,
    finishSurchargeDh,
    accessoriesSubtotalDh,
    subtotalBeforeDiscountDh,
    b2bDiscountPct,
    promoCodeApplied: promoRule ? promoRule.code : null,
    promoDiscountPct,
    discountTotalDh,
    deliveryZoneId: zone?.id ?? 'unknown',
    deliveryZoneLabel: zone?.label ?? 'À confirmer',
    deliveryDelay: zone?.estimatedDelay ?? '24–48h ouvrées',
    deliveryFeeDh,
    installationApplied,
    installationFeeDh,
    vatRatePct,
    vatIncludedDh,
    totalDh,
    lockedAt: nowIso,
    pricingSnapshotHash: deterministicHash(hashPayload),
  });
}

export function exportPricingHistoryToCsv(history: ExtendedPricingConfig['history']): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
    return /[",\n\r;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const headers = [
    'ID',
    'Date modification',
    'Acteur',
    'Rôle',
    'Cible ID',
    'Libellé',
    'Champ',
    'Ancienne valeur',
    'Nouvelle valeur',
    'Effet début',
    'Effet fin',
  ];
  const rows = [headers.map(esc).join(';')];
  for (const h of history) {
    rows.push(
      [
        h.id,
        h.timestamp,
        h.actor,
        h.role,
        h.targetId,
        h.targetLabel,
        h.field,
        h.previousValue,
        h.newValue,
        h.effectiveFrom,
        h.effectiveTo ?? '',
      ]
        .map(esc)
        .join(';')
    );
  }
  return rows.join('\n');
}
