export interface ColorToken {
  name: string;
  family: 'Identité Orientale' | 'Neutres Architecturaux' | 'Noyer Sombre' | 'Statut';
  hex: string;
  rgb: string;
  cssVar: string;
  tailwindClass: string;
  usage: string;
  contrastOnIvory: string;
  contrastOnWhite: string;
  contrastOnNight: string;
  textDark: boolean;
}

export interface ArabicLetter {
  arabic: string;
  latin: string;
  nameFr: string;
  description: string;
  verificationStatus: 'verified' | 'unverified';
}

export interface Prefecture {
  code: number;
  name: string;
  region: string;
  verificationStatus: 'verified' | 'unverified';
  source: string;
}

/**
 * Silhouette vectorielle raffinée du Royaume du Maroc (extraite de geoBoundaries ADM1, normalisée ~0..39 × 0..42)
 */
export const MOROCCO_MAP_PATH =
  'M28.2 0.2L30.2 2.4L34.4 2.5L36.8 3.6L37.4 7.8L38.9 10L34.2 12L32.8 14.3L28.6 18.2L20.5 20.5L20.5 28.2L12.3 28.2L12.3 34.4L9.7 36.6L10 40.5L0.4 40.5L0 41.8L1.2 37.8L3.4 33.8L5.8 30.2L7.4 26.8L10.4 23.2L14.2 20.6L17.6 17.8L18.2 13.2L20.4 8.8L25.2 5.2Z';

/**
 * Palette BLAKTY v3.0 — Identité Orientale & Marocaine (STRICTEMENT ZÉRO BLEU)
 */
export const BLAKTY_COLORS: ColorToken[] = [
  {
    name: 'Bourgogne Impérial',
    family: 'Identité Orientale',
    hex: '#7A1F2B',
    rgb: '122, 31, 43',
    cssVar: '--bk-burgundy',
    tailwindClass: 'bg-burgundy / text-burgundy',
    usage: 'Accent principal de marque, CTA majeurs, bandeau emblème du logo, mise en avant régionale.',
    contrastOnIvory: '8.4:1 AAA',
    contrastOnWhite: '9.2:1 AAA',
    contrastOnNight: '2.1:1',
    textDark: false,
  },
  {
    name: 'Terre Cuite Artisanat',
    family: 'Identité Orientale',
    hex: '#A85334',
    rgb: '168, 83, 52',
    cssVar: '--bk-terracotta',
    tailwindClass: 'bg-terracotta / text-terracotta',
    usage: 'Accent secondaire chaleureux, alertes à vérifier [NON VÉRIFIÉ], repères d’emboutissage et artisanat.',
    contrastOnIvory: '4.9:1 AA',
    contrastOnWhite: '5.3:1 AA',
    contrastOnNight: '3.6:1',
    textDark: false,
  },
  {
    name: 'Laiton Brossé (Or Doux)',
    family: 'Identité Orientale',
    hex: '#A68446',
    rgb: '166, 132, 70',
    cssVar: '--bk-brass',
    tailwindClass: 'border-brass / bg-brass',
    usage: 'Filets fins, bordures d’authenticité, contours sur fond Noyer Sombre.',
    contrastOnIvory: '3.1:1 (UI)',
    contrastOnWhite: '3.3:1 (UI)',
    contrastOnNight: '5.7:1 AA+',
    textDark: true,
  },
  {
    name: 'Laiton Texte',
    family: 'Identité Orientale',
    hex: '#7E622E',
    rgb: '126, 98, 46',
    cssVar: '--bk-brass-text',
    tailwindClass: 'text-brass-text',
    usage: 'Surtitres éditoriaux, badges discrets et mentions de version sur fond ivoire.',
    contrastOnIvory: '5.2:1 AA',
    contrastOnWhite: '5.7:1 AA+',
    contrastOnNight: '3.4:1',
    textDark: false,
  },
  {
    name: 'Ivoire Architectural',
    family: 'Neutres Architecturaux',
    hex: '#F8F4EC',
    rgb: '248, 244, 236',
    cssVar: '--bk-ivory',
    tailwindClass: 'bg-ivory',
    usage: 'Canevas principal lumineux inspiré des pierres calcaires et archives officielles.',
    contrastOnIvory: '1.0:1',
    contrastOnWhite: '1.08:1',
    contrastOnNight: '15.4:1 AAA',
    textDark: true,
  },
  {
    name: 'Sable Doux',
    family: 'Neutres Architecturaux',
    hex: '#EFE8DA',
    rgb: '239, 232, 218',
    cssVar: '--bk-sand',
    tailwindClass: 'bg-sand',
    usage: 'Surfaces de formulaires, scènes de carte régionale et panneaux documentaires.',
    contrastOnIvory: '1.1:1',
    contrastOnWhite: '1.2:1',
    contrastOnNight: '14.1:1 AAA',
    textDark: true,
  },
  {
    name: 'Charbon Profond',
    family: 'Neutres Architecturaux',
    hex: '#231E1B',
    rgb: '35, 30, 27',
    cssVar: '--bk-charcoal',
    tailwindClass: 'text-charcoal',
    usage: 'Titres, caractères de plaques en relief, textes principaux à contraste maximal.',
    contrastOnIvory: '14.9:1 AAA',
    contrastOnWhite: '16.4:1 AAA',
    contrastOnNight: '1.07:1',
    textDark: false,
  },
  {
    name: 'Pierre Chaude',
    family: 'Neutres Architecturaux',
    hex: '#5A4F48',
    rgb: '90, 79, 72',
    cssVar: '--bk-stone',
    tailwindClass: 'text-stone',
    usage: 'Textes secondaires, légendes réglementaires et notes de source.',
    contrastOnIvory: '7.1:1 AAA',
    contrastOnWhite: '7.7:1 AAA',
    contrastOnNight: '2.5:1',
    textDark: false,
  },
  {
    name: 'Noyer Foncé (Terre Brune)',
    family: 'Noyer Sombre',
    hex: '#1E1714',
    rgb: '30, 23, 20',
    cssVar: '--bk-walnut',
    tailwindClass: 'dark:bg-walnut',
    usage: 'Canevas du mode sombre, barre latérale Back-Office et cartes institutionnelles.',
    contrastOnIvory: '15.4:1 AAA',
    contrastOnWhite: '16.9:1 AAA',
    contrastOnNight: '1.0:1',
    textDark: false,
  },
  {
    name: 'Olive Atlas (Statut)',
    family: 'Statut',
    hex: '#3B5B40',
    rgb: '59, 91, 64',
    cssVar: '--bk-olive',
    tailwindClass: 'bg-olive / text-olive',
    usage: 'Validation KYC, conformité vérifiée et statuts de livraison réussie (zéro bleu).',
    contrastOnIvory: '6.8:1 AAA',
    contrastOnWhite: '7.4:1 AAA',
    contrastOnNight: '2.6:1',
    textDark: false,
  },
];

export const PALETTE_CHANGELOG = [
  {
    version: 'v3.0',
    date: 'Décembre 2026',
    title: 'Identité Orientale Marocaine — Suppression totale du bleu',
    changes: [
      'Retrait intégral du bleu (#1D4ED8 / #2563EB / teal) dans l’UI, les logos, les badges et les extraits de code.',
      'Adoption d’une palette architecturale : Bourgogne Impérial (#7A1F2B), Terre Cuite (#A85334), Laiton (#A68446), Ivoire (#F8F4EC), Noyer Foncé (#1E1714) et Olive Atlas (#3B5B40).',
      'Alignement du rendu de plaque sur l’Arrêté n° 640.26 (BO n° 7531) : fond blanc rétroréfléchissant, MA noir intégré, double alphabet arabe + latin.',
      'Versionnement des données préfectures avec retrait des codes fictifs 83–89 et statut verified / unverified.',
    ],
  },
  {
    version: 'v2.0',
    date: 'Décembre 2026',
    title: 'Transition institutionnelle',
    changes: [
      'Remplacement du noir générique par une interface claire documentaire.',
    ],
  },
];

export const ARABIC_SERIES_LETTERS: ArabicLetter[] = [
  // 7 lettres principales concordantes (TelQuel, LeDesk, Wikipedia, Wadifa-info)
  { arabic: 'أ', latin: 'A', nameFr: 'Alif', description: 'Série principale véhicules particuliers', verificationStatus: 'verified' },
  { arabic: 'ب', latin: 'B', nameFr: 'Ba', description: 'Véhicules particuliers', verificationStatus: 'verified' },
  { arabic: 'د', latin: 'D', nameFr: 'Dal', description: 'Véhicules particuliers', verificationStatus: 'verified' },
  { arabic: 'هـ', latin: 'H', nameFr: 'Ha', description: 'Véhicules particuliers', verificationStatus: 'verified' },
  { arabic: 'و', latin: 'E', nameFr: 'Waw', description: 'Équivalent latin E (évite confusion avec WW/W18)', verificationStatus: 'verified' },
  { arabic: 'ط', latin: 'T', nameFr: 'Ta', description: 'Véhicules particuliers & utilitaires', verificationStatus: 'verified' },
  { arabic: 'ي', latin: 'Y', nameFr: 'Ya', description: 'Série d’immatriculation', verificationStatus: 'verified' },
  // Lettres secondaires citées dans la presse — à confirmer sur l'annexe PDF officielle du BO n° 7531
  { arabic: 'ك', latin: 'K', nameFr: 'Kaf', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'ل', latin: 'L', nameFr: 'Lam', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'م', latin: 'M', nameFr: 'Mim', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'ن', latin: 'N', nameFr: 'Nun', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'ص', latin: 'C', nameFr: 'Sad', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'ف', latin: 'F', nameFr: 'Fa', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'ر', latin: 'R', nameFr: 'Ra', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
  { arabic: 'س', latin: 'S', nameFr: 'Sin', description: 'Lettre secondaire (à confirmer annexe BO)', verificationStatus: 'unverified' },
];

/**
 * Table des préfectures & provinces issue des sources publiques consultées (Wikipedia / LicensePlateMania / Loccor).
 * Aucun code inventé (les anciens codes fictifs 88/89 ont été retirés).
 * Statut 'unverified' pour tout code récent ou présentant une divergence entre tables publiques.
 */
export const MOROCCO_PREFECTURES: Prefecture[] = [
  { code: 1, name: 'Rabat', region: 'Rabat-Salé-Kénitra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 2, name: 'Salé', region: 'Rabat-Salé-Kénitra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 3, name: 'Salé-Jdida', region: 'Rabat-Salé-Kénitra', verificationStatus: 'unverified', source: 'Divergence tables secondaires' },
  { code: 4, name: 'Skhirate-Témara', region: 'Rabat-Salé-Kénitra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 5, name: 'Khémisset', region: 'Rabat-Salé-Kénitra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 6, name: 'Casablanca-Anfa', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 7, name: 'Aïn Sebaâ-Hay Mohammadi', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 8, name: 'Hay Hassani', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 9, name: 'Ben M’Sik', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 10, name: 'Moulay Rachid', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 11, name: 'Al Fida-Mers Sultan', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 12, name: 'Méchouar Casablanca', region: 'Casablanca-Settat', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 13, name: 'Sidi Bernoussi', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 14, name: 'Mohammédia', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 15, name: 'Fès-Jdid', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 16, name: 'Fès-Médina', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 17, name: 'Zouagha-Moulay Yacoub', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 18, name: 'Séfrou', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 19, name: 'Boulemane', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 20, name: 'Meknès', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 21, name: 'Meknès (Al Ismaïlia)', region: 'Fès-Meknès', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 22, name: 'El Hajeb', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 23, name: 'Ifrane', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 24, name: 'Khénifra', region: 'Béni Mellal-Khénifra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 25, name: 'Errachidia', region: 'Drâa-Tafilalet', verificationStatus: 'unverified', source: 'À valider BO / NARSA' },
  { code: 26, name: 'Marrakech-Ménara', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 27, name: 'Marrakech-Médina', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 28, name: 'Sidi Youssef Ben Ali', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 29, name: 'Al Haouz', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 30, name: 'Chichaoua', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 31, name: 'El Kelâa des Sraghna', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 32, name: 'Essaouira', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 33, name: 'Agadir-Ida-Outanane', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 34, name: 'Inezgane-Aït Melloul', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 35, name: 'Chtouka-Aït Baha', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 36, name: 'Taroudannt', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 37, name: 'Tiznit', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 38, name: 'Ouarzazate', region: 'Drâa-Tafilalet', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 39, name: 'Zagora', region: 'Drâa-Tafilalet', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 40, name: 'Tanger-Asilah', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 41, name: 'Fahs-Anjra', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 42, name: 'Larache', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 43, name: 'Chefchaouen', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 44, name: 'Tétouan', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 45, name: 'Al Hoceïma', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 46, name: 'Taza', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 47, name: 'Taounate', region: 'Fès-Meknès', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 48, name: 'Oujda-Angad', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 49, name: 'Berkane', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 50, name: 'Nador', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 51, name: 'Taourirt', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 52, name: 'Jerada', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 53, name: 'Figuig', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 54, name: 'Safi', region: 'Marrakech-Safi', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 55, name: 'El Jadida', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 56, name: 'Settat', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 57, name: 'Khouribga / Sidi Bennour', region: 'Béni Mellal / Casa-Settat', verificationStatus: 'unverified', source: 'Divergence tables secondaires' },
  { code: 58, name: 'Benslimane / Youssoufia', region: 'Casablanca-Settat', verificationStatus: 'unverified', source: 'Divergence tables secondaires' },
  { code: 59, name: 'Kénitra (vérif. Rehamna)', region: 'Rabat-Salé-Kénitra', verificationStatus: 'unverified', source: 'Divergence tables secondaires' },
  { code: 61, name: 'Béni Mellal', region: 'Béni Mellal-Khénifra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 62, name: 'Azilal', region: 'Béni Mellal-Khénifra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 63, name: 'Es-Semara', region: 'Laâyoune-Sakia El Hamra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 64, name: 'Guelmim', region: 'Guelmim-Oued Noun', verificationStatus: 'unverified', source: 'À valider BO / NARSA' },
  { code: 65, name: 'Tan-Tan', region: 'Guelmim-Oued Noun', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 66, name: 'Tata', region: 'Souss-Massa', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 67, name: 'Assa-Zag', region: 'Guelmim-Oued Noun', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 68, name: 'Laâyoune', region: 'Laâyoune-Sakia El Hamra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 69, name: 'Boujdour', region: 'Laâyoune-Sakia El Hamra', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 70, name: 'Oued Ed-Dahab (Dakhla)', region: 'Dakhla-Oued Ed-Dahab', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 71, name: 'Aousserd', region: 'Dakhla-Oued Ed-Dahab', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 72, name: 'Casablanca — Aïn Chock', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 73, name: 'Nouaceur', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 74, name: 'Médiouna', region: 'Casablanca-Settat', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 75, name: 'M’diq-Fnideq', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 76, name: 'Driouch', region: 'L’Oriental', verificationStatus: 'verified', source: 'Registres publics concordants' },
  { code: 77, name: 'Guercif', region: 'L’Oriental', verificationStatus: 'unverified', source: 'Divergence tables secondaires' },
  { code: 81, name: 'Berrechid', region: 'Casablanca-Settat', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 82, name: 'Sidi Slimane', region: 'Rabat-Salé-Kénitra', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 83, name: 'Midelt', region: 'Drâa-Tafilalet', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 85, name: 'Tinghir', region: 'Drâa-Tafilalet', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
  { code: 86, name: 'Ouezzane', region: 'Tanger-Tétouan-Al Hoceïma', verificationStatus: 'unverified', source: 'À valider annexe NARSA' },
];

export const REGULATION_SPECS = [
  {
    label: 'Texte officiel',
    value: 'Arrêté n° 640.26',
    detail: 'BO n° 7531 du 3 août 2026 — Ministère du Transport et de la Logistique',
  },
  {
    label: 'Rendu unifié',
    value: 'Fond blanc · Noir · MA intégré',
    detail: 'Double alphabet arabe + latin sans autocollant ovale séparé',
  },
  {
    label: 'Échéance 31/12/2026',
    value: 'International uniquement',
    detail: 'Les véhicules circulant exclusivement au Maroc attendent la prochaine mutation',
  },
  {
    label: 'Charte BLAKTY v3.0',
    value: 'NO BLUE · Identité Orientale',
    detail: 'Bourgogne #7A1F2B, Terre Cuite #A85334, Ivoire #F8F4EC, Noyer #1E1714, Laiton #A68446',
  },
];
