export type PlateFormatId = 'car-front' | 'car-rear' | 'moto' | 'special';
export type SpecialPlateKind = 'remorque' | 'w18' | 'collection';
export type QuantityMode = 'unit' | 'pair' | 'moto';
export type PaymentMethod = 'cod' | 'transfer' | 'cmi';
export type RivetCapColor = 'black' | 'white';

export type OrderReason =
  | 'norm_640_26'
  | 'damaged'
  | 'lost_stolen'
  | 'new_vehicle'
  | 'mutation';

export type OrderTrackingStatus =
  | 'received'
  | 'kyc_validated'
  | 'production'
  | 'shipped'
  | 'installation_scheduled'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

export interface OrderPriceSnapshot {
  currency: 'MAD';
  plateSubtotalDh: number;
  accessoriesSubtotalDh: number;
  cartSubtotalDh: number;
  subtotalBeforeDiscountDh: number;
  volumeDiscountPct: number;
  discountDh: number;
  deliveryFeeDh: number;
  deliveryZoneLabel: string;
  installationRequested: boolean;
  installationFeeDh: number;
  totalDh: number;
  pricingEffectiveDate: string;
  lockedAt: string;
}

export interface TrackingStepRecord {
  key: OrderTrackingStatus;
  label: string;
  description: string;
  timestamp: string | null;
}

export interface PlateConfig {
  format: PlateFormatId;
  specialKind: SpecialPlateKind;
  number: string;
  arabicLetter: string;
  prefectureCode: number;
  internationalBand: boolean;
  showRivets: boolean;
  quantityMode: QuantityMode;
  extraPairs: number;
}

export interface KycDocument {
  name: string;
  size: string;
  type: string;
  previewUrl: string | null;
  uploadedAt: string;
  validated: boolean;
}

export type OrderingMode = 'manual' | 'express';

export type DocumentVerificationStatus =
  | 'not_required'
  | 'pending_upload'
  | 'uploaded'
  | 'under_review'
  | 'verified'
  | 'rejected'
  | 'replacement_requested'
  | 'deleted';

export type PaymentProviderId =
  | 'cod_manual'
  | 'bank_transfer_manual'
  | 'payment_link_manual'
  | 'naps_epay'
  | 'cmi_switch'
  | 'payzone_vps';

export type PaymentTransactionStatus =
  | 'pending'
  | 'requires_action'
  | 'authorized'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'partially_refunded'
  | 'refunded';

export type ReconciliationStatus =
  | 'not_applicable'
  | 'unreconciled'
  | 'matched'
  | 'mismatch';

export interface RefundRecord {
  id: string;
  amountDh: number;
  reason: string;
  actor: string;
  status: 'requested' | 'completed' | 'failed';
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  provider: PaymentProviderId;
  merchantTransactionRef: string;
  providerTransactionRef: string | null;
  amountDh: number;
  currency: 'MAD';
  paymentMethod: PaymentMethod;
  status: PaymentTransactionStatus;
  reconciliationStatus: ReconciliationStatus;
  refundedAmountDh: number;
  refunds: RefundRecord[];
  processedWebhookIds: string[];
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string | null;
  notes?: string;
}

export interface PaymentWebhookEvent {
  eventId: string;
  provider: PaymentProviderId;
  merchantTransactionRef: string;
  providerTransactionRef: string;
  amountDh: number;
  currency: 'MAD';
  mappedStatus: PaymentTransactionStatus;
  signatureValid: boolean;
  occurredAt: string;
  rawSummary?: string;
}

export interface DocumentMetadata {
  purpose: string;
  accessScope: string;
  retentionPolicy: string;
  storageLocation: string;
  cndpFormRef: string;
  uploadedAt: string | null;
  reviewedBy?: string;
  reviewedAt?: string;
  deletedAt?: string;
}

export type VehicleCategory =
  | 'normal_car'
  | 'moped_light_2_3'
  | 'trailer_over_750'
  | 'special_other';

export type RegistrationSituation =
  | 'new_morocco'
  | 'imported'
  | 'existing_morocco';

export type AdministrativeOperation =
  | 'none'
  | 'ownership_transfer'
  | 'duplicate_card'
  | 'registration_change'
  | 'damaged_illegible'
  | 'lost_stolen';

export type CurrentPlateFormat =
  | 'old_domestic_arabic'
  | 'old_international_separate_ma'
  | 'new_unified_integrated_ma'
  | 'unknown';

export type IntendedUse = 'national_only' | 'international' | 'unknown';

export interface VehicleEligibilityInput {
  vehicleCategory: VehicleCategory | '';
  registrationSituation: RegistrationSituation | '';
  administrativeOperation: AdministrativeOperation | '';
  currentPlateFormat: CurrentPlateFormat | '';
  intendedUse: IntendedUse | '';
  firstRegistrationDate?: string;
  countryOfRegistration?: string;
  registrationNumber?: string;
  arabicLetter?: string;
  prefectureCode?: number | null;
}

export type EligibilityStatus =
  | 'required'
  | 'not_required'
  | 'optional_replacement'
  | 'manual_review'
  | 'insufficient_information';

export type EligibilityVerificationState =
  | 'verified_public_source'
  | 'partially_verified'
  | 'unverified_annex_required';

export interface EligibilityAssessment {
  status: EligibilityStatus;
  ruleId: string;
  ruleVersion: string;
  evaluatedAt: string;
  titleFr: string;
  titleAr: string;
  headlineFr: string;
  headlineAr: string;
  reasonFr: string;
  reasonAr: string;
  effectiveDate: string | null;
  deadlineDate: string | null;
  deadlinePassed: boolean | null;
  recommendedNextStepFr: string;
  recommendedNextStepAr: string;
  sourceRef: string;
  sourceUrl?: string;
  verificationStatus: EligibilityVerificationState;
  requiresHumanReview: boolean;
  missingFields: Array<keyof VehicleEligibilityInput>;
  disclaimerFr: string;
  disclaimerAr: string;
}

export interface ExtractedFieldMeta {
  value: string;
  source: 'extracted' | 'user' | 'missing';
  confidence?: 'high' | 'low';
}

export interface DocumentExtractionResult {
  ocrAvailable: boolean;
  status: 'extracted_partial' | 'unavailable_manual_required' | 'failed';
  messageFr: string;
  messageAr: string;
  fields: Partial<Record<keyof VehicleEligibilityInput, ExtractedFieldMeta>>;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  status: OrderTrackingStatus;
  carrier: 'AMANA' | 'Cathedis (Cat)' | 'Lux Livraison';
  parcelNumber: string;
  timeline: TrackingStepRecord[];
  plate: PlateConfig;
  orderingMode?: OrderingMode;
  customer: {
    fullName: string;
    whatsapp: string;
    city: string;
    address: string;
  };
  kycDocName: string;
  kycStatus: 'approuvé' | 'en cours de contrôle' | 'rejeté' | 'purgé (Loi 09-08)';
  documentStatus?: DocumentVerificationStatus;
  documentMeta?: DocumentMetadata;
  kycPreviewUrl?: string | null;
  kycEncrypted?: boolean;
  rejectionReason?: string;
  isB2b?: boolean;
  options: {
    rivetsKit: boolean;
    rivetColor: RivetCapColor;
    antiVibration: boolean;
    extraAccessoryIds: string[];
  };
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentTransactionStatus;
  merchantTransactionRef?: string;
  totalDh: number;
  kind?: 'plaque' | 'accessoires' | 'mixte';
  orderReason?: OrderReason;
  installationRequested?: boolean;
  priceSnapshot?: OrderPriceSnapshot;
  eligibilitySnapshot?: EligibilityAssessment;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  details: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
}

export interface AccessoryItem {
  id: string;
  name: string;
  category: string;
  priceDh: number;
  description: string;
  badge?: string;
}

export type ProductCategory =
  | 'Plaques & Fixations'
  | 'Porte-vélos & Transport'
  | 'Extérieur & Protection'
  | 'Films solaires & Vitres'
  | 'Intérieur & Confort'
  | 'Sécurité & Urgence';

export type ProductAvailability = 'available' | 'limited' | 'planned';
export type PublicationStatus = 'published' | 'draft';

export interface SupplierInfo {
  id: string;
  name: string;
  hub: string;
  dispatchDelay: string;
  carrier: 'AMANA' | 'Cathedis (Cat)' | 'Lux Livraison' | 'À confirmer';
  sku: string;
  stockStatus: 'En stock (démo)' | 'Stock limité (démo)' | 'Catalogue prévu';
  confirmedContract?: boolean;
}

export interface ProductReview {
  id: string;
  author: string;
  city: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
}

export interface EshopProduct {
  id: string;
  name: string;
  nameAr?: string;
  category: ProductCategory;
  priceDh: number;
  shortDescription: string;
  fullDescription: string;
  images: string[];
  compatibilityNote: string;
  legalNote?: string;
  installationRequirement?: string;
  deliveryAvailable?: boolean;
  availability?: ProductAvailability;
  publicationStatus?: PublicationStatus;
  regulatoryCompliant: boolean;
  specs: string[];
  supplier: SupplierInfo;
  reviews: ProductReview[];
  crossSellPlateNote: string;
  badge?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  priceDh: number;
  quantity: number;
  image: string;
  supplierName: string;
  sku: string;
}
