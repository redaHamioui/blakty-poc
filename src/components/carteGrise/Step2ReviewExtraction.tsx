import { AlertTriangle, ArrowLeft, ArrowRight, CheckCircle2, Edit3 } from 'lucide-react';
import { ARABIC_SERIES_LETTERS } from '../../data/moroccoData';
import { CARTE_GRISE_FIELD_LABELS_FR, computeManualFieldDiffs } from '../../lib/carteGriseWorkflow';
import type {
  CarteGriseFieldKey,
  CarteGriseFields,
  CarteGriseOcrExtraction,
} from '../../types/carteGrise';
import type { VehicleCategory } from '../../types/order';

interface Step2ReviewExtractionProps {
  extraction: CarteGriseOcrExtraction;
  fields: CarteGriseFields;
  onChangeFields: (next: CarteGriseFields) => void;
  onBack: () => void;
  onContinue: () => void;
  isSaving: boolean;
  lang: 'fr' | 'ar';
}

function renderStatusBadge(
  extraction: CarteGriseOcrExtraction,
  key: CarteGriseFieldKey,
  currentVal: unknown,
  isAr: boolean
) {
  const meta = extraction.fields[key];
  const raw = meta?.rawOcrValue ?? null;
  const isEdited =
    (raw === null ? '' : String(raw).trim()) !==
    (currentVal === null || currentVal === undefined ? '' : String(currentVal).trim());

  if (isEdited) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded bg-brass/20 text-brass-deep dark:text-brass-pale border border-brass/50">
        <Edit3 className="h-2.5 w-2.5" />
        {isAr ? 'مُعدَّل يدوياً' : 'Corrigé manuellement'}
      </span>
    );
  }
  if (meta?.source === 'missing' || currentVal === null || currentVal === '') {
    return (
      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-burgundy/12 text-burgundy dark:text-alert-soft border border-burgundy/35">
        MISSING / UNREADABLE
      </span>
    );
  }
  if (meta.confidence === 'low') {
    return (
      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-terracotta/15 text-terracotta dark:text-brass-pale border border-terracotta/40">
        {isAr ? 'ثقة منخفضة' : 'Confiance faible'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-1.5 py-0.5 rounded bg-olive/15 text-olive dark:text-olive-light border border-olive/40">
      <CheckCircle2 className="h-2.5 w-2.5" />
      {meta.confidence === 'high' ? (isAr ? 'مقروء (عالية)' : 'OCR (élevée)') : isAr ? 'مقروء (متوسطة)' : 'OCR (moyenne)'}
    </span>
  );
}

export function Step2ReviewExtraction({
  extraction,
  fields,
  onChangeFields,
  onBack,
  onContinue,
  isSaving,
  lang,
}: Step2ReviewExtractionProps) {
  const isAr = lang === 'ar';
  const diffs = computeManualFieldDiffs(extraction, fields, 'customer');

  const canProceed =
    Boolean(fields.registrationNumber && /^\d{1,5}$/.test(fields.registrationNumber)) &&
    Boolean(fields.arabicLetter) &&
    Boolean(fields.vehicleCategory);

  function setField<K extends CarteGriseFieldKey>(key: K, value: CarteGriseFields[K]) {
    onChangeFields({ ...fields, [key]: value });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
          {isAr ? 'الخطوة 2 · الاستخراج والمراجعة' : 'Étape 2 · Extraction & Vérification'}
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
          {isAr ? 'تحققوا من معلومات مركبتكم' : 'Vérifiez les informations de votre véhicule'}
        </h2>
        <p className="text-sm text-stone dark:text-sand-soft leading-relaxed">
          {isAr ? extraction.noticeAr : extraction.noticeFr}
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-sand/70 dark:bg-walnut border border-brass/50 flex items-start gap-2.5 text-xs text-charcoal dark:text-ivory">
        <AlertTriangle className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
        <span>
          {isAr
            ? 'لا يتم اختلاق أي قيمة غير مقروءة. الخانات المعلّمة بـ MISSING / UNREADABLE تتطلب إدخالكم قبل المتابعة. عنوان المالك لا يُستعمل أبداً لتحديد رمز اللوحة بشكل تلقائي.'
            : 'Aucune valeur manquante n’est inventée. Les champs marqués MISSING / UNREADABLE doivent être vérifiés ou complétés. L’adresse du titulaire n’est jamais utilisée pour déduire un code plaque légal.'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Registration number */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'رقم التسجيل (1–5 أرقام) *' : 'N° d’immatriculation *'}</span>
            {renderStatusBadge(extraction, 'registrationNumber', fields.registrationNumber, isAr)}
          </div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={fields.registrationNumber ?? ''}
            onChange={(e) => setField('registrationNumber', e.target.value.replace(/\D/g, '').slice(0, 5) || null)}
            placeholder="ex. 48120"
            className="w-full min-h-[44px] px-3 font-mono text-sm font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
          />
        </label>

        {/* Arabic series letter */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'الحرف العربي *' : 'Lettre arabe (série) *'}</span>
            {renderStatusBadge(extraction, 'arabicLetter', fields.arabicLetter, isAr)}
          </div>
          <select
            value={fields.arabicLetter ?? ''}
            onChange={(e) => setField('arabicLetter', e.target.value || null)}
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
          >
            <option value="">{isAr ? '— اختر الحرف —' : '— Choisir la lettre —'}</option>
            {ARABIC_SERIES_LETTERS.map((l) => (
              <option key={l.arabic} value={l.arabic}>
                {l.arabic} ({l.latin})
              </option>
            ))}
          </select>
        </label>

        {/* Prefecture code */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'رمز المدينة / العمالة' : 'Code ville / préfecture'}</span>
            {renderStatusBadge(extraction, 'prefectureCode', fields.prefectureCode, isAr)}
          </div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            value={fields.prefectureCode ?? ''}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '').slice(0, 2);
              setField('prefectureCode', v ? Number(v) : null);
            }}
            placeholder={isAr ? 'مثال: 48' : 'ex. 48'}
            className="w-full min-h-[44px] px-3 font-mono text-sm font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
          />
        </label>

        {/* Vehicle Category */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'صنف المركبة *' : 'Catégorie véhicule *'}</span>
            {renderStatusBadge(extraction, 'vehicleCategory', fields.vehicleCategory, isAr)}
          </div>
          <select
            value={fields.vehicleCategory}
            onChange={(e) => setField('vehicleCategory', e.target.value as VehicleCategory | '')}
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
          >
            <option value="">{isAr ? '— اختر الصنف —' : '— Choisir la catégorie —'}</option>
            <option value="normal_car">{isAr ? 'سيارة / نفعية' : 'Voiture / utilitaire'}</option>
            <option value="moped_light_2_3">{isAr ? 'دراجة نارية خفيفة' : 'Cyclomoteur / moto'}</option>
            <option value="trailer_over_750">{isAr ? 'مقطورة (> 750 كغ)' : 'Remorque (> 750 kg)'}</option>
            <option value="special_other">{isAr ? 'سلسلة خاصة' : 'Série spéciale / autre'}</option>
          </select>
        </label>

        {/* Make */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'العلامة (Marque)' : 'Marque'}</span>
            {renderStatusBadge(extraction, 'make', fields.make, isAr)}
          </div>
          <input
            type="text"
            value={fields.make ?? ''}
            onChange={(e) => setField('make', e.target.value || null)}
            placeholder={isAr ? 'غير مقروء — اختياري' : 'ex. DACIA'}
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>

        {/* Model / Type */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'الطراز / النوع' : 'Modèle / Type'}</span>
            {renderStatusBadge(extraction, 'modelType', fields.modelType, isAr)}
          </div>
          <input
            type="text"
            value={fields.modelType ?? ''}
            onChange={(e) => setField('modelType', e.target.value || null)}
            placeholder="ex. SANDERO"
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>

        {/* VIN */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'رقم الهيكل (VIN)' : 'N° de châssis (VIN)'}</span>
            {renderStatusBadge(extraction, 'vin', fields.vin, isAr)}
          </div>
          <input
            type="text"
            value={fields.vin ?? ''}
            onChange={(e) => setField('vin', e.target.value.toUpperCase() || null)}
            placeholder="17 caractères"
            className="w-full min-h-[44px] px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>

        {/* First registration date */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'تاريخ أول استخدام' : '1ère mise en circulation'}</span>
            {renderStatusBadge(extraction, 'firstRegistrationDate', fields.firstRegistrationDate, isAr)}
          </div>
          <input
            type="date"
            value={fields.firstRegistrationDate ?? ''}
            onChange={(e) => setField('firstRegistrationDate', e.target.value || null)}
            className="w-full min-h-[44px] px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>

        {/* Holder full name (Titulaire) */}
        <label className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{isAr ? 'صاحب البطاقة (Titulaire)' : 'Titulaire (carte grise)'}</span>
            {renderStatusBadge(extraction, 'holderFullName', fields.holderFullName, isAr)}
          </div>
          <input
            type="text"
            value={fields.holderFullName ?? ''}
            onChange={(e) => setField('holderFullName', e.target.value || null)}
            placeholder={isAr ? 'الاسم الكامل في البطاقة الرمادية' : 'Nom figurant sur la carte grise'}
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>

        {/* Holder address (explicitly non-binding for plate code) */}
        <label className="space-y-1.5 sm:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">
              {isAr
                ? 'عنوان المالك (للمراجعة فقط — لا يحدد رمز اللوحة)'
                : 'Adresse du titulaire (informative uniquement — ne détermine pas le code plaque)'}
            </span>
            {renderStatusBadge(extraction, 'holderAddress', fields.holderAddress, isAr)}
          </div>
          <input
            type="text"
            value={fields.holderAddress ?? ''}
            onChange={(e) => setField('holderAddress', e.target.value || null)}
            placeholder={isAr ? 'اختياري' : 'Optionnel — non utilisé pour la déduction réglementaire du code'}
            className="w-full min-h-[44px] px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </label>
      </div>

      {/* Live manuallyCorrectedFields diff preview */}
      {diffs.length > 0 && (
        <div className="rounded-xl border border-brass/50 bg-sand/50 dark:bg-walnut p-4 space-y-2">
          <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
            {isAr
              ? `سجل التعديلات اليدوية (${diffs.length})`
              : `Journal des corrections manuelles (${diffs.length} champ(s) modifié(s))`}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start min-w-[440px]">
              <thead className="text-[11px] text-stone dark:text-sand-soft border-b border-sand-border dark:border-walnut-border">
                <tr>
                  <th className="py-1.5 pe-3 text-start">{isAr ? 'الحقل' : 'Champ'}</th>
                  <th className="py-1.5 pe-3 text-start">{isAr ? 'القيمة الأولية' : 'OCR brut'}</th>
                  <th className="py-1.5 text-start">{isAr ? 'القيمة المصححة' : 'Valeur validée'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/60 dark:divide-walnut-border">
                {diffs.map((d) => (
                  <tr key={d.field}>
                    <td className="py-1.5 pe-3 font-semibold">{CARTE_GRISE_FIELD_LABELS_FR[d.field]}</td>
                    <td className="py-1.5 pe-3 font-mono text-stone dark:text-sand-soft">
                      {d.ocrValue ?? 'MISSING'}
                    </td>
                    <td className="py-1.5 font-mono font-bold text-burgundy dark:text-brass-pale">
                      {d.correctedValue ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand dark:border-walnut-border">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-sm font-semibold inline-flex items-center gap-2 hover:border-burgundy"
        >
          <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
          {isAr ? 'رجوع للوثيقة' : 'Retour au document'}
        </button>

        <button
          type="button"
          disabled={!canProceed || isSaving}
          onClick={onContinue}
          className="min-h-[48px] px-6 rounded-lg bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed text-ivory text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          {isSaving
            ? isAr
              ? 'جارٍ الحفظ…'
              : 'Enregistrement…'
            : isAr
              ? 'تأكيد على خريطة المغرب'
              : 'Confirmer sur la carte du Maroc'}
          <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </div>
  );
}
