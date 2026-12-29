export type AdminRole = 'admin' | 'operator_kyc' | 'readonly';

export type OrderOpsStatus =
  | 'draft'
  | 'submitted'
  | 'kyc_pending'
  | 'kyc_verified'
  | 'awaiting_production'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'rejected'
  | 'cancelled';

export interface OrderTransitionEntry {
  from: OrderOpsStatus | null;
  to: OrderOpsStatus;
  at: string;
  actor: string;
  role: AdminRole | 'customer' | 'system';
  note?: string;
}

export interface PlatePriceLine {
  id: string;
  vehicleKind: 'car' | 'moto' | 'special';
  label: string;
  sublabel: string;
  basePriceDh: number;
  finishSurchargeDh: number;
  active: boolean;
}

export interface AccessoryPriceLine {
  id: string;
  sku: string;
  label: string;
  costRefDh: number;
  salePriceDh: number;
  active: boolean;
  isBundle?: boolean;
  bundleItems?: string[];
}

export interface DeliveryZoneRule {
  id: string;
  label: string;
  citiesHint: string;
  keywords: string[];
  feeDh: number;
  estimatedDelay: string;
  active: boolean;
}

export interface B2bTierRule {
  id: string;
  minUnits: number;
  discountPct: number;
  label: string;
}

export interface PromoCodeRule {
  id: string;
  code: string;
  discountPct: number;
  effectiveFrom: string;
  effectiveTo: string;
  active: boolean;
  minSubtotalDh?: number;
}

export interface PricingAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: AdminRole;
  field: string;
  targetId: string;
  targetLabel: string;
  previousValue: string;
  newValue: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export interface ExtendedPricingConfig {
  version: number;
  currency: 'MAD';
  effectiveFrom: string;
  effectiveTo: string | null;
  plates: PlatePriceLine[];
  accessories: AccessoryPriceLine[];
  deliveryZones: DeliveryZoneRule[];
  b2bTiers: B2bTierRule[];
  promoCodes: PromoCodeRule[];
  installationOujdaFeeDh: number;
  installationOujdaActive: boolean;
  history: PricingAuditEntry[];
}

export interface PlatformGeneralSettings {
  tradeName: string;
  officialPhone: string;
  officialWhatsapp: string;
  officialEmail: string;
  workshopAddress: string;
  timezone: string;
  currency: 'MAD';
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

export interface PlatformBillingSettings {
  codEnabled: boolean;
  codNote: string;
  bankTransferEnabled: boolean;
  bankTransferRib: string;
  bankTransferBankName: string;
  onlineGatewayEnabled: boolean;
  onlineGatewayProvider: 'none' | 'cmi_switch' | 'naps_epay' | 'payzone_vps';
  ice: string;
  taxIdIf: string;
  rc: string;
  vatRatePct: number;
  invoiceFooter: string;
}

export interface PlatformLegalSettings {
  kycRetentionDays: number;
  autoArchiveAfterDelivery: boolean;
  cgvSummary: string;
  privacySummary: string;
  nonAffiliationWarning: string;
  cndpReference: string;
}

export interface PlatformIntegrationSettings {
  notificationsWebhookUrl: string;
  notificationsWebhookActive: boolean;
  dropshippingWebhookUrl: string;
  dropshippingWebhookActive: boolean;
  whatsappOfficialNumber: string;
  whatsappAutoSendWired: boolean;
}

export interface PlatformSettings {
  general: PlatformGeneralSettings;
  billing: PlatformBillingSettings;
  legal: PlatformLegalSettings;
  integrations: PlatformIntegrationSettings;
  updatedAt: string;
  updatedBy: string;
}

export interface AdminAccountRecord {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface ImmutableOrderPriceSnapshot {
  version: number;
  currency: 'MAD';
  effectiveFrom: string;
  effectiveTo: string | null;
  plateUnitPriceDh: number;
  plateQuantity: number;
  plateSubtotalDh: number;
  finishSurchargeDh: number;
  accessoriesSubtotalDh: number;
  subtotalBeforeDiscountDh: number;
  b2bDiscountPct: number;
  promoCodeApplied: string | null;
  promoDiscountPct: number;
  discountTotalDh: number;
  deliveryZoneId: string;
  deliveryZoneLabel: string;
  deliveryDelay: string;
  deliveryFeeDh: number;
  installationApplied: boolean;
  installationFeeDh: number;
  vatRatePct: number;
  vatIncludedDh: number;
  totalDh: number;
  lockedAt: string;
  pricingSnapshotHash: string;
}

export interface ServerOrderRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: OrderOpsStatus;
  statusHistory: OrderTransitionEntry[];
  isB2b: boolean;
  customer: {
    fullName: string;
    phone: string;
    city: string;
    address: string;
  };
  plate: {
    format: 'car-front' | 'car-rear' | 'moto' | 'special';
    specialKind: 'remorque' | 'w18' | 'collection';
    number: string;
    arabicLetter: string;
    prefectureCode: number;
    quantityMode: 'unit' | 'pair' | 'moto';
    extraPairs: number;
    finishId?: string;
    internationalBand: boolean;
  };
  accessoryIds: string[];
  paymentMethod: 'cod' | 'transfer' | 'cmi';
  carrier: 'AMANA' | 'Cathedis (Cat)' | 'Lux Livraison';
  parcelNumber: string;
  kycRequired: boolean;
  kycDocument: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    storageKey: string;
    status: 'none' | 'uploaded' | 'verified' | 'rejected' | 'deleted';
    uploadedAt: string;
    reviewedBy: string | null;
    reviewedAt: string | null;
    rejectionReason: string | null;
    deletedAt: string | null;
  } | null;
  priceSnapshot: ImmutableOrderPriceSnapshot;
  notes?: string;
}

export interface ServerAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: AdminRole | 'customer' | 'system';
  category: 'pricing' | 'orders' | 'kyc' | 'settings' | 'rbac' | 'auth' | 'export';
  action: string;
  target: string;
  details: string;
  severity: 'info' | 'success' | 'warning' | 'danger';
}
