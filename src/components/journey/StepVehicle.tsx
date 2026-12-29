import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileText,
  Lock,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { validateKycUploadFile } from '../../data/plateValidation';
import { attemptLocalVehicleDocumentExtraction } from '../../lib/vehicleDocumentParser';
import type {
  AdministrativeOperation,
  CurrentPlateFormat,
  DocumentExtractionResult,
  IntendedUse,
  KycDocument,
  RegistrationSituation,
  VehicleCategory,
  VehicleEligibilityInput,
} from '../../types/order';

interface StepVehicleProps {
  vehicle: VehicleEligibilityInput;
  onChangeVehicle: (next: VehicleEligibilityInput) => void;
  kycDoc: KycDocument | null;
  onChangeKycDoc: (doc: KycDocument | null) => void;
  extraction: DocumentExtractionResult | null;
  onChangeExtraction: (res: DocumentExtractionResult | null) => void;
  confirmed: boolean;
  onChangeConfirmed: (val: boolean) => void;
  onContinue: () => void;
  onSkipToManual: () => void;
  requireDocument?: boolean;
  lang: 'fr' | 'ar';
}

export function StepVehicle({
  vehicle,
  onChangeVehicle,
  kycDoc,
  onChangeKycDoc,
  extraction,
  onChangeExtraction,
  confirmed,
  onChangeConfirmed,
  onContinue,
  onSkipToManual,
  requireDocument = true,
  lang,
}: StepVehicleProps) {
  const isAr = lang === 'ar';
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  function updateField<K extends keyof VehicleEligibilityInput>(
    key: K,
    value: VehicleEligibilityInput[K]
  ) {
    setFormError(null);
    onChangeConfirmed(false);
    const next: VehicleEligibilityInput = { ...vehicle, [key]: value };

    // Réinitialiser les champs conditionnels devenus non pertinents
    if (key === 'registrationSituation' && value !== 'existing_morocco') {
      next.administrativeOperation = 'none';
      next.currentPlateFormat = '';
      next.intendedUse = '';
    }
    if (key === 'registrationSituation' && value !== 'imported') {
      next.countryOfRegistration = '';
    }
    if (key === 'administrativeOperation' && value !== 'none') {
      next.currentPlateFormat = value === 'damaged_illegible' ? vehicle.currentPlateFormat : '';
    }
    if (key === 'vehicleCategory' && (value === 'trailer_over_750' || value === 'special_other')) {
      next.currentPlateFormat = '';
      next.intendedUse = '';
    }
    onChangeVehicle(next);
  }

  function processUploadedDoc(doc: KycDocument) {
    setUploadError(null);
    setIsUploading(true);
    setUploadProgress(25);
    onChangeKycDoc({ ...doc, validated: false });

    const steps = [60, 100];
    steps.forEach((pct, idx) => {
      window.setTimeout(() => {
        setUploadProgress(pct);
        if (pct === 100) {
          setIsUploading(false);
          const readyDoc: KycDocument = { ...doc, validated: true };
          onChangeKycDoc(readyDoc);
          const ext = attemptLocalVehicleDocumentExtraction(doc.name);
          onChangeExtraction(ext);

          if (ext.fields.registrationNumber?.value || ext.fields.prefectureCode?.value) {
            onChangeVehicle({
              ...vehicle,
              registrationNumber:
                ext.fields.registrationNumber?.value ?? vehicle.registrationNumber,
              prefectureCode: ext.fields.prefectureCode?.value
                ? Number(ext.fields.prefectureCode.value)
                : vehicle.prefectureCode,
            });
          }
        }
      }, 180 * (idx + 1));
    });
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    const validation = validateKycUploadFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.valid) {
      setUploadError(validation.error);
      return;
    }

    const sizeLabel = `${(file.size / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
    const uploadedAt = new Date().toLocaleTimeString(isAr ? 'ar-MA' : 'fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (validation.kind === 'image') {
      const reader = new FileReader();
      reader.onload = () => {
        processUploadedDoc({
          name: file.name,
          size: sizeLabel,
          type: 'Image',
          previewUrl: typeof reader.result === 'string' ? reader.result : null,
          uploadedAt,
          validated: false,
        });
      };
      reader.onerror = () => {
        setUploadError(
          isAr
            ? 'تعذّرت قراءة هذا الملف. يُرجى تجربة صورة أخرى أو متابعة الإدخال اليدوي.'
            : 'Impossible de lire ce fichier. Essayez une autre image ou complétez le formulaire manuellement.'
        );
      };
      reader.readAsDataURL(file);
      return;
    }

    processUploadedDoc({
      name: file.name,
      size: sizeLabel,
      type: 'PDF',
      previewUrl: null,
      uploadedAt,
      validated: false,
    });
  }

  function handleUseSpecimen() {
    processUploadedDoc({
      name: 'carte-grise-48120-48.pdf',
      size: '1,24 Mo',
      type: isAr ? 'نموذج تجريبي PDF' : 'Spécimen PDF',
      previewUrl: null,
      uploadedAt: new Date().toLocaleTimeString(isAr ? 'ar-MA' : 'fr-FR', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      validated: false,
    });
  }

  function handleSubmit() {
    if (requireDocument && !kycDoc) {
      setFormError(
        isAr
          ? 'إرفاق البطاقة الرمادية مطلوب لإجراء التحقق من الأهلية. لطلب لوحة مباشرة بدون بطاقة رمادية، اختر «طلب لوحة مباشرة».'
          : 'Veuillez ajouter votre carte grise pour lancer la vérification d’éligibilité. Pour commander sans carte grise, choisissez « Commander une plaque ».'
      );
      return;
    }
    if (!vehicle.vehicleCategory) {
      setFormError(
        isAr
          ? 'يُرجى اختيار نوع المركبة للمتابعة.'
          : 'Veuillez sélectionner le type de véhicule pour vérifier votre situation.'
      );
      return;
    }
    if (
      (vehicle.vehicleCategory === 'normal_car' ||
        vehicle.vehicleCategory === 'moped_light_2_3') &&
      !vehicle.registrationSituation
    ) {
      setFormError(
        isAr
          ? 'يُرجى تحديد وضعية تسجيل المركبة.'
          : 'Veuillez indiquer la situation actuelle de votre véhicule.'
      );
      return;
    }
    if (!confirmed) {
      setFormError(
        isAr
          ? 'يُرجى تأكيد صحة المعلومات قبل الانتقال إلى نتيجة الأهلية.'
          : 'Veuillez confirmer ces informations avant de consulter votre résultat d’éligibilité.'
      );
      return;
    }
    setFormError(null);
    onContinue();
  }

  const isExistingCar =
    vehicle.vehicleCategory === 'normal_car' &&
    vehicle.registrationSituation === 'existing_morocco';

  const showPlateFormatField =
    isExistingCar &&
    (vehicle.administrativeOperation === 'none' ||
      vehicle.administrativeOperation === 'damaged_illegible');

  const showIntendedUseField =
    isExistingCar &&
    vehicle.administrativeOperation === 'none' &&
    (vehicle.currentPlateFormat === 'old_domestic_arabic' ||
      vehicle.currentPlateFormat === 'old_international_separate_ma');

  const regNumExtracted = extraction?.fields.registrationNumber?.source === 'extracted';
  const prefExtracted = extraction?.fields.prefectureCode?.source === 'extracted';

  return (
    <div className="space-y-8">
      {/* En-tête simple de l'étape */}
      <div className="max-w-2xl">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
          {isAr ? 'البطاقة الرمادية لمركبتكم' : 'Votre carte grise'}
        </h2>
        <p className="mt-2 text-sm sm:text-base text-stone dark:text-sand-soft leading-relaxed">
          {isAr
            ? 'أضيفوا البطاقة الرمادية لتسهيل ملء معلومات مركبتكم تلقائياً والتحقق مما إذا كنتم فعلاً بحاجة إلى لوحة جديدة.'
            : 'Ajoutez votre carte grise pour préremplir automatiquement les informations de votre véhicule.'}
        </p>
      </div>

      {/* Zone de dépôt immédiate */}
      <div className="space-y-3">
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          className="sr-only"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />

        {!kycDoc ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-xl border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
              isDragging
                ? 'border-burgundy bg-burgundy/5'
                : 'border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut hover:border-burgundy'
            }`}
          >
            <UploadCloud className="h-8 w-8 mx-auto text-burgundy dark:text-brass-pale mb-3" />
            <p className="text-sm sm:text-base font-semibold text-charcoal dark:text-ivory">
              {isAr
                ? 'اسحبوا البطاقة الرمادية هنا أو اختاروا ملفاً'
                : 'Déposez votre carte grise ici (PDF, JPG ou PNG)'}
            </p>
            <p className="text-xs text-stone dark:text-sand-soft mt-1">
              {isAr
                ? 'بحد أقصى 10 ميغابايت · يدعم التصوير بكاميرا الهاتف'
                : '10 Mo maximum · Photo mobile prise en charge'}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
              >
                <UploadCloud className="h-4 w-4" />
                {isAr ? 'اختيار ملف' : 'Ajouter un fichier'}
              </button>
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
              >
                <Camera className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                {isAr ? 'التقاط صورة' : 'Prendre une photo'}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-stone dark:text-sand-soft">
              <button
                type="button"
                onClick={handleUseSpecimen}
                className="underline underline-offset-4 hover:text-burgundy dark:hover:text-brass-pale"
              >
                {isAr ? 'تجربة بنموذج تجريبي' : 'Tester avec un spécimen démo'}
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onSkipToManual}
                className="underline underline-offset-4 hover:text-burgundy dark:hover:text-brass-pale"
              >
                {isAr ? 'الطلب مباشرة بدون بطاقة رمادية' : 'Commander sans carte grise'}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {kycDoc.previewUrl ? (
                  <img
                    src={kycDoc.previewUrl}
                    alt={isAr ? 'معاينة البطاقة الرمادية' : 'Aperçu de votre carte grise'}
                    className="h-14 w-20 object-cover rounded-lg border border-sand-strong shrink-0"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-sand dark:bg-walnut-surface text-burgundy dark:text-brass-pale flex items-center justify-center shrink-0">
                    <FileText className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-charcoal dark:text-ivory truncate">
                    {kycDoc.name}
                  </p>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    {kycDoc.type} · {kycDoc.size} · {kycDoc.validated ? (isAr ? 'مرفق محلياً (قيد التحقق البشري)' : 'Joint (vérification manuelle requise)') : (isAr ? 'جارٍ التحميل...' : 'Chargement...')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="min-h-[40px] px-3 text-xs font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg"
                >
                  {isAr ? 'استبدال' : 'Remplacer'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeKycDoc(null);
                    onChangeExtraction(null);
                    setUploadProgress(0);
                  }}
                  aria-label={isAr ? 'حذف الوثيقة' : 'Supprimer la carte grise'}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy dark:text-terracotta-pale bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {isAr ? 'حذف' : 'Supprimer'}
                </button>
              </div>
            </div>

            {isUploading && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-sand-border dark:bg-walnut-border overflow-hidden">
                  <div
                    className="h-full bg-burgundy transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-stone dark:text-sand-soft">
                  {isAr ? 'جارٍ فحص صيغة الملف وحجمه...' : 'Vérification du format et de la taille...'} {uploadProgress}%
                </p>
              </div>
            )}

            {extraction && !isUploading && (
              <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-2 pt-2 border-t border-sand-border dark:border-walnut-border">
                <AlertCircle className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
                <span>{isAr ? extraction.messageAr : extraction.messageFr}</span>
              </p>
            )}
          </div>
        )}

        {uploadError && (
          <p className="text-xs font-semibold text-burgundy dark:text-terracotta-pale" role="alert">
            {uploadError}
          </p>
        )}

        {/* Note confidentialité concise et honnête */}
        <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-2 leading-relaxed">
          <Lock className="h-3.5 w-3.5 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
          <span>
            {isAr
              ? 'حماية المعطيات (القانون 09-08): في هذه النسخة التجريبية، تبقى الوثيقة داخل المتصفح فقط ولا تُرسل لأي خادم عام. في الإنتاج الفعلي: تخزين خاص مشفر، صلاحيات محدودة، فحص فيروسات وإجراءات اللجنة الوطنية (CNDP).'
              : 'Confidentialité (Loi 09-08) : dans cet aperçu, votre fichier reste uniquement dans votre navigateur. Avant mise en service commerciale : coffre-fort serveur privé chiffré, accès restreint, antivirus, purge automatique et formalités CNDP.'}
          </span>
        </p>
      </div>

      {/* Formulaire minimal & conditionnel */}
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
    </div>
  );
}
