import {
  findRegionForPrefectureCode,
  getPrefecturesForRegion,
} from './moroccoRegions.ts';
import type { PlateConfig, PlateFormatId } from './types/order.ts';
import type {
  CarteGriseDocStatus,
  CarteGriseDossier,
  CarteGriseFieldKey,
  CarteGriseFields,
  CarteGriseFileRecord,
  CarteGriseOcrExtraction,
  CarteGriseSide,
  DerivedPlateSpec,
  DocumentAuditEntry,
  ExtractedFieldRecord,
  ManualFieldOverride,
  RecipientSnapshot,
  RegionCheckResult,
  RequesterSnapshot,
  VehicleHolderSnapshot,
} from './types/carteGrise.ts';

/**
 * Regulatory override feature flag.
 * Remains strictly FALSE until formal legal confirmation on region/prefecture code
 * override eligibility is obtained (see docs/regulatory/OPEN_REGULATORY_QUESTIONS.md).
 */
export const ALLOW_REGULATORY_OVERRIDE = false;

/**
 * Single source of truth for KYC retention days.
 * Read from server RETENTION_KYC_DAYS env var (TODO_LEGAL pending counsel confirmation).
 * Do NOT hardcode conflicting 30 vs 90 values across client/server modules.
 */
export const DEFAULT_RETENTION_DAYS: number | null = null;
export const RETENTION_LEGAL_STATUS = 'TODO_LEGAL' as const;

export const CARTE_GRISE_FIELD_LABELS_FR: Record<CarteGriseFieldKey, string> = {
  registrationNumber: 'N° d’immatriculation',
  arabicLetter: 'Lettre arabe (série)',
  prefectureCode: 'Code ville / préfecture',
  make: 'Marque',
  modelType: 'Modèle / Type',
  vin: 'N° de châssis (VIN)',
  firstRegistrationDate: '1ère mise en circulation',
  vehicleCategory: 'Catégorie véhicule',
  holderFullName: 'Titulaire (carte grise)',
  holderAddress: 'Adresse du titulaire (non contraignante)',
  administrativeRegionId: 'Région administrative dérivée',
  plateFormatHint: 'Format de plaque déduit',
};

export const CARTE_GRISE_STATUS_META: Record<
  CarteGriseDocStatus,
  { labelFr: string; labelAr: string; badgeClass: string }
> = {
  UPLOADED: {
    labelFr: 'Importé',
    labelAr: 'تم الرفع',
    badgeClass: 'bg-brass/15 text-brass-text dark:text-brass-pale border-brass/45',
  },
  PROCESSING: {
    labelFr: 'Analyse en cours',
    labelAr: 'قيد التحليل',
    badgeClass: 'bg-terracotta/12 text-terracotta dark:text-terracotta-pale border-terracotta/40',
  },
  REVIEW_REQUIRED: {
    labelFr: 'Revue requise',
    labelAr: 'مراجعة مطلوبة',
    badgeClass: 'bg-brass/25 text-brass-deep dark:text-brass-pale border-brass/60',
  },
  VERIFIED: {
    labelFr: 'Vérifié',
    labelAr: 'تم التحقق',
    badgeClass: 'bg-olive/15 text-olive dark:text-olive-light border-olive/45',
  },
  REJECTED: {
    labelFr: 'Rejeté',
    labelAr: 'مرفوض',
    badgeClass: 'bg-burgundy/12 text-burgundy dark:text-alert-soft border-burgundy/40',
  },
  REPLACED: {
    labelFr: 'Remplacé',
    labelAr: 'مُستبدل',
    badgeClass: 'bg-sand text-stone dark:bg-walnut dark:text-sand-soft border-sand-strong',
  },
};

export const VALID_CARTE_GRISE_TRANSITIONS: Record<CarteGriseDocStatus, CarteGriseDocStatus[]> = {
  UPLOADED: ['PROCESSING', 'REVIEW_REQUIRED', 'REJECTED', 'REPLACED'],
  PROCESSING: ['REVIEW_REQUIRED', 'REJECTED', 'REPLACED'],
  REVIEW_REQUIRED: ['VERIFIED', 'REJECTED', 'REPLACED'],
  VERIFIED: ['REPLACED'],
  REJECTED: ['REPLACED', 'REVIEW_REQUIRED'],
  REPLACED: [],
};

export function isValidCarteGriseTransition(
  from: CarteGriseDocStatus,
  to: CarteGriseDocStatus
): boolean {
  if (from === to) return true;
  return VALID_CARTE_GRISE_TRANSITIONS[from].includes(to);
}

export function createEmptyCarteGriseFields(): CarteGriseFields {
  return {
    registrationNumber: null,
    arabicLetter: null,
    prefectureCode: null,
    make: null,
    modelType: null,
    vin: null,
    firstRegistrationDate: null,
    vehicleCategory: '',
    holderFullName: null,
    holderAddress: null,
    administrativeRegionId: null,
    plateFormatHint: null,
  };
}

function makeMissingField<T>(reason: string): ExtractedFieldRecord<T> {
  return {
    value: null,
    rawOcrValue: null,
    confidence: 'missing',
    source: 'missing',
    missingReason: reason,
  };
}

/**
 * Honest extraction engine.
 * - Never invents VIN, make, model, holder name, registration date, or plate code.
 * - Only extracts structured numeric hints if explicitly present in a filename
 *   (e.g. `carte-grise-48120-48.pdf`) with `confidence: 'low'`.
 * - An optional `explicitTestPayload` may ONLY be passed by unit tests or an explicit
 *   demo specimen action labeled `MOCK_PILOT_DATA`.
 */
export function runCarteGriseExtraction(params: {
  rectoFileName: string;
  versoFileName?: string | null;
  nowIso?: string;
  explicitSpecimenPayload?: Partial<CarteGriseFields>;
  engineLabel?: string;
}): CarteGriseOcrExtraction {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const id = `ext-${nowIso.replace(/[^0-9]/g, '').slice(0, 14)}`;

  const fields: CarteGriseOcrExtraction['fields'] = {
    registrationNumber: makeMissingField('OCR serveur non actif — saisie ou vérification manuelle requise.'),
    arabicLetter: makeMissingField('Lettre arabe non lue automatiquement.'),
    prefectureCode: makeMissingField('Code ville/préfecture non détecté automatiquement.'),
    make: makeMissingField('Marque non lue automatiquement.'),
    modelType: makeMissingField('Modèle / type non lu automatiquement.'),
    vin: makeMissingField('N° de châssis (VIN) non lu automatiquement.'),
    firstRegistrationDate: makeMissingField('Date de 1ère mise en circulation non lue automatiquement.'),
    vehicleCategory: makeMissingField('Catégorie à confirmer manuellement.'),
    holderFullName: makeMissingField('Titulaire non lu automatiquement.'),
    holderAddress: makeMissingField('Adresse titulaire non lue (ne définit pas le code plaque).'),
    administrativeRegionId: makeMissingField('Aucune région déduite sans code préfecture vérifié.'),
    plateFormatHint: makeMissingField('Format à confirmer selon le véhicule.'),
  };

  if (params.explicitSpecimenPayload) {
    const p = params.explicitSpecimenPayload;
    const set = <K extends CarteGriseFieldKey>(key: K, val: CarteGriseFields[K] | undefined, conf: 'high' | 'medium' | 'low') => {
      if (val !== undefined && val !== null && val !== '') {
        (fields as Record<CarteGriseFieldKey, ExtractedFieldRecord<unknown>>)[key] = {
          value: val,
          rawOcrValue: val,
          confidence: conf,
          source: 'ocr',
        };
      }
    };
    set('registrationNumber', p.registrationNumber, 'high');
    set('arabicLetter', p.arabicLetter, 'medium');
    set('prefectureCode', p.prefectureCode, 'high');
    set('make', p.make, 'high');
    set('modelType', p.modelType, 'medium');
    set('vin', p.vin, 'low'); // intentionally low to showcase review highlighting
    set('firstRegistrationDate', p.firstRegistrationDate, 'high');
    set('vehicleCategory', p.vehicleCategory, 'high');
    set('holderFullName', p.holderFullName, 'medium');
    set('holderAddress', p.holderAddress, 'low');
    if (p.prefectureCode && findRegionForPrefectureCode(p.prefectureCode)) {
      const reg = findRegionForPrefectureCode(p.prefectureCode)!;
      set('administrativeRegionId', reg.id, 'high');
    }
    set('plateFormatHint', p.plateFormatHint, 'high');

    return {
      id,
      engine: params.engineLabel ?? 'SPECIMEN_DEMO_EXTRACTOR',
      ocrAvailable: false,
      status: 'partial',
      extractedAt: nowIso,
      noticeFr:
        'Extraction effectuée à partir du spécimen démo (MOCK_PILOT_DATA). Vérifiez chaque champ et complétez les mentions MISSING / UNREADABLE.',
      noticeAr:
        'تم استخراج معطيات النموذج التجريبي فقط (MOCK_PILOT_DATA). يُرجى مراجعة جميع الخانات واستكمال الحقول الناقصة.',
      fields,
    };
  }

  // Honest local filename hint extraction ONLY — never hallucinates holder/VIN/make/model
  const combinedName = params.rectoFileName || params.versoFileName || '';
  const match = combinedName.match(/(\d{1,5})[-_\s]([1-9]\d?)\.(pdf|jpe?g|png)$/i);
  let extractedCount = 0;

  if (match) {
    const seq = match[1];
    const code = Number(match[2]);
    if (Number(seq) >= 1 && Number(seq) <= 99999) {
      fields.registrationNumber = {
        value: seq,
        rawOcrValue: seq,
        confidence: 'low',
        source: 'ocr',
      };
      extractedCount += 1;
    }
    if (code >= 1 && code <= 86) {
      fields.prefectureCode = {
        value: code,
        rawOcrValue: code,
        confidence: 'low',
        source: 'ocr',
      };
      extractedCount += 1;
      const derivedReg = findRegionForPrefectureCode(code);
      if (derivedReg) {
        fields.administrativeRegionId = {
          value: derivedReg.id,
          rawOcrValue: derivedReg.id,
          confidence: 'low',
          source: 'ocr',
        };
      }
    }
  }

  if (extractedCount > 0) {
    return {
      id,
      engine: params.engineLabel ?? 'FILENAME_HINT_NO_OCR',
      ocrAvailable: false,
      status: 'partial',
      extractedAt: nowIso,
      noticeFr:
        'OCR serveur non actif : seuls les indices explicites du nom de fichier ont été préremplis (confiance limitée). Les autres champs sont marqués MISSING / UNREADABLE et doivent être vérifiés ou saisis.',
      noticeAr:
        'القراءة الآلية (OCR) غير مفعّلة على الخادم حالياً: تم استخراج مؤشرات أولية من اسم الملف فقط. الخانات الأخرى معلّمة بـ MISSING / UNREADABLE ويجب إكمالها.',
      fields,
    };
  }

  return {
    id,
    engine: params.engineLabel ?? 'MANUAL_REQUIRED_NO_OCR',
    ocrAvailable: false,
    status: 'manual_required',
    extractedAt: nowIso,
    noticeFr:
      'Vos documents sont bien importés. Le service OCR serveur n’étant pas activé, aucune valeur n’a été inventée : tous les champs illisibles ou absents sont signalés MISSING / UNREADABLE.',
    noticeAr:
      'تم رفع وثائقكم بنجاح. بما أن خدمة OCR غير مفعّلة، لم يتم اختلاق أي قيمة: الخانات الناقصة أو غير المقروءة معلّمة بـ MISSING / UNREADABLE.',
    fields,
  };
}

export function fieldsFromExtraction(extraction: CarteGriseOcrExtraction): CarteGriseFields {
  return {
    registrationNumber: extraction.fields.registrationNumber.value,
    arabicLetter: extraction.fields.arabicLetter.value,
    prefectureCode: extraction.fields.prefectureCode.value,
    make: extraction.fields.make.value,
    modelType: extraction.fields.modelType.value,
    vin: extraction.fields.vin.value,
    firstRegistrationDate: extraction.fields.firstRegistrationDate.value,
    vehicleCategory: extraction.fields.vehicleCategory.value ?? '',
    holderFullName: extraction.fields.holderFullName.value,
    holderAddress: extraction.fields.holderAddress.value,
    administrativeRegionId: extraction.fields.administrativeRegionId.value,
    plateFormatHint: extraction.fields.plateFormatHint.value,
  };
}

function normValue(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s.length === 0 ? null : s;
}

/**
 * Computes exact side-by-side manual overrides against raw OCR extraction.
 */
export function computeManualFieldDiffs(
  extraction: CarteGriseOcrExtraction,
  reviewed: CarteGriseFields,
  actor: 'customer' | 'operator' = 'customer',
  editedAt: string = new Date().toISOString()
): ManualFieldOverride[] {
  const diffs: ManualFieldOverride[] = [];
  const keys = Object.keys(CARTE_GRISE_FIELD_LABELS_FR) as CarteGriseFieldKey[];
  for (const key of keys) {
    const rawVal = normValue(extraction.fields[key]?.rawOcrValue);
    const nextVal = normValue(reviewed[key]);
    if (rawVal !== nextVal) {
      diffs.push({
        field: key,
        labelFr: CARTE_GRISE_FIELD_LABELS_FR[key],
        ocrValue: rawVal,
        correctedValue: nextVal,
        editedAt,
        actor,
      });
    }
  }
  return diffs;
}

/**
 * Checks consistency between the administrative region/prefecture selected on the Morocco Map
 * and the prefecture code derived from the carte grise.
 *
 * CRITICAL INVARIANTS:
 * - Never silently deduces a legally binding plate code from the holder's street address.
 * - On mismatch, blocks progression unless ALLOW_REGULATORY_OVERRIDE is explicitly enabled
 *   AND an override reason is provided.
 */
export function evaluateRegionConsistency(params: {
  derivedPrefectureCode: number | null;
  selectedRegionId: string;
  selectedPrefectureCode: number | null;
  allowRegulatoryOverride?: boolean;
  overrideReason?: string | null;
  checkedAt?: string;
}): RegionCheckResult {
  const checkedAt = params.checkedAt ?? new Date().toISOString();
  const overrideAllowed = params.allowRegulatoryOverride ?? ALLOW_REGULATORY_OVERRIDE;
  const cleanReason = params.overrideReason?.trim() || null;

  const derivedRegion = params.derivedPrefectureCode
    ? findRegionForPrefectureCode(params.derivedPrefectureCode)
    : null;

  if (!params.derivedPrefectureCode || !derivedRegion) {
    return {
      derivedPrefectureCode: params.derivedPrefectureCode ?? null,
      derivedRegionId: null,
      selectedRegionId: params.selectedRegionId,
      selectedPrefectureCode: params.selectedPrefectureCode,
      status: 'indeterminate',
      blocked: false,
      overrideAllowed,
      overrideApplied: false,
      overrideReason: null,
      messageFr:
        'Code ville non détecté automatiquement sur la carte grise : la région sélectionnée sera obligatoirement vérifiée par un opérateur BLAKTY avant fabrication.',
      messageAr:
        'لم يتم التعرف تلقائياً على رمز المدينة في البطاقة الرمادية: سيتم التحقق من الجهة المختارة من طرف فريق BLAKTY قبل التصنيع.',
      legalBasisNoteFr:
        'Aucune déduction automatique n’est effectuée depuis l’adresse postale du titulaire (règle de correspondance à confirmer juridiquement).',
      checkedAt,
    };
  }

  const prefBelongsToSelectedRegion = params.selectedPrefectureCode
    ? getPrefecturesForRegion(params.selectedRegionId).some(
        (p) => p.code === params.selectedPrefectureCode
      )
    : false;

  const regionMatches = params.selectedRegionId === derivedRegion.id;
  const codeMatches =
    params.selectedPrefectureCode === null
      ? regionMatches
      : params.selectedPrefectureCode === params.derivedPrefectureCode && prefBelongsToSelectedRegion;

  if (regionMatches && codeMatches) {
    return {
      derivedPrefectureCode: params.derivedPrefectureCode,
      derivedRegionId: derivedRegion.id,
      selectedRegionId: params.selectedRegionId,
      selectedPrefectureCode: params.selectedPrefectureCode ?? params.derivedPrefectureCode,
      status: 'match',
      blocked: false,
      overrideAllowed,
      overrideApplied: false,
      overrideReason: null,
      messageFr: `Cohérence confirmée : la région sélectionnée correspond au code ${params.derivedPrefectureCode} détecté sur la carte grise.`,
      messageAr: `تطابق مؤكد: الجهة المختارة تتوافق مع الرمز ${params.derivedPrefectureCode} المستخرج من البطاقة الرمادية.`,
      legalBasisNoteFr:
        'Vérification administrative basée exclusivement sur le code préfecture issu de la carte grise (hors adresse du titulaire).',
      checkedAt,
    };
  }

  const overrideApplied = Boolean(overrideAllowed && cleanReason && cleanReason.length >= 6);

  return {
    derivedPrefectureCode: params.derivedPrefectureCode,
    derivedRegionId: derivedRegion.id,
    selectedRegionId: params.selectedRegionId,
    selectedPrefectureCode: params.selectedPrefectureCode,
    status: 'mismatch',
    blocked: !overrideApplied,
    overrideAllowed,
    overrideApplied,
    overrideReason: overrideApplied ? cleanReason : null,
    messageFr:
      '⚠️ La région sélectionnée ne correspond pas aux informations détectées sur votre carte grise. Vérifiez votre choix avant de continuer.',
    messageAr:
      '⚠️ الجهة المختارة لا تتطابق مع المعلومات المستخرجة من البطاقة الرمادية. يُرجى التحقق من اختياركم قبل المتابعة.',
    legalBasisNoteFr: overrideAllowed
      ? 'Dérogation encadrée activée (motif obligatoire journalisé dans le dossier d’audit).'
      : 'Dérogation désactivée (ALLOW_REGULATORY_OVERRIDE = false) en attente de confirmation juridique — voir docs/regulatory/OPEN_REGULATORY_QUESTIONS.md.',
    checkedAt,
  };
}

/**
 * Guarantees strict separation between vehicleHolder (from carte grise),
 * requester (when different from holder), and optional recipient.
 * NEVER overwrites holder with requester and NEVER auto-blocks because requester != holder.
 */
export function buildSeparatedOrderParties(params: {
  reviewedFields: CarteGriseFields;
  requesterInput: RequesterSnapshot;
  recipientInput?: RecipientSnapshot | null;
}): {
  vehicleHolder: VehicleHolderSnapshot;
  requester: RequesterSnapshot;
  recipient: RecipientSnapshot | null;
} {
  const vehicleHolder: VehicleHolderSnapshot = {
    fullName: params.reviewedFields.holderFullName?.trim() || null,
    address: params.reviewedFields.holderAddress?.trim() || null,
    source: 'carte_grise',
  };

  const requester: RequesterSnapshot = params.requesterInput.isDifferentFromHolder
    ? {
        isDifferentFromHolder: true,
        fullName: params.requesterInput.fullName.trim(),
        phone: params.requesterInput.phone.trim(),
        email: params.requesterInput.email.trim(),
        relationship: params.requesterInput.relationship.trim(),
      }
    : {
        isDifferentFromHolder: false,
        fullName: params.requesterInput.fullName.trim() || vehicleHolder.fullName || '',
        phone: params.requesterInput.phone.trim(),
        email: params.requesterInput.email.trim(),
        relationship: 'titulaire',
      };

  const recipient: RecipientSnapshot | null = params.recipientInput?.isDifferentFromRequester
    ? {
        isDifferentFromRequester: true,
        fullName: params.recipientInput.fullName.trim(),
        phone: params.recipientInput.phone.trim(),
        city: params.recipientInput.city.trim(),
        address: params.recipientInput.address.trim(),
      }
    : null;

  return { vehicleHolder, requester, recipient };
}

/**
 * Strictly derives the plate preview configuration from a validated carte grise record.
 */
export function derivePlateConfigFromDossier(params: {
  dossierId: string | null;
  fields: CarteGriseFields;
  regionCheck: RegionCheckResult;
  baseConfig: PlateConfig;
}): { plateConfig: PlateConfig; spec: DerivedPlateSpec } {
  const { fields, regionCheck, baseConfig } = params;
  const format: PlateFormatId =
    fields.vehicleCategory === 'moped_light_2_3'
      ? 'moto'
      : fields.vehicleCategory === 'trailer_over_750'
        ? 'special'
        : fields.plateFormatHint ?? baseConfig.format;

  const quantityMode = format === 'moto' ? 'moto' : baseConfig.quantityMode === 'unit' ? 'unit' : 'pair';
  const prefectureCode =
    regionCheck.selectedPrefectureCode ??
    fields.prefectureCode ??
    baseConfig.prefectureCode;

  const number = fields.registrationNumber?.trim() || baseConfig.number;
  const arabicLetter = fields.arabicLetter?.trim() || baseConfig.arabicLetter;

  const plateConfig: PlateConfig = {
    ...baseConfig,
    format,
    quantityMode,
    number,
    arabicLetter,
    prefectureCode,
  };

  return {
    plateConfig,
    spec: {
      format,
      number,
      arabicLetter,
      prefectureCode,
      quantityMode,
      internationalBand: plateConfig.internationalBand,
      derivedFromDossierId: params.dossierId,
      needsHumanVerification:
        regionCheck.status !== 'match' ||
        !fields.registrationNumber ||
        !fields.prefectureCode,
    },
  };
}

/**
 * Replaces a recto or verso file on an existing dossier, keeping the previous file
 * permanently tagged `REPLACED` in `fileHistory` with an immutable audit entry.
 */
export function replaceCarteGriseFile(
  dossier: CarteGriseDossier,
  side: CarteGriseSide,
  nextFile: Omit<CarteGriseFileRecord, 'version' | 'status' | 'replacedByFileId'>,
  actor: string,
  role: DocumentAuditEntry['role'] = 'customer'
): CarteGriseDossier {
  const nowIso = new Date().toISOString();
  const prevFile = side === 'recto' ? dossier.rectoFile : dossier.versoFile;
  const nextVersion = (prevFile?.version ?? 0) + 1;

  const createdFile: CarteGriseFileRecord = {
    ...nextFile,
    version: nextVersion,
    status: 'UPLOADED',
    replacedByFileId: null,
  };

  const fileHistory = [...dossier.fileHistory];
  if (prevFile) {
    fileHistory.push({
      ...prevFile,
      status: 'REPLACED',
      replacedByFileId: createdFile.id,
    });
  }

  const nextStatus: CarteGriseDocStatus =
    dossier.status === 'REJECTED' || dossier.status === 'VERIFIED'
      ? 'REVIEW_REQUIRED'
      : 'REVIEW_REQUIRED';

  const auditEntry: DocumentAuditEntry = {
    id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: nowIso,
    actor,
    role,
    action: prevFile ? `Remplacement ${side} (v${prevFile.version} → v${nextVersion})` : `Ajout ${side}`,
    fromStatus: dossier.status,
    toStatus: nextStatus,
    diffSummary: prevFile
      ? `${prevFile.originalName} marqué REPLACED → ${createdFile.originalName}`
      : `Fichier ${createdFile.originalName} ajouté (${side}).`,
  };

  return {
    ...dossier,
    status: nextStatus,
    rectoFile: side === 'recto' ? createdFile : dossier.rectoFile,
    versoFile: side === 'verso' ? createdFile : dossier.versoFile,
    fileHistory,
    rejectionReason: null,
    auditTrail: [auditEntry, ...dossier.auditTrail],
    updatedAt: nowIso,
  };
}
