/**
 * Centralized business & compliance validation rules (Issue #12).
 *
 * Design principles:
 * - Three canonical states: 'verified' | 'TODO_VERIFY' | 'blocked'.
 * - Strictly fail-closed: any unknown, missing, or uncertain rule/status
 *   never defaults to 'verified' and never authorizes automated production.
 * - Zero external dependencies, zero PII/KYC fixtures, zero unauthorized NARSA access.
 */

export type ComplianceVerificationState = 'verified' | 'TODO_VERIFY' | 'blocked';

export interface ComplianceDecision {
  state: ComplianceVerificationState;
  allowed: boolean;
  requiresHumanReview: boolean;
  ruleId: string;
  reason: string;
}

export const COMPLIANCE_NON_AFFILIATION_NOTICE =
  'BLAKTY est un atelier privé indépendant et n’est ni un portail officiel de la NARSA ni un service gouvernemental.' as const;

const KNOWN_VERIFIED_STATES = new Set(['verified', 'verified_public_source']);
const KNOWN_TODO_VERIFY_STATES = new Set([
  'unverified',
  'partially_verified',
  'unverified_annex_required',
  'TODO_VERIFY',
  'TODO_LEGAL',
]);

/**
 * Normalize any domain verification status into the canonical 3-state model.
 * Fail-closed: unknown, empty, or unexpected values become 'blocked'.
 */
export function normalizeVerificationState(rawStatus: unknown): ComplianceVerificationState {
  if (typeof rawStatus !== 'string') return 'blocked';
  const normalized = rawStatus.trim();
  if (KNOWN_VERIFIED_STATES.has(normalized)) return 'verified';
  if (KNOWN_TODO_VERIFY_STATES.has(normalized)) return 'TODO_VERIFY';
  return 'blocked';
}

/**
 * Combine multiple compliance states using fail-closed precedence:
 * blocked > TODO_VERIFY > verified.
 */
export function combineComplianceStates(
  states: ComplianceVerificationState[]
): ComplianceVerificationState {
  if (states.length === 0) return 'blocked';
  if (states.includes('blocked')) return 'blocked';
  if (states.includes('TODO_VERIFY')) return 'TODO_VERIFY';
  return 'verified';
}

/**
 * Evaluate a single rule fail-closed.
 * By default, 'TODO_VERIFY' is NOT allowed for automated execution.
 */
export function evaluateComplianceRule(input: {
  ruleId: string;
  status: unknown;
  reasonIfUncertain?: string;
  allowTodoVerify?: boolean;
}): ComplianceDecision {
  const state = normalizeVerificationState(input.status);
  if (state === 'verified') {
    return {
      state: 'verified',
      allowed: true,
      requiresHumanReview: false,
      ruleId: input.ruleId,
      reason: 'Règle vérifiée.',
    };
  }
  if (state === 'TODO_VERIFY') {
    const allowed = Boolean(input.allowTodoVerify);
    return {
      state: 'TODO_VERIFY',
      allowed,
      requiresHumanReview: true,
      ruleId: input.ruleId,
      reason:
        input.reasonIfUncertain ||
        `Règle « ${input.ruleId} » en attente de vérification officielle (TODO_VERIFY).`,
    };
  }
  return {
    state: 'blocked',
    allowed: false,
    requiresHumanReview: true,
    ruleId: input.ruleId,
    reason:
      input.reasonIfUncertain ||
      `Règle « ${input.ruleId} » bloquée ou non reconnue (échec fermé).`,
  };
}

export interface PlateComplianceInput {
  format?: unknown;
  specialKind?: unknown;
  quantityMode?: unknown;
  number?: unknown;
  letterVerificationStatus?: unknown;
  prefectureVerificationStatus?: unknown;
}

export interface PlateComplianceEvaluation {
  state: ComplianceVerificationState;
  /** True when configuration syntax is valid for preview/draft (even if TODO_VERIFY). */
  validForDraft: boolean;
  /** True ONLY when all regulatory rules are 'verified' (fail-closed for production). */
  productionAllowed: boolean;
  errors: string[];
  warnings: string[];
  checks: {
    format: ComplianceVerificationState;
    specialKind: ComplianceVerificationState;
    quantityMode: ComplianceVerificationState;
    number: ComplianceVerificationState;
    letter: ComplianceVerificationState;
    prefecture: ComplianceVerificationState;
  };
}

const STANDARD_PLATE_FORMATS = new Set(['car-front', 'car-rear', 'moto']);
const VALID_QUANTITY_MODES = new Set(['unit', 'pair', 'moto']);

/**
 * Centralized plate configuration compliance evaluator (fail-closed).
 */
export function evaluatePlateCompliance(input: PlateComplianceInput): PlateComplianceEvaluation {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 1. Format check
  const rawFormat = typeof input.format === 'string' ? input.format.trim() : '';
  let formatState: ComplianceVerificationState = 'blocked';
  if (STANDARD_PLATE_FORMATS.has(rawFormat)) {
    formatState = 'verified';
  } else if (rawFormat === 'special') {
    formatState = 'TODO_VERIFY';
    warnings.push('Format spécial : annexe technique à confirmer sur le Bulletin Officiel.');
  } else {
    formatState = 'blocked';
    errors.push(`Format de plaque non reconnu ou bloqué : ${rawFormat || 'absent'}.`);
  }

  // 2. Special kind check (only relevant for 'special', otherwise 'verified')
  let specialKindState: ComplianceVerificationState = 'verified';
  if (rawFormat === 'special') {
    const rawKind = typeof input.specialKind === 'string' ? input.specialKind.trim() : '';
    if (rawKind === 'remorque') {
      specialKindState = 'verified';
    } else if (rawKind === 'w18') {
      specialKindState = 'TODO_VERIFY';
      warnings.push(
        'Série W18 : rendu graphique indicatif, annexe officielle à valider avant fabrication.'
      );
    } else if (rawKind === 'collection') {
      specialKindState = 'blocked';
      errors.push(
        'Série collection noir/or bloquée pour la fabrication : aucun texte officiel vérifié ne l’autorise sur voie publique.'
      );
    } else {
      specialKindState = 'blocked';
      errors.push(`Sous-type spécial inconnu ou non autorisé : ${rawKind || 'absent'}.`);
    }
  }

  // 3. Quantity mode & category restriction
  const rawQty = typeof input.quantityMode === 'string' ? input.quantityMode.trim() : '';
  let quantityModeState: ComplianceVerificationState = 'blocked';
  if (!VALID_QUANTITY_MODES.has(rawQty)) {
    quantityModeState = 'blocked';
    errors.push(`Mode de quantité invalide : ${rawQty || 'absent'}.`);
  } else if (rawFormat === 'moto' && rawQty === 'pair') {
    quantityModeState = 'blocked';
    errors.push('Le format Moto / Cyclomoteur (180×200 mm) ne se commande pas en paire voiture.');
  } else {
    quantityModeState = 'verified';
  }

  // 4. Registration number check (1..5 digits, 1..99999)
  const rawNumber = typeof input.number === 'string' ? input.number.trim() : '';
  let numberState: ComplianceVerificationState = 'blocked';
  if (!/^\d{1,5}$/.test(rawNumber)) {
    numberState = 'blocked';
    errors.push('Le numéro d’ordre doit contenir uniquement 1 à 5 chiffres.');
  } else {
    const numVal = Number(rawNumber);
    if (numVal < 1 || numVal > 99999) {
      numberState = 'blocked';
      errors.push('Le numéro d’ordre doit être compris entre 1 et 99 999.');
    } else {
      numberState = 'verified';
    }
  }

  // 5. Arabic series letter verification
  const letterState = normalizeVerificationState(input.letterVerificationStatus);
  if (letterState === 'blocked') {
    errors.push('Lettre de série arabe absente ou non reconnue.');
  } else if (letterState === 'TODO_VERIFY') {
    warnings.push(
      'Correspondance lettre arabe/latine non confirmée sur l’annexe PDF officielle (TODO_VERIFY).'
    );
  }

  // 6. Prefecture code verification
  const prefectureState = normalizeVerificationState(input.prefectureVerificationStatus);
  if (prefectureState === 'blocked') {
    errors.push('Code préfecture/province non référencé.');
  } else if (prefectureState === 'TODO_VERIFY') {
    warnings.push('Code préfecture/province marqué [NON VÉRIFIÉ / À VALIDER] (TODO_VERIFY).');
  }

  const state = combineComplianceStates([
    formatState,
    specialKindState,
    quantityModeState,
    numberState,
    letterState,
    prefectureState,
  ]);

  return {
    state,
    validForDraft: errors.length === 0,
    productionAllowed: state === 'verified' && errors.length === 0,
    errors,
    warnings,
    checks: {
      format: formatState,
      specialKind: specialKindState,
      quantityMode: quantityModeState,
      number: numberState,
      letter: letterState,
      prefecture: prefectureState,
    },
  };
}

/**
 * Centralized catalog publication compliance gate (fail-closed).
 */
export function evaluateCatalogProductCompliance(product: {
  publicationStatus?: unknown;
  regulatoryCompliant?: unknown;
}): ComplianceDecision {
  if (product.publicationStatus === 'published' && product.regulatoryCompliant === true) {
    return {
      state: 'verified',
      allowed: true,
      requiresHumanReview: false,
      ruleId: 'CATALOG_PUBLISHABLE',
      reason: 'Produit publié et marqué conforme au catalogue POC.',
    };
  }
  return {
    state: 'blocked',
    allowed: false,
    requiresHumanReview: true,
    ruleId: 'CATALOG_PUBLISHABLE',
    reason: 'Produit non publié ou non conforme réglementairement (bloqué par défaut).',
  };
}

const BLOCKED_PRODUCTION_PAYMENT_STATES = new Set([
  'failed',
  'cancelled',
  'expired',
  'refunded',
]);

/**
 * Centralized production gate (fail-closed).
 * - Requires explicit KYC verification unless kycRequired === false AND documentStatus === 'not_required'.
 * - Blocks failed/cancelled/expired/refunded payments.
 * - Blocks any uncertain ('TODO_VERIFY') or 'blocked' plate compliance state.
 */
export function evaluateProductionComplianceGate(input: {
  kycRequired?: boolean;
  documentStatus?: unknown;
  paymentStatus?: unknown;
  plateComplianceState?: ComplianceVerificationState;
}): ComplianceDecision {
  const kycRequired = input.kycRequired !== false;
  const docStatus = typeof input.documentStatus === 'string' ? input.documentStatus : 'none';

  if (kycRequired) {
    if (docStatus !== 'verified') {
      return {
        state: 'blocked',
        allowed: false,
        requiresHumanReview: true,
        ruleId: 'PRODUCTION_KYC_GATE',
        reason: `Production bloquée : statut documentaire « ${docStatus} » (vérification humaine requise).`,
      };
    }
  } else if (docStatus !== 'not_required' && docStatus !== 'verified') {
    return {
      state: 'blocked',
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'PRODUCTION_KYC_GATE',
      reason: `Production bloquée : statut documentaire « ${docStatus} » invalide.`,
    };
  }

  if (
    typeof input.paymentStatus === 'string' &&
    BLOCKED_PRODUCTION_PAYMENT_STATES.has(input.paymentStatus)
  ) {
    return {
      state: 'blocked',
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'PRODUCTION_PAYMENT_GATE',
      reason: `Production bloquée : statut paiement « ${input.paymentStatus} ».`,
    };
  }

  if (input.plateComplianceState && input.plateComplianceState !== 'verified') {
    return {
      state: input.plateComplianceState,
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'PRODUCTION_PLATE_COMPLIANCE_GATE',
      reason:
        input.plateComplianceState === 'TODO_VERIFY'
          ? 'Production bloquée : règle plaque en attente de vérification officielle (TODO_VERIFY).'
          : 'Production bloquée : configuration de plaque non conforme.',
    };
  }

  return {
    state: 'verified',
    allowed: true,
    requiresHumanReview: false,
    ruleId: 'PRODUCTION_GATE',
    reason: 'Toutes les vérifications de conformité production sont satisfaites.',
  };
}

/**
 * Centralized KYC retention compliance check (fail-closed).
 */
export function evaluateRetentionCompliance(input: {
  days?: number | null;
  legalStatus?: unknown;
  isProduction?: boolean;
}): ComplianceDecision {
  const validDays =
    typeof input.days === 'number' &&
    Number.isInteger(input.days) &&
    input.days >= 7 &&
    input.days <= 365;

  if (!validDays) {
    return {
      state: input.isProduction ? 'blocked' : 'TODO_VERIFY',
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'KYC_RETENTION_CNDP',
      reason:
        'Durée de conservation KYC absente ou invalide (attendu : entier 7..365 jours, validation CNDP requise).',
    };
  }

  if (input.legalStatus !== 'configured') {
    return {
      state: 'TODO_VERIFY',
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'KYC_RETENTION_CNDP',
      reason: 'Durée configurée techniquement, mais validation juridique CNDP (TODO_LEGAL) requise.',
    };
  }

  return {
    state: 'verified',
    allowed: true,
    requiresHumanReview: false,
    ruleId: 'KYC_RETENTION_CNDP',
    reason: 'Politique de conservation KYC validée.',
  };
}

/**
 * Fail-closed NARSA integration guard.
 * Never authorizes or simulates official NARSA access without explicit documented authorization.
 */
export function evaluateNarsaAccessPolicy(input?: {
  hasDocumentedAuthorization?: boolean;
}): ComplianceDecision {
  if (input?.hasDocumentedAuthorization === true) {
    return {
      state: 'TODO_VERIFY',
      allowed: false,
      requiresHumanReview: true,
      ruleId: 'NARSA_ACCESS_POLICY',
      reason:
        'Une autorisation documentée doit être vérifiée manuellement et intégrée via un adaptateur officiel audité.',
    };
  }
  return {
    state: 'blocked',
    allowed: false,
    requiresHumanReview: true,
    ruleId: 'NARSA_ACCESS_POLICY',
    reason: `${COMPLIANCE_NON_AFFILIATION_NOTICE} Aucun accès NARSA autorisé.`,
  };
}
