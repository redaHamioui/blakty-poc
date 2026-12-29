import { EshopProduct, ProductCategory } from '../types/order';

const IMG_CARBON = '/src/assets/images/eshop_carbon_frame_1798468475154.jpg';
const IMG_RIVETS = '/src/assets/images/eshop_rivets_kit_1798468475440.jpg';
const IMG_INOX = '/src/assets/images/eshop_inox_frame_1798468474830.jpg';
const IMG_LEATHER = '/src/assets/images/eshop_leather_holder_1798468475951.jpg';
const IMG_LED = '/src/assets/images/eshop_led_kit_1798468475989.jpg';
const IMG_TAPE = '/src/assets/images/eshop_adhesive_tape_1798468476518.jpg';
const IMG_WORKSHOP = '/src/assets/images/blakty_material_aluminum_1798467505180.jpg';
const IMG_CAR = '/src/assets/images/blakty_automotive_rear_1798467503598.jpg';
const IMG_BIKE_RACK = '/src/assets/images/eshop_bike_rack_rear_1798471257396.jpg';
const IMG_ROOF_BARS = '/src/assets/images/eshop_roof_bars_1798471257885.jpg';
const IMG_WINDOW_FILM = '/src/assets/images/eshop_window_film_1798471257090.jpg';
const IMG_INTERIOR_MATS = '/src/assets/images/eshop_interior_mats_1798471257511.jpg';
const IMG_SAFETY_KIT = '/src/assets/images/eshop_safety_kit_1798471263758.jpg';

export const ESHOP_CATEGORIES: ('Tous' | ProductCategory)[] = [
  'Tous',
  'Plaques & Fixations',
  'Porte-vélos & Transport',
  'Extérieur & Protection',
  'Films solaires & Vitres',
  'Intérieur & Confort',
  'Sécurité & Urgence',
];

/**
 * Catalogue structuré d'accessoires automobiles BLAKTY.
 * Transparence :
 * - Aucun faux avis client ni fournisseur inventé.
 * - Les références marquées 'planned' indiquent un catalogue prévu (hors stock, non commandable).
 * - Les prix 'available' sont pilotables depuis Admin → Gestion des Prix.
 */
export const DROPSHIPPING_PRODUCTS: EshopProduct[] = [
  // ── A. PLAQUES & FIXATIONS ──────────────────────────────────────────
  {
    id: 'support-carbone-79',
    name: 'Support de plaque anti-vibration finition carbone',
    nameAr: 'حامل لوحة مضاد للاهتزاز بتشطيب كاربون',
    category: 'Plaques & Fixations',
    priceDh: 79,
    shortDescription: 'Châssis ABS souple tissé carbone pour format 520 × 110 mm, amortissement des vibrations et bordure non masquante.',
    fullDescription:
      'Conçu pour le format réglementaire marocain 520 × 110 mm (Arrêté n° 640.26). Les tampons internes en mousse néoprène réduisent les vibrations lors de la fermeture du coffre. Bordure fine laissant entièrement lisibles le sigle MA et les caractères.',
    images: [IMG_CARBON, IMG_CAR],
    compatibilityNote: 'Format 520 × 110 mm — Cadre périmétrique 6 mm non masquant',
    installationRequirement: 'Pose facile (rivets requis pour fixation inamovible sur voie publique)',
    deliveryAvailable: true,
    availability: 'available',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Format : 520 × 110 mm', 'Matière : ABS effet carbone anti-UV', 'Bordure : 6 mm', 'Poids : 185 g'],
    supplier: {
      id: 'sup-tbd-auto',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Maroc — à confirmer',
      dispatchDelay: 'Estimé 24–48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-SUP-CARB-520',
      stockStatus: 'En stock (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Compatible avec la paire de plaques 520 × 110 mm.',
    badge: 'Catalogue actif (démo)',
  },
  {
    id: 'kit-rivets-29',
    name: 'Kit de fixation : 4 rivets expansibles + caches noirs/blancs',
    nameAr: 'طقم تثبيت: 4 براشيم قابلة للتمدد مع أغطية سوداء وبيضاء',
    category: 'Plaques & Fixations',
    priceDh: 29,
    shortDescription: '4 rivets aluminium anti-corrosion livrés avec cabochons noirs et blancs positionnables hors zone caractères.',
    fullDescription:
      'Solution adaptée à la fixation inamovible des plaques automobiles et moto. Rivets à expansion pour pare-chocs plastiques et hayons métalliques. Les caches se posent hors des chiffres, lettres et du sigle MA.',
    images: [IMG_RIVETS, IMG_WORKSHOP],
    compatibilityNote: 'Fixation inamovible — Pose hors zone caractères (compatibilité à vérifier selon véhicule)',
    installationRequirement: 'Pince à riveter standard (ou pose atelier confirmée à Oujda)',
    deliveryAvailable: true,
    availability: 'available',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Contenu : 4 rivets + 4 caches noirs + 4 blancs', 'Diamètre : 4,8 mm', 'Alliage : Aluminium marin', 'Pose : Pince standard'],
    supplier: {
      id: 'sup-tbd-fix',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Oujda / Maroc — à confirmer',
      dispatchDelay: 'Estimé 24–48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-RIV-UNI-04',
      stockStatus: 'En stock (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Indispensable lors du montage d’une plaque neuve.',
  },
  {
    id: 'cadre-inox-119',
    name: 'Cadre de plaque en acier inoxydable brossé',
    nameAr: 'إطار لوحة من الفولاذ المقاوم للصدأ المصقول',
    category: 'Plaques & Fixations',
    priceDh: 119,
    shortDescription: 'Acier inox 304 brossé résistant aux UV et au sel marin, avec joint périphérique protecteur de carrosserie.',
    fullDescription:
      'Habillage métallique sobre pensé pour berlines et SUV. Joint silicone évitant le contact direct avec la peinture. Vérifier avant pose l’absence de masquage du sigle MA ou des caractères.',
    images: [IMG_INOX, IMG_CAR],
    compatibilityNote: 'Format 520 × 110 mm — Vérifier dégagement complet des caractères avant montage',
    installationRequirement: 'Fixation mécanique sur emplacements d’origine',
    deliveryAvailable: true,
    availability: 'available',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Acier : Inox 304 brossé', 'Joint : Silicone anti-rayures', 'Dimensions : 528 × 118 mm', 'Finition : Satinée'],
    supplier: {
      id: 'sup-tbd-metal',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Maroc — à confirmer',
      dispatchDelay: 'Estimé 48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-INOX-304-S',
      stockStatus: 'En stock (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Accompagne élégamment les plaques 1 ligne.',
  },
  {
    id: 'kit-led-89',
    name: 'Kit d’éclairage de plaque LED blanc 12V',
    nameAr: 'طقم إضاءة لوحة الترقيم LED أبيض 12 فولت',
    category: 'Plaques & Fixations',
    priceDh: 89,
    shortDescription: 'Paire de modules LED blanc neutre 6000K étanches IP67 avec dissipateur aluminium usiné.',
    fullDescription:
      'Éclairage blanc homogène destiné à assurer la lisibilité nocturne de la plaque d’immatriculation. Connexion 12V. Compatibilité électrique (anti-erreur ODB) à vérifier selon le modèle de véhicule.',
    images: [IMG_LED, IMG_CAR],
    compatibilityNote: 'Lumière blanche uniquement — Vérifier compatibilité faisceau véhicule',
    legalNote: 'L’éclairage doit être blanc, non éblouissant et laisser la plaque parfaitement lisible la nuit.',
    installationRequirement: 'Raccordement électrique 12V recommandé par un électricien auto',
    deliveryAvailable: true,
    availability: 'limited',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Tension : 12V DC', 'Température : 6000K blanc pur', 'Étanchéité : IP67', 'Corps : Aluminium anodisé'],
    supplier: {
      id: 'sup-tbd-elec',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Maroc — à confirmer',
      dispatchDelay: 'Estimé 48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-LED-12V-PAIR',
      stockStatus: 'Stock limité (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Améliore la lisibilité nocturne du film rétroréfléchissant.',
  },

  // ── B. PORTE-VÉLOS & TRANSPORT ──────────────────────────────────────
  {
    id: 'porte-velos-attelage-1290',
    name: 'Porte-vélos sur boule d’attelage (2 vélos)',
    nameAr: 'حامل دراجات على وصلة الجر (دراجتان)',
    category: 'Porte-vélos & Transport',
    priceDh: 1290,
    shortDescription: 'Structure aluminium noir mat inclinable pour 2 vélos avec sangles crantées et support pour plaque d’immatriculation additionnelle.',
    fullDescription:
      'Conçu pour les déplacements route et week-end au Maroc sans encombrer le coffre. Supporte jusqu’à 2 vélos sur boule d’attelage standard. Si les vélos ou la plateforme masquent la plaque arrière du véhicule, une plaque additionnelle homologuée doit être montée sur le support.',
    images: [IMG_BIKE_RACK, IMG_CAR],
    compatibilityNote: 'Requiert une boule d’attelage compatible — Charge utile max à valider selon fiche fournisseur',
    legalNote: 'La plaque d’immatriculation et l’éclairage arrière ne doivent jamais être masqués : prévoir une plaque répétitrice visible.',
    installationRequirement: 'Montage sur attelage existant (vérifier faisceau feux et charge verticale maximale)',
    deliveryAvailable: true,
    availability: 'planned',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Capacité : 2 vélos', 'Finition : Aluminium noir mat', 'Fixation : Boule d’attelage', 'Support plaque : Intégré'],
    supplier: {
      id: 'sup-tbd-transport',
      name: 'Référence catalogue prévu — sourcing en cours',
      hub: 'À définir',
      dispatchDelay: 'Sur disponibilité fournisseur',
      carrier: 'À confirmer',
      sku: 'BK-BIKE-TOW-02',
      stockStatus: 'Catalogue prévu',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Pensez à ajouter une plaque arrière répétitrice si votre porte-vélos masque celle du véhicule.',
    badge: 'Bientôt disponible',
  },
  {
    id: 'barres-toit-alu-690',
    name: 'Barres de toit transversales en aluminium verrouillables',
    nameAr: 'قضبان سقف من الألومنيوم قابلة للقفل',
    category: 'Porte-vélos & Transport',
    priceDh: 690,
    shortDescription: 'Paire de barres profilées en aluminium brossé avec pieds verrouillables à clé pour coffres de toit et porte-vélos.',
    fullDescription:
      'Permet le montage d’un coffre de toit, d’un porte-vélos de toit ou d’équipements de voyage. Compatible uniquement selon le type de pavillon (barres longitudinales ouvertes, intégrées ou points d’ancrage).',
    images: [IMG_ROOF_BARS],
    compatibilityNote: 'Compatibilité dépendante du véhicule (marque, modèle, année, type de toit)',
    installationRequirement: 'Vérifier la charge maximale autorisée sur le toit dans le manuel du véhicule',
    deliveryAvailable: true,
    availability: 'planned',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Contenu : Paire de barres + 4 pieds verrouillables', 'Matière : Aluminium profilé', 'Sécurité : Serrure à clé', 'Compatibilité : Selon modèle'],
    supplier: {
      id: 'sup-tbd-transport',
      name: 'Référence catalogue prévu — sourcing en cours',
      hub: 'À définir',
      dispatchDelay: 'Sur disponibilité fournisseur',
      carrier: 'À confirmer',
      sku: 'BK-ROOF-ALU-PAIR',
      stockStatus: 'Catalogue prévu',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Base idéale pour le transport sur toit sans obstruer la plaque arrière.',
    badge: 'Bientôt disponible',
  },

  // ── C. EXTÉRIEUR & PROTECTION ───────────────────────────────────────
  {
    id: 'adhesif-exterieur-39',
    name: 'Adhésif double-face extérieur haute résistance (3 m)',
    nameAr: 'شريط لاصق مزدوج الوجه للاستعمال الخارجي (3 م)',
    category: 'Extérieur & Protection',
    priceDh: 39,
    shortDescription: 'Ruban mousse acrylique extérieur résistant à la chaleur, la pluie et au lavage haute pression (complément anti-vibration).',
    fullDescription:
      'Utile pour amortir et stabiliser les baguettes extérieures, accessoires décoratifs ou supports de plaque sur surface propre. Ne remplace pas la fixation mécanique inamovible par rivets pour une plaque d’immatriculation sur voie publique.',
    images: [IMG_TAPE, IMG_WORKSHOP],
    compatibilityNote: 'Usage complémentaire anti-vibration (ne remplace pas les rivets sur voie publique)',
    installationRequirement: 'Application sur surface dégraissée et sèche (adhérence optimale après 24h)',
    deliveryAvailable: true,
    availability: 'available',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Longueur : 3 mètres', 'Largeur : 19 mm', 'Épaisseur : 1,1 mm', 'Tenue : -20 °C à +90 °C'],
    supplier: {
      id: 'sup-tbd-ext',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Maroc — à confirmer',
      dispatchDelay: 'Estimé 24–48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-TAPE-ACR-3M',
      stockStatus: 'En stock (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Renfort discret sous un support de plaque carbone ou inox.',
  },

  // ── D. FILMS SOLAIRES & VITRES ──────────────────────────────────────
  {
    id: 'film-uv-transparent-290',
    name: 'Film de protection solaire & UV transparent (TL ≥ 70 %)',
    nameAr: 'فيلم حماية من الشمس والأشعة فوق البنفسجية شفاف',
    category: 'Films solaires & Vitres',
    priceDh: 290,
    shortDescription: 'Film solaire clair filtrant les UV sans assombrir excessivement le vitrage, livré avec raclette microfibre.',
    fullDescription:
      'Solution de confort thermique destinée à réduire l’échauffement intérieur et les rayons UV tout en préservant une haute transparence. La conformité effective dépend toujours de la transmission lumineuse totale mesurée sur le vitrage d’origine posé.',
    images: [IMG_WINDOW_FILM],
    compatibilityNote: 'Taux de transmission lumineuse totale (vitre + film) à mesurer impérativement avant pose avant',
    legalNote:
      'Avertissement légal Maroc (Loi n° 52-05, Art. 92) : le champ de vision doit rester pleinement dégagé. Pare-brise et vitres avant exigent une transmission lumineuse (TL) minimale de 70 %. Aucune administration ne délivre de dérogation de teintage avant. Les films sombres sont réservés aux vitres arrière si le véhicule dispose de deux rétroviseurs extérieurs fonctionnels.',
    installationRequirement: 'Pose professionnelle recommandée (service de pose non encore confirmé sur ce produit)',
    deliveryAvailable: false,
    availability: 'planned',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Teinte : Claire / haute transparence', 'Action : Filtration UV & réduction chaleur', 'Accessoires : Raclette microfibre incluse', 'Contrôle : Mesure TL requise'],
    supplier: {
      id: 'sup-tbd-glass',
      name: 'Référence catalogue prévu — validation technique en cours',
      hub: 'À définir',
      dispatchDelay: 'Sur confirmation fournisseur',
      carrier: 'À confirmer',
      sku: 'BK-FILM-UV-CL70',
      stockStatus: 'Catalogue prévu',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Consultez la note légale complète ci-dessus avant toute commande de film vitrage.',
    badge: 'Catalogue prévu · Restriction légale',
  },

  // ── E. INTÉRIEUR & CONFORT ─────────────────────────────────────────
  {
    id: 'etui-cuir-cg-59',
    name: 'Étui de protection pour Carte Grise & Assurance',
    nameAr: 'حافظة جلدية للبطاقة الرمادية وشهادة التأمين',
    category: 'Intérieur & Confort',
    priceDh: 59,
    shortDescription: 'Porte-documents compact à pochettes transparentes renforcées pour Carte Grise, assurance, vignette et permis.',
    fullDescription:
      'Protège vos documents administratifs du pliage et de l’humidité dans la boîte à gants. Coutures renforcées et feuillets transparents adaptés aux formats marocains.',
    images: [IMG_LEATHER],
    compatibilityNote: 'Compatible formats Carte Grise, assurance, visite technique et permis marocains',
    installationRequirement: 'Prêt à l’emploi',
    deliveryAvailable: true,
    availability: 'available',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Matière : Simili cuir grainé', 'Compartiments : 5 volets transparents', 'Format plié : 13,5 × 9,5 cm', 'Coloris : Émeraude & cognac'],
    supplier: {
      id: 'sup-tbd-int',
      name: 'Fournisseur à contractualiser (MVP)',
      hub: 'Maroc — à confirmer',
      dispatchDelay: 'Estimé 48h après sourcing',
      carrier: 'À confirmer',
      sku: 'BK-CG-HOLDER-59',
      stockStatus: 'En stock (démo)',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Idéal en complément après commande de vos plaques.',
  },
  {
    id: 'tapis-sol-auto-349',
    name: 'Jeu de tapis de sol auto sur-mesure (4 pièces)',
    nameAr: 'طقم سجادات أرضية للسيارة (4 قطع)',
    category: 'Intérieur & Confort',
    priceDh: 349,
    shortDescription: 'Tapis charbon anthracite à bordure sable surpiquée et talonnette renforcée, entretien facile.',
    fullDescription:
      'Protège efficacement la moquette d’origine contre le sable, la poussière et l’humidité. Modèle exact à sélectionner selon la marque, le modèle et l’année du véhicule lors de la mise en vente.',
    images: [IMG_INTERIOR_MATS],
    compatibilityNote: 'Compatibilité par modèle de véhicule à sélectionner lors de l’ouverture stock',
    installationRequirement: 'Pose directe sur fixations d’origine (ne jamais empiler sous les pédales)',
    deliveryAvailable: true,
    availability: 'planned',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Contenu : 4 tapis (2 avant, 2 arrière)', 'Coloris : Charbon bordure sable', 'Renfort : Talonnette conducteur', 'Finition : Dessous antidérapant'],
    supplier: {
      id: 'sup-tbd-int',
      name: 'Référence catalogue prévu — sourcing en cours',
      hub: 'À définir',
      dispatchDelay: 'Sur disponibilité fournisseur',
      carrier: 'À confirmer',
      sku: 'BK-MATS-4P-CHR',
      stockStatus: 'Catalogue prévu',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'S’harmonise avec l’étui Carte Grise BLAKTY.',
    badge: 'Bientôt disponible',
  },

  // ── F. SÉCURITÉ & URGENCE ───────────────────────────────────────────
  {
    id: 'kit-securite-route-149',
    name: 'Kit de sécurité routière (triangle, gilet, trousse secours)',
    nameAr: 'حقيبة السلامة الطرقية (مثلث، سترة، إسعافات أولية)',
    category: 'Sécurité & Urgence',
    priceDh: 149,
    shortDescription: 'Coffret compact comprenant un triangle de signalisation réfléchissant, un gilet haute visibilité et une trousse de premiers secours.',
    fullDescription:
      'Équipement pratique à conserver dans le coffre pour les pannes ou arrêts d’urgence sur route et autoroute. Le caractère obligatoire de chaque élément dépend de la catégorie de véhicule et des textes en vigueur au Maroc.',
    images: [IMG_SAFETY_KIT],
    compatibilityNote: 'Convient à la majorité des voitures de tourisme et utilitaires légers',
    legalNote: 'L’équipement de secours et de signalisation est présenté à titre pratique ; ne pas présumer de l’obligation légale de chaque pièce hors textes officiels vérifiés.',
    installationRequirement: 'À ranger dans un emplacement accessible du coffre',
    deliveryAvailable: true,
    availability: 'planned',
    publicationStatus: 'published',
    regulatoryCompliant: true,
    specs: ['Triangle : Réfléchissant pliable', 'Gilet : Haute visibilité', 'Trousse : Compacte zippée bourgogne', 'Stockage : Coffre'],
    supplier: {
      id: 'sup-tbd-safety',
      name: 'Référence catalogue prévu — sourcing en cours',
      hub: 'À définir',
      dispatchDelay: 'Sur disponibilité fournisseur',
      carrier: 'À confirmer',
      sku: 'BK-SAFE-KIT-03',
      stockStatus: 'Catalogue prévu',
      confirmedContract: false,
    },
    reviews: [],
    crossSellPlateNote: 'Utile lors de vos déplacements nationaux et internationaux.',
    badge: 'Bientôt disponible',
  },
];

export const DATABASE_SCHEMA_JSON = `{
  "collections": {
    "regions": {
      "id": "string (PK, ex: 'oriental')",
      "iso": "string (ex: 'MA-02')",
      "nameFr": "string",
      "nameAr": "string",
      "sourceLabel": "geoBoundaries Open ADM1 (CC-BY 4.0)"
    },
    "prefectures": {
      "id": "string (PK)",
      "regionId": "string (FK -> regions.id)",
      "code": "number",
      "nameFr": "string",
      "nameAr": "string",
      "verificationStatus": "enum('verified'|'unverified')",
      "lastVerified": "YYYY-MM-DD"
    },
    "products": {
      "id": "string (PK)",
      "name": "string",
      "nameAr": "string",
      "category": "enum('Plaques & Fixations'|'Porte-vélos & Transport'|'Extérieur & Protection'|'Films solaires & Vitres'|'Intérieur & Confort'|'Sécurité & Urgence')",
      "priceDh": "number (TTC en MAD)",
      "availability": "enum('available'|'limited'|'planned')",
      "publicationStatus": "enum('published'|'draft')",
      "legalNote": "string | null",
      "regulatoryCompliant": "boolean"
    },
    "orders": {
      "id": "string (PK)",
      "status": "enum('received'|'kyc_validated'|'production'|'shipped'|'installation_scheduled'|'delivered'|'rejected'|'cancelled')",
      "plateConfig": "PlateConfig",
      "priceSnapshot": "OrderPriceSnapshot (immutable)",
      "kycDocumentRef": "private encrypted object key (backend requis)"
    }
  }
}`;
