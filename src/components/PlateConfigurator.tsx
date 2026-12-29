import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Globe2,
  Info,
  MapPin,
  Search,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import {
  ARABIC_SERIES_LETTERS,
  MOROCCO_PREFECTURES,
} from '../data/moroccoData';
import {
  type PrefectureRecord,
  type RegionRecord,
  findRegionForPrefectureCode,
  getPrefecturesForRegion,
} from '../data/moroccoRegionsHierarchy';
import { PLATE_FORMATS, SPECIAL_PLATE_KINDS } from '../data/catalog';
import {
  CommercialPricingConfig,
  getManagedPrice,
  getPlatePrice,
} from '../data/pricingConfig';
import { getPlateColorSpec } from '../data/plateValidation';
import {
  OrderingMode,
  PlateConfig,
  PlateFormatId,
  QuantityMode,
} from '../types/order';
import { MoroccoInteractiveMap } from './MoroccoInteractiveMap';
import { PlateSvgRenderer } from './PlateSvgRenderer';

interface PlateConfiguratorProps {
  config: PlateConfig;
  selectedRegionId: string;
  onSelectRegion: (regionId: string) => void;
  orderingMode: OrderingMode;
  onOrderingModeChange: (mode: OrderingMode) => void;
  pricingConfig: CommercialPricingConfig;
  onChange: (next: PlateConfig) => void;
  onProceedToOrder: (mode?: OrderingMode) => void;
  lang?: 'fr' | 'ar';
}

export function PlateConfigurator({
  config,
  selectedRegionId,
  onSelectRegion,
  orderingMode,
  onOrderingModeChange,
  pricingConfig,
  onChange,
  onProceedToOrder,
  lang = 'fr',
}: PlateConfiguratorProps) {
  const isAr = lang === 'ar';
  const [prefSearch, setPrefSearch] = useState('');
  const [stampCounter, setStampCounter] = useState(0);
  const [showMapPanel, setShowMapPanel] = useState(true);
  const [showTransitions, setShowTransitions] = useState(false);

  const selectedLetter = useMemo(
    () =>
      ARABIC_SERIES_LETTERS.find((l) => l.arabic === config.arabicLetter) ??
      ARABIC_SERIES_LETTERS[0],
    [config.arabicLetter]
  );

  const selectedPrefecture = useMemo(
    () => MOROCCO_PREFECTURES.find((p) => p.code === config.prefectureCode) ?? null,
    [config.prefectureCode]
  );

  const activeRegion = useMemo(
    () => findRegionForPrefectureCode(config.prefectureCode),
    [config.prefectureCode]
  );

  const codeMatchesRegion = useMemo(() => {
    const regionPrefs = getPrefecturesForRegion(selectedRegionId);
    return regionPrefs.some((p) => p.code === config.prefectureCode);
  }, [selectedRegionId, config.prefectureCode]);

  const filteredPrefectures = useMemo(() => {
    const q = prefSearch.trim().toLowerCase();
    const base = q
      ? MOROCCO_PREFECTURES
      : MOROCCO_PREFECTURES.filter((p) => {
          const regionPrefs = getPrefecturesForRegion(selectedRegionId);
          return regionPrefs.some((rp) => rp.code === p.code);
        });
    if (!q) return base;
    return base.filter(
      (p) =>
        String(p.code).includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q)
    );
  }, [prefSearch, selectedRegionId]);

  const isNumberValid =
    /^\d{1,5}$/.test(config.number) &&
    Number(config.number) >= 1 &&
    Number(config.number) <= 99999;

  const isPrefSelectedInRegion = Boolean(selectedPrefecture && codeMatchesRegion);

  const subtotal = getPlatePrice(pricingConfig, { ...config, extraPairs: 0 });
  const unitCarPrice = getManagedPrice(pricingConfig, 'plate-car-front', 99);
  const rearCarPrice = getManagedPrice(pricingConfig, 'plate-car-rear', 99);
  const pairCarPrice = getManagedPrice(pricingConfig, 'plate-car-pair', 189);
  const motoPrice = getManagedPrice(pricingConfig, 'plate-moto', 89);
  const pairSavings = Math.max(0, unitCarPrice + rearCarPrice - pairCarPrice);

  function getFormatDisplayPrice(fmtId: PlateFormatId): number {
    if (fmtId === 'car-front') return unitCarPrice;
    if (fmtId === 'car-rear') return rearCarPrice;
    if (fmtId === 'moto') return motoPrice;
    return getManagedPrice(pricingConfig, `plate-special-${config.specialKind}`, 99);
  }

  function updateConfig(patch: Partial<PlateConfig>) {
    setStampCounter((c) => c + 1);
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

  return (
    <section id="configurateur" className="py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-brass-text dark:text-brass-pale mb-2">
              {isAr
                ? 'مخصّص اللوحات الموحد · قرار رقم 640.26 (ج.ر 7531)'
                : 'Configurateur unifié · Arrêté n° 640.26 (BO n° 7531)'}
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
              {isAr
                ? 'اختر طريقة الطلب المناسبة لك'
                : 'Choisissez votre parcours de commande'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {orderingMode === 'manual' && (
              <button
                type="button"
                onClick={() => setShowMapPanel((v) => !v)}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory hover:border-burgundy whitespace-nowrap"
              >
                <MapPin className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
                {showMapPanel
                  ? isAr
                    ? 'إخفاء الخريطة'
                    : 'Masquer la carte'
                  : isAr
                    ? 'إظهار الخريطة'
                    : 'Afficher la carte des 12 régions'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowTransitions((v) => !v)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory hover:border-burgundy whitespace-nowrap"
            >
              <Info className="h-3.5 w-3.5 text-brass-text dark:text-brass-pale" />
              {isAr ? 'قواعد الانتقال' : 'Règles de transition'}
            </button>
          </div>
        </div>

        {/* Deux parcours clairement différenciés : Manuel vs Express Carte Grise */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onOrderingModeChange('manual')}
            aria-pressed={orderingMode === 'manual'}
            className={`p-5 rounded-xl border text-start transition-colors flex flex-col justify-between gap-3 ${
              orderingMode === 'manual'
                ? 'bg-white dark:bg-walnut-surface border-burgundy ring-1 ring-burgundy'
                : 'bg-ivory dark:bg-walnut border-sand-border dark:border-walnut-border hover:border-brass'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-brass-text dark:text-brass-pale">
                  {isAr ? 'الخيار 1' : 'OPTION 1'}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                    orderingMode === 'manual'
                      ? 'bg-burgundy text-ivory border-burgundy'
                      : 'bg-white dark:bg-walnut-surface text-stone dark:text-sand-soft border-sand-strong dark:border-walnut-border'
                  }`}
                >
                  {orderingMode === 'manual' ? (isAr ? 'مُختار' : 'Actif') : (isAr ? 'اختيار' : 'Sélectionner')}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-charcoal dark:text-ivory">
                {isAr ? 'التخصيص اليدوي الكامل' : 'Configurer manuellement'}
              </h3>
              <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                {isAr
                  ? 'اختر الجهة ← العمالة أو الإقليم ← رمز التسجيل الموثّق ← ثم خصّص لوحتك مباشرة.'
                  : 'Sélectionnez la région → préfecture/province → code d’immatriculation vérifié → configurez votre plaque.'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onOrderingModeChange('express')}
            aria-pressed={orderingMode === 'express'}
            className={`p-5 rounded-xl border text-start transition-colors flex flex-col justify-between gap-3 ${
              orderingMode === 'express'
                ? 'bg-white dark:bg-walnut-surface border-olive ring-1 ring-olive'
                : 'bg-ivory dark:bg-walnut border-sand-border dark:border-walnut-border hover:border-olive'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-olive dark:text-olive-light">
                  {isAr ? 'الخيار 2 · طلب سريع' : 'OPTION 2 · COMMANDE EXPRESS'}
                </span>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                    orderingMode === 'express'
                      ? 'bg-olive text-white border-olive'
                      : 'bg-white dark:bg-walnut-surface text-stone dark:text-sand-soft border-sand-strong dark:border-walnut-border'
                  }`}
                >
                  {orderingMode === 'express' ? (isAr ? 'مُختار' : 'Actif') : (isAr ? 'اختيار' : 'Sélectionner')}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-charcoal dark:text-ivory inline-flex items-center gap-2">
                <UploadCloud className="h-5 w-5 text-olive dark:text-olive-light shrink-0" />
                {isAr ? 'الطلب السريع عبر البطاقة الرمادية' : 'Commande Express — Carte Grise'}
              </h3>
              <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                {isAr
                  ? 'هل تفضلون عدم إدخال بيانات الترقيم يدوياً؟ يكفي تحميل البطاقة الرمادية في المرحلة الأخيرة، وسيتكفل فريقنا بالتحقق من جميع البيانات اللازمة قبل التصنيع.'
                  : 'Vous préférez ne pas remplir les informations d’immatriculation ? Téléversez simplement votre carte grise à la dernière étape. Notre équipe vérifiera les informations nécessaires.'}
              </p>
            </div>
          </button>
        </div>

        {/* Règles transitoires légales (Arrêté 640.26) */}
        {showTransitions && (
          <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-charcoal dark:text-ivory">
                Nouvelles immatriculations &amp; importations
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Modèle unifié blanc rétroréfléchissant avec « MA » intégré et double alphabet arabe + latin (Arrêté n° 640.26, BO n° 7531).
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-charcoal dark:text-ivory">
                Circulation nationale existante
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Les plaques normales classiques circulant exclusivement au Maroc restent valables jusqu’à la prochaine cession (mutation) du véhicule.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-burgundy dark:text-brass-pale">
                Circulation internationale (31/12/2026)
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Échéance obligatoire du 31/12/2026 applicable uniquement aux véhicules effectuant des trajets à l’international.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-charcoal dark:text-ivory">
                Cyclomoteurs / 2–3 roues (01/01/2027)
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Format 180 × 200 mm prévu à compter du 1er janvier 2027 (gabarit graphique exact à confirmer sur l’annexe PDF du BO).
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-charcoal dark:text-ivory">
                Remorques PTAC &gt; 750 kg
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Fond rouge, caractères blancs. Dimensions exactes de l’annexe BO à vérifier avant lancement industriel.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-terracotta dark:text-terracotta-pale">
                Séries W18 &amp; Collection
              </p>
              <p className="text-stone dark:text-sand-soft leading-relaxed">
                Aperçus illustratifs uniquement ([NON VÉRIFIÉ / À VALIDER]) tant que l’annexe officielle du BO n° 7531 n’est pas intégrée.
              </p>
            </div>
          </div>
        )}

        {/* Carte géographique interactive intégrée (instance unique, mode manuel) */}
        {orderingMode === 'manual' && showMapPanel && (
          <MoroccoInteractiveMap
            mode="embedded"
            lang={lang}
            plateConfig={config}
            selectedRegionId={selectedRegionId}
            selectedPrefectureCode={codeMatchesRegion ? config.prefectureCode : null}
            onSelectRegion={onSelectRegion}
            onSelectPrefecture={handleMapPrefectureSelect}
          />
        )}

        {/* Panneau Express : choix format + formule uniquement, sans saisie d'immatriculation */}
        {orderingMode === 'express' && (
          <div className="rounded-xl border border-olive/45 bg-white dark:bg-walnut-surface p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-bold text-olive dark:text-olive-light">
                  {isAr ? 'مسار سريع ومبسّط · التحقق اليدوي من الفريق' : 'Parcours sans saisie manuelle · Vérification humaine avant fabrication'}
                </p>
                <h3 className="text-xl font-bold text-charcoal dark:text-ivory">
                  {isAr ? 'اختاروا الصيغة فقط، ثم أرفقوا البطاقة الرمادية في آخر خطوة' : 'Sélectionnez simplement votre format — nous lirons les informations sur votre carte grise'}
                </h3>
                <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                  {isAr
                    ? 'لا حاجة لاختيار الجهة أو رمز العمالة أو الحرف العربي. لن يدخل أي طلب مرحلة التصنيع قبل مراجعة الوثيقة والمصادقة عليها من طرف فريق BLAKTY.'
                    : 'Aucune sélection régionale ou saisie du numéro n’est demandée. Votre commande reste en attente de contrôle tant que notre équipe n’a pas explicitement vérifié votre document.'}
                </p>
              </div>
              <div className="text-start md:text-end shrink-0">
                <p className="text-xs text-stone dark:text-sand-soft">{isAr ? 'السعر التقديري' : 'Prix calculé TTC'}</p>
                <p className="text-3xl font-extrabold text-charcoal dark:text-ivory font-tabular">{subtotal} DH</p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {PLATE_FORMATS.map((fmt) => {
                const active = config.format === fmt.id;
                const livePrice = getFormatDisplayPrice(fmt.id);
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => handleFormatSelect(fmt.id)}
                    className={`p-3.5 rounded-xl border text-start transition-colors ${
                      active
                        ? 'bg-ivory dark:bg-walnut border-olive ring-1 ring-olive'
                        : 'bg-ivory/50 dark:bg-walnut/50 border-sand-border dark:border-walnut-border hover:border-brass'
                    }`}
                  >
                    <p className="text-xs font-bold text-charcoal dark:text-ivory">{fmt.title}</p>
                    <p className="text-[11px] text-stone dark:text-sand-soft">{fmt.dimensions}</p>
                    <p className="mt-2 font-mono text-xs font-bold text-olive dark:text-olive-light">{livePrice} DH</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-sand dark:border-walnut-border">
              <div className="grid grid-cols-3 gap-2 sm:w-auto w-full">
                {([
                  { id: 'unit' as const, label: isAr ? 'قطعة واحدة' : 'Unité', price: `${unitCarPrice} DH` },
                  { id: 'pair' as const, label: isAr ? 'زوج (أمام/خلف)' : 'Paire', price: `${pairCarPrice} DH` },
                  { id: 'moto' as const, label: isAr ? 'دراجة نارية' : 'Moto', price: `${motoPrice} DH` },
                ]).map((opt) => (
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
                    className={`px-3 py-2 rounded-lg border text-center transition-colors ${
                      config.quantityMode === opt.id
                        ? 'bg-olive text-white border-olive'
                        : 'bg-ivory dark:bg-walnut border-sand-strong dark:border-walnut-border'
                    }`}
                  >
                    <span className="block text-xs font-bold">{opt.label}</span>
                    <span className="block text-[11px] font-mono opacity-90">{opt.price}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onProceedToOrder('express')}
                className="h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
              >
                {isAr ? 'متابعة الطلب السريع وإرفاق البطاقة الرمادية' : 'Continuer en Express & déposer ma carte grise'}
                <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        )}

        {/* Mode manuel complet */}
        {orderingMode === 'manual' && (
          <>
        {/* Sélecteur de format par onglets visuels */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {PLATE_FORMATS.map((fmt) => {
            const active = config.format === fmt.id;
            const livePrice = getFormatDisplayPrice(fmt.id);
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleFormatSelect(fmt.id)}
                className={`p-3.5 sm:p-4 rounded-xl border text-start transition-colors flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-white dark:bg-walnut-surface border-burgundy ring-1 ring-burgundy'
                    : 'bg-ivory dark:bg-walnut border-sand-border dark:border-walnut-border hover:border-brass'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`rounded border-2 ${
                      fmt.id === 'special' && config.specialKind === 'remorque'
                        ? 'border-plate-red-dark bg-plate-red text-white'
                        : active
                          ? 'border-burgundy bg-white text-charcoal'
                          : 'border-brass-text/60 bg-white text-charcoal'
                    } flex items-center ps-1 overflow-hidden shrink-0 ${
                      fmt.id === 'car-front'
                        ? 'w-12 sm:w-14 h-3.5'
                        : fmt.id === 'car-rear'
                          ? 'w-10 h-7'
                          : fmt.id === 'moto'
                            ? 'w-7 h-8'
                            : 'w-12 sm:w-14 h-3.5'
                    }`}
                  >
                    <span className="text-xs font-extrabold leading-none">
                      MA
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-charcoal dark:text-ivory font-tabular">
                    {livePrice} DH
                  </span>
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-charcoal dark:text-ivory">
                    {fmt.title}
                  </p>
                  <p className="text-[11px] text-stone dark:text-sand-soft">
                    {fmt.dimensions}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Zone centrale : SVG live + panneau de contrôle & prix */}
        <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Colonne gauche : Scène de rendu plaque SVG */}
          <div className="lg:col-span-7 p-5 sm:p-10 bg-sand dark:bg-walnut bg-drafting-grid flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-e border-sand-border dark:border-walnut-border">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-olive dark:text-olive-light">
                <ShieldCheck className="h-4 w-4" />
                {config.internationalBand
                  ? 'Modèle unifié MA intégré · Arrêté n° 640.26'
                  : 'Aperçu sans mention MA'}
              </span>
              <span className="font-mono text-stone dark:text-sand-soft">
                {config.format === 'car-front'
                  ? '520 × 110 mm'
                  : config.format === 'car-rear'
                    ? '300 × 210 mm'
                    : config.format === 'moto'
                      ? '180 × 200 mm'
                      : `Spéciale · ${config.specialKind.toUpperCase()}`}
              </span>
            </div>

            <div className="py-5 sm:py-10 flex flex-col items-center justify-center gap-3">
              <div
                className={
                  config.format === 'car-front' || config.format === 'special'
                    ? 'w-full max-w-[540px]'
                    : config.format === 'car-rear'
                      ? 'w-full max-w-[300px]'
                      : 'w-full max-w-[220px]'
                }
              >
                <PlateSvgRenderer
                  config={config}
                  stampKey={`live-${stampCounter}-${config.format}-${config.specialKind}`}
                />
              </div>

              {!isPrefSelectedInRegion && (
                <p className="text-xs font-medium text-terracotta dark:text-terracotta-pale text-center">
                  La région affichée sur la carte a changé : choisissez une préfecture/province dans cette région pour mettre à jour le code ({config.prefectureCode} appartient actuellement à{' '}
                  {activeRegion?.nameFr ?? 'une autre région'}).
                </p>
              )}
            </div>

            {(selectedPrefecture?.verificationStatus === 'unverified' ||
              selectedLetter.verificationStatus === 'unverified' ||
              getPlateColorSpec(config.format, config.specialKind).warningNote) && (
              <div className="p-3 rounded-lg border border-terracotta/40 bg-terracotta/12 text-[11px] text-terracotta-deep dark:text-brass-pale flex items-start gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  {getPlateColorSpec(config.format, config.specialKind).warningNote && (
                    <p>
                      [NON VÉRIFIÉ / À VALIDER]{' '}
                      {getPlateColorSpec(config.format, config.specialKind).warningNote}
                    </p>
                  )}
                  {selectedLetter.verificationStatus === 'unverified' && (
                    <p>
                      [NON VÉRIFIÉ / À VALIDER] La correspondance {selectedLetter.arabic} ↔ {selectedLetter.latin} est secondaire et doit être confirmée sur l’annexe PDF du BO n° 7531.
                    </p>
                  )}
                  {selectedPrefecture?.verificationStatus === 'unverified' && (
                    <p>
                      [NON VÉRIFIÉ / À VALIDER] Le code préfecture {selectedPrefecture.code} ({selectedPrefecture.name}) présente des divergences dans les tables publiques. Vérifiez le code exact sur votre Carte Grise.
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-sand-border dark:border-walnut-border text-xs text-stone dark:text-sand-soft">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-charcoal dark:text-ivory">
                  <input
                    type="checkbox"
                    checked={config.internationalBand}
                    onChange={(e) =>
                      updateConfig({ internationalBand: e.target.checked })
                    }
                    className="rounded border-sand-strong text-burgundy focus:ring-burgundy"
                  />
                  <Globe2 className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
                  Mention « MA » intégrée
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={config.showRivets}
                    onChange={(e) => updateConfig({ showRivets: e.target.checked })}
                    className="rounded border-sand-strong text-burgundy focus:ring-burgundy"
                  />
                  Rivets visibles
                </label>
              </div>

              <span className="font-mono text-brass-text dark:text-brass-pale font-semibold">
                {config.number || '—'} · {selectedLetter.arabic}/{selectedLetter.latin} · {config.prefectureCode}
              </span>
            </div>
          </div>

          {/* Colonne droite : Champs de saisie & Prix dynamique */}
          <div className="lg:col-span-5 p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              {config.format === 'special' && (
                <div>
                  <label className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-2">
                    Type de plaque spéciale [À valider annexe]
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {SPECIAL_PLATE_KINDS.map((kind) => (
                      <button
                        key={kind.id}
                        type="button"
                        onClick={() => updateConfig({ specialKind: kind.id })}
                        className={`px-2 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                          config.specialKind === kind.id
                            ? 'bg-burgundy text-ivory border-burgundy'
                            : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border-sand-strong dark:border-walnut-border'
                        }`}
                      >
                        {kind.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chiffres d'ordre */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="cfg-number"
                    className="text-xs font-semibold text-charcoal-soft dark:text-sand"
                  >
                    Chiffres d’ordre (1 à 5 chiffres)
                  </label>
                  <span
                    className={`text-[11px] font-medium ${
                      isNumberValid
                        ? 'text-olive dark:text-olive-light'
                        : 'text-burgundy'
                    }`}
                  >
                    {isNumberValid ? 'Valide' : '1 à 99999 requis'}
                  </span>
                </div>
                <input
                  id="cfg-number"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={config.number}
                  onChange={(e) =>
                    updateConfig({
                      number: e.target.value.replace(/\D/g, '').slice(0, 5),
                    })
                  }
                  placeholder="48120"
                  className={`w-full h-11 px-3.5 font-mono text-lg font-bold tracking-[0.14em] rounded-lg border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:ring-2 ${
                    isNumberValid
                      ? 'border-sand-strong dark:border-walnut-border focus:border-burgundy focus:ring-burgundy/15'
                      : 'border-burgundy focus:border-burgundy focus:ring-burgundy/20'
                  }`}
                />
              </div>

              {/* Lettre arabe avec conversion latine */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                  <label
                    htmlFor="cfg-arabic"
                    className="text-xs font-semibold text-charcoal-soft dark:text-sand"
                  >
                    Lettre arabe de série
                  </label>
                  <span className="text-[11px] font-mono font-semibold text-brass-text dark:text-brass-pale">
                    {selectedLetter.arabic} → {selectedLetter.latin} · {selectedLetter.nameFr}
                  </span>
                </div>
                <select
                  id="cfg-arabic"
                  value={config.arabicLetter}
                  onChange={(e) => updateConfig({ arabicLetter: e.target.value })}
                  className="w-full h-11 px-3 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
                >
                  {ARABIC_SERIES_LETTERS.map((item) => (
                    <option key={item.arabic} value={item.arabic}>
                      {item.arabic} — {item.latin} ({item.nameFr}){item.verificationStatus === 'unverified' ? ' · À valider BO' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Code préfecture / province synchronisé avec la région */}
              <div>
                <div className="flex items-center justify-between mb-1.5 gap-2">
                  <label
                    htmlFor="cfg-pref"
                    className="text-xs font-semibold text-charcoal-soft dark:text-sand"
                  >
                    Préfecture / Province
                  </label>
                  <div className="relative">
                    <Search className="h-3 w-3 text-brass-text absolute start-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={prefSearch}
                      onChange={(e) => setPrefSearch(e.target.value)}
                      placeholder="Toutes villes..."
                      aria-label="Rechercher une préfecture marocaine"
                      className="h-7 w-28 sm:w-32 ps-6 pe-2 text-[11px] bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
                    />
                  </div>
                </div>
                <select
                  id="cfg-pref"
                  value={
                    filteredPrefectures.some((p) => p.code === config.prefectureCode)
                      ? config.prefectureCode
                      : ''
                  }
                  onChange={(e) => {
                    const nextCode = Number(e.target.value);
                    if (!nextCode) return;
                    const foundRegion = findRegionForPrefectureCode(nextCode);
                    if (foundRegion) onSelectRegion(foundRegion.id);
                    updateConfig({ prefectureCode: nextCode });
                  }}
                  className="w-full h-11 px-3 text-sm font-semibold text-charcoal dark:text-ivory bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
                >
                  <option value="" disabled>
                    — Choisir dans la région sélectionnée —
                  </option>
                  {filteredPrefectures.map((pref) => (
                    <option key={pref.code} value={pref.code}>
                      {pref.code} — {pref.name}
                      {pref.verificationStatus === 'unverified' ? ' · À valider BO' : ''}
                    </option>
                  ))}
                </select>
                {selectedPrefecture && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-stone dark:text-sand-soft">
                      {selectedPrefecture.name} · {selectedPrefecture.region}
                    </span>
                    <span
                      className={`font-semibold ${
                        selectedPrefecture.verificationStatus === 'verified'
                          ? 'text-olive dark:text-olive-light'
                          : 'text-terracotta dark:text-terracotta-pale'
                      }`}
                    >
                      {selectedPrefecture.verificationStatus === 'verified'
                        ? 'Vérifié (sources publiques)'
                        : 'À valider BO'}
                    </span>
                  </div>
                )}
              </div>

              {/* Formule / Quantité (prix issus d'Admin Pricing) */}
              <div>
                <span className="block text-xs font-semibold text-charcoal-soft dark:text-sand mb-2">
                  Formule tarifaire (MAD TTC)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'unit' as const, label: 'Unité', price: `${unitCarPrice} DH` },
                    { id: 'pair' as const, label: 'Paire', price: `${pairCarPrice} DH` },
                    { id: 'moto' as const, label: 'Moto', price: `${motoPrice} DH` },
                  ]).map((opt) => (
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
                      className={`py-2.5 px-2 rounded-lg border text-center transition-colors ${
                        config.quantityMode === opt.id
                          ? 'bg-burgundy text-ivory border-burgundy'
                          : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border-sand-strong dark:border-walnut-border hover:border-brass'
                      }`}
                    >
                      <span className="block text-xs font-bold">{opt.label}</span>
                      <span className="block text-[11px] font-mono opacity-90">
                        {opt.price}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Pied de panneau : Total + CTA */}
            <div className="pt-5 border-t border-sand-border dark:border-walnut-border space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    Prix calculé TTC ({pricingConfig.currency})
                  </p>
                  {config.quantityMode === 'pair' && pairSavings > 0 && (
                    <p className="text-[11px] font-semibold text-olive dark:text-olive-light inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Économie de {pairSavings} DH sur la paire
                    </p>
                  )}
                </div>
                <span className="text-3xl font-extrabold text-charcoal dark:text-ivory font-tabular">
                  {subtotal} DH
                </span>
              </div>

              <button
                type="button"
                disabled={!isNumberValid || !selectedPrefecture}
                onClick={() => onProceedToOrder('manual')}
                className="w-full h-12 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                Commander cette plaque
                <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        </div>
          </>
        )}
      </div>
    </section>
  );
}
