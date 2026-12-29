import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  MessageCircle,
  ShieldAlert,
} from 'lucide-react';
import { WHATSAPP_NUMBER } from '../../data/catalog';
import type {
  AdministrativeOperation,
  CurrentPlateFormat,
  EligibilityAssessment,
  IntendedUse,
  RegistrationSituation,
  VehicleCategory,
  VehicleEligibilityInput,
} from '../../types/order';

interface StepEligibilityProps {
  vehicle: VehicleEligibilityInput;
  assessment: EligibilityAssessment;
  onUpdateVehicle: (patch: Partial<VehicleEligibilityInput>) => void;
  onBack: () => void;
  onContinueToPlate: () => void;
  onBrowseAccessories: () => void;
  lang: 'fr' | 'ar';
}

export function StepEligibility({
  vehicle,
  assessment,
  onUpdateVehicle,
  onBack,
  onContinueToPlate,
  onBrowseAccessories,
  lang,
}: StepEligibilityProps) {
  const isAr = lang === 'ar';

  const statusMeta = {
    required: {
      label: isAr ? 'التغيير مطلوب' : 'Remplacement requis',
      tone: 'border-burgundy/40 bg-burgundy/6 text-burgundy dark:text-brass-pale',
      icon: ShieldAlert,
    },
    not_required: {
      label: isAr ? 'غير إجباري حالياً' : 'Non obligatoire actuellement',
      tone: 'border-olive/40 bg-olive/8 text-olive dark:text-olive-light',
      icon: CheckCircle2,
    },
    optional_replacement: {
      label: isAr ? 'استبدال للوضوح / اختياري' : 'Remplacement recommandé',
      tone: 'border-brass/50 bg-brass/10 text-brass-text dark:text-brass-pale',
      icon: AlertCircle,
    },
    manual_review: {
      label: isAr ? 'تحقق يدوي مطلوب' : 'Vérification manuelle requise',
      tone: 'border-terracotta/45 bg-terracotta/10 text-terracotta-dark dark:text-terracotta-pale',
      icon: AlertCircle,
    },
    insufficient_information: {
      label: isAr ? 'معلومة إضافية مطلوبة' : 'Précision manquante',
      tone: 'border-sand-strong bg-sand/70 dark:bg-walnut text-stone dark:text-brass-pale',
      icon: HelpCircle,
    },
  }[assessment.status];

  const Icon = statusMeta.icon;

  const missingField = assessment.missingFields[0];

  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Bonjour BLAKTY, je souhaite une vérification manuelle de ma situation véhicule (règle ${assessment.ruleId}, catégorie: ${vehicle.vehicleCategory}, démarche: ${vehicle.administrativeOperation || 'non précisée'}).`
  )}`;

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-brass-text dark:text-brass-pale mb-2">
          {statusMeta.label} · {assessment.evaluatedAt}
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
          {isAr ? assessment.headlineAr : assessment.headlineFr}
        </h2>
      </div>

      {/* Carte résultat sobre et honnête */}
      <div className={`rounded-xl border p-6 space-y-4 ${statusMeta.tone}`}>
        <div className="flex items-start gap-3">
          <Icon className="h-6 w-6 shrink-0 mt-0.5" />
          <div className="space-y-2 text-charcoal dark:text-ivory">
            <p className="text-sm sm:text-base font-semibold">
              {isAr ? assessment.titleAr : assessment.titleFr}
            </p>
            <p className="text-sm text-charcoal-soft dark:text-sand leading-relaxed">
              {isAr ? assessment.reasonAr : assessment.reasonFr}
            </p>
            {assessment.deadlineDate && (
              <p className="text-xs font-semibold text-burgundy dark:text-brass-pale">
                {isAr ? 'الأجل المعلن :' : 'Échéance communiquée :'} {assessment.deadlineDate}
                {assessment.deadlinePassed
                  ? isAr
                    ? ' (انتهى الأجل)'
                    : ' (échéance dépassée)'
                  : ''}
              </p>
            )}
          </div>
        </div>

        {/* Question manquante posée en ligne sans recommencer */}
        {missingField && (
          <div className="pt-4 border-t border-sand-border dark:border-walnut-border space-y-2">
            {missingField === 'vehicleCategory' && (
              <select
                aria-label={isAr ? 'نوع المركبة' : 'Type de véhicule'}
                value={vehicle.vehicleCategory}
                onChange={(e) =>
                  onUpdateVehicle({ vehicleCategory: e.target.value as VehicleCategory | '' })
                }
                className="w-full sm:w-auto min-w-[280px] min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory"
              >
                <option value="">{isAr ? '— اختر نوع المركبة —' : '— Choisir la catégorie —'}</option>
                <option value="normal_car">{isAr ? 'سيارة / مركبة نفعية' : 'Voiture ou utilitaire'}</option>
                <option value="moped_light_2_3">{isAr ? 'دراجة بمحرك خفيفة' : 'Cyclomoteur / 2–3 roues'}</option>
                <option value="trailer_over_750">{isAr ? 'مقطورة > 750 كغ' : 'Remorque > 750 kg'}</option>
                <option value="special_other">{isAr ? 'فئة خاصة' : 'Série spéciale / autre'}</option>
              </select>
            )}

            {missingField === 'registrationSituation' && (
              <select
                aria-label={isAr ? 'وضعية التسجيل' : 'Situation d’immatriculation'}
                value={vehicle.registrationSituation}
                onChange={(e) =>
                  onUpdateVehicle({
                    registrationSituation: e.target.value as RegistrationSituation | '',
                  })
                }
                className="w-full sm:w-auto min-w-[280px] min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory"
              >
                <option value="">{isAr ? '— اختر الوضعية —' : '— Choisir la situation —'}</option>
                <option value="existing_morocco">{isAr ? 'مسجلة مسبقاً بالمغرب' : 'Déjà immatriculé au Maroc'}</option>
                <option value="new_morocco">{isAr ? 'جديدة' : 'Véhicule neuf'}</option>
                <option value="imported">{isAr ? 'مستوردة' : 'Véhicule importé'}</option>
              </select>
            )}

            {missingField === 'administrativeOperation' && (
              <select
                aria-label={isAr ? 'الإجراء الإداري' : 'Démarche en cours'}
                value={vehicle.administrativeOperation}
                onChange={(e) =>
                  onUpdateVehicle({
                    administrativeOperation: e.target.value as AdministrativeOperation | '',
                  })
                }
                className="w-full sm:w-auto min-w-[280px] min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory"
              >
                <option value="">{isAr ? '— اختر الإجراء —' : '— Préciser la démarche —'}</option>
                <option value="none">{isAr ? 'لا يوجد إجراء — تحقق فقط' : 'Aucune démarche — vérifier simplement'}</option>
                <option value="ownership_transfer">{isAr ? 'بيع / نقل الملكية' : 'Changement de propriétaire'}</option>
                <option value="damaged_illegible">{isAr ? 'لوحة تالفة أو غير مقروءة' : 'Plaque abîmée ou illisible'}</option>
                <option value="lost_stolen">{isAr ? 'ضياع أو سرقة' : 'Perte ou vol'}</option>
                <option value="duplicate_card">{isAr ? 'نظير البطاقة الرمادية' : 'Duplicata de carte grise'}</option>
                <option value="registration_change">{isAr ? 'تعديل معطيات التسجيل' : 'Modification des données'}</option>
              </select>
            )}

            {missingField === 'currentPlateFormat' && (
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      id: 'old_domestic_arabic' as const,
                      label: isAr ? 'بدون حروف لاتينية' : 'Sans lettres latines',
                    },
                    {
                      id: 'old_international_separate_ma' as const,
                      label: isAr ? 'حروف لاتينية و MA منفصل' : 'Avec lettres latines et MA séparé',
                    },
                    {
                      id: 'new_unified_integrated_ma' as const,
                      label: isAr ? 'النموذج الموحد (MA مدمج)' : 'Nouveau modèle (MA intégré)',
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateVehicle({ currentPlateFormat: opt.id as CurrentPlateFormat })}
                    className="min-h-[44px] px-4 text-sm font-semibold rounded-lg bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border border-sand-strong dark:border-walnut-border hover:border-burgundy transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {missingField === 'intendedUse' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateVehicle({ intendedUse: 'national_only' as IntendedUse })}
                  className="min-h-[44px] px-4 text-sm font-semibold rounded-lg bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border border-sand-strong dark:border-walnut-border hover:border-olive transition-colors"
                >
                  {isAr ? 'داخل المغرب فقط' : 'Maroc uniquement'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateVehicle({ intendedUse: 'international' as IntendedUse })}
                  className="min-h-[44px] px-4 text-sm font-semibold rounded-lg bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border border-sand-strong dark:border-walnut-border hover:border-burgundy transition-colors"
                >
                  {isAr ? 'المغرب والخارج (دولي)' : 'Maroc et international'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Source & limites claires */}
      <div className="space-y-2 text-xs text-stone dark:text-sand-soft leading-relaxed">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-charcoal dark:text-ivory">
            {isAr ? 'المرجع :' : 'Source de référence :'}
          </span>
          <span>{assessment.sourceRef}</span>
          {assessment.sourceUrl && (
            <a
              href={assessment.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-burgundy dark:text-brass-pale underline underline-offset-4"
            >
              {isAr ? 'مصدر عمومي' : 'Consulter'}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </p>
        <p>{isAr ? assessment.disclaimerAr : assessment.disclaimerFr}</p>
        {assessment.verificationStatus === 'unverified_annex_required' && (
          <p className="text-terracotta-dark dark:text-terracotta-pale font-medium">
            {isAr
              ? 'ملاحظة: بعض ملاحق الجريدة الرسمية الخاصة بهذه الفئة لا تزال قيد المراجعة والتوثيق.'
              : 'Limite : l’annexe officielle détaillée pour ce cas reste à confirmer avant fabrication.'}
          </p>
        )}
      </div>

      {/* Actions adaptées au résultat — sans jamais forcer un achat inutile */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-sand-border dark:border-walnut-border">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
        >
          <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          {isAr ? 'تعديل المعلومات' : 'Modifier mes informations'}
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {assessment.status === 'not_required' && (
            <>
              <button
                type="button"
                onClick={onBrowseAccessories}
                className="min-h-[48px] px-5 inline-flex items-center gap-2 text-sm font-semibold text-ivory bg-olive hover:bg-olive-dark rounded-lg transition-colors"
              >
                {isAr ? 'تصفح الإكسسوارات فقط' : 'Voir nos accessoires'}
              </button>
              <button
                type="button"
                onClick={onContinueToPlate}
                className="min-h-[48px] px-4 text-sm font-semibold text-burgundy dark:text-brass-pale underline underline-offset-4"
              >
                {isAr ? 'أريد مع ذلك تخصيص لوحة' : 'Configurer une plaque quand même'}
              </button>
            </>
          )}

          {(assessment.status === 'required' || assessment.status === 'optional_replacement') && (
            <button
              type="button"
              onClick={onContinueToPlate}
              className="min-h-[48px] px-6 inline-flex items-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
            >
              {isAr ? 'تخصيص لوحتي' : 'Configurer ma plaque'}
              <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          )}

          {assessment.status === 'manual_review' && (
            <>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-5 inline-flex items-center gap-2 text-sm font-semibold text-ivory bg-olive hover:bg-olive-dark rounded-lg transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                {isAr ? 'طلب مراجعة عبر واتساب' : 'Demander une vérification'}
              </a>
              <button
                type="button"
                onClick={onContinueToPlate}
                className="min-h-[48px] px-4 text-sm font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
              >
                {isAr ? 'متابعة مع تعليق المراجعة' : 'Préparer ma demande'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
