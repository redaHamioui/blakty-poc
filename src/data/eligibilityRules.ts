import type {
  EligibilityVerificationState,
  RegistrationSituation,
  VehicleCategory,
} from '../types/order.ts';

export const ELIGIBILITY_RULES_VERSION = '2026.12.28-v1';

export interface RegulatoryEligibilityRule {
  id: string;
  version: string;
  titleFr: string;
  titleAr: string;
  vehicleCategory: VehicleCategory | 'any';
  registrationSituation: RegistrationSituation | 'any';
  effectiveDate: string | null;
  transitionStart: string | null;
  transitionEnd: string | null;
  sourceRef: string;
  sourceUrl?: string;
  verificationDate: string;
  verificationStatus: EligibilityVerificationState;
  limitationNote?: string;
}

/**
 * Registre versionné et daté des règles publiques d'éligibilité.
 * IMPORTANT :
 * - Aucun numéro d'article ou annexe non vérifiée n'est inventé.
 * - Les références s'appuient sur l'Arrêté ministériel n° 640.26 (signé le 26/03/2026,
 *   BO n° 7531 du 03/08/2026), l'Arrêté n° 2711.10 modifié, et les communiqués publics
 *   relayés de la NARSA (MAP / médias nationaux).
 * - Les annexes graphiques officielles complètes (SGG / PDF BO) restant à archiver,
 *   les catégories spéciales et les cas ambigus retournent explicitement une revue humaine.
 */
export const ELIGIBILITY_RULES_REGISTRY: Record<string, RegulatoryEligibilityRule> = {
  NEW_MOROCCO_UNIFIED: {
    id: 'RULE-64026-NEW-MA',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Première immatriculation au Maroc — Modèle unifié',
    titleAr: 'التسجيل الأول بالمغرب — النموذج الموحد',
    vehicleCategory: 'normal_car',
    registrationSituation: 'new_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: null,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026) modifiant l’Arrêté n° 2711.10',
    sourceUrl: 'https://www.mapnews.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
    limitationNote: 'Synthèse officielle relayée ; texte PDF intégral du BO n° 7531 à archiver avant production.',
  },
  IMPORTED_UNIFIED: {
    id: 'RULE-64026-IMPORTED',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Véhicule importé — Modèle unifié',
    titleAr: 'مركبة مستوردة — النموذج الموحد',
    vehicleCategory: 'normal_car',
    registrationSituation: 'imported',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: null,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026) & communication NARSA',
    sourceUrl: 'https://www.mapnews.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
    limitationNote: 'Couvre les véhicules neufs ou d’occasion importés soumis à nouvelle immatriculation.',
  },
  OWNERSHIP_TRANSFER: {
    id: 'RULE-64026-MUTATION',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Changement de propriétaire (mutation)',
    titleAr: 'نقل الملكية',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: null,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026) & mise au point NARSA',
    sourceUrl: 'https://www.mapnews.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
  },
  DUPLICATE_OR_CHANGE: {
    id: 'RULE-64026-DUPLICATE',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Duplicata de carte grise ou modification administrative',
    titleAr: 'نظير البطاقة الرمادية أو تعديل إداري',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: null,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026) — portée exacte du duplicata à confirmer selon annexe',
    verificationDate: '2026-12-28',
    verificationStatus: 'unverified_annex_required',
    limitationNote: 'Les conditions exactes distinguant duplicata matériel et obligation de bascule doivent être confirmées sur l’annexe officielle.',
  },
  EXISTING_DOMESTIC_VALID: {
    id: 'RULE-64026-DOMESTIC-TRANSITION',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Usage national existant — Plaque actuelle valable',
    titleAr: 'السير الوطني الحالي — اللوحة الحالية سارية المفعول',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: null,
    sourceRef: 'Mise au point publique NARSA (2026) & Arrêté n° 640.26 (BO n° 7531 du 03/08/2026)',
    sourceUrl: 'https://www.mapexpress.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
    limitationNote: 'Valable jusqu’au premier transfert de propriété tant que la plaque reste lisible et conforme à l’ancien régime national.',
  },
  EXISTING_INTERNATIONAL_DEADLINE: {
    id: 'RULE-64026-INTL-2026',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Circulation internationale — Transition vers le modèle unifié',
    titleAr: 'السير الدولي — الانتقال إلى النموذج الموحد',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: '2026-08-03',
    transitionEnd: '2026-12-31',
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026) & mise au point NARSA (échéance 31/12/2026)',
    sourceUrl: 'https://www.mapexpress.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
    limitationNote: 'Échéance communiquée : 31 décembre 2026 (inclus) pour les séries normales à macaron MA séparé circulant à l’étranger.',
  },
  ALREADY_UNIFIED: {
    id: 'RULE-64026-ALREADY-UNIFIED',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Modèle unifié déjà installé',
    titleAr: 'النموذج الموحد مثبّت مسبقاً',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: null,
    transitionEnd: null,
    sourceRef: 'Arrêté n° 640.26 (BO n° 7531 du 03/08/2026)',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
  },
  DAMAGED_PLATE_REPLACEMENT: {
    id: 'RULE-64026-DAMAGED-REPLACEMENT',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Plaque abîmée ou illisible — Remplacement matériel',
    titleAr: 'لوحة تالفة أو غير مقروءة — استبدال مادي',
    vehicleCategory: 'normal_car',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: null,
    transitionEnd: null,
    sourceRef: 'Arrêté n° 2711.10 modifié par l’Arrêté n° 640.26 (lisibilité et bon état de la plaque)',
    verificationDate: '2026-12-28',
    verificationStatus: 'unverified_annex_required',
    limitationNote: 'Le remplacement d’une plaque abîmée répond à une exigence de lisibilité ; le passage obligatoire au modèle unifié hors mutation/international doit être vérifié au cas par cas.',
  },
  LOST_OR_STOLEN: {
    id: 'RULE-64026-LOST-STOLEN',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Plaque perdue ou volée — Vérification administrative requise',
    titleAr: 'لوحة مفقودة أو مسروقة — تحقق إداري مطلوب',
    vehicleCategory: 'any',
    registrationSituation: 'existing_morocco',
    effectiveDate: '2026-08-03',
    transitionStart: null,
    transitionEnd: null,
    sourceRef: 'Procédure administrative applicable (déclaration de perte/vol requise)',
    verificationDate: '2026-12-28',
    verificationStatus: 'unverified_annex_required',
  },
  MOPED_2027_PROCEDURE: {
    id: 'RULE-64026-MOPED-2027',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Cyclomoteurs et deux/trois-roues légers (réforme 01/01/2027)',
    titleAr: 'الدراجات بمحرك والخفيفة ذات عجلتين أو ثلاث (إصلاح 01/01/2027)',
    vehicleCategory: 'moped_light_2_3',
    registrationSituation: 'any',
    effectiveDate: '2027-01-01',
    transitionStart: '2027-01-01',
    transitionEnd: null,
    sourceRef: 'Communication publique NARSA (réforme cyclomoteurs au 01/01/2027, réseau Al Barid Bank / Barid Cash)',
    sourceUrl: 'https://www.mapnews.ma',
    verificationDate: '2026-12-28',
    verificationStatus: 'partially_verified',
    limitationNote: 'Les gabarits graphiques précis de l’annexe officielle pour les 2-3 roues doivent être vérifiés avant fabrication.',
  },
  TRAILER_MANUAL_REVIEW: {
    id: 'RULE-271110-TRAILER-REVIEW',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Remorques (> 750 kg) — Vérification d’annexe requise',
    titleAr: 'المقطورات (> 750 كغ) — مراجعة الملحق الرسمي مطلوبة',
    vehicleCategory: 'trailer_over_750',
    registrationSituation: 'any',
    effectiveDate: null,
    transitionStart: null,
    transitionEnd: null,
    sourceRef: 'Arrêté n° 2711.10 modifié (annexe spécifique remorques non encore archivée)',
    verificationDate: '2026-12-28',
    verificationStatus: 'unverified_annex_required',
  },
  SPECIAL_CATEGORY_REVIEW: {
    id: 'RULE-SPECIAL-MANUAL-REVIEW',
    version: ELIGIBILITY_RULES_VERSION,
    titleFr: 'Catégorie spéciale ou atypique — Vérification humaine requise',
    titleAr: 'فئة خاصة — مراجعة بشرية مطلوبة',
    vehicleCategory: 'special_other',
    registrationSituation: 'any',
    effectiveDate: null,
    transitionStart: null,
    transitionEnd: null,
    sourceRef: 'Arrêté n° 2711.10 modifié — annexes séries spéciales non archivées',
    verificationDate: '2026-12-28',
    verificationStatus: 'unverified_annex_required',
  },
};

export const PRELIMINARY_DISCLAIMER_FR =
  'Ce diagnostic est indicatif et repose sur les textes publics disponibles ainsi que sur vos déclarations. Il ne remplace pas une décision administrative de la NARSA ou du centre d’immatriculation compétent.';

export const PRELIMINARY_DISCLAIMER_AR =
  'هذا التقييم أولي ويستند إلى النصوص العمومية المتاحة وتصريحاتكم فقط. ولا يعوّض بأي حال قراراً إدارياً صادراً عن الوكالة الوطنية للسلامة الطرقية (NARSA) أو مصلحة التسجيل المختصة.';
