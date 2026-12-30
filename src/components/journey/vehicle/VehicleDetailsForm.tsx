/**
 * Vehicle eligibility details form (category, format, usage, transfer/damage, confirmation).
 */
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type {
  AdministrativeOperation,
  CurrentPlateFormat,
  IntendedUse,
  RegistrationSituation,
  VehicleCategory,
  VehicleEligibilityInput,
} from "../../../types/order";

interface VehicleDetailsFormProps {
  isAr: boolean;
  vehicle: VehicleEligibilityInput;
  confirmed: boolean;
  formError: string | null;
  setFormError: (v: string | null) => void;
  showPlateFormatField: boolean;
  showIntendedUseField: boolean;
  regNumExtracted: boolean;
  prefExtracted: boolean;
  updateField: <K extends keyof VehicleEligibilityInput>(key: K, value: VehicleEligibilityInput[K]) => void;
  onChangeConfirmed: (checked: boolean) => void;
  onSubmit: () => void;
}

export function VehicleDetailsForm({
  isAr, vehicle, confirmed, formError, setFormError, showPlateFormatField,
  showIntendedUseField, regNumExtracted, prefExtracted, updateField, onChangeConfirmed, onSubmit
}: VehicleDetailsFormProps) {
  const handleSubmit = onSubmit;
  return (
      <div className="pt-6 border-t border-sand-border dark:border-walnut-border space-y-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-charcoal dark:text-ivory">
            {isAr ? 'معلومات سريعة عن مركبتكم' : 'Quelques précisions sur votre véhicule'}
          </h3>
          <p className="text-xs sm:text-sm text-stone dark:text-sand-soft">
            {isAr
              ? 'تسمح لنا هذه الأسئلة بتحديد ما إذا كانت سيارتكم معنية فعلاً بتغيير اللوحة.'
              : 'Ces réponses nous permettent de vérifier si vous avez réellement besoin d’une nouvelle plaque.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Type de véhicule */}
          <div className="space-y-1.5">
            <label
              htmlFor="veh-category"
              className="block text-sm font-semibold text-charcoal dark:text-ivory"
            >
              {isAr ? 'نوع المركبة *' : 'Type de véhicule *'}
            </label>
            <select
              id="veh-category"
              value={vehicle.vehicleCategory}
              onChange={(e) =>
                updateField('vehicleCategory', e.target.value as VehicleCategory | '')
              }
              className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
            >
              <option value="">
                {isAr ? '— اختر نوع المركبة —' : '— Choisir une catégorie —'}
              </option>
              <option value="normal_car">
                {isAr ? 'سيارة / مركبة نفعية (سلسلة عادية)' : 'Voiture ou utilitaire (série normale)'}
              </option>
              <option value="moped_light_2_3">
                {isAr ? 'دراجة بمحرك أو خفيفة (≤ 50 سم³)' : 'Cyclomoteur / 2–3 roues légers'}
              </option>
              <option value="trailer_over_750">
                {isAr ? 'مقطورة (أكثر من 750 كغ)' : 'Remorque (plus de 750 kg)'}
              </option>
              <option value="special_other">
                {isAr ? 'سلسلة خاصة أو أخرى' : 'Série spéciale ou autre véhicule'}
              </option>
            </select>
          </div>

          {/* Situation d'immatriculation */}
          {(vehicle.vehicleCategory === 'normal_car' ||
            vehicle.vehicleCategory === 'moped_light_2_3') && (
            <div className="space-y-1.5">
              <label
                htmlFor="veh-situation"
                className="block text-sm font-semibold text-charcoal dark:text-ivory"
              >
                {isAr ? 'وضعية التسجيل *' : 'Situation du véhicule *'}
              </label>
              <select
                id="veh-situation"
                value={vehicle.registrationSituation}
                onChange={(e) =>
                  updateField(
                    'registrationSituation',
                    e.target.value as RegistrationSituation | ''
                  )
                }
                className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              >
                <option value="">
                  {isAr ? '— اختر الوضعية —' : '— Choisir la situation —'}
                </option>
                <option value="existing_morocco">
                  {isAr ? 'مركبة مسجلة مسبقاً بالمغرب' : 'Déjà immatriculé au Maroc'}
                </option>
                <option value="new_morocco">
                  {isAr ? 'مركبة جديدة (أول تسجيل بالمغرب)' : 'Véhicule neuf (première immatriculation)'}
                </option>
                <option value="imported">
                  {isAr ? 'مركبة مستوردة من الخارج' : 'Véhicule importé (neuf ou occasion)'}
                </option>
              </select>
            </div>
          )}

          {/* Pays d'origine (conditionnel si importé) */}
          {vehicle.registrationSituation === 'imported' && (
            <div className="space-y-1.5">
              <label
                htmlFor="veh-country"
                className="block text-sm font-semibold text-charcoal dark:text-ivory"
              >
                {isAr ? 'بلد التسجيل السابق (اختياري)' : 'Pays d’immatriculation précédent (optionnel)'}
              </label>
              <input
                id="veh-country"
                type="text"
                value={vehicle.countryOfRegistration ?? ''}
                onChange={(e) => updateField('countryOfRegistration', e.target.value)}
                placeholder={isAr ? 'مثال: فرنسا، إسبانيا...' : 'Ex. : France, Espagne, Allemagne...'}
                className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              />
            </div>
          )}

          {/* Démarche administrative (conditionnel si déjà immatriculé) */}
          {vehicle.registrationSituation === 'existing_morocco' &&
            (vehicle.vehicleCategory === 'normal_car' ||
              vehicle.vehicleCategory === 'moped_light_2_3') && (
              <div className="space-y-1.5">
                <label
                  htmlFor="veh-operation"
                  className="block text-sm font-semibold text-charcoal dark:text-ivory"
                >
                  {isAr ? 'سبب الطلب أو الإجراء الحالي' : 'Démarche en cours'}
                </label>
                <select
                  id="veh-operation"
                  value={vehicle.administrativeOperation}
                  onChange={(e) =>
                    updateField(
                      'administrativeOperation',
                      e.target.value as AdministrativeOperation | ''
                    )
                  }
                  className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
                >
                  <option value="">
                    {isAr ? '— اختر سبباً —' : '— Préciser la démarche —'}
                  </option>
                  <option value="none">
                    {isAr ? 'لا يوجد إجراء — أريد فقط التحقق' : 'Aucune démarche — je veux vérifier'}
                  </option>
                  <option value="ownership_transfer">
                    {isAr ? 'بيع / نقل الملكية' : 'Achat ou changement de propriétaire'}
                  </option>
                  <option value="damaged_illegible">
                    {isAr ? 'لوحة مكسورة أو غير مقروءة' : 'Plaque abîmée ou illisible'}
                  </option>
                  <option value="lost_stolen">
                    {isAr ? 'لوحة مفقودة أو مسروقة' : 'Plaque perdue ou volée'}
                  </option>
                  <option value="duplicate_card">
                    {isAr ? 'نظير البطاقة الرمادية' : 'Duplicata de carte grise'}
                  </option>
                  <option value="registration_change">
                    {isAr ? 'تعديل معطيات التسجيل' : 'Modification des données du véhicule'}
                  </option>
                </select>
              </div>
            )}

          {/* Format actuel de la plaque (conditionnel) */}
          {showPlateFormatField && (
            <div className="space-y-1.5">
              <label
                htmlFor="veh-format"
                className="block text-sm font-semibold text-charcoal dark:text-ivory"
              >
                {isAr ? 'كيف تبدو لوحتكم الحالية؟' : 'Format de votre plaque actuelle'}
              </label>
              <select
                id="veh-format"
                value={vehicle.currentPlateFormat}
                onChange={(e) =>
                  updateField(
                    'currentPlateFormat',
                    e.target.value as CurrentPlateFormat | ''
                  )
                }
                className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              >
                <option value="">
                  {isAr ? '— اختر صيغة اللوحة الحالية —' : '— Choisir votre plaque actuelle —'}
                </option>
                <option value="old_domestic_arabic">
                  {isAr ? 'قديمة بدون حروف لاتينية (مغرب فقط)' : 'Ancienne plaque sans lettres latines'}
                </option>
                <option value="old_international_separate_ma">
                  {isAr ? 'قديمة بحروف لاتينية ورمز MA منفصل' : 'Ancienne plaque avec lettres latines et MA séparé'}
                </option>
                <option value="new_unified_integrated_ma">
                  {isAr ? 'النموذج الموحد الجديد (MA مدمج)' : 'Nouveau modèle unifié (MA intégré)'}
                </option>
                <option value="unknown">
                  {isAr ? 'لست متأكداً' : 'Je ne sais pas'}
                </option>
              </select>
            </div>
          )}

          {/* Usage national / international (conditionnel uniquement si pertinent) */}
          {showIntendedUseField && (
            <div className="space-y-1.5">
              <label
                htmlFor="veh-use"
                className="block text-sm font-semibold text-charcoal dark:text-ivory"
              >
                {isAr ? 'أين تستعملون المركبة؟' : 'Usage prévu'}
              </label>
              <select
                id="veh-use"
                value={vehicle.intendedUse}
                onChange={(e) => updateField('intendedUse', e.target.value as IntendedUse | '')}
                className="w-full min-h-[46px] px-3.5 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              >
                <option value="">
                  {isAr ? '— اختر الاستعمال —' : '— Préciser l’usage —'}
                </option>
                <option value="national_only">
                  {isAr ? 'داخل المغرب فقط' : 'Au Maroc uniquement'}
                </option>
                <option value="international">
                  {isAr ? 'داخل المغرب وخارجه (سير دولي)' : 'Maroc et trajets à l’international'}
                </option>
              </select>
            </div>
          )}

          {/* Numéro d'immatriculation optionnel (distingué si prérempli) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="veh-reg-num"
                className="block text-sm font-semibold text-charcoal dark:text-ivory"
              >
                {isAr ? 'أرقام اللوحة (اختياري هنا)' : 'Numéro de la plaque (optionnel)'}
              </label>
              {regNumExtracted && (
                <span className="text-[11px] font-semibold text-olive dark:text-olive-light">
                  {isAr ? 'مقروء من الملف — تأكد' : 'Prérempli — à vérifier'}
                </span>
              )}
            </div>
            <input
              id="veh-reg-num"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={vehicle.registrationNumber ?? ''}
              onChange={(e) =>
                updateField(
                  'registrationNumber',
                  e.target.value.replace(/\D/g, '').slice(0, 5)
                )
              }
              placeholder="48120"
              className="w-full min-h-[46px] px-3.5 text-sm font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
            />
          </div>

          {/* Code ville prérempli si détecté */}
          {prefExtracted && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="veh-pref-detected"
                  className="block text-sm font-semibold text-charcoal dark:text-ivory"
                >
                  {isAr ? 'رقم المدينة المكتشف' : 'Numéro de ville détecté'}
                </label>
                <span className="text-[11px] font-semibold text-olive dark:text-olive-light">
                  {isAr ? 'مقروء من الملف — تأكد' : 'Prérempli — à vérifier'}
                </span>
              </div>
              <input
                id="veh-pref-detected"
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={vehicle.prefectureCode ?? ''}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 2);
                  updateField('prefectureCode', val ? Number(val) : null);
                }}
                className="w-full min-h-[46px] px-3.5 text-sm font-mono rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 focus:ring-burgundy/30 focus:border-burgundy"
              />
            </div>
          )}
        </div>

        {/* Confirmation simple */}
        <label className="flex items-start gap-3 cursor-pointer text-sm text-charcoal-soft dark:text-sand pt-2">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => {
              setFormError(null);
              onChangeConfirmed(e.target.checked);
            }}
            className="mt-1 h-4 w-4 rounded border-sand-strong"
          />
          <span>
            {isAr
              ? 'أؤكد أن هذه المعلومات صحيحة للتحقق من وضعية لوحتي.'
              : 'Je confirme que ces informations sont exactes pour vérifier mon éligibilité.'}
          </span>
        </label>

        {formError && (
          <p className="text-sm font-semibold text-burgundy dark:text-terracotta-pale" role="alert">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <span className="text-xs text-stone dark:text-sand-soft inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-olive dark:text-olive-light" />
            {isAr
              ? 'لن يُطلب منكم أي شراء إذا لم تكونوا بحاجة إلى لوحة جديدة.'
              : 'Aucun achat n’est imposé si votre plaque actuelle reste valable.'}
          </span>

          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
          >
            {isAr ? 'التحقق من أهلية مركبتي' : 'Vérifier mon éligibilité'}
            <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
  );
}
