export type VerificationStatus = 'verified' | 'unverified';

export interface RegionalMapItem {
  id: string;
  name: string;
  nameAr: string;
  capital: string;
  prefectureCode: number;
  codeRangeNote: string;
  verificationStatus: VerificationStatus;
  sourceLabel: string;
  sourceNote: string;
  sampleArabic: string;
  sampleLatin: string;
  sampleNumber: string;
  /** Coordonnées normalisées dans viewBox 0..420 x 0..460 */
  svgPath: string;
  labelX: number;
  labelY: number;
  /** Ancrage sur le pourtour desktop pour miniature */
  calloutSide: 'left' | 'right';
  calloutY: number;
}

export interface RegulatorySource {
  id: string;
  title: string;
  reference: string;
  date: string;
  authority: string;
  status: VerificationStatus;
  scope: string;
  url?: string;
}

export interface AuditFinding {
  category: string;
  observation: string;
  type: 'Vérifié' | 'Hypothèse';
  impact: 'Élevé' | 'Moyen';
  recommendation: string;
}

export interface AccessoryResearchRow {
  sku: string;
  product: string;
  category: 'Automobile' | 'Moto' | 'Professionnel';
  supplierStatus: string;
  purchaseCostDh: string;
  retailPriceDh: number;
  grossMarginEst: string;
  deliveryEst: string;
  complianceStatus: 'Conforme (non masquant)' | 'À vérifier techniquement';
  priority: 'P0' | 'P1' | 'P2';
  notes: string;
}

export const REGULATORY_VERSION = '2026.08-v1.0';

/**
 * 12 régions administratives du Royaume du Maroc (découpage 2015).
 * Les codes chefs-lieux proviennent des registres publics consultés (Wikipedia / LicensePlateMania / Loccor).
 * Statut 'verified' = chef-lieu corroboré par plusieurs sources publiques (validation PDF BO/NARSA recommandée avant production).
 * Statut 'unverified' = code ou plage susceptible de variation selon arrondissements / mises à jour récentes.
 */
export const MOROCCO_REGIONS_12: RegionalMapItem[] = [
  {
    id: 'tanger-tetouan-al-hoceima',
    name: 'Tanger-Tétouan-Al Hoceïma',
    nameAr: 'طنجة - تطوان - الحسيمة',
    capital: 'Tanger-Asilah',
    prefectureCode: 40,
    codeRangeNote: '40 Tanger-Asilah · 44 Tétouan · 45 Al Hoceïma',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Validation finale annexe NARSA / BO requise avant prod.',
    sampleNumber: '12450',
    sampleArabic: 'أ',
    sampleLatin: 'A',
    svgPath: 'M262,22 L292,24 L318,40 L312,68 L280,74 L256,56 Z',
    labelX: 286,
    labelY: 50,
    calloutSide: 'left',
    calloutY: 42,
  },
  {
    id: 'oriental',
    name: 'L’Oriental',
    nameAr: 'الشرق',
    capital: 'Oujda-Angad',
    prefectureCode: 48,
    codeRangeNote: '48 Oujda-Angad · 49 Berkane · 50 Nador',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 48 confirmé pour Oujda-Angad (siège régional).',
    sampleNumber: '48120',
    sampleArabic: 'أ',
    sampleLatin: 'A',
    svgPath: 'M318,40 L368,46 L382,118 L340,136 L316,104 L312,68 Z',
    labelX: 348,
    labelY: 88,
    calloutSide: 'right',
    calloutY: 64,
  },
  {
    id: 'rabat-sale-kenitra',
    name: 'Rabat-Salé-Kénitra',
    nameAr: 'الرباط - سلا - القنيطرة',
    capital: 'Rabat',
    prefectureCode: 1,
    codeRangeNote: '1 Rabat · 2 Salé · 4 Skhirate-Témara',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 1 attribué à la Préfecture de Rabat.',
    sampleNumber: '20418',
    sampleArabic: 'ب',
    sampleLatin: 'B',
    svgPath: 'M256,56 L280,74 L276,108 L236,118 L224,98 L244,70 Z',
    labelX: 256,
    labelY: 92,
    calloutSide: 'left',
    calloutY: 112,
  },
  {
    id: 'fes-meknes',
    name: 'Fès-Meknès',
    nameAr: 'فاس - مكناس',
    capital: 'Fès',
    prefectureCode: 15,
    codeRangeNote: '15 Fès-Jdid · 16 Fès-Médina · 20 Meknès',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: '15–17 Fès (arrondissements) ; 20–21 Meknès.',
    sampleNumber: '35812',
    sampleArabic: 'د',
    sampleLatin: 'D',
    svgPath: 'M280,74 L312,68 L316,104 L340,136 L292,150 L276,108 Z',
    labelX: 304,
    labelY: 114,
    calloutSide: 'right',
    calloutY: 142,
  },
  {
    id: 'casablanca-settat',
    name: 'Casablanca-Settat',
    nameAr: 'الدار البيضاء - سطات',
    capital: 'Casablanca-Anfa',
    prefectureCode: 6,
    codeRangeNote: '6 à 13 & 72 Casablanca · 56 Settat',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: '6 = Casablanca-Anfa ; vérifiez l’arrondissement sur la Carte Grise.',
    sampleNumber: '77504',
    sampleArabic: 'ص',
    sampleLatin: 'C',
    svgPath: 'M224,98 L236,118 L276,108 L268,146 L216,154 L198,132 Z',
    labelX: 235,
    labelY: 132,
    calloutSide: 'left',
    calloutY: 184,
  },
  {
    id: 'beni-mellal-khenifra',
    name: 'Béni Mellal-Khénifra',
    nameAr: 'بني ملال - خنيفرة',
    capital: 'Béni Mellal',
    prefectureCode: 61,
    codeRangeNote: '61 Béni Mellal · 24 Khénifra · 62 Azilal',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 61 corroboré pour Béni Mellal.',
    sampleNumber: '19340',
    sampleArabic: 'هـ',
    sampleLatin: 'H',
    svgPath: 'M276,108 L292,150 L268,176 L246,162 L268,146 Z',
    labelX: 274,
    labelY: 146,
    calloutSide: 'right',
    calloutY: 218,
  },
  {
    id: 'marrakech-safi',
    name: 'Marrakech-Safi',
    nameAr: 'مراكش - آسفي',
    capital: 'Marrakech-Ménara',
    prefectureCode: 26,
    codeRangeNote: '26–28 Marrakech · 54 Safi · 32 Essaouira',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 26 = Marrakech-Ménara (27–28 autres arrondissements).',
    sampleNumber: '41206',
    sampleArabic: 'و',
    sampleLatin: 'E',
    svgPath: 'M198,132 L216,154 L246,162 L254,196 L186,204 L178,166 Z',
    labelX: 214,
    labelY: 174,
    calloutSide: 'left',
    calloutY: 256,
  },
  {
    id: 'draa-tafilalet',
    name: 'Drâa-Tafilalet',
    nameAr: 'درعة - تافيلالت',
    capital: 'Errachidia',
    prefectureCode: 25,
    codeRangeNote: '25 Errachidia · 38 Ouarzazate · 39 Zagora',
    verificationStatus: 'unverified',
    sourceLabel: 'À valider BO / NARSA',
    sourceNote: 'Midelt / Tinghir divergent selon tables publiques secondaires.',
    sampleNumber: '10824',
    sampleArabic: 'ط',
    sampleLatin: 'T',
    svgPath: 'M292,150 L340,136 L342,190 L264,234 L254,196 L268,176 Z',
    labelX: 298,
    labelY: 186,
    calloutSide: 'right',
    calloutY: 294,
  },
  {
    id: 'souss-massa',
    name: 'Souss-Massa',
    nameAr: 'سوس - ماسة',
    capital: 'Agadir-Ida-Outanane',
    prefectureCode: 33,
    codeRangeNote: '33 Agadir · 34 Inezgane · 36 Taroudannt',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 33 corroboré pour Agadir-Ida-Outanane.',
    sampleNumber: '52110',
    sampleArabic: 'أ',
    sampleLatin: 'A',
    svgPath: 'M186,204 L254,196 L264,234 L224,254 L168,244 L170,218 Z',
    labelX: 214,
    labelY: 228,
    calloutSide: 'left',
    calloutY: 326,
  },
  {
    id: 'guelmim-oued-noun',
    name: 'Guelmim-Oued Noun',
    nameAr: 'كلميم - واد نون',
    capital: 'Guelmim',
    prefectureCode: 64,
    codeRangeNote: '64 Guelmim · 65 Tan-Tan · 67 Assa-Zag',
    verificationStatus: 'unverified',
    sourceLabel: 'À valider BO / NARSA',
    sourceNote: 'Code Sidi Ifni non consolidé dans les sources officielles consultées.',
    sampleNumber: '16405',
    sampleArabic: 'ب',
    sampleLatin: 'B',
    svgPath: 'M168,244 L224,254 L208,292 L124,296 L132,262 Z',
    labelX: 174,
    labelY: 274,
    calloutSide: 'right',
    calloutY: 368,
  },
  {
    id: 'laayoune-sakia-el-hamra',
    name: 'Laâyoune-Sakia El Hamra',
    nameAr: 'العيون - الساقية الحمراء',
    capital: 'Laâyoune',
    prefectureCode: 68,
    codeRangeNote: '68 Laâyoune · 63 Es-Semara · 69 Boujdour',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 68 corroboré pour Laâyoune (69 Boujdour).',
    sampleNumber: '14880',
    sampleArabic: 'د',
    sampleLatin: 'D',
    svgPath: 'M124,296 L208,292 L182,350 L82,356 L98,318 Z',
    labelX: 145,
    labelY: 326,
    calloutSide: 'left',
    calloutY: 396,
  },
  {
    id: 'dakhla-oued-ed-dahab',
    name: 'Dakhla-Oued Ed-Dahab',
    nameAr: 'الداخلة - وادي الذهب',
    capital: 'Oued Ed-Dahab (Dakhla)',
    prefectureCode: 70,
    codeRangeNote: '70 Oued Ed-Dahab · 71 Aousserd',
    verificationStatus: 'verified',
    sourceLabel: 'Sources publiques concordantes',
    sourceNote: 'Code 70 corroboré pour Dakhla / Oued Ed-Dahab.',
    sampleNumber: '11290',
    sampleArabic: 'هـ',
    sampleLatin: 'H',
    svgPath: 'M82,356 L182,350 L166,432 L46,438 L66,392 Z',
    labelX: 120,
    labelY: 398,
    calloutSide: 'right',
    calloutY: 428,
  },
];

export const REGULATORY_SOURCES: RegulatorySource[] = [
  {
    id: 'arrete-640-26',
    title: 'Arrêté ministériel n° 640.26',
    reference: 'Signé le 26 mars 2026 · BO n° 7531 du 3 août 2026',
    date: '03/08/2026',
    authority: 'Ministère du Transport et de la Logistique',
    status: 'verified',
    scope:
      'Modèle unifié national/international : fond blanc rétroréfléchissant, caractères noirs en relief, sigle « MA » intégré, lettre arabe doublée de son équivalent latin. Dimensions 520×110 mm (1 ligne), 300×210 mm (2 lignes), 180×200 mm (cyclomoteurs).',
  },
  {
    id: 'narsa-clarification-2026',
    title: 'Mise au point officielle NARSA — Échéance 31/12/2026',
    reference: 'Communiqué de presse relayé (Hespress / LeBrief / MAP News)',
    date: '2026',
    authority: 'NARSA (Agence Nationale de la Sécurité Routière)',
    status: 'verified',
    scope:
      'L’échéance du 31/12/2026 concerne uniquement les véhicules utilisés pour la circulation internationale portant d’anciennes plaques avec lettres latines et MA séparé. Les véhicules circulant uniquement au Maroc remplacent leurs plaques lors de la première mutation (cession).',
  },
  {
    id: 'prefecture-codes-table',
    title: 'Table des codes préfectures & provinces (1 à 87)',
    reference: 'Cross-référence Wikipedia / LicensePlateMania / Loccor',
    date: '2026',
    authority: 'Sources publiques secondaires (annexe PDF BO à intégrer)',
    status: 'unverified',
    scope:
      'Les chefs-lieux principaux (1, 6, 15, 26, 33, 40, 48, 61, 68, 70) sont concordants. Les codes créés récemment (78–87) présentent des divergences et sont signalés [NON VÉRIFIÉ / À VALIDER].',
  },
  {
    id: 'loi-09-08',
    title: 'Loi n° 09-08 — Protection des données personnelles',
    reference: 'CNDP — Royaume du Maroc',
    date: 'En vigueur',
    authority: 'CNDP',
    status: 'verified',
    scope:
      'Encadre la collecte, le chiffrement, l’accès restreint (RBAC) et la suppression des copies de Carte Grise transmises pour vérification KYC.',
  },
];

export const LEGACY_AUDIT_FINDINGS: AuditFinding[] = [
  {
    category: 'Positionnement & Parcours',
    observation:
      'blakty.com propose la commande en ligne de plaques voiture/moto avec saisie d’immatriculation, coordonnées et dépôt obligatoire de la Carte Grise.',
    type: 'Vérifié',
    impact: 'Élevé',
    recommendation:
      'Conserver ce flux éprouvé tout en ajoutant un aperçu temps réel fidèle à l’Arrêté n° 640.26 et un statut de vérification clair.',
  },
  {
    category: 'Identité visuelle & Confiance',
    observation:
      'L’ancienne direction graphique utilisant du bleu générique et une photo de voiture générique affaiblit la singularité de la marque.',
    type: 'Vérifié',
    impact: 'Élevé',
    recommendation:
      'Basculer vers une identité Orientale & Marocaine (Bourgogne, Terre Cuite, Sable/Ivoire, Noyer, Laiton, ZÉRO bleu) avec la carte interactive du Maroc en hero.',
  },
  {
    category: 'Exactitude réglementaire',
    observation:
      'L’ancien bandeau d’urgence laissait entendre un remplacement obligatoire pour tous au 31/12/2026 ; certains codes préfectures 83–89 étaient fictifs.',
    type: 'Vérifié',
    impact: 'Élevé',
    recommendation:
      'Corriger la portée exacte (international uniquement au 31/12/2026) et versionner les données avec statut verified / unverified.',
  },
  {
    category: 'Gouvernance tarifaire',
    observation:
      'Les tarifs étaient codés en dur dans les composants frontend sans historique ni verrouillage de prix par commande.',
    type: 'Vérifié',
    impact: 'Élevé',
    recommendation:
      'Centraliser tous les tarifs dans Administration → Gestion des Prix avec date d’effet, historique et immuabilité des commandes passées.',
  },
  {
    category: 'Données commerciales & stocks',
    observation:
      'Les coûts d’achat fournisseurs, MOQ et marges accessoires ne sont pas encore contractualisés avec des devis signés.',
    type: 'Hypothèse',
    impact: 'Moyen',
    recommendation:
      'Afficher clairement les statuts [ESTIMÉ / À CONFIRMER] avant tout lancement dropshipping en production.',
  },
];

export const ACCESSORY_RESEARCH_MATRIX: AccessoryResearchRow[] = [
  {
    sku: 'OF-RIV-UNI-04',
    product: 'Kit 4 rivets expansibles + caches noirs/blancs',
    category: 'Automobile',
    supplierStatus: '[À CONFIRMER] Grossiste quincaillerie Oujda/Casa',
    purchaseCostDh: 'Est. 8–12 DH',
    retailPriceDh: 29,
    grossMarginEst: 'Est. 58–72 %',
    deliveryEst: 'Est. 24–48h',
    complianceStatus: 'Conforme (non masquant)',
    priority: 'P0',
    notes: 'Indispensable réglementairement pour la fixation inamovible.',
  },
  {
    sku: 'CA-SUP-CARB-520',
    product: 'Support de plaque anti-vibration 520×110 mm',
    category: 'Automobile',
    supplierStatus: '[À CONFIRMER] Importateur accessoires Casa',
    purchaseCostDh: 'Est. 28–38 DH',
    retailPriceDh: 79,
    grossMarginEst: 'Est. 52–64 %',
    deliveryEst: 'Est. 24–48h',
    complianceStatus: 'Conforme (non masquant)',
    priority: 'P0',
    notes: 'Vérifier que la bordure ne couvre ni le « MA » ni les caractères.',
  },
  {
    sku: 'AMF-CG-EMR-59',
    product: 'Étui cuir / simili porte Carte Grise & Assurance',
    category: 'Automobile',
    supplierStatus: '[À CONFIRMER] Atelier maroquinerie Fès',
    purchaseCostDh: 'Est. 20–26 DH',
    retailPriceDh: 59,
    grossMarginEst: 'Est. 56–66 %',
    deliveryEst: 'Est. 48h',
    complianceStatus: 'Conforme (non masquant)',
    priority: 'P0',
    notes: 'Forte valeur perçue, idéal en cross-sell post-KYC.',
  },
  {
    sku: 'TM-INOX-304-S',
    product: 'Cadre inox 304 brossé 520×110 mm',
    category: 'Automobile',
    supplierStatus: '[À CONFIRMER] Fournisseur Tanger',
    purchaseCostDh: 'Est. 50–65 DH',
    retailPriceDh: 119,
    grossMarginEst: 'Est. 45–58 %',
    deliveryEst: 'Est. 48h',
    complianceStatus: 'À vérifier techniquement',
    priority: 'P1',
    notes: 'Exiger un test terrain anti-reflet et non-occultation avant P0.',
  },
  {
    sku: 'CA-LED-12V-PAIR',
    product: 'Kit éclairage de plaque LED blanc 12V IP67',
    category: 'Automobile',
    supplierStatus: '[À CONFIRMER] Distributeur électrique Casa',
    purchaseCostDh: 'Est. 32–42 DH',
    retailPriceDh: 89,
    grossMarginEst: 'Est. 53–64 %',
    deliveryEst: 'Est. 24–48h',
    complianceStatus: 'À vérifier techniquement',
    priority: 'P1',
    notes: 'Lumière blanche uniquement, anti-éblouissement (visite technique).',
  },
  {
    sku: 'OF-TAPE-ACR-3M',
    product: 'Adhésif mousse acrylique double-face extérieur',
    category: 'Professionnel',
    supplierStatus: '[À CONFIRMER] Quincaillerie industrielle',
    purchaseCostDh: 'Est. 14–19 DH',
    retailPriceDh: 39,
    grossMarginEst: 'Est. 51–64 %',
    deliveryEst: 'Est. 24–48h',
    complianceStatus: 'À vérifier techniquement',
    priority: 'P2',
    notes: 'Complément anti-vibration uniquement — ne remplace pas les rivets.',
  },
  {
    sku: 'PRO-PACK-FLEET-25',
    product: 'Pack atelier flotte : 100 rivets + pinces & pochettes',
    category: 'Professionnel',
    supplierStatus: '[NON SOURCÉ — ROADMAP B2B]',
    purchaseCostDh: 'À chiffrer',
    retailPriceDh: 290,
    grossMarginEst: 'À valider',
    deliveryEst: 'Sur devis',
    complianceStatus: 'Conforme (non masquant)',
    priority: 'P2',
    notes: 'Réservé à la Phase 2 (garages, loueurs LCD/LLD).',
  },
];

export const KYC_SERVER_SECURITY_SPEC = [
  {
    layer: 'Validation serveur des fichiers',
    status: 'Requis avant production',
    detail:
      'Vérifier les magic bytes MIME (JPG, PNG, PDF uniquement), limiter la taille (≤ 10 Mo), renommer avec UUID aléatoire et exécuter un scan antivirus (ClamAV / service cloud) avant stockage.',
  },
  {
    layer: 'Stockage privé hors répertoire public',
    status: 'Requis avant production',
    detail:
      'Enregistrer les Cartes Grises dans un bucket privé chiffré AES-256 sans URL publique. Accès uniquement via URL signée temporaire (≤ 5 min).',
  },
  {
    layer: 'Contrôle d’accès RBAC Admin',
    status: 'Requis avant production',
    detail:
      'Authentification forte (MFA) avec rôles distincts : admin_global, agent_kyc (lecture CG uniquement), gestionnaire_prix, support_client.',
  },
  {
    layer: 'Journal d’audit immuable (Loi 09-08)',
    status: 'Prototypé côté client (MVP)',
    detail:
      'Toute consultation, validation, rejet, modification tarifaire ou purge KYC doit être journalisée côté serveur en mode append-only.',
  },
];

export const REGULATORY_JSON_EXPORT = JSON.stringify(
  {
    schemaVersion: REGULATORY_VERSION,
    notice:
      'Données compilées depuis des sources publiques. Validation PDF finale Bulletin Officiel n° 7531 & annexe NARSA requise avant mise en production.',
    sources: REGULATORY_SOURCES,
    plateSpecs: {
      carFrontMm: '520 × 110',
      carRearMm: '300 × 210',
      motoMm: '180 × 200',
      background: 'Blanc rétroréfléchissant',
      characters: 'Noir en relief, double alphabet arabe + latin',
      maIdentifier: 'Intégré directement sur la plaque (sans autocollant séparé)',
      deadline2026Scope:
        '31/12/2026 applicable aux véhicules circulant à l’international uniquement',
    },
    regions: MOROCCO_REGIONS_12.map((r) => ({
      id: r.id,
      name: r.name,
      capital: r.capital,
      prefectureCode: r.prefectureCode,
      codeRangeNote: r.codeRangeNote,
      verificationStatus: r.verificationStatus,
      sourceLabel: r.sourceLabel,
    })),
  },
  null,
  2
);
