import { useMemo } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Globe2 } from 'lucide-react';
import { PLATE_FORMATS, SPECIAL_PLATE_KINDS } from '../../data/catalog';
import { ARABIC_SERIES_LETTERS, MOROCCO_PREFECTURES } from '../../data/moroccoData';
import {
  findRegionForPrefectureCode,
  getPrefecturesForRegion,
  type PrefectureRecord,
  type RegionRecord,
} from '../../data/moroccoRegionsHierarchy';
import { getPlateColorSpec } from '../../data/plateValidation';
import {
  getManagedPrice,
  getPlatePrice,
  type CommercialPricingConfig,
} from '../../data/pricingConfig';
import type {
  PlateConfig,
  PlateFormatId,
  QuantityMode,
} from '../../types/order';
import heroPlatesBg from '../../assets/images/morocco_plates_hero_bg_1798476269937.jpg';
import { MoroccoInteractiveMap } from '../MoroccoInteractiveMap';

interface StepUnifiedConfiguratorProps {
  config: PlateConfig;
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
  pricingConfig: CommercialPricingConfig;
  onChange: (next: PlateConfig) => void;
  hasDocument: boolean;
  isStep3Active?: boolean;
  onStartEligibility?: () => void;
  onStartDirectOrder?: () => void;
  onBack: () => void;
  onContinue: () => void;
  onBrowseAccessories?: () => void;
  onOpenFindEngraver?: () => void;
  lang: 'fr' | 'ar';
}

export function StepUnifiedConfigurator({
  config,
  selectedRegionId,
  onSelectRegion,
  pricingConfig,
  onChange,
  hasDocument,
  isStep3Active = false,
  onStartEligibility,
  onStartDirectOrder,
  onBack,
  onContinue,
  onBrowseAccessories,
  onOpenFindEngraver,
  lang,
}: StepUnifiedConfiguratorProps) {
  const isAr = lang === 'ar';

  const codeMatchesRegion = useMemo(() => {
    const prefs = getPrefecturesForRegion(selectedRegionId);
    return prefs.some((p) => p.code === config.prefectureCode);
  }, [selectedRegionId, config.prefectureCode]);

  const selectedPrefecture = useMemo(
    () => MOROCCO_PREFECTURES.find((p) => p.code === config.prefectureCode) ?? null,
    [config.prefectureCode]
  );

  const selectedLetter = useMemo(
    () =>
      ARABIC_SERIES_LETTERS.find((l) => l.arabic === config.arabicLetter) ??
      ARABIC_SERIES_LETTERS[0],
    [config.arabicLetter]
  );

  const activeRegion = useMemo(
    () => findRegionForPrefectureCode(config.prefectureCode),
    [config.prefectureCode]
  );

  const isNumberValid =
    /^\d{1,5}$/.test(config.number) &&
    Number(config.number) >= 1 &&
    Number(config.number) <= 99999;

  const subtotal = getPlatePrice(pricingConfig, { ...config, extraPairs: 0 });
  const unitCarPrice = getManagedPrice(pricingConfig, 'plate-car-front', 99);
  const pairCarPrice = getManagedPrice(pricingConfig, 'plate-car-pair', 189);
  const motoPrice = getManagedPrice(pricingConfig, 'plate-moto', 89);

  function updateConfig(patch: Partial<PlateConfig>) {
    onChange({ ...config, ...patch });
  }

  function handleFormatSelect(format: PlateFormatId) {
    let quantityMode: QuantityMode = config.quantityMode;
    if (format === 'moto') {
      quantityMode = 'moto';
    } else if (config.quantityMode === 'moto') {
      quantityMode = 'pair';
    }
    updateConfig({ format, quantityMode });
  }

  function handleMapPrefectureSelect(pref: PrefectureRecord, region: RegionRecord) {
    onSelectRegion(region.id);
    updateConfig({ prefectureCode: pref.code });
  }

  const colorWarning = getPlateColorSpec(config.format, config.specialKind).warningNote;
  const hasValidationWarning =
    selectedPrefecture?.verificationStatus === 'unverified' ||
    selectedLetter.verificationStatus === 'unverified' ||
    Boolean(colorWarning);

  const configControls = (
    <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-4">
      {/* Format de plaque */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-charcoal dark:text-ivory">
          {isAr ? 'صيغة اللوحة' : 'Format de la plaque'}
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          {PLATE_FORMATS.map((fmt) => {
            const active = config.format === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleFormatSelect(fmt.id)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-start transition-colors ${
                  active
                    ? 'bg-burgundy text-ivory border-burgundy'
                    : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border-sand-border dark:border-walnut-border hover:border-brass'
                }`}
              >
                <span className="block text-xs font-semibold leading-tight">{fmt.title}</span>
                <span className="block text-[11px] opacity-80">{fmt.dimensions}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Type de plaque spéciale */}
      {config.format === 'special' && (
        <div className="grid grid-cols-3 gap-1.5">
          {SPECIAL_PLATE_KINDS.map((kind) => (
            <button
              key={kind.id}
              type="button"
              onClick={() => updateConfig({ specialKind: kind.id })}
              className={`min-h-[38px] px-2 text-xs font-semibold rounded-lg border transition-colors ${
                config.specialKind === kind.id
                  ? 'bg-burgundy text-ivory border-burgundy'
                  : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border-sand-strong dark:border-walnut-border'
              }`}
            >
              {kind.label}
            </button>
          ))}
        </div>
      )}

      {/* Numéro & lettre arabe côte à côte */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label
            htmlFor="uni-plate-number"
            className="block text-xs font-semibold text-charcoal dark:text-ivory"
          >
            {isAr ? 'الأرقام (1–5)' : 'Numéro (1 à 5)'}
          </label>
          <input
            id="uni-plate-number"
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={config.number}
            onChange={(e) =>
              updateConfig({ number: e.target.value.replace(/\D/g, '').slice(0, 5) })
            }
            placeholder="48120"
            className={`w-full min-h-[42px] px-3 font-mono text-base font-bold tracking-wider rounded-lg border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 ${
              isNumberValid
                ? 'border-sand-strong dark:border-walnut-border focus:border-burgundy focus:ring-burgundy/20'
                : 'border-burgundy focus:border-burgundy focus:ring-burgundy/25'
            }`}
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="uni-plate-letter"
            className="block text-xs font-semibold text-charcoal dark:text-ivory"
          >
            {isAr ? 'الحرف' : 'Lettre'}
          </label>
          <select
            id="uni-plate-letter"
            value={config.arabicLetter}
            onChange={(e) => updateConfig({ arabicLetter: e.target.value })}
            className="w-full min-h-[42px] px-2.5 text-sm font-semibold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
          >
            {ARABIC_SERIES_LETTERS.map((item) => (
              <option key={item.arabic} value={item.arabic}>
                {item.arabic} / {item.latin}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quantité / Formule */}
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'unit' as const, label: isAr ? 'واحدة' : 'Unité', price: `${unitCarPrice} DH` },
            { id: 'pair' as const, label: isAr ? 'زوج' : 'Paire', price: `${pairCarPrice} DH` },
            { id: 'moto' as const, label: isAr ? 'دراجة' : 'Moto', price: `${motoPrice} DH` },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() =>
              updateConfig({
                quantityMode: opt.id,
                format:
                  opt.id === 'moto'
                    ? 'moto'
                    : config.format === 'moto'
                      ? 'car-front'
                      : config.format,
              })
            }
            className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-center transition-colors ${
              config.quantityMode === opt.id
                ? 'bg-burgundy text-ivory border-burgundy'
                : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border-sand-strong dark:border-walnut-border hover:border-brass'
            }`}
          >
            <span className="block text-xs font-semibold">{opt.label}</span>
            <span className="block text-[11px] font-mono tabular-nums opacity-90">{opt.price}</span>
          </button>
        ))}
      </div>

      {/* Options compactes */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-soft dark:text-sand">
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.internationalBand}
            onChange={(e) => updateConfig({ internationalBand: e.target.checked })}
            className="h-4 w-4 rounded border-sand-strong"
          />
          <Globe2 className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
          <span>{isAr ? 'رمز MA مدمج' : 'MA intégré'}</span>
        </label>

        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={config.showRivets}
            onChange={(e) => updateConfig({ showRivets: e.target.checked })}
            className="h-4 w-4 rounded border-sand-strong"
          />
          <span>{isAr ? 'مسامير ظاهرة' : 'Rivets visibles'}</span>
        </label>
      </div>

      {/* Avertissement honnête si code/lettre/modèle à confirmer */}
      {hasValidationWarning && (
        <p className="text-[11px] text-terracotta-dark dark:text-terracotta-pale flex items-start gap-1.5 leading-snug">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            {colorWarning
              ? colorWarning
              : isAr
                ? 'سيتم تأكيد هذا الرمز أو الحرف من البطاقة الرمادية قبل التصنيع.'
                : 'Ce code ou cette lettre sera confirmé(e) sur votre carte grise avant fabrication.'}
          </span>
        </p>
      )}

      {!codeMatchesRegion && (
        <p className="text-[11px] text-terracotta-dark dark:text-terracotta-pale leading-snug">
          {isAr
            ? `تغيّرت الجهة المختارة: اختر مدينة داخل هذه الجهة لتحديث الرمز (${config.prefectureCode} يتبع حالياً لـ ${activeRegion?.nameAr ?? 'جهة أخرى'}).`
            : `Choisissez une ville dans la région affichée pour mettre à jour le code (${config.prefectureCode} correspond à ${activeRegion?.nameFr ?? 'une autre région'}).`}
        </p>
      )}

      {/* Prix total de la plaque */}
      <div className="pt-3 border-t border-sand dark:border-walnut-border flex items-baseline justify-between">
        <span className="text-xs text-stone dark:text-sand-soft">
          {isAr ? 'سعر اللوحة (شامل للرسوم)' : 'Prix de la plaque TTC'}
        </span>
        <span className="font-mono text-2xl font-extrabold text-charcoal dark:text-ivory tabular-nums">
          {subtotal} DH
        </span>
      </div>
    </div>
  );

  return (
    <section
      id="configurateur"
      aria-label={
        isAr
          ? 'الهوية المغربية والخريطة التفاعلية ومكوّن اللوحة الموحدة'
          : 'BLAKTY — Carte interactive et configurateur de plaque marocaine unifiée'
      }
      className="pt-0 mt-0 pb-0 border-b border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut"
    >
      <div
        className={`transition-shadow ${
          isStep3Active ? 'ring-2 ring-inset ring-burgundy/40' : ''
        }`}
      >
        <MoroccoInteractiveMap
          mode="embedded"
          lang={lang}
          plateConfig={config}
          selectedRegionId={selectedRegionId}
          selectedPrefectureCode={codeMatchesRegion ? config.prefectureCode : null}
          onSelectRegion={onSelectRegion}
          onSelectPrefecture={handleMapPrefectureSelect}
          heroBackdrop={
            <div className="pointer-events-none select-none absolute inset-0 overflow-hidden" aria-hidden="true">
              <img
                src={heroPlatesBg}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-left opacity-[0.58] dark:opacity-[0.26]"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-ivory/96 via-ivory/80 to-ivory/30 dark:from-walnut/96 dark:via-walnut/84 dark:to-walnut/38" />
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-ivory to-transparent dark:from-walnut" />
            </div>
          }
          introContent={
            <div className="space-y-2.5 lg:pe-2 p-3 sm:p-4 rounded-xl bg-ivory/74 dark:bg-walnut/76 backdrop-blur-[2px]">
              <h1 className="text-[clamp(1.65rem,2.9vw,2.5rem)] font-extrabold leading-[1.12] tracking-tight text-charcoal dark:text-ivory text-balance">
                {isAr
                  ? 'اللوحة المغربية الموحدة، مصممة بدقة وأصالة.'
                  : 'La plaque marocaine unifiée, conçue avec rigueur et authenticité.'}
              </h1>
              <p className="text-sm sm:text-base font-bold text-burgundy dark:text-brass-pale leading-snug">
                {isAr
                  ? 'مع بلاكتي، انقش لوحتك من منزلك.'
                  : 'Chez Blakty, grave ta plaque depuis chez toi.'}
              </p>
              <p className="inline-block text-xs sm:text-sm font-semibold text-charcoal-soft dark:text-sand border-b border-brass/60 pb-0.5">
                {isAr
                  ? 'مكوّن موحّد · القرار رقم 640.26 — الجريدة الرسمية رقم 7531'
                  : 'Configurateur unifié · Arrêté n° 640.26 — BO n° 7531'}
              </p>
              <p className="text-sm text-charcoal-soft dark:text-sand-border leading-relaxed max-w-prose">
                {isAr
                  ? 'اختر جهتك، عمالتك أو إقليمك، ثم حدّد الرمز المطابق للوحتك.'
                  : 'Choisissez votre région, votre préfecture ou province, puis identifiez le code correspondant à votre plaque.'}
              </p>
              <div className="pt-1.5 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onStartEligibility ?? onContinue}
                    className="min-h-[44px] px-4 sm:px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isAr ? 'تحميل البطاقة الرمادية' : 'Télécharger ma carte grise'}
                    <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={onStartDirectOrder ?? onContinue}
                    className="min-h-[44px] px-4 inline-flex items-center justify-center text-xs sm:text-sm font-semibold text-charcoal dark:text-ivory bg-white/95 dark:bg-walnut-surface border border-sand-strong dark:border-stone hover:border-burgundy rounded-lg transition-colors whitespace-nowrap"
                  >
                    {isAr ? 'طلب لوحة مباشرة' : 'Commander une plaque'}
                  </button>
                </div>
                {onBrowseAccessories && (
                  <div>
                    <button
                      type="button"
                      onClick={onBrowseAccessories}
                      className="min-h-[36px] inline-flex items-center text-xs sm:text-sm font-semibold text-charcoal dark:text-sand hover:text-burgundy dark:hover:text-brass-pale underline underline-offset-4 transition-colors whitespace-nowrap"
                    >
                      {isAr ? 'تصفح الإكسسوارات' : 'Voir les accessoires'}
                    </button>
                  </div>
                )}
              </div>
              <p className="text-xs font-medium text-charcoal-soft dark:text-sand-soft pt-0.5">
                {isAr
                  ? 'طلب موجّه · التحقق من البطاقة الرمادية · توصيل متتبّع.'
                  : 'Commande guidée · Vérification carte grise · Livraison suivie.'}
              </p>
              {isStep3Active && (
                <p className="text-xs font-semibold text-burgundy dark:text-brass-pale pt-0.5">
                  {isAr
                    ? 'المرحلة 3 من 4 نشطة · خصّص لوحتك أدناه'
                    : 'Étape 3 sur 4 active · Configurez votre plaque ci-dessous'}
                </p>
              )}
            </div>
          }
            sideExtras={
              <>
                {configControls}
                <div className="pt-3 flex flex-col gap-2">
                  {isStep3Active ? (
                    <>
                      <button
                        type="button"
                        disabled={(!isNumberValid && !hasDocument) || !selectedPrefecture}
                        onClick={onContinue}
                        className="w-full min-h-[48px] px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed rounded-lg transition-colors"
                      >
                        {isAr ? 'متابعة نحو تأكيد الطلب' : 'Continuer vers la commande'}
                        <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={onBack}
                        className="w-full min-h-[40px] px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors"
                      >
                        <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                        {isAr ? 'الرجوع لنتيجة الأهلية' : 'Retour à l’éligibilité'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onStartEligibility ?? onContinue}
                        className="w-full min-h-[48px] px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
                      >
                        {isAr
                          ? 'تحقق من أهليتي وأكمل الطلب'
                          : 'Vérifier et continuer ma commande'}
                        <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
                      </button>
                      <button
                        type="button"
                        disabled={(!isNumberValid && !hasDocument) || !selectedPrefecture}
                        onClick={onContinue}
                        className="w-full min-h-[38px] text-xs font-semibold text-burgundy dark:text-brass-pale hover:underline underline-offset-4 disabled:opacity-50"
                      >
                        {selectedPrefecture
                          ? isAr
                            ? `اطلب مباشرة بالرمز ${selectedPrefecture.code}`
                            : `Commander directement avec le code ${selectedPrefecture.code}`
                          : isAr
                            ? 'أو انتقل مباشرة إلى الطلب'
                            : 'Ou passer directement à la commande'}
                      </button>
                      {onOpenFindEngraver && (
                        <button
                          type="button"
                          onClick={onOpenFindEngraver}
                          className="w-full min-h-[38px] px-4 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold text-charcoal dark:text-ivory hover:border-burgundy transition-colors"
                        >
                          {isAr ? 'أو ابحث عن ورشة قريبة منك' : 'Ou trouver un graveur proche'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </>
            }
          />
      </div>

      {hasDocument && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3">
          <p className="text-xs text-stone dark:text-sand-soft">
            {isAr
              ? 'بما أن بطاقتكم الرمادية مرفقة، سيتحقق فريقنا من تطابق جميع المعلومات قبل التصنيع.'
              : 'Votre carte grise est jointe : notre équipe vérifiera l’exactitude des informations avant fabrication.'}
          </p>
        </div>
      )}
    </section>
  );
}
