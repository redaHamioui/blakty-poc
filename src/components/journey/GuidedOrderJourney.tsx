import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, MapPin } from 'lucide-react';
import {
  findRegionForPrefectureCode,
  getPrefecturesForRegion,
} from '../../data/moroccoRegionsHierarchy';
import {
  getPlatePrice,
  type CommercialPricingConfig,
} from '../../data/pricingConfig';
import { evaluateVehicleEligibility } from '../../lib/eligibilityEngine';
import type {
  CartItem,
  DocumentExtractionResult,
  KycDocument,
  OrderRecord,
  PaymentTransaction,
  PlateConfig,
  VehicleEligibilityInput,
} from '../../types/order';
import { StepCheckout } from './StepCheckout';
import { StepEligibility } from './StepEligibility';
import { StepVehicle } from './StepVehicle';

export type JourneyMode = 'eligibility' | 'direct_order';
export type JourneyStep = 1 | 2 | 3 | 4;

interface GuidedOrderJourneyProps {
  journeyMode: JourneyMode;
  onJourneyModeChange: (mode: JourneyMode) => void;
  activeStep: JourneyStep;
  onStepChange: (step: JourneyStep) => void;
  plateConfig: PlateConfig;
  onPlateConfigChange: (next: PlateConfig) => void;
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
  pricingConfig: CommercialPricingConfig;
  selectedExtraAccessoryIds: string[];
  onToggleExtraAccessory: (id: string) => void;
  cartItems: CartItem[];
  onOrderCreated: (order: OrderRecord, transaction: PaymentTransaction) => void;
  onBrowseAccessories: () => void;
  onHasDocumentChange?: (hasDoc: boolean) => void;
  onFocusMapConfigurator: () => void;
  onNotify: (msg: string) => void;
  lang: 'fr' | 'ar';
}

const INITIAL_VEHICLE: VehicleEligibilityInput = {
  vehicleCategory: '',
  registrationSituation: '',
  administrativeOperation: '',
  currentPlateFormat: '',
  intendedUse: '',
  countryOfRegistration: '',
  registrationNumber: '',
  prefectureCode: null,
};

export function GuidedOrderJourney({
  journeyMode,
  onJourneyModeChange,
  activeStep,
  onStepChange,
  plateConfig,
  onPlateConfigChange,
  selectedRegionId,
  onSelectRegion,
  pricingConfig,
  selectedExtraAccessoryIds,
  onToggleExtraAccessory,
  cartItems,
  onOrderCreated,
  onBrowseAccessories,
  onHasDocumentChange,
  onFocusMapConfigurator,
  onNotify,
  lang,
}: GuidedOrderJourneyProps) {
  const isAr = lang === 'ar';
  const [vehicle, setVehicle] = useState<VehicleEligibilityInput>(INITIAL_VEHICLE);
  const [kycDoc, setKycDoc] = useState<KycDocument | null>(null);
  const [extraction, setExtraction] = useState<DocumentExtractionResult | null>(null);
  const [vehicleConfirmed, setVehicleConfirmed] = useState(false);

  const assessment = useMemo(() => evaluateVehicleEligibility(vehicle), [vehicle]);

  const activeRegion = useMemo(
    () => findRegionForPrefectureCode(plateConfig.prefectureCode),
    [plateConfig.prefectureCode]
  );
  const activePrefecture = useMemo(() => {
    const prefs = getPrefecturesForRegion(selectedRegionId);
    return prefs.find((p) => p.code === plateConfig.prefectureCode) ?? null;
  }, [selectedRegionId, plateConfig.prefectureCode]);
  const livePlatePrice = useMemo(
    () => getPlatePrice(pricingConfig, { ...plateConfig, extraPairs: 0 }),
    [pricingConfig, plateConfig]
  );

  function handleChangeKycDoc(doc: KycDocument | null) {
    setKycDoc(doc);
    onHasDocumentChange?.(Boolean(doc));
  }

  const steps: Array<{ id: JourneyStep; label: string }> = [
    { id: 1, label: isAr ? 'المركبة' : 'Véhicule' },
    { id: 2, label: isAr ? 'الأهلية' : 'Éligibilité' },
    { id: 3, label: isAr ? 'اللوحة' : 'Plaque' },
    { id: 4, label: isAr ? 'الطلب' : 'Commande' },
  ];

  function scrollTopOfJourney() {
    document.getElementById('parcours')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function goToStep(next: JourneyStep) {
    // Préremplir la plaque uniquement si des données détectées/saisies valides existent
    if (next === 3) {
      const patch: Partial<PlateConfig> = {};
      if (vehicle.registrationNumber && /^\d{1,5}$/.test(vehicle.registrationNumber)) {
        patch.number = vehicle.registrationNumber;
      }
      if (vehicle.prefectureCode && findRegionForPrefectureCode(vehicle.prefectureCode)) {
        patch.prefectureCode = vehicle.prefectureCode;
        const foundRegion = findRegionForPrefectureCode(vehicle.prefectureCode);
        if (foundRegion) onSelectRegion(foundRegion.id);
      }
      if (vehicle.vehicleCategory === 'moped_light_2_3') {
        patch.format = 'moto';
        patch.quantityMode = 'moto';
      } else if (vehicle.vehicleCategory === 'trailer_over_750') {
        patch.format = 'special';
        patch.specialKind = 'remorque';
      }
      if (Object.keys(patch).length > 0) {
        onPlateConfigChange({ ...plateConfig, ...patch });
      }
    }
    onStepChange(next);
    if (next === 3) {
      onFocusMapConfigurator();
    } else {
      scrollTopOfJourney();
    }
  }

  function handleSelectMode(nextMode: JourneyMode) {
    onJourneyModeChange(nextMode);
    if (nextMode === 'direct_order') {
      // Sauter complètement le dépôt de carte grise et l'éligibilité
      if (activeStep === 1 || activeStep === 2) {
        onStepChange(3);
      }
    } else if (activeStep === 3 || activeStep === 4) {
      // Revenir à l'étape 1 si le client choisit de vérifier son éligibilité sans carte grise
      if (!kycDoc) {
        onStepChange(1);
      }
    }
  }

  function handleResetJourney() {
    setVehicle(INITIAL_VEHICLE);
    handleChangeKycDoc(null);
    setExtraction(null);
    setVehicleConfirmed(false);
    goToStep(journeyMode === 'direct_order' ? 3 : 1);
  }

  function canJumpTo(target: JourneyStep): boolean {
    if (journeyMode === 'direct_order') {
      if (target === 1 || target === 2) return false;
      if (target === 3) return true;
      if (target === 4) return Boolean(plateConfig.prefectureCode);
      return false;
    }
    if (target <= activeStep) return true;
    if (target === 2) return Boolean(kycDoc && vehicle.vehicleCategory);
    if (target === 3) return true;
    if (target === 4) return Boolean(plateConfig.prefectureCode);
    return false;
  }

  return (
    <section
      id="parcours"
      aria-label={isAr ? 'مسار التحقق وطلب اللوحة' : 'Parcours guidé de vérification et de commande'}
      className="py-12 lg:py-16 border-b border-sand-border dark:border-walnut-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Sélecteur de parcours persistant : Vérifier mon éligibilité vs Commander une plaque */}
        <fieldset className="rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-4 sm:p-5 space-y-3">
          <legend className="text-sm sm:text-base font-bold text-charcoal dark:text-ivory px-1">
            {isAr ? 'كيف تودّون المتابعة؟' : 'Comment souhaitez-vous procéder ?'}
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label
              className={`cursor-pointer rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors ${
                journeyMode === 'eligibility'
                  ? 'border-burgundy bg-burgundy/5'
                  : 'border-sand-border dark:border-walnut-border bg-ivory/50 dark:bg-walnut/50 hover:border-brass'
              }`}
            >
              <input
                type="radio"
                name="blakty-journey-mode"
                value="eligibility"
                checked={journeyMode === 'eligibility'}
                onChange={() => handleSelectMode('eligibility')}
                className="mt-1 h-4 w-4 accent-burgundy shrink-0"
              />
              <span className="space-y-0.5">
                <span className="block text-sm font-bold text-charcoal dark:text-ivory">
                  {isAr ? 'التحقق من أهليتي' : 'Vérifier mon éligibilité'}
                </span>
                <span className="block text-xs text-stone dark:text-sand-soft leading-snug">
                  {isAr
                    ? 'إرفاق البطاقة الرمادية مطلوب لإجراء التحقق من الأهلية واستخراج المعلومات المتاحة.'
                    : 'Le dépôt de la carte grise est requis pour effectuer la vérification d’éligibilité.'}
                </span>
              </span>
            </label>

            <label
              className={`cursor-pointer rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors ${
                journeyMode === 'direct_order'
                  ? 'border-burgundy bg-burgundy/5'
                  : 'border-sand-border dark:border-walnut-border bg-ivory/50 dark:bg-walnut/50 hover:border-brass'
              }`}
            >
              <input
                type="radio"
                name="blakty-journey-mode"
                value="direct_order"
                checked={journeyMode === 'direct_order'}
                onChange={() => handleSelectMode('direct_order')}
                className="mt-1 h-4 w-4 accent-burgundy shrink-0"
              />
              <span className="space-y-0.5">
                <span className="block text-sm font-bold text-charcoal dark:text-ivory">
                  {isAr ? 'طلب لوحة مباشرة' : 'Commander une plaque'}
                </span>
                <span className="block text-xs text-stone dark:text-sand-soft leading-snug">
                  {isAr
                    ? 'الانتقال مباشرة إلى مكوّن اللوحة دون الحاجة إلى تحميل البطاقة الرمادية أو التحقق من الأهلية.'
                    : 'Accédez directement au configurateur sans carte grise ni vérification d’éligibilité.'}
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        {/* Stepper compact, accessible et persistant */}
        <nav aria-label={isAr ? 'مراحل الطلب' : 'Étapes du parcours'}>
          <ol className="grid grid-cols-4 gap-2 sm:gap-3">
            {steps.map((s) => {
              const isSkipped = journeyMode === 'direct_order' && (s.id === 1 || s.id === 2);
              const isActive = activeStep === s.id;
              const isDone = !isSkipped && activeStep > s.id;
              const clickable = canJumpTo(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    disabled={!clickable}
                    onClick={() => clickable && goToStep(s.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`w-full min-h-[54px] sm:min-h-[48px] px-1.5 sm:px-4 py-2 rounded-xl border flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-3 text-center sm:text-start transition-colors ${
                      isActive
                        ? 'bg-burgundy text-ivory border-burgundy'
                        : isDone
                          ? 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border-olive/50 hover:border-burgundy'
                          : isSkipped
                            ? 'bg-sand/40 dark:bg-walnut/40 text-stone/60 dark:text-sand-soft/50 border-dashed border-sand-border dark:border-walnut-border cursor-not-allowed'
                            : 'bg-sand/60 dark:bg-walnut/60 text-stone dark:text-sand-soft border-sand-border dark:border-walnut-border hover:border-brass disabled:opacity-60 disabled:cursor-not-allowed'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isActive
                          ? 'bg-ivory text-burgundy'
                          : isDone
                            ? 'bg-olive text-white'
                            : 'bg-sand-border dark:bg-walnut-border text-stone dark:text-sand-soft'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : s.id}
                    </span>
                    <span className="text-[11px] sm:text-sm font-semibold leading-tight">
                      {s.label}
                      {isSkipped && (
                        <span className="hidden sm:inline font-normal text-[11px] opacity-80">
                          {isAr ? ' (اختياري)' : ' (ignoré)'}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Conteneur unique de l'étape active */}
        <div className="rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-5 sm:p-8 lg:p-10">
          {activeStep === 1 && journeyMode === 'eligibility' && (
            <StepVehicle
              vehicle={vehicle}
              onChangeVehicle={setVehicle}
              kycDoc={kycDoc}
              onChangeKycDoc={handleChangeKycDoc}
              extraction={extraction}
              onChangeExtraction={setExtraction}
              confirmed={vehicleConfirmed}
              onChangeConfirmed={setVehicleConfirmed}
              requireDocument
              onContinue={() => {
                if (!kycDoc) return;
                goToStep(2);
              }}
              onSkipToManual={() => {
                onJourneyModeChange('direct_order');
                goToStep(3);
              }}
              lang={lang}
            />
          )}

          {activeStep === 2 && journeyMode === 'eligibility' && kycDoc && (
            <StepEligibility
              vehicle={vehicle}
              assessment={assessment}
              onUpdateVehicle={(patch) => setVehicle((prev) => ({ ...prev, ...patch }))}
              onBack={() => goToStep(1)}
              onContinueToPlate={() => goToStep(3)}
              onBrowseAccessories={onBrowseAccessories}
              lang={lang}
            />
          )}

          {activeStep === 3 && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-brass-text dark:text-brass-pale">
                    {isAr ? 'المرحلة 3 · اللوحة مرتبطة بالخريطة أعلاه' : 'Étape 3 · Synchronisée avec la carte ci-dessus'}
                  </p>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-charcoal dark:text-ivory">
                    {isAr ? 'تحقق من اختيارك قبل تأكيد الطلب' : 'Vérifiez votre sélection avant de commander'}
                  </h2>
                  <p className="text-sm text-stone dark:text-sand-soft">
                    {isAr
                      ? 'استخدم الخريطة التفاعلية والمكوّن الموحّد في أعلى الصفحة لتعديل الجهة أو المدينة أو الصيغة.'
                      : 'Utilisez la carte interactive et le configurateur unifié ci-dessus pour ajuster la région, la ville ou le format.'}
                  </p>
                </div>

                <div className="shrink-0 rounded-xl border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut px-4 py-3 text-sm space-y-1 min-w-[220px]">
                  <p className="text-xs text-stone dark:text-sand-soft">
                    {activeRegion
                      ? isAr
                        ? activeRegion.nameAr
                        : activeRegion.nameFr
                      : '—'}
                    {' → '}
                    <span className="font-semibold text-charcoal dark:text-ivory">
                      {activePrefecture
                        ? isAr && activePrefecture.nameAr
                          ? activePrefecture.nameAr
                          : activePrefecture.nameFr
                        : isAr
                          ? 'اختر مدينة'
                          : 'Ville à choisir'}
                    </span>
                  </p>
                  <div className="flex items-baseline justify-between gap-4">
                    <span dir="ltr" className="font-mono font-bold text-burgundy dark:text-brass-pale tabular-nums">
                      {plateConfig.number || '—'} | <bdi>{plateConfig.arabicLetter}</bdi> | {plateConfig.prefectureCode}
                    </span>
                    <span className="font-mono font-extrabold text-charcoal dark:text-ivory tabular-nums">
                      {livePlatePrice} DH
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand dark:border-walnut-border">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (journeyMode === 'direct_order') {
                        handleSelectMode('eligibility');
                      } else {
                        goToStep(2);
                      }
                    }}
                    className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
                  >
                    <ArrowLeft className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
                    {journeyMode === 'direct_order'
                      ? isAr
                        ? 'التحقق من الأهلية بالبطاقة الرمادية'
                        : 'Vérifier mon éligibilité'
                      : isAr
                        ? 'الرجوع لنتيجة الأهلية'
                        : 'Retour à l’éligibilité'}
                  </button>
                  <button
                    type="button"
                    onClick={onFocusMapConfigurator}
                    className="min-h-[44px] px-4 inline-flex items-center gap-2 text-sm font-semibold text-burgundy dark:text-brass-pale border border-burgundy/35 hover:bg-burgundy/5 rounded-lg transition-colors"
                  >
                    <MapPin className="h-4 w-4" />
                    {isAr ? 'التعديل على الخريطة أعلاه' : 'Ajuster sur la carte ci-dessus'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!activePrefecture}
                  onClick={() => goToStep(4)}
                  className="min-h-[48px] px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  {isAr ? 'متابعة نحو تأكيد الطلب' : 'Continuer vers la commande'}
                  <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
                </button>
              </div>
            </div>
          )}

          {activeStep === 4 && (
            <StepCheckout
              plateConfig={plateConfig}
              vehicle={vehicle}
              assessment={assessment}
              kycDoc={kycDoc}
              pricingConfig={pricingConfig}
              selectedExtraAccessoryIds={selectedExtraAccessoryIds}
              onToggleExtraAccessory={onToggleExtraAccessory}
              cartItems={cartItems}
              onBack={() => goToStep(3)}
              onOrderCreated={onOrderCreated}
              onResetJourney={handleResetJourney}
              onNotify={onNotify}
              lang={lang}
            />
          )}
        </div>
      </div>
    </section>
  );
}
