import { CartItem, OrderPriceSnapshot, PlateConfig } from '../types/order';

export type PriceCategory = 'plate' | 'accessory' | 'delivery';

export interface ManagedPriceItem {
  id: string;
  category: PriceCategory;
  label: string;
  sublabel: string;
  basePriceDh: number;
  surchargeDh: number;
  active: boolean;
}

export interface PricingHistoryEntry {
  id: string;
  timestamp: string;
  effectiveDate: string;
  actor: string;
  itemId: string;
  itemLabel: string;
  oldTotalDh: number;
  newTotalDh: number;
}

export interface CommercialPricingConfig {
  currency: 'MAD';
  effectiveDate: string;
  pairDiscountLabel: string;
  items: ManagedPriceItem[];
  volumeDiscount10Pct: number;
  volumeDiscount50Pct: number;
  history: PricingHistoryEntry[];
}

export const DEFAULT_PRICING_CONFIG: CommercialPricingConfig = {
  currency: 'MAD',
  effectiveDate: '2026-12-28',
  pairDiscountLabel: 'Tarif pack paire Avant + Arrière',
  volumeDiscount10Pct: 8,
  volumeDiscount50Pct: 15,
  items: [
    // Plaques
    {
      id: 'plate-car-front',
      category: 'plate',
      label: 'Voiture Avant (520 × 110 mm)',
      sublabel: 'Format unifié 1 ligne',
      basePriceDh: 99,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-car-rear',
      category: 'plate',
      label: 'Voiture Arrière (300 × 210 mm)',
      sublabel: 'Format unifié 2 lignes',
      basePriceDh: 99,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-car-pair',
      category: 'plate',
      label: 'Paire Voiture (Avant + Arrière)',
      sublabel: 'Offre duo standard',
      basePriceDh: 189,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-moto',
      category: 'plate',
      label: 'Moto / Cyclomoteur (180 × 200 mm)',
      sublabel: 'Format 2 lignes Arrêté 640.26',
      basePriceDh: 89,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-special-remorque',
      category: 'plate',
      label: 'Spéciale — Remorque',
      sublabel: 'Attelage / utilitaire léger',
      basePriceDh: 99,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-special-w18',
      category: 'plate',
      label: 'Spéciale — Série W18 Garage',
      sublabel: 'Circulation provisoire pro',
      basePriceDh: 119,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'plate-special-collection',
      category: 'plate',
      label: 'Spéciale — Collection',
      sublabel: 'Série historique (à valider)',
      basePriceDh: 129,
      surchargeDh: 20,
      active: true,
    },

    // Accessoires
    {
      id: 'support-carbone-79',
      category: 'accessory',
      label: 'Support anti-vibration finition carbone',
      sublabel: 'SKU CA-SUP-CARB-520',
      basePriceDh: 79,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'kit-rivets-29',
      category: 'accessory',
      label: 'Kit 4 rivets + caches noirs/blancs',
      sublabel: 'SKU OF-RIV-UNI-04',
      basePriceDh: 29,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'cadre-inox-119',
      category: 'accessory',
      label: 'Cadre acier inoxydable brossé',
      sublabel: 'SKU TM-INOX-304-S',
      basePriceDh: 119,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'etui-cuir-cg-59',
      category: 'accessory',
      label: 'Étui cuir pour Carte Grise & Assurance',
      sublabel: 'SKU AMF-CG-EMR-59',
      basePriceDh: 59,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'kit-led-89',
      category: 'accessory',
      label: 'Kit éclairage plaque LED 12V',
      sublabel: 'SKU CA-LED-12V-PAIR',
      basePriceDh: 89,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'adhesif-exterieur-39',
      category: 'accessory',
      label: 'Adhésif double-face extérieur 3m',
      sublabel: 'SKU BK-TAPE-ACR-3M',
      basePriceDh: 39,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'porte-velos-attelage-1290',
      category: 'accessory',
      label: 'Porte-vélos attelage 2 vélos (catalogue prévu)',
      sublabel: 'SKU BK-BIKE-TOW-02',
      basePriceDh: 1290,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'barres-toit-alu-690',
      category: 'accessory',
      label: 'Barres de toit aluminium (catalogue prévu)',
      sublabel: 'SKU BK-ROOF-ALU-PAIR',
      basePriceDh: 690,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'film-uv-transparent-290',
      category: 'accessory',
      label: 'Film solaire UV transparent TL ≥ 70 % (prévu)',
      sublabel: 'SKU BK-FILM-UV-CL70',
      basePriceDh: 290,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'tapis-sol-auto-349',
      category: 'accessory',
      label: 'Jeu de tapis de sol 4 pièces (catalogue prévu)',
      sublabel: 'SKU BK-MATS-4P-CHR',
      basePriceDh: 349,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'kit-securite-route-149',
      category: 'accessory',
      label: 'Kit sécurité routière (catalogue prévu)',
      sublabel: 'SKU BK-SAFE-KIT-03',
      basePriceDh: 149,
      surchargeDh: 0,
      active: true,
    },

    // Upsells tunnel
    {
      id: 'upsell-rivets-kit',
      category: 'accessory',
      label: 'Option checkout : Kit rivets & cabochons',
      sublabel: 'Ajout rapide étape 4',
      basePriceDh: 25,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'upsell-anti-vibration',
      category: 'accessory',
      label: 'Option checkout : Supports anti-vibration (Paire)',
      sublabel: 'Ajout rapide étape 4',
      basePriceDh: 49,
      surchargeDh: 0,
      active: true,
    },

    // Zones de livraison
    {
      id: 'delivery-oriental',
      category: 'delivery',
      label: 'Livraison — Oriental (Oujda, Berkane, Nador...)',
      sublabel: '24h ouvrées',
      basePriceDh: 20,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'delivery-major',
      category: 'delivery',
      label: 'Livraison — Grandes villes (Casa, Rabat, Marrakech...)',
      sublabel: '24–48h ouvrées',
      basePriceDh: 30,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'delivery-south',
      category: 'delivery',
      label: 'Livraison — Provinces du Sud (Guelmim, Laâyoune, Dakhla)',
      sublabel: '48–72h ouvrées',
      basePriceDh: 40,
      surchargeDh: 0,
      active: true,
    },
    {
      id: 'install-oujda',
      category: 'delivery',
      label: 'Pose / Installation — Oujda (confirmée)',
      sublabel: 'Atelier ou déplacement Oujda · Hors Oujda sur confirmation',
      basePriceDh: 40,
      surchargeDh: 0,
      active: true,
    },
  ],
  history: [
    {
      id: 'PRC-INIT-01',
      timestamp: '28/12/2026 · 09:00',
      effectiveDate: '2026-12-28',
      actor: 'Direction BLAKTY',
      itemId: 'plate-car-pair',
      itemLabel: 'Paire Voiture (Avant + Arrière)',
      oldTotalDh: 198,
      newTotalDh: 189,
    },
  ],
};

export function getManagedPrice(
  pricing: CommercialPricingConfig,
  id: string,
  fallback = 0
): number {
  const item = pricing.items.find((i) => i.id === id);
  if (!item || !item.active) return fallback;
  return Math.max(0, item.basePriceDh + item.surchargeDh);
}

export function getPlatePrice(
  pricing: CommercialPricingConfig,
  plate: Pick<PlateConfig, 'format' | 'quantityMode' | 'specialKind' | 'extraPairs'>
): number {
  let unit: number;
  if (plate.quantityMode === 'moto' || plate.format === 'moto') {
    unit = getManagedPrice(pricing, 'plate-moto', 89);
  } else if (plate.format === 'special') {
    const specialId = `plate-special-${plate.specialKind}`;
    unit = getManagedPrice(pricing, specialId, 99);
    if (plate.quantityMode === 'pair') {
      unit = Math.round(unit * 1.9);
    }
  } else if (plate.quantityMode === 'pair') {
    unit = getManagedPrice(pricing, 'plate-car-pair', 189);
  } else if (plate.format === 'car-rear') {
    unit = getManagedPrice(pricing, 'plate-car-rear', 99);
  } else {
    unit = getManagedPrice(pricing, 'plate-car-front', 99);
  }
  const pairPrice = getManagedPrice(pricing, 'plate-car-pair', 189);
  return unit + (plate.extraPairs || 0) * pairPrice;
}

export function getDeliveryFeeForCity(
  pricing: CommercialPricingConfig,
  city: string
): { feeDh: number; zoneLabel: string } {
  const normalized = city.toLowerCase();
  if (
    ['oujda', 'berkane', 'nador', 'taourirt', 'guercif', 'jerada', 'figuig'].some((c) =>
      normalized.includes(c)
    )
  ) {
    return {
      feeDh: getManagedPrice(pricing, 'delivery-oriental', 20),
      zoneLabel: 'Zone Oriental (24h)',
    };
  }
  if (
    ['laâyoune', 'laayoune', 'dakhla', 'guelmim', 'tan-tan', 'smara', 'boujdour'].some((c) =>
      normalized.includes(c)
    )
  ) {
    return {
      feeDh: getManagedPrice(pricing, 'delivery-south', 40),
      zoneLabel: 'Provinces du Sud (48–72h)',
    };
  }
  return {
    feeDh: getManagedPrice(pricing, 'delivery-major', 30),
    zoneLabel: 'Réseau National (24–48h)',
  };
}

export function getInstallationAvailability(
  pricing: CommercialPricingConfig,
  city: string
): { available: boolean; feeDh: number; statusLabel: string; note: string } {
  const item = pricing.items.find((i) => i.id === 'install-oujda');
  const active = item ? item.active : true;
  const configuredFee = getManagedPrice(pricing, 'install-oujda', 40);
  const normalized = city.trim().toLowerCase();
  const isOujda = normalized.includes('oujda');

  if (!active) {
    return {
      available: false,
      feeDh: 0,
      statusLabel: 'Temporairement indisponible',
      note: 'Service de pose désactivé depuis la gestion tarifaire.',
    };
  }

  if (isOujda) {
    return {
      available: true,
      feeDh: configuredFee,
      statusLabel: 'Disponible à Oujda',
      note: 'Pose confirmée à Oujda (atelier ou déplacement local sur rendez-vous).',
    };
  }

  return {
    available: false,
    feeDh: 0,
    statusLabel: 'Hors Oujda — Sur confirmation',
    note: 'La pose directe n’est confirmée opérationnellement qu’à Oujda pour le moment. Pour cette ville, choisissez la livraison seule.',
  };
}

export interface ComputePricingSnapshotInput {
  pricing: CommercialPricingConfig;
  plate: Pick<PlateConfig, 'format' | 'quantityMode' | 'specialKind' | 'extraPairs'>;
  rivetsTotalDh: number;
  antiVibrationTotalDh: number;
  extraAccessoriesTotalDh: number;
  cartItems: Pick<CartItem, 'priceDh' | 'quantity'>[];
  city: string;
  installationRequested: boolean;
  lockedAt?: string;
}

export function computeOrderPricingSnapshot(
  input: ComputePricingSnapshotInput
): OrderPriceSnapshot {
  const plateSubtotalDh = getPlatePrice(input.pricing, input.plate);
  const accessoriesSubtotalDh =
    Math.max(0, input.rivetsTotalDh) +
    Math.max(0, input.antiVibrationTotalDh) +
    Math.max(0, input.extraAccessoriesTotalDh);
  const cartSubtotalDh = input.cartItems.reduce(
    (sum, item) => sum + Math.max(0, item.priceDh) * Math.max(0, item.quantity),
    0
  );
  const subtotalBeforeDiscountDh = plateSubtotalDh + accessoriesSubtotalDh + cartSubtotalDh;

  const totalUnits =
    (input.plate.quantityMode === 'pair' ? 2 : 1) +
    (input.plate.extraPairs || 0) * 2;
  const volumeDiscountPct =
    totalUnits >= 50
      ? Math.max(0, input.pricing.volumeDiscount50Pct)
      : totalUnits >= 10
        ? Math.max(0, input.pricing.volumeDiscount10Pct)
        : 0;
  const discountDh = Math.round((plateSubtotalDh * volumeDiscountPct) / 100);

  const delivery = getDeliveryFeeForCity(input.pricing, input.city);
  const installation = getInstallationAvailability(input.pricing, input.city);
  const applyInstallation = input.installationRequested && installation.available;
  const installationFeeDh = applyInstallation ? installation.feeDh : 0;

  const totalDh = Math.max(
    0,
    subtotalBeforeDiscountDh - discountDh + delivery.feeDh + installationFeeDh
  );

  return {
    currency: 'MAD',
    plateSubtotalDh,
    accessoriesSubtotalDh,
    cartSubtotalDh,
    subtotalBeforeDiscountDh,
    volumeDiscountPct,
    discountDh,
    deliveryFeeDh: delivery.feeDh,
    deliveryZoneLabel: delivery.zoneLabel,
    installationRequested: applyInstallation,
    installationFeeDh,
    totalDh,
    pricingEffectiveDate: input.pricing.effectiveDate,
    lockedAt: input.lockedAt ?? new Date().toISOString(),
  };
}
