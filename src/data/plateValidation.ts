import { ARABIC_SERIES_LETTERS, MOROCCO_PREFECTURES } from './moroccoData.ts';
import { OrderTrackingStatus, PlateConfig, PlateFormatId, SpecialPlateKind } from '../types/order.ts';
import {
  evaluatePlateCompliance,
  type ComplianceVerificationState,
} from '../../packages/contracts/compliance.ts';

export interface PlateGeometrySpec {
  id: PlateFormatId;
  widthMm: number;
  heightMm: number;
  aspectRatio: number;
  lines: 1 | 2;
  sourceRef: string;
  verificationStatus: 'verified' | 'unverified';
}

export const PLATE_GEOMETRY_SPECS: Record<PlateFormatId, PlateGeometrySpec> = {
  'car-front': {
    id: 'car-front',
    widthMm: 520,
    heightMm: 110,
    aspectRatio: 520 / 110,
    lines: 1,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026)',
    verificationStatus: 'verified',
  },
  'car-rear': {
    id: 'car-rear',
    widthMm: 300,
    heightMm: 210,
    aspectRatio: 300 / 210,
    lines: 2,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026)',
    verificationStatus: 'verified',
  },
  moto: {
    id: 'moto',
    widthMm: 180,
    heightMm: 200,
    aspectRatio: 180 / 200,
    lines: 2,
    sourceRef: 'Arrêté n° 640.26 — cyclomoteurs / 2-3 roues (effet 01/01/2027)',
    verificationStatus: 'verified',
  },
  special: {
    id: 'special',
    widthMm: 520,
    heightMm: 110,
    aspectRatio: 520 / 110,
    lines: 1,
    sourceRef: 'Annexe technique spéciale à confirmer sur Bulletin Officiel',
    verificationStatus: 'unverified',
  },
};

export interface PlateColorSpec {
  bgStart: string;
  bgEnd: string;
  borderStroke: string;
  ink: string;
  mutedInk: string;
  divider: string;
  innerRule: string;
  label: string;
  verificationStatus: 'verified' | 'unverified';
  warningNote?: string;
}

export function getPlateColorSpec(
  format: PlateFormatId,
  specialKind: SpecialPlateKind
): PlateColorSpec {
  if (format === 'special' && specialKind === 'remorque') {
    // Réglementation marocaine : remorques PTAC > 750 kg = fond rouge, caractères blancs
    return {
      bgStart: '#A61E24',
      bgEnd: '#85161B',
      borderStroke: '#FFFFFF',
      ink: '#FFFFFF',
      mutedInk: '#F4D9DA',
      divider: '#FFFFFF',
      innerRule: '#F4D9DA',
      label: 'Remorque > 750 kg · Fond rouge / caractères blancs',
      verificationStatus: 'verified',
    };
  }

  if (format === 'special' && specialKind === 'w18') {
    // Série professionnelle garages / concessionnaires : spécifications graphiques exactes à confirmer annexe BO
    return {
      bgStart: '#FFFFFF',
      bgEnd: '#F2EFE8',
      borderStroke: '#7A1F2B',
      ink: '#7A1F2B',
      mutedInk: '#5A4F48',
      divider: '#7A1F2B',
      innerRule: '#C9B99C',
      label: 'Série W18 (pro) · Visuel illustratif à valider annexe BO',
      verificationStatus: 'unverified',
      warningNote:
        'Rendu graphique W18 indicatif : vérifier le modèle exact sur l’annexe officielle avant fabrication.',
    };
  }

  if (format === 'special' && specialKind === 'collection') {
    // Aucun texte réglementaire marocain vérifié ne prescrit un fond noir/laiton de collection
    return {
      bgStart: '#231E1B',
      bgEnd: '#171311',
      borderStroke: '#A68446',
      ink: '#F8F4EC',
      mutedInk: '#DEC79D',
      divider: '#A68446',
      innerRule: '#A68446',
      label: 'Collection · Aperçu illustratif non homologué',
      verificationStatus: 'unverified',
      warningNote:
        'Aucun texte officiel vérifié n’autorise ce rendu noir/or sur voie publique marocaine.',
    };
  }

  // Série normale unifiée (Arrêté n° 640.26) : fond blanc rétroréfléchissant, caractères noirs en relief
  return {
    bgStart: '#FFFFFF',
    bgEnd: '#F1EFEA',
    borderStroke: '#1A1715',
    ink: '#161311',
    mutedInk: '#3D3733',
    divider: '#1A1715',
    innerRule: '#C9B99C',
    label: 'Série normale unifiée · Fond blanc / caractères noirs',
    verificationStatus: 'verified',
  };
}

export interface PlateValidationResult {
  valid: boolean;
  complianceStatus: ComplianceVerificationState;
  productionAllowed: boolean;
  errors: string[];
  warnings: string[];
  latinEquivalent: string;
  prefectureName: string;
}

export function validatePlateConfig(config: PlateConfig): PlateValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!/^\d{1,5}$/.test(config.number)) {
    errors.push('Le numéro d’ordre doit contenir uniquement 1 à 5 chiffres.');
  } else {
    const numVal = Number(config.number);
    if (numVal < 1 || numVal > 99999) {
      errors.push('Le numéro d’ordre doit être compris entre 1 et 99 999.');
    }
  }

  const letter = ARABIC_SERIES_LETTERS.find((l) => l.arabic === config.arabicLetter);
  if (!letter) {
    errors.push(`Lettre de série non reconnue : ${config.arabicLetter}.`);
  } else if (letter.verificationStatus === 'unverified') {
    warnings.push(
      `Correspondance ${letter.arabic} ↔ ${letter.latin} citée dans la presse mais à confirmer sur l’annexe PDF du BO n° 7531.`
    );
  }

  const prefecture = MOROCCO_PREFECTURES.find((p) => p.code === config.prefectureCode);
  if (!prefecture) {
    errors.push(`Code préfecture/province non référencé : ${config.prefectureCode}.`);
  } else if (prefecture.verificationStatus === 'unverified') {
    warnings.push(
      `Code préfecture ${prefecture.code} (${prefecture.name}) marqué [NON VÉRIFIÉ / À VALIDER].`
    );
  }

  if (config.format === 'moto' && config.quantityMode === 'pair') {
    errors.push('Le format Moto / Cyclomoteur (180×200 mm) ne se commande pas en paire voiture.');
  }

  const colorSpec = getPlateColorSpec(config.format, config.specialKind);
  if (colorSpec.warningNote) {
    warnings.push(colorSpec.warningNote);
  }

  const compliance = evaluatePlateCompliance({
    format: config.format,
    specialKind: config.specialKind,
    quantityMode: config.quantityMode,
    number: config.number,
    letterVerificationStatus: letter?.verificationStatus,
    prefectureVerificationStatus: prefecture?.verificationStatus,
  });

  return {
    valid: errors.length === 0,
    complianceStatus: compliance.state,
    productionAllowed: compliance.productionAllowed && errors.length === 0,
    errors,
    warnings,
    latinEquivalent: letter?.latin ?? '',
    prefectureName: prefecture?.name ?? 'Inconnu',
  };
}

export interface KycFileMeta {
  name: string;
  type: string;
  size: number;
}

export const MAX_KYC_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_KYC_MIMES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_KYC_EXTS = new Set(['.jpg', '.jpeg', '.png', '.pdf']);

export function validateKycUploadFile(file: KycFileMeta): {
  valid: boolean;
  error: string | null;
  kind: 'image' | 'pdf' | null;
} {
  if (!file.name || file.size <= 0) {
    return { valid: false, error: 'Le fichier est vide ou invalide.', kind: null };
  }
  if (file.size > MAX_KYC_FILE_BYTES) {
    return { valid: false, error: 'Taille maximale dépassée (10 Mo max).', kind: null };
  }
  const lowerName = file.name.toLowerCase();
  const ext = lowerName.includes('.') ? lowerName.slice(lowerName.lastIndexOf('.')) : '';
  const mimeOk = file.type ? ALLOWED_KYC_MIMES.has(file.type.toLowerCase()) : false;
  const extOk = ALLOWED_KYC_EXTS.has(ext);

  if (!mimeOk && !extOk) {
    return {
      valid: false,
      error: 'Format non autorisé. Utilisez JPG, PNG ou PDF uniquement.',
      kind: null,
    };
  }
  if (file.type && !mimeOk) {
    return {
      valid: false,
      error: 'Type MIME incohérent avec le format autorisé (JPG, PNG, PDF).',
      kind: null,
    };
  }
  const isPdf = file.type.toLowerCase() === 'application/pdf' || ext === '.pdf';
  return { valid: true, error: null, kind: isPdf ? 'pdf' : 'image' };
}

const ALLOWED_TRANSITIONS: Record<OrderTrackingStatus, OrderTrackingStatus[]> = {
  received: ['kyc_validated', 'rejected', 'cancelled'],
  kyc_validated: ['production', 'rejected', 'cancelled'],
  production: ['shipped', 'installation_scheduled', 'cancelled'],
  shipped: ['delivered', 'installation_scheduled'],
  installation_scheduled: ['delivered', 'cancelled'],
  delivered: [],
  rejected: ['received', 'cancelled'],
  cancelled: [],
};

export function isValidStatusTransition(
  from: OrderTrackingStatus,
  to: OrderTrackingStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
