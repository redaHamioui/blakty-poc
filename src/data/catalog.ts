import { AccessoryItem, OrderRecord } from '../types/order';

export const WHATSAPP_NUMBER = '212625107400';
export const CONTACT_PHONE_DISPLAY = '+212 6 25 10 74 00';

export const PLATE_FORMATS = [
  {
    id: 'car-front' as const,
    title: 'Voiture Avant',
    dimensions: '520 × 110 mm',
    subtitle: 'Standard 1 ligne',
    defaultPrice: 99,
  },
  {
    id: 'car-rear' as const,
    title: 'Voiture Arrière',
    dimensions: '300 × 210 mm',
    subtitle: 'Carré 2 lignes',
    defaultPrice: 99,
  },
  {
    id: 'moto' as const,
    title: 'Moto / Cyclomoteur',
    dimensions: '180 × 200 mm',
    subtitle: 'Norme 2027',
    defaultPrice: 89,
  },
  {
    id: 'special' as const,
    title: 'Spéciale',
    dimensions: 'Remorque · W18 · Collection',
    subtitle: 'Série dédiée',
    defaultPrice: 99,
  },
];

export const SPECIAL_PLATE_KINDS = [
  { id: 'remorque' as const, label: 'Remorque', hint: 'Attelage & utilitaire léger' },
  { id: 'w18' as const, label: 'W18 Garage', hint: 'Circulation provisoire WW / W18' },
  { id: 'collection' as const, label: 'Collection', hint: 'Véhicule historique (fond sombre)' },
];

export const MOROCCO_DELIVERY_CITIES = [
  'Casablanca',
  'Rabat',
  'Oujda',
  'Marrakech',
  'Tanger',
  'Fès',
  'Agadir',
  'Meknès',
  'Kénitra',
  'Tétouan',
  'Nador',
  'Berkane',
  'El Jadida',
  'Safi',
  'Mohammédia',
  'Laâyoune',
  'Dakhla',
  'Béni Mellal',
  'Khouribga',
  'Settat',
  'Salé',
  'Témara',
  'Essaouira',
  'Ouarzazate',
  'Taza',
  'Errachidia',
  'Al Hoceïma',
  'Larache',
  'Guercif',
  'Taourirt',
];

export const ACCESSORIES_CATALOG: AccessoryItem[] = [
  {
    id: 'rivets-kit',
    name: 'Kit rivets & cache-rivets (Noirs / Blancs)',
    category: 'Fixation homologuée',
    priceDh: 25,
    description: '4 rivets aluminium anti-corrosion avec cabochons assortis au bandeau MA et aux caractères.',
    badge: 'Populaire',
  },
  {
    id: 'anti-vibration',
    name: 'Supports anti-vibration (Paire)',
    category: 'Châssis & Finition',
    priceDh: 49,
    description: 'Cadres ABS renforcés avec mousse néoprène silencieuse, sans perçage supplémentaire du pare-chocs.',
    badge: 'Recommandé',
  },
  {
    id: 'frame-brushed',
    name: 'Cadre de plaque Noir Mat Série Atlas',
    category: 'Esthétique & Protection',
    priceDh: 79,
    description: 'Finition mate résistante aux UV et au lavage haute pression, clip sécurisé discret.',
  },
];

export function buildInitialTimeline(
  createdAt: string,
  status: OrderRecord['status'],
  carrier: OrderRecord['carrier'],
  parcelNumber: string
): OrderRecord['timeline'] {
  const rank: Record<OrderRecord['status'], number> = {
    received: 1,
    kyc_validated: 2,
    production: 3,
    shipped: 4,
    installation_scheduled: 4,
    delivered: 5,
    rejected: 0,
    cancelled: 0,
  };
  const current = rank[status];
  return [
    {
      key: 'received',
      label: 'Demande Reçue',
      description: 'Commande enregistrée dans le système BLAKTY.',
      timestamp: createdAt,
    },
    {
      key: 'kyc_validated',
      label: 'Carte Grise Validée',
      description: 'Vérification documentaire interne BLAKTY complétée (sans accès NARSA).',
      timestamp: current >= 2 ? 'Validée (+35 min)' : null,
    },
    {
      key: 'production',
      label: 'En Gravure / Fabrication',
      description: 'Atelier BLAKTY en cours d’emboutissage aluminium.',
      timestamp: current >= 3 ? 'En cours d’emboutissage' : null,
    },
    {
      key: 'shipped',
      label: 'Expédiée / En Cours de Livraison',
      description: `Prise en charge par ${carrier} · Colis ${parcelNumber}.`,
      timestamp: current >= 4 ? `Colis ${parcelNumber}` : null,
    },
    {
      key: 'delivered',
      label: 'Livrée & Posée',
      description: 'Remise en main propre au destinataire.',
      timestamp: current >= 5 ? 'Réception confirmée' : null,
    },
  ];
}

export const INITIAL_DEMO_ORDERS: OrderRecord[] = [
  {
    id: 'BK-2026-8492',
    createdAt: '27/12/2026 · 14:20',
    status: 'shipped',
    carrier: 'Cathedis (Cat)',
    parcelNumber: 'CAT-MA-884920',
    timeline: buildInitialTimeline('27/12/2026 · 14:20', 'shipped', 'Cathedis (Cat)', 'CAT-MA-884920'),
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
    customer: {
      fullName: 'Youssef El Mansouri',
      whatsapp: '0625107400',
      city: 'Oujda',
      address: 'Boulevard Mohammed V, Quartier Lazaret',
    },
    kycDocName: 'carte-grise-48120-A-48.pdf',
    kycStatus: 'approuvé',
    options: {
      rivetsKit: true,
      rivetColor: 'black',
      antiVibration: true,
      extraAccessoryIds: ['support-carbone-79'],
    },
    paymentMethod: 'cod',
    totalDh: 263,
    kind: 'mixte',
  },
  {
    id: 'BK-2026-7914',
    createdAt: '25/12/2026 · 09:45',
    status: 'production',
    carrier: 'AMANA',
    parcelNumber: 'AM-26-791402',
    timeline: buildInitialTimeline('25/12/2026 · 09:45', 'production', 'AMANA', 'AM-26-791402'),
    plate: {
      format: 'moto',
      specialKind: 'remorque',
      number: '12450',
      arabicLetter: 'و',
      prefectureCode: 26,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'moto',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Salma Benjelloun',
      whatsapp: '0661234567',
      city: 'Marrakech',
      address: 'Avenue Abdelkrim El Khattabi, Guéliz',
    },
    kycDocName: 'cg-moto-12450.jpg',
    kycStatus: 'approuvé',
    options: {
      rivetsKit: true,
      rivetColor: 'white',
      antiVibration: false,
      extraAccessoryIds: ['etui-cuir-cg-59'],
    },
    paymentMethod: 'cmi',
    totalDh: 173,
    kind: 'mixte',
  },
  {
    id: 'BK-2026-6120',
    createdAt: '20/12/2026 · 16:05',
    status: 'delivered',
    carrier: 'Lux Livraison',
    parcelNumber: 'LUX-CAS-6120',
    timeline: buildInitialTimeline('20/12/2026 · 16:05', 'delivered', 'Lux Livraison', 'LUX-CAS-6120'),
    plate: {
      format: 'car-front',
      specialKind: 'remorque',
      number: '77504',
      arabicLetter: 'ص',
      prefectureCode: 6,
      internationalBand: true,
      showRivets: true,
      quantityMode: 'pair',
      extraPairs: 0,
    },
    customer: {
      fullName: 'Youssef El Mansouri',
      whatsapp: '0625107400',
      city: 'Casablanca',
      address: 'Quartier Gauthier, Rue Jean Jaurès',
    },
    kycDocName: 'cg-casablanca-77504.pdf',
    kycStatus: 'approuvé',
    options: {
      rivetsKit: true,
      rivetColor: 'black',
      antiVibration: false,
      extraAccessoryIds: ['cadre-inox-119'],
    },
    paymentMethod: 'transfer',
    totalDh: 333,
    kind: 'plaque',
  },
];

export function calculatePlateSubtotal(
  quantityMode: 'unit' | 'pair' | 'moto',
  extraPairs = 0
): number {
  const base = quantityMode === 'pair' ? 189 : quantityMode === 'moto' ? 89 : 99;
  return base + extraPairs * 189;
}

export function generateTrackingCode(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `BK-2026-${randomDigits}`;
}

export function formatWhatsAppOrderMessage(order: OrderRecord): string {
  const lines = [
    `Bonjour, je souhaite des nouvelles de ma commande ${order.id}.`,
    `Plaque : ${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode}`,
    `Ville : ${order.customer.city}`,
    `Total TTC : ${order.totalDh} DH`,
  ];
  return encodeURIComponent(lines.join('\n'));
}
