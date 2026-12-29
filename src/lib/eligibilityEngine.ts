import {
  ELIGIBILITY_RULES_REGISTRY,
  ELIGIBILITY_RULES_VERSION,
  PRELIMINARY_DISCLAIMER_AR,
  PRELIMINARY_DISCLAIMER_FR,
} from '../data/eligibilityRules.ts';
import type {
  EligibilityAssessment,
  VehicleEligibilityInput,
} from '../types/order.ts';

function toIsoDateOnly(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isAfterIsoDate(currentIso: string, deadlineIso: string): boolean {
  return currentIso > deadlineIso;
}

function isBeforeIsoDate(currentIso: string, effectiveIso: string): boolean {
  return currentIso < effectiveIso;
}

function baseDisclaimer() {
  return {
    disclaimerFr: PRELIMINARY_DISCLAIMER_FR,
    disclaimerAr: PRELIMINARY_DISCLAIMER_AR,
  };
}

/**
 * Moteur déterministe et testable d'éligibilité aux plaques marocaines.
 * - Calcule les échéances à partir de `evaluationDate` (date réelle par défaut).
 * - Ne pousse jamais à l'achat lorsqu'un remplacement n'est pas exigé.
 * - Retourne `insufficient_information` ou `manual_review` en cas d'incertitude.
 */
export function evaluateVehicleEligibility(
  input: VehicleEligibilityInput,
  evaluationDate: Date = new Date()
): EligibilityAssessment {
  const currentIso = toIsoDateOnly(evaluationDate);

  // 1. Vérifier les informations minimales obligatoires
  if (!input.vehicleCategory) {
    return {
      status: 'insufficient_information',
      ruleId: 'RULE-MISSING-CATEGORY',
      ruleVersion: ELIGIBILITY_RULES_VERSION,
      evaluatedAt: currentIso,
      titleFr: 'Information manquante',
      titleAr: 'معلومة ناقصة',
      headlineFr: 'Quel type de véhicule souhaitez-vous vérifier ?',
      headlineAr: 'ما نوع المركبة التي ترغبون في التحقق منها؟',
      reasonFr: 'La règle applicable dépend de la catégorie du véhicule (voiture, cyclomoteur, remorque ou série spéciale).',
      reasonAr: 'تعتمد القاعدة المطبقة على فئة المركبة.',
      effectiveDate: null,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Sélectionnez la catégorie de votre véhicule.',
      recommendedNextStepAr: 'اختر فئة مركبتك.',
      sourceRef: 'Arrêté n° 640.26 / Arrêté n° 2711.10 modifié',
      verificationStatus: 'partially_verified',
      requiresHumanReview: false,
      missingFields: ['vehicleCategory'],
      ...baseDisclaimer(),
    };
  }

  // 2. Remorques & catégories spéciales -> revue manuelle honnête
  if (input.vehicleCategory === 'trailer_over_750') {
    const rule = ELIGIBILITY_RULES_REGISTRY.TRAILER_MANUAL_REVIEW;
    return {
      status: 'manual_review',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite une vérification avant de confirmer le modèle de plaque.',
      headlineAr: 'تتطلب وضعيتكم مراجعة قبل تأكيد نموذج اللوحة.',
      reasonFr:
        'Les remorques (> 750 kg) disposent d’un format spécifique (fond rouge, caractères blancs), mais l’annexe graphique détaillée du BO n° 7531 n’est pas encore archivée dans notre système.',
      reasonAr:
        'تخضع المقطورات (> 750 كغ) لمواصفات خاصة (خلفية حمراء وحروف بيضاء)، لكن الملحق التقني المفصل غير مؤرشف بعد في نظامنا.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: rule.transitionEnd,
      deadlinePassed: null,
      recommendedNextStepFr: 'Soumettez votre carte grise pour une confirmation manuelle avant toute commande.',
      recommendedNextStepAr: 'أرفقوا البطاقة الرمادية للتحقق اليدوي قبل الطلب.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  if (input.vehicleCategory === 'special_other') {
    const rule = ELIGIBILITY_RULES_REGISTRY.SPECIAL_CATEGORY_REVIEW;
    return {
      status: 'manual_review',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite une vérification avant de confirmer le modèle de plaque.',
      headlineAr: 'تتطلب وضعيتكم مراجعة قبل تأكيد نموذج اللوحة.',
      reasonFr:
        'Les séries spéciales (W18, collection, diplomatique, administration, etc.) relèvent d’annexes particulières non encore vérifiées dans ce guide.',
      reasonAr: 'تخضع السلاسل الخاصة لملاحق تنظيمية لم تُراجع بالكامل بعد في هذا الدليل.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: rule.transitionEnd,
      deadlinePassed: null,
      recommendedNextStepFr: 'Contactez notre équipe avec votre justificatif pour confirmer le modèle exact.',
      recommendedNextStepAr: 'تواصلوا مع فريقنا مرفقين بالوثيقة لتأكيد النموذج الدقيق.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  if (!input.registrationSituation) {
    return {
      status: 'insufficient_information',
      ruleId: 'RULE-MISSING-SITUATION',
      ruleVersion: ELIGIBILITY_RULES_VERSION,
      evaluatedAt: currentIso,
      titleFr: 'Information manquante',
      titleAr: 'معلومة ناقصة',
      headlineFr: 'Quelle est la situation d’immatriculation de votre véhicule ?',
      headlineAr: 'ما هي وضعية تسجيل مركبتكم؟',
      reasonFr: 'Nous devons savoir si le véhicule est neuf, importé ou déjà immatriculé au Maroc.',
      reasonAr: 'نحتاج لمعرفة ما إذا كانت المركبة جديدة أم مستوردة أم مسجلة مسبقاً بالمغرب.',
      effectiveDate: null,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Indiquez la situation de votre véhicule pour poursuivre.',
      recommendedNextStepAr: 'حددوا وضعية تسجيل المركبة للمتابعة.',
      sourceRef: 'Arrêté n° 640.26 (BO n° 7531)',
      verificationStatus: 'partially_verified',
      requiresHumanReview: false,
      missingFields: ['registrationSituation'],
      ...baseDisclaimer(),
    };
  }

  // 3. Cyclomoteurs / deux ou trois-roues légers (date-aware: 01/01/2027)
  if (input.vehicleCategory === 'moped_light_2_3') {
    const rule = ELIGIBILITY_RULES_REGISTRY.MOPED_2027_PROCEDURE;
    const before2027 = rule.effectiveDate ? isBeforeIsoDate(currentIso, rule.effectiveDate) : false;

    if (
      input.registrationSituation === 'existing_morocco' &&
      (input.administrativeOperation === 'none' || !input.administrativeOperation)
    ) {
      return {
        status: 'not_required',
        ruleId: rule.id,
        ruleVersion: rule.version,
        evaluatedAt: currentIso,
        titleFr: rule.titleFr,
        titleAr: rule.titleAr,
        headlineFr: 'Bonne nouvelle : vous n’êtes pas obligé de remplacer immédiatement votre plaque.',
        headlineAr: 'خبر سار: لستم مجبرين حالياً على تغيير لوحتكم.',
        reasonFr: before2027
          ? 'Selon les communiqués publics de la NARSA, la nouvelle procédure cyclomoteurs entre en vigueur le 1er janvier 2027 et ne s’impose pas aux détenteurs actuels tant qu’il n’y a ni vente ni demande de duplicata.'
          : 'Selon les communiqués publics de la NARSA, les propriétaires déjà munis d’un titre conforme ne sont pas obligés de changer leur document ou leur plaque tant qu’ils n’effectuent ni vente ni demande de duplicata.',
        reasonAr:
          'بحسب بلاغات نارسا العمومية، لا يُلزم المالكون الحاليون بتغيير لوحاتهم أو وثائقهم ما لم يقوموا بعملية بيع أو طلب نظير.',
        effectiveDate: rule.effectiveDate,
        deadlineDate: null,
        deadlinePassed: null,
        recommendedNextStepFr: 'Conservez votre plaque tant qu’elle reste lisible et qu’aucune démarche de vente/duplicata n’est engagée.',
        recommendedNextStepAr: 'احتفظوا بلوحتكم ما دامت مقروءة ودون عملية بيع أو طلب نظير.',
        sourceRef: rule.sourceRef,
        sourceUrl: rule.sourceUrl,
        verificationStatus: rule.verificationStatus,
        requiresHumanReview: false,
        missingFields: [],
        ...baseDisclaimer(),
      };
    }

    return {
      status: 'manual_review',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite une vérification avant de confirmer le modèle de plaque.',
      headlineAr: 'تتطلب وضعيتكم مراجعة قبل تأكيد نموذج اللوحة.',
      reasonFr: before2027
        ? 'À compter du 1er janvier 2027, la réforme des cyclomoteurs prévoit le certificat d’immatriculation via Al Barid Bank / Barid Cash et un format 180 × 200 mm. Le gabarit graphique exact de l’annexe officielle doit être confirmé.'
        : 'La réforme des cyclomoteurs (format 180 × 200 mm et carte grise via Al Barid Bank / Barid Cash) est en vigueur depuis le 1er janvier 2027. Notre équipe doit vérifier votre justificatif et l’annexe officielle.',
      reasonAr:
        'تنص إصلاحات الدراجات بمحرك (مقاس 180×200 مم والبطاقة الرمادية عبر بريد بنك/بريد كاش) على التحقق من الملحق الرسمي والوثيقة قبل التصنيع.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: !before2027,
      recommendedNextStepFr: 'Déposez votre justificatif pour validation humaine avant lancement en fabrication.',
      recommendedNextStepAr: 'أرفقوا وثيقتكم للتحقق اليدوي قبل التصنيع.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: 'unverified_annex_required',
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // 4. Voitures / Utilitaires (série normale)
  // Cas A — Véhicule neuf au Maroc
  if (input.registrationSituation === 'new_morocco') {
    const rule = ELIGIBILITY_RULES_REGISTRY.NEW_MOROCCO_UNIFIED;
    return {
      status: 'required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite le nouveau modèle de plaque unifiée.',
      headlineAr: 'تتطلب وضعيتكم النموذج الجديد للوحة الموحدة.',
      reasonFr:
        'Tout véhicule neuf soumis à une première immatriculation au Maroc sous le nouveau cadre réglementaire doit être équipé du modèle unifié (MA intégré et double alphabet arabe/latin).',
      reasonAr:
        'يجب تجهيز كل مركبة جديدة مسجلة لأول مرة بالمغرب بالنموذج الموحد (MA مدمج وحروف عربية ولاتينية).',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Configurez votre plaque au format unifié et joignez votre carte grise.',
      recommendedNextStepAr: 'خصصوا لوحتكم وفق النموذج الموحد وأرفقوا البطاقة الرمادية.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Cas B — Véhicule importé
  if (input.registrationSituation === 'imported') {
    const rule = ELIGIBILITY_RULES_REGISTRY.IMPORTED_UNIFIED;
    return {
      status: 'required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite le nouveau modèle de plaque unifiée.',
      headlineAr: 'تتطلب وضعيتكم النموذج الجديد للوحة الموحدة.',
      reasonFr:
        'Tout véhicule importé (neuf ou d’occasion) faisant l’objet d’une immatriculation au Maroc sous le nouveau cadre doit adopter le modèle unifié avec MA intégré et caractères latins.',
      reasonAr:
        'يجب على كل مركبة مستوردة تخضع للتسجيل بالمغرب اعتماد النموذج الموحد المدمج للرمز MA والحروف اللاتينية.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Passez à l’étape suivante pour configurer votre plaque unifiée.',
      recommendedNextStepAr: 'انتقلوا للخطوة التالية لتخصيص اللوحة الموحدة.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Cas C/D/E — Véhicule déjà immatriculé au Maroc
  if (!input.administrativeOperation) {
    return {
      status: 'insufficient_information',
      ruleId: 'RULE-MISSING-OPERATION',
      ruleVersion: ELIGIBILITY_RULES_VERSION,
      evaluatedAt: currentIso,
      titleFr: 'Une précision est nécessaire',
      titleAr: 'مطلوب توضيح إضافي',
      headlineFr: 'Effectuez-vous une démarche particulière pour ce véhicule ?',
      headlineAr: 'هل تقومون بأي إجراء إداري خاص بهذه المركبة؟',
      reasonFr: 'La règle varie en cas de vente (mutation), duplicata, perte/vol ou plaque abîmée.',
      reasonAr: 'تختلف القاعدة في حالة البيع أو طلب نظير أو الضياع أو تلف اللوحة.',
      effectiveDate: null,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Choisissez la démarche correspondant à votre situation.',
      recommendedNextStepAr: 'اختر الإجراء الموافق لوضعيتك.',
      sourceRef: 'Arrêté n° 640.26 (BO n° 7531)',
      verificationStatus: 'partially_verified',
      requiresHumanReview: false,
      missingFields: ['administrativeOperation'],
      ...baseDisclaimer(),
    };
  }

  if (input.administrativeOperation === 'ownership_transfer') {
    const rule = ELIGIBILITY_RULES_REGISTRY.OWNERSHIP_TRANSFER;
    return {
      status: 'required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite le nouveau modèle de plaque unifiée.',
      headlineAr: 'تتطلب وضعيتكم النموذج الجديد للوحة الموحدة.',
      reasonFr:
        'Lors d’un transfert de propriété (mutation), la NARSA prévoit le passage au nouveau modèle unifié de plaque d’immatriculation (MA intégré et double alphabet arabe/latin).',
      reasonAr: 'عند نقل الملكية، يتعين الانتقال إلى النموذج الموحد الجديد للوحة الترقيم.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Configurez votre plaque au format unifié.',
      recommendedNextStepAr: 'خصصوا لوحتكم وفق النموذج الموحد.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  if (input.administrativeOperation === 'lost_stolen') {
    const rule = ELIGIBILITY_RULES_REGISTRY.LOST_OR_STOLEN;
    return {
      status: 'manual_review',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite une vérification avant de confirmer le modèle de plaque.',
      headlineAr: 'تتطلب وضعيتكم مراجعة قبل تأكيد نموذج اللوحة.',
      reasonFr:
        'En cas de perte ou de vol, une déclaration officielle et la vérification de votre carte grise sont indispensables avant toute fabrication.',
      reasonAr: 'في حالة الضياع أو السرقة، يلزم تصريح رسمي والتحقق من البطاقة الرمادية قبل أي تصنيع.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Contactez notre équipe avec la déclaration de perte ou de vol et votre carte grise.',
      recommendedNextStepAr: 'تواصلوا مع فريقنا مرفقين بتصريح الضياع أو السرقة والبطاقة الرمادية.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  if (input.administrativeOperation === 'damaged_illegible') {
    const rule = ELIGIBILITY_RULES_REGISTRY.DAMAGED_PLATE_REPLACEMENT;
    return {
      status: 'optional_replacement',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Le remplacement est recommandé pour lisibilité, sans confondre avec une obligation de changement de régime.',
      headlineAr: 'يُنصح بالاستبدال لضمان الوضوح دون الخلط مع إلزامية تغيير النظام.',
      reasonFr:
        'Une plaque abîmée ou illisible doit être remplacée pour rester conforme sur la voie publique. Toutefois, la seule détérioration matérielle ne doit pas être confondue avec une obligation générale de transition vers un autre régime sans vérification de votre usage.',
      reasonAr:
        'يجب استبدال اللوحة التالفة أو غير المقروءة للسلامة والقابلية للقراءة، دون الخلط التلقائي مع إلزامية التحول لنظام مختلف دون التحقق من الاستعمال.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Vous pouvez commander un remplacement au format unifié ou demander une vérification préalable.',
      recommendedNextStepAr: 'يمكنكم طلب لوحة بديلة أو طلب تحقق مسبق من فريقنا.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  if (
    input.administrativeOperation === 'duplicate_card' ||
    input.administrativeOperation === 'registration_change'
  ) {
    const rule = ELIGIBILITY_RULES_REGISTRY.DUPLICATE_OR_CHANGE;
    return {
      status: 'manual_review',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Votre situation nécessite une vérification avant de confirmer le modèle de plaque.',
      headlineAr: 'تتطلب وضعيتكم مراجعة قبل تأكيد نموذج اللوحة.',
      reasonFr:
        'Les conséquences d’un duplicata ou d’une modification administrative sur l’obligation immédiate de changer la plaque dépendent de votre dossier et doivent être confirmées avant commande.',
      reasonAr:
        'تعتمد آثار طلب النظير أو التعديل الإداري على ملف المركبة ويتعين التحقق منها قبل الطلب.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Faites vérifier votre carte grise ou récépissé avant de lancer la fabrication.',
      recommendedNextStepAr: 'تحققوا من البطاقة الرمادية أو الوصل قبل التصنيع.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: true,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Ici : administrativeOperation === 'none'
  if (!input.currentPlateFormat || input.currentPlateFormat === 'unknown') {
    return {
      status: 'insufficient_information',
      ruleId: 'RULE-MISSING-CURRENT-FORMAT',
      ruleVersion: ELIGIBILITY_RULES_VERSION,
      evaluatedAt: currentIso,
      titleFr: 'Une précision sur votre plaque actuelle',
      titleAr: 'توضيح حول لوحتكم الحالية',
      headlineFr: 'À quoi ressemble votre plaque actuelle ?',
      headlineAr: 'كيف تبدو لوحتكم الحالية؟',
      reasonFr:
        'Seules les anciennes plaques de série normale portant des lettres latines et un « MA » séparé sont concernées par l’échéance internationale du 31/12/2026.',
      reasonAr:
        'فقط اللوحات القديمة الحاملة لحروف لاتينية ورمز MA منفصل هي المعنية بأجل 31/12/2026 للسير الدولي.',
      effectiveDate: null,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Indiquez le format actuel de votre plaque (avec ou sans lettres latines / MA).',
      recommendedNextStepAr: 'حددوا صيغة لوحتكم الحالية.',
      sourceRef: 'Arrêté n° 640.26 (BO n° 7531) & mise au point NARSA',
      verificationStatus: 'partially_verified',
      requiresHumanReview: false,
      missingFields: ['currentPlateFormat'],
      ...baseDisclaimer(),
    };
  }

  if (input.currentPlateFormat === 'new_unified_integrated_ma') {
    const rule = ELIGIBILITY_RULES_REGISTRY.ALREADY_UNIFIED;
    return {
      status: 'not_required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Bonne nouvelle : d’après les informations fournies, votre plaque correspond déjà au modèle unifié.',
      headlineAr: 'خبر سار: بحسب المعطيات المقدمة، لوحتكم تطابق النموذج الموحد مسبقاً.',
      reasonFr: 'Si elle est lisible et en bon état, vous n’avez pas besoin de la remplacer.',
      reasonAr: 'إذا كانت مقروءة وفي حالة جيدة فلا داعي لاستبدالها.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Aucun remplacement n’est nécessaire. Vous pouvez uniquement consulter nos accessoires si besoin.',
      recommendedNextStepAr: 'لا حاجة لأي استبدال حالياً.',
      sourceRef: rule.sourceRef,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Cas C : Ancienne plaque nationale (sans lettres latines)
  if (input.currentPlateFormat === 'old_domestic_arabic') {
    if (input.intendedUse === 'international') {
      const rule = ELIGIBILITY_RULES_REGISTRY.EXISTING_INTERNATIONAL_DEADLINE;
      const deadlinePassed = rule.transitionEnd
        ? isAfterIsoDate(currentIso, rule.transitionEnd)
        : false;
      return {
        status: 'required',
        ruleId: rule.id,
        ruleVersion: rule.version,
        evaluatedAt: currentIso,
        titleFr: 'Circulation internationale envisagée — Modèle unifié requis',
        titleAr: 'سير دولي مرتقب — النموذج الموحد مطلوب',
        headlineFr: 'Pour circuler à l’étranger, votre véhicule doit adopter le modèle unifié.',
        headlineAr: 'للسير خارج المغرب، يجب اعتماد النموذج الموحد.',
        reasonFr: deadlinePassed
          ? 'L’échéance transitoire du 31 décembre 2026 est dépassée. Pour tout trajet à l’international, le modèle unifié (MA intégré et double alphabet arabe/latin) est requis.'
          : 'Pour la circulation internationale, le modèle unifié (MA intégré et double alphabet arabe/latin) est requis. L’échéance transitoire communiquée par la NARSA est le 31 décembre 2026.',
        reasonAr: deadlinePassed
          ? 'تجاوزنا أجل 31 دجنبر 2026. يلزم النموذج الموحد لأي سير دولي.'
          : 'يلزم النموذج الموحد للسير الدولي، والأجل الانتقالي المعلن من طرف نارسا هو 31 دجنبر 2026.',
        effectiveDate: rule.effectiveDate,
        deadlineDate: rule.transitionEnd,
        deadlinePassed,
        recommendedNextStepFr: 'Configurez votre plaque unifiée avant votre départ à l’international.',
        recommendedNextStepAr: 'خصصوا لوحتكم الموحدة قبل السفر للخارج.',
        sourceRef: rule.sourceRef,
        sourceUrl: rule.sourceUrl,
        verificationStatus: rule.verificationStatus,
        requiresHumanReview: false,
        missingFields: [],
        ...baseDisclaimer(),
      };
    }

    const rule = ELIGIBILITY_RULES_REGISTRY.EXISTING_DOMESTIC_VALID;
    return {
      status: 'not_required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: 'Bonne nouvelle : d’après les informations fournies, vous n’êtes pas actuellement obligé de remplacer votre plaque.',
      headlineAr: 'خبر سار: بحسب المعطيات المقدمة، لستم مجبرين حالياً على تغيير لوحتكم.',
      reasonFr:
        'La NARSA a précisé que les anciennes plaques nationales (sans lettres latines) restent valables pour la circulation au Maroc jusqu’au premier transfert de propriété (mutation).',
      reasonAr:
        'أوضحت نارسا أن اللوحات الوطنية القديمة (بدون حروف لاتينية) تبقى صالحة للسير داخل المغرب إلى غاية أول عملية نقل للملكية.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: null,
      deadlinePassed: null,
      recommendedNextStepFr: 'Vous pouvez conserver votre plaque actuelle. Aucun achat n’est nécessaire.',
      recommendedNextStepAr: 'يمكنكم الاحتفاظ بلوحتكم الحالية ولا حاجة لأي شراء.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Cas D : Ancienne plaque internationale (lettres latines + MA séparé)
  if (!input.intendedUse || input.intendedUse === 'unknown') {
    return {
      status: 'insufficient_information',
      ruleId: 'RULE-MISSING-INTENDED-USE',
      ruleVersion: ELIGIBILITY_RULES_VERSION,
      evaluatedAt: currentIso,
      titleFr: 'Une précision sur l’usage du véhicule',
      titleAr: 'توضيح حول استعمال المركبة',
      headlineFr: 'Circulez-vous à l’étranger avec ce véhicule ?',
      headlineAr: 'هل تسافرون بهذه المركبة خارج المغرب؟',
      reasonFr:
        'Pour les anciennes plaques avec lettres latines et MA séparé, l’échéance du 31 décembre 2026 s’applique aux véhicules circulant à l’international.',
      reasonAr:
        'بالنسبة للوحات القديمة ذات الحروف اللاتينية ورمز MA المنفصل، يهم أجل 31 دجنبر 2026 المركبات التي تسير دولياً.',
      effectiveDate: null,
      deadlineDate: '2026-12-31',
      deadlinePassed: isAfterIsoDate(currentIso, '2026-12-31'),
      recommendedNextStepFr: 'Précisez si vous circulez uniquement au Maroc ou aussi à l’étranger.',
      recommendedNextStepAr: 'حددوا ما إذا كان السير داخل المغرب فقط أم دولياً أيضاً.',
      sourceRef: 'Mise au point publique NARSA & Arrêté n° 640.26',
      verificationStatus: 'partially_verified',
      requiresHumanReview: false,
      missingFields: ['intendedUse'],
      ...baseDisclaimer(),
    };
  }

  if (input.intendedUse === 'international') {
    const rule = ELIGIBILITY_RULES_REGISTRY.EXISTING_INTERNATIONAL_DEADLINE;
    const deadlinePassed = rule.transitionEnd
      ? isAfterIsoDate(currentIso, rule.transitionEnd)
      : false;
    return {
      status: 'required',
      ruleId: rule.id,
      ruleVersion: rule.version,
      evaluatedAt: currentIso,
      titleFr: rule.titleFr,
      titleAr: rule.titleAr,
      headlineFr: deadlinePassed
        ? 'Votre situation nécessite le nouveau modèle de plaque unifiée (échéance du 31/12/2026 dépassée).'
        : 'Votre situation nécessite le nouveau modèle de plaque unifiée avant le 31 décembre 2026.',
      headlineAr: deadlinePassed
        ? 'تتطلب وضعيتكم النموذج الموحد الجديد (تجاوز أجل 31/12/2026).'
        : 'تتطلب وضعيتكم النموذج الموحد الجديد قبل 31 دجنبر 2026.',
      reasonFr: deadlinePassed
        ? 'La période transitoire communiquée par la NARSA pour les anciennes plaques internationales (MA séparé) s’est terminée le 31 décembre 2026. Le modèle unifié avec MA intégré est désormais requis.'
        : 'Les véhicules de la série normale portant l’ancien format international (lettres latines + MA séparé) doivent passer au modèle unifié au plus tard le 31 décembre 2026.',
      reasonAr: deadlinePassed
        ? 'انتهت الفترة الانتقالية المعلنة في 31 دجنبر 2026 بالنسبة للوحات الدولية القديمة.'
        : 'يتعين على المركبات الحاملة للصيغة الدولية القديمة الانتقال إلى النموذج الموحد في أجل أقصاه 31 دجنبر 2026.',
      effectiveDate: rule.effectiveDate,
      deadlineDate: rule.transitionEnd,
      deadlinePassed,
      recommendedNextStepFr: 'Configurez votre plaque unifiée avec MA intégré.',
      recommendedNextStepAr: 'خصصوا لوحتكم الموحدة مع رمز MA المدمج.',
      sourceRef: rule.sourceRef,
      sourceUrl: rule.sourceUrl,
      verificationStatus: rule.verificationStatus,
      requiresHumanReview: false,
      missingFields: [],
      ...baseDisclaimer(),
    };
  }

  // Ancienne plaque internationale mais usage strictement national -> revue / prudence
  return {
    status: 'not_required',
    ruleId: ELIGIBILITY_RULES_REGISTRY.EXISTING_DOMESTIC_VALID.id,
    ruleVersion: ELIGIBILITY_RULES_VERSION,
    evaluatedAt: currentIso,
    titleFr: 'Usage national uniquement — Remplacement non exigé immédiatement',
    titleAr: 'سير وطني فقط — لا يلزم التغيير الفوري',
    headlineFr: 'Bonne nouvelle : pour un usage strictement au Maroc, vous n’êtes pas actuellement obligé de remplacer votre plaque.',
    headlineAr: 'خبر سار: للاستعمال داخل المغرب فقط، لستم مجبرين حالياً على تغيير اللوحة.',
    reasonFr:
      'Selon la mise au point publique de la NARSA, l’échéance du 31 décembre 2026 cible la circulation internationale. Pour un usage exclusivement national, le passage au nouveau modèle intervient au plus tard lors de la prochaine cession (mutation). Si vous envisagez de voyager à l’étranger, remplacez-la au préalable.',
    reasonAr:
      'بحسب توضيح نارسا العمومي، يخص أجل 31 دجنبر 2026 السير الدولي فقط. للاستعمال الوطني يبقى التغيير عند نقل الملكية.',
    effectiveDate: '2026-08-03',
    deadlineDate: null,
    deadlinePassed: null,
    recommendedNextStepFr: 'Conservez votre plaque actuelle tant que vous ne circulez pas à l’étranger ni ne vendez le véhicule.',
    recommendedNextStepAr: 'احتفظوا بلوحتكم الحالية ما لم تسافروا بها خارج المغرب أو تبيعوها.',
    sourceRef: ELIGIBILITY_RULES_REGISTRY.EXISTING_DOMESTIC_VALID.sourceRef,
    sourceUrl: ELIGIBILITY_RULES_REGISTRY.EXISTING_DOMESTIC_VALID.sourceUrl,
    verificationStatus: 'partially_verified',
    requiresHumanReview: false,
    missingFields: [],
    ...baseDisclaimer(),
  };
}
