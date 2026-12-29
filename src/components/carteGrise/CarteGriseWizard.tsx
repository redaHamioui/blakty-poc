import { useMemo, useState } from 'react';
import {
  Check,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
} from 'lucide-react';
import {
  findRegionForPrefectureCode,
  type PrefectureRecord,
  type RegionRecord,
} from '../../data/moroccoRegionsHierarchy';
import type { CommercialPricingConfig } from '../../data/pricingConfig';
import { carteGriseApi } from '../../lib/carteGriseApiClient';
import {
  ALLOW_REGULATORY_OVERRIDE,
  CARTE_GRISE_STATUS_META,
  derivePlateConfigFromDossier,
  evaluateRegionConsistency,
  fieldsFromExtraction,
} from '../../lib/carteGriseWorkflow';
import type {
  CarteGriseDossier,
  CarteGriseFields,
  CarteGriseSide,
  RecipientSnapshot,
  RequesterSnapshot,
} from '../../types/carteGrise';
import type {
  CartItem,
  EligibilityAssessment,
  KycDocument,
  OrderRecord,
  PaymentTransaction,
  PlateConfig,
  VehicleEligibilityInput,
} from '../../types/order';
import { StepCheckout } from '../journey/StepCheckout';
import { PartnerRoutingSelector } from '../network/PartnerRoutingSelector';
import {
  Step1CarteGriseUpload,
  buildDemoSpecimenFiles,
  toUploadPayload,
  type LocalSelectedFile,
} from './Step1CarteGriseUpload';
import { Step2ReviewExtraction } from './Step2ReviewExtraction';
import { Step3MapConfirmation } from './Step3MapConfirmation';
import { Step4HolderRequester } from './Step4HolderRequester';
import { Step5DerivedPlatePreview } from './Step5DerivedPlatePreview';

export type CarteGriseStep = 1 | 2 | 3 | 4 | 5 | 6;
type RoutingChannel = 'nearest_partner' | 'smart_match' | 'direct_blakty';

interface CarteGriseWizardProps {
  basePlateConfig: PlateConfig;
  onPlateConfigDerived: (next: PlateConfig) => void;
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
  pricingConfig: CommercialPricingConfig;
  selectedExtraAccessoryIds: string[];
  onToggleExtraAccessory: (id: string) => void;
  cartItems: CartItem[];
  onOrderCreated: (order: OrderRecord, transaction: PaymentTransaction) => void;
  onOpenFindEngraver: () => void;
  onOpenPartnerPortal: () => void;
  onOpenPartnerOnboarding: () => void;
  preferredPartnerPick?: { city: string; partnerId: string } | null;
  onNotify: (msg: string) => void;
  lang: 'fr' | 'ar';
}

export function CarteGriseWizard({
  basePlateConfig,
  onPlateConfigDerived,
  selectedRegionId,
  onSelectRegion,
  pricingConfig,
  selectedExtraAccessoryIds,
  onToggleExtraAccessory,
  cartItems,
  onOrderCreated,
  onOpenFindEngraver,
  onOpenPartnerPortal,
  onOpenPartnerOnboarding,
  preferredPartnerPick = null,
  onNotify,
  lang,
}: CarteGriseWizardProps) {
  const isAr = lang === 'ar';
  const [step, setStep] = useState<CarteGriseStep>(1);

  // Step 1 files
  const [recto, setRecto] = useState<LocalSelectedFile | null>(null);
  const [verso, setVerso] = useState<LocalSelectedFile | null>(null);
  const [isDemoSpecimen, setIsDemoSpecimen] = useState(false);

  // Persisted private dossier state
  const [dossier, setDossier] = useState<CarteGriseDossier | null>(null);
  const [dossierToken, setDossierToken] = useState<string | null>(null);
  const [reviewedFields, setReviewedFields] = useState<CarteGriseFields | null>(null);
  const [selectedPrefectureCode, setSelectedPrefectureCode] = useState<number | null>(null);
  const [overrideReason, setOverrideReason] = useState('');

  // Step 4 separated entities
  const [requester, setRequester] = useState<RequesterSnapshot>({
    isDifferentFromHolder: false,
    fullName: '',
    phone: '',
    email: '',
    relationship: 'titulaire',
  });
  const [recipient, setRecipient] = useState<RecipientSnapshot>({
    isDifferentFromRequester: false,
    fullName: '',
    phone: '',
    city: 'Oujda',
    address: '',
  });

  // Step 6 routing choice
  const [routingChannel, setRoutingChannel] = useState<RoutingChannel>('direct_blakty');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps: Array<{ id: CarteGriseStep; labelFr: string; labelAr: string }> = [
    { id: 1, labelFr: 'Carte grise', labelAr: 'البطاقة' },
    { id: 2, labelFr: 'Vérification', labelAr: 'المراجعة' },
    { id: 3, labelFr: 'Carte Maroc', labelAr: 'الخريطة' },
    { id: 4, labelFr: 'Titulaire', labelAr: 'المالك' },
    { id: 5, labelFr: 'Plaque', labelAr: 'اللوحة' },
    { id: 6, labelFr: 'Commande', labelAr: 'الطلب' },
  ];

  const liveRegionCheck = useMemo(
    () =>
      evaluateRegionConsistency({
        derivedPrefectureCode: reviewedFields?.prefectureCode ?? null,
        selectedRegionId,
        selectedPrefectureCode,
        allowRegulatoryOverride: ALLOW_REGULATORY_OVERRIDE,
        overrideReason,
      }),
    [reviewedFields?.prefectureCode, selectedRegionId, selectedPrefectureCode, overrideReason]
  );

  const derived = useMemo(() => {
    if (!reviewedFields) {
      return derivePlateConfigFromDossier({
        dossierId: null,
        fields: {
          registrationNumber: basePlateConfig.number,
          arabicLetter: basePlateConfig.arabicLetter,
          prefectureCode: basePlateConfig.prefectureCode,
          make: null,
          modelType: null,
          vin: null,
          firstRegistrationDate: null,
          vehicleCategory: 'normal_car',
          holderFullName: null,
          holderAddress: null,
          administrativeRegionId: selectedRegionId,
          plateFormatHint: basePlateConfig.format,
        },
        regionCheck: liveRegionCheck,
        baseConfig: basePlateConfig,
      });
    }
    return derivePlateConfigFromDossier({
      dossierId: dossier?.id ?? null,
      fields: reviewedFields,
      regionCheck: liveRegionCheck,
      baseConfig: basePlateConfig,
    });
  }, [reviewedFields, dossier?.id, liveRegionCheck, basePlateConfig, selectedRegionId]);

  function scrollToWizard() {
    document.getElementById('parcours')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleSelectFile(side: CarteGriseSide, file: LocalSelectedFile | null) {
    setIsDemoSpecimen(false);
    setError(null);
    if (side === 'recto') setRecto(file);
    else setVerso(file);
  }

  function handleUseSpecimen() {
    const spec = buildDemoSpecimenFiles();
    setRecto(spec.recto);
    setVerso(spec.verso);
    setIsDemoSpecimen(true);
    setError(null);
    onNotify(isAr ? 'تم تحميل النموذج التجريبي' : 'Spécimen démo chargé — cliquez « Analyser ma carte grise »');
  }

  async function handleAnalyzeStep1() {
    if (!recto) return;
    setBusy(true);
    setError(null);
    try {
      const res = await carteGriseApi.createDossier({
        recto: toUploadPayload(recto),
        verso: verso ? toUploadPayload(verso) : null,
        useDemoSpecimen: isDemoSpecimen,
      });
      setDossier(res.dossier);
      setDossierToken(res.dossierToken);
      const extFields = fieldsFromExtraction(res.dossier.ocrExtraction);
      setReviewedFields(extFields);
      if (extFields.prefectureCode) {
        setSelectedPrefectureCode(extFields.prefectureCode);
        const foundRegion = findRegionForPrefectureCode(extFields.prefectureCode);
        if (foundRegion) onSelectRegion(foundRegion.id);
      } else {
        setSelectedPrefectureCode(null);
      }
      setStep(2);
      scrollToWizard();
      onNotify(isAr ? `تم إنشاء الملف الخاص ${res.dossier.id}` : `Dossier privé créé (${res.dossier.id})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’analyse.');
    } finally {
      setBusy(false);
    }
  }

  async function syncReviewToServer(enforceRegionCheck = false): Promise<boolean> {
    if (!dossier || !dossierToken || !reviewedFields) return false;
    setBusy(true);
    setError(null);
    try {
      const res = await carteGriseApi.saveReview(dossier.id, dossierToken, {
        reviewedFields,
        selectedRegionId,
        selectedPrefectureCode,
        enforceRegionCheck,
        overrideReason: overrideReason || null,
        requester,
        recipient,
      });
      setDossier(res.dossier);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’enregistrer la revue.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function handleStep2Continue() {
    if (!reviewedFields) return;
    if (reviewedFields.prefectureCode && selectedPrefectureCode === null) {
      setSelectedPrefectureCode(reviewedFields.prefectureCode);
      const foundRegion = findRegionForPrefectureCode(reviewedFields.prefectureCode);
      if (foundRegion) onSelectRegion(foundRegion.id);
    }
    const ok = await syncReviewToServer(false);
    if (ok) {
      setStep(3);
      scrollToWizard();
    }
  }

  async function handleStep3Continue() {
    if (liveRegionCheck.blocked) return;
    const ok = await syncReviewToServer(true);
    if (ok) {
      setStep(4);
      scrollToWizard();
    }
  }

  async function handleStep4Continue() {
    const ok = await syncReviewToServer(true);
    if (ok) {
      onPlateConfigDerived(derived.plateConfig);
      setStep(5);
      scrollToWizard();
    }
  }

  function handleStep5Continue() {
    onPlateConfigDerived(derived.plateConfig);
    setStep(6);
    scrollToWizard();
  }

  function handleSelectPrefectureFromMap(pref: PrefectureRecord, region: RegionRecord) {
    onSelectRegion(region.id);
    setSelectedPrefectureCode(pref.code);
  }

  function handleResetAll() {
    setStep(1);
    setRecto(null);
    setVerso(null);
    setIsDemoSpecimen(false);
    setDossier(null);
    setDossierToken(null);
    setReviewedFields(null);
    setSelectedPrefectureCode(null);
    setOverrideReason('');
    setRequester({
      isDifferentFromHolder: false,
      fullName: '',
      phone: '',
      email: '',
      relationship: 'titulaire',
    });
    setRecipient({
      isDifferentFromRequester: false,
      fullName: '',
      phone: '',
      city: 'Oujda',
      address: '',
    });
    setError(null);
    scrollToWizard();
  }

  // Compatibility bridge for StepCheckout (attaches private dossier ref & holder/requester context)
  const kycDocBridge: KycDocument | null = dossier
    ? {
        name: `${dossier.id} — ${dossier.rectoFile?.originalName ?? 'carte-grise'}`,
        size: dossier.rectoFile ? `${Math.max(1, Math.round(dossier.rectoFile.sizeBytes / 1024))} Ko` : '—',
        type: dossier.versoFile ? 'Recto + Verso (Coffre privé)' : 'Recto (Coffre privé)',
        previewUrl: recto?.previewUrl ?? null,
        uploadedAt: dossier.createdAt,
        validated: dossier.status === 'VERIFIED',
      }
    : null;

  const vehicleBridge: VehicleEligibilityInput = {
    vehicleCategory: reviewedFields?.vehicleCategory ?? '',
    registrationSituation: 'existing_morocco',
    administrativeOperation: 'none',
    currentPlateFormat: 'unknown',
    intendedUse: 'unknown',
    registrationNumber: reviewedFields?.registrationNumber ?? '',
    arabicLetter: reviewedFields?.arabicLetter ?? '',
    prefectureCode: selectedPrefectureCode,
  };

  const assessmentBridge: EligibilityAssessment = {
    status: dossier?.status === 'VERIFIED' ? 'required' : 'manual_review',
    ruleId: 'CG-FIRST-PIPELINE',
    ruleVersion: '2.0',
    evaluatedAt: new Date().toISOString(),
    titleFr: 'Dossier Carte-Grise-First',
    titleAr: 'ملف البطاقة الرمادية أولاً',
    headlineFr: `Contrôle région : ${liveRegionCheck.status}`,
    headlineAr: `فحص الجهة: ${liveRegionCheck.status}`,
    reasonFr: liveRegionCheck.messageFr,
    reasonAr: liveRegionCheck.messageAr,
    effectiveDate: null,
    deadlineDate: null,
    deadlinePassed: null,
    recommendedNextStepFr: 'Validation humaine opérateur avant fabrication.',
    recommendedNextStepAr: 'تحقق بشري إلزامي قبل التصنيع.',
    sourceRef: 'BLAKTY Carte-Grise-First Workflow',
    verificationStatus: 'partially_verified',
    requiresHumanReview: dossier?.status !== 'VERIFIED',
    missingFields: [],
    disclaimerFr: 'Vérification humaine obligatoire avant gravure.',
    disclaimerAr: 'التحقق البشري إلزامي قبل التصنيع.',
  };

  return (
    <section
      id="parcours"
      aria-label={isAr ? 'مسار البطاقة الرمادية أولاً' : 'Parcours Carte-Grise-First en 6 étapes'}
      className="py-7 sm:py-9 lg:py-10 border-b border-sand-border dark:border-walnut-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-4 sm:space-y-5">
        {/* Progress Stepper — Single Mandatory Pipeline (Steps 1–6) */}
        <nav aria-label={isAr ? 'خطوات الطلب' : 'Étapes obligatoires'}>
          <ol className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {steps.map((s) => {
              const isActive = step === s.id;
              const isDone = step > s.id;
              const canJumpBack = s.id < step;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    disabled={!canJumpBack && !isActive}
                    onClick={() => canJumpBack && setStep(s.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`w-full min-h-[48px] px-2 py-2 rounded-xl border flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-center transition-colors ${
                      isActive
                        ? 'bg-burgundy text-ivory border-burgundy'
                        : isDone
                          ? 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border-olive/50 hover:border-burgundy'
                          : 'bg-sand/55 dark:bg-walnut/60 text-stone dark:text-sand-soft border-sand-border dark:border-walnut-border cursor-not-allowed opacity-70'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                        isActive
                          ? 'bg-ivory text-burgundy'
                          : isDone
                            ? 'bg-olive text-white'
                            : 'bg-sand-border dark:bg-walnut-border'
                      }`}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : s.id}
                    </span>
                    <span className="text-[11px] font-semibold leading-tight truncate">
                      {isAr ? s.labelAr : s.labelFr}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Active dossier status badge */}
        {dossier && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-sand/70 dark:bg-walnut-surface border border-sand-border dark:border-walnut-border text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-burgundy dark:text-brass-pale" />
              <span className="font-mono font-bold">{dossier.id}</span>
              <span className={`px-2 py-0.5 rounded border text-[11px] font-bold ${CARTE_GRISE_STATUS_META[dossier.status].badgeClass}`}>
                {isAr ? CARTE_GRISE_STATUS_META[dossier.status].labelAr : CARTE_GRISE_STATUS_META[dossier.status].labelFr}
              </span>
              {dossier.dataOrigin === 'MOCK_PILOT_DATA' && (
                <span className="px-2 py-0.5 rounded border border-brass/50 text-[11px] font-mono text-brass-text dark:text-brass-pale">
                  MOCK_PILOT_DATA
                </span>
              )}
            </div>
            <span className="text-[11px] text-stone dark:text-sand-soft">
              {dossier.manuallyCorrectedFields.length > 0
                ? isAr
                  ? `${dossier.manuallyCorrectedFields.length} تعديل يدوي مسجل`
                  : `${dossier.manuallyCorrectedFields.length} correction(s) journalisée(s)`
                : isAr
                  ? 'خزنة خاصة (وصول موقّع فقط)'
                  : 'Coffre privé (aucun bucket public)'}
            </span>
          </div>
        )}

        {/* Active Step Card */}
        <div className="rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-4 sm:p-6">
          {step === 1 && (
            <Step1CarteGriseUpload
              recto={recto}
              verso={verso}
              onSelectFile={handleSelectFile}
              onUseSpecimen={handleUseSpecimen}
              onAnalyze={() => void handleAnalyzeStep1()}
              isSubmitting={busy}
              error={error}
              lang={lang}
            />
          )}

          {step === 2 && dossier && reviewedFields && (
            <Step2ReviewExtraction
              extraction={dossier.ocrExtraction}
              fields={reviewedFields}
              onChangeFields={setReviewedFields}
              onBack={() => setStep(1)}
              onContinue={() => void handleStep2Continue()}
              isSaving={busy}
              lang={lang}
            />
          )}

          {step === 3 && reviewedFields && (
            <Step3MapConfirmation
              selectedRegionId={selectedRegionId}
              selectedPrefectureCode={selectedPrefectureCode}
              onSelectRegion={onSelectRegion}
              onSelectPrefecture={handleSelectPrefectureFromMap}
              regionCheck={liveRegionCheck}
              overrideReason={overrideReason}
              onChangeOverrideReason={setOverrideReason}
              plateConfigPreview={derived.plateConfig}
              onBack={() => setStep(2)}
              onContinue={() => void handleStep3Continue()}
              onOpenFindEngraver={onOpenFindEngraver}
              lang={lang}
            />
          )}

          {step === 4 && reviewedFields && (
            <Step4HolderRequester
              holder={{
                fullName: reviewedFields.holderFullName,
                address: reviewedFields.holderAddress,
                source: 'carte_grise',
              }}
              requester={requester}
              onChangeRequester={setRequester}
              recipient={recipient}
              onChangeRecipient={setRecipient}
              onBack={() => setStep(3)}
              onContinue={() => void handleStep4Continue()}
              isSaving={busy}
              lang={lang}
            />
          )}

          {step === 5 && (
            <Step5DerivedPlatePreview
              plateConfig={derived.plateConfig}
              spec={derived.spec}
              holder={{
                fullName: reviewedFields?.holderFullName ?? null,
                address: reviewedFields?.holderAddress ?? null,
                source: 'carte_grise',
              }}
              requester={requester}
              onCorrectInfo={() => setStep(2)}
              onBack={() => setStep(4)}
              onContinue={handleStep5Continue}
              lang={lang}
            />
          )}

          {step === 6 && dossier && (
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
                  {isAr ? 'الخطوة 6 · التوجيه وإتمام الطلب' : 'Étape 6 · Routage & Commande'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {isAr ? 'كيف تودّون استلام لوحتكم؟' : 'Choisissez comment recevoir votre plaque'}
                </h2>
                <p className="text-xs sm:text-sm text-stone dark:text-sand-soft">
                  {isAr
                    ? `تم إرفاق ملف البطاقة الرمادية الخاص (${dossier.id}) بطلبكم.`
                    : `Votre dossier privé (${dossier.id}) est automatiquement rattaché à votre commande.`}
                </p>
              </div>

              {/* 3 Routing Choices */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'nearest_partner' as const,
                    icon: MapPin,
                    titleFr: 'A — Atelier partenaire proche',
                    titleAr: 'أ — أقرب ورشة شريكة',
                    descFr: 'Choisissez un atelier actif sur la carte du réseau local.',
                    descAr: 'اختر ورشة شريكة مفعّلة على خريطة الشبكة المحلية.',
                  },
                  {
                    id: 'smart_match' as const,
                    icon: Sparkles,
                    titleFr: 'B — BLAKTY Smart Match',
                    titleAr: 'ب — المطابقة الذكية BLAKTY',
                    descFr: 'Dispatch automatique vers les ateliers actifs disponibles.',
                    descAr: 'توجيه ذكي تلقائي نحو الورشات الشريكة المتاحة.',
                  },
                  {
                    id: 'direct_blakty' as const,
                    icon: Truck,
                    titleFr: 'C — Direct BLAKTY',
                    titleAr: 'ج — طلب مباشر عبر BLAKTY',
                    descFr: 'Fabrication contrôlée & livraison nationale sécurisée.',
                    descAr: 'تصنيع مراقَب وتوصيل وطني آمن.',
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = routingChannel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setRoutingChannel(opt.id)}
                      className={`p-4 rounded-xl border text-start transition-colors space-y-1.5 ${
                        active
                          ? 'border-burgundy bg-burgundy/5'
                          : 'border-sand-border dark:border-walnut-border bg-ivory/60 dark:bg-walnut hover:border-brass'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                        <span className="text-sm font-bold">{isAr ? opt.titleAr : opt.titleFr}</span>
                      </div>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {isAr ? opt.descAr : opt.descFr}
                      </p>
                    </button>
                  );
                })}
              </div>

              {routingChannel === 'direct_blakty' ? (
                <StepCheckout
                  plateConfig={derived.plateConfig}
                  vehicle={vehicleBridge}
                  assessment={assessmentBridge}
                  kycDoc={kycDocBridge}
                  pricingConfig={pricingConfig}
                  selectedExtraAccessoryIds={selectedExtraAccessoryIds}
                  onToggleExtraAccessory={onToggleExtraAccessory}
                  cartItems={cartItems}
                  onBack={() => setStep(5)}
                  onOrderCreated={(order, tx) => {
                    if (dossier && dossierToken) {
                      void carteGriseApi.saveReview(dossier.id, dossierToken, {
                        reviewedFields: reviewedFields ?? dossier.reviewedFields,
                        selectedRegionId,
                        selectedPrefectureCode,
                        requester,
                        recipient,
                        orderId: order.id,
                      });
                    }
                    onOrderCreated(order, tx);
                  }}
                  onResetJourney={handleResetAll}
                  onNotify={onNotify}
                  lang={lang}
                />
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-sand/70 dark:bg-walnut border border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="inline-flex items-center gap-2">
                      <Store className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                      {isAr
                        ? 'اختر ورشة محلية أو افتح خريطة البحث الكاملة عن الحرفيين.'
                        : 'Sélectionnez un atelier local ci-dessous ou ouvrez la carte dédiée « Trouver un graveur proche ».'}
                    </span>
                    <button
                      type="button"
                      onClick={onOpenFindEngraver}
                      className="min-h-[36px] px-3 rounded-lg bg-burgundy text-ivory font-semibold"
                    >
                      {isAr ? 'خريطة الورشات' : 'Ouvrir /trouver-un-graveur'}
                    </button>
                  </div>
                  <PartnerRoutingSelector
                    plateConfig={derived.plateConfig}
                    onUseDirectBlakty={() => setRoutingChannel('direct_blakty')}
                    onOpenPartnerPortal={onOpenPartnerPortal}
                    onOpenPartnerOnboarding={onOpenPartnerOnboarding}
                    onOpenFindEngraver={onOpenFindEngraver}
                    preferredPartnerPick={preferredPartnerPick}
                    onNotify={onNotify}
                    lang={lang}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
