import type { PlateFormatId, QuantityMode, VehicleCategory } from './order.ts';

/**
 * Mandatory Carte-Grise-First document lifecycle states.
 */
export type CarteGriseDocStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED'
  | 'REJECTED'
  | 'REPLACED';

export type CarteGriseSide = 'recto' | 'verso';

export type FieldConfidence = 'high' | 'medium' | 'low' | 'missing';

export interface ExtractedFieldRecord<T = string> {
  value: T | null;
  rawOcrValue: T | null;
  confidence: FieldConfidence;
  source: 'ocr' | 'manual' | 'missing';
  missingReason?: string;
}

export interface CarteGriseFields {
  registrationNumber: string | null;
  arabicLetter: string | null;
  prefectureCode: number | null;
  make: string | null;
  modelType: string | null;
  vin: string | null;
  firstRegistrationDate: string | null;
  vehicleCategory: VehicleCategory | '';
  holderFullName: string | null;
  holderAddress: string | null;
  administrativeRegionId: string | null;
  plateFormatHint: PlateFormatId | null;
}

export type CarteGriseFieldKey = keyof CarteGriseFields;

export interface CarteGriseFileRecord {
  id: string;
  side: CarteGriseSide;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  sha256: string;
  status: CarteGriseDocStatus;
  version: number;
  uploadedAt: string;
  replacedByFileId: string | null;
  retentionExpiresAt: string;
  purgedAt: string | null;
  /** Ephemeral browser-only data URL used exclusively before server persistence. Never persisted as a public URL. */
  localPreviewUrl?: string | null;
}

export interface CarteGriseOcrExtraction {
  id: string;
  engine: string;
  ocrAvailable: boolean;
  status: 'completed' | 'partial' | 'manual_required';
  extractedAt: string;
  noticeFr: string;
  noticeAr: string;
  fields: {
    [K in CarteGriseFieldKey]: ExtractedFieldRecord<CarteGriseFields[K]>;
  };
}

export interface ManualFieldOverride {
  field: CarteGriseFieldKey;
  labelFr: string;
  ocrValue: string | null;
  correctedValue: string | null;
  editedAt: string;
  actor: 'customer' | 'operator';
}

export interface RegionCheckResult {
  derivedPrefectureCode: number | null;
  derivedRegionId: string | null;
  selectedRegionId: string;
  selectedPrefectureCode: number | null;
  status: 'match' | 'mismatch' | 'indeterminate';
  blocked: boolean;
  overrideAllowed: boolean;
  overrideApplied: boolean;
  overrideReason: string | null;
  messageFr: string;
  messageAr: string;
  legalBasisNoteFr: string;
  checkedAt: string;
}

export interface VehicleHolderSnapshot {
  fullName: string | null;
  address: string | null;
  source: 'carte_grise';
}

export interface RequesterSnapshot {
  isDifferentFromHolder: boolean;
  fullName: string;
  phone: string;
  email: string;
  relationship: string;
}

export interface RecipientSnapshot {
  isDifferentFromRequester: boolean;
  fullName: string;
  phone: string;
  city: string;
  address: string;
}

export interface DocumentAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: 'customer' | 'operator_kyc' | 'admin' | 'readonly' | 'system';
  action: string;
  fromStatus?: CarteGriseDocStatus | null;
  toStatus?: CarteGriseDocStatus | null;
  diffSummary: string;
  fieldDiffs?: ManualFieldOverride[];
}

export interface DerivedPlateSpec {
  format: PlateFormatId;
  number: string;
  arabicLetter: string;
  prefectureCode: number;
  quantityMode: QuantityMode;
  internationalBand: boolean;
  derivedFromDossierId: string | null;
  needsHumanVerification: boolean;
}

export interface CarteGriseDossier {
  id: string;
  dataOrigin: 'LIVE' | 'MOCK_PILOT_DATA';
  status: CarteGriseDocStatus;
  rectoFile: CarteGriseFileRecord | null;
  versoFile: CarteGriseFileRecord | null;
  fileHistory: CarteGriseFileRecord[];
  ocrExtraction: CarteGriseOcrExtraction;
  reviewedFields: CarteGriseFields;
  manuallyCorrectedFields: ManualFieldOverride[];
  regionCheck: RegionCheckResult;
  vehicleHolder: VehicleHolderSnapshot;
  requester: RequesterSnapshot;
  recipient: RecipientSnapshot | null;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  retentionDays: number;
  retentionExpiresAt: string;
  orderId: string | null;
  orderPriceSnapshotHash: string | null;
  auditTrail: DocumentAuditEntry[];
  createdAt: string;
  updatedAt: string;
}
