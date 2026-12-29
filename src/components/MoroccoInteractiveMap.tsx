/**
 * Authoritative 12-region Morocco administrative map orchestrator.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, MapPin } from 'lucide-react';
import {
  MOROCCO_REGIONS_HIERARCHY,
  getPrefecturesForRegion,
  type PrefectureRecord,
  type RegionRecord,
} from '../data/moroccoRegionsHierarchy';
import type { PlateConfig } from '../types/order';
import {
  formatRegionCodesSummary,
  type RegionCodeSummary,
} from './map/mapData';
import { MapCanvas } from './map/MapCanvas';
import { RegionPanel } from './map/RegionPanel';

export type { RegionCodeSummary } from './map/mapData';

interface MoroccoInteractiveMapProps {
  selectedRegionId: string;
  selectedPrefectureCode: number | null;
  onSelectRegion: (regionId: string) => void;
  onSelectPrefecture: (prefecture: PrefectureRecord, region: RegionRecord) => void;
  plateConfig?: PlateConfig;
  lang?: 'fr' | 'ar';
  mode?: 'hero' | 'embedded';
  onJumpToConfigurator?: () => void;
  introContent?: ReactNode;
  sideExtras?: ReactNode;
  heroBackdrop?: ReactNode;
}

export function MoroccoInteractiveMap({
  selectedRegionId,
  selectedPrefectureCode,
  onSelectRegion,
  onSelectPrefecture,
  plateConfig,
  lang = 'fr',
  mode = 'embedded',
  onJumpToConfigurator,
  introContent,
  sideExtras,
  heroBackdrop,
}: MoroccoInteractiveMapProps) {
  const isAr = lang === 'ar';
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);
  const [prefSearch, setPrefSearch] = useState('');
  const [geoStep, setGeoStep] = useState<1 | 2 | 3>(1);

  const regionsReady = MOROCCO_REGIONS_HIERARCHY.length === 12;

  const regionSummaries = useMemo(() => {
    const map: Record<string, RegionCodeSummary> = {};
    for (const r of MOROCCO_REGIONS_HIERARCHY) {
      map[r.id] = formatRegionCodesSummary(r.id);
    }
    return map;
  }, []);

  const activeRegion = useMemo<RegionRecord | undefined>(
    () =>
      MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === selectedRegionId) ??
      MOROCCO_REGIONS_HIERARCHY[0],
    [selectedRegionId]
  );

  const regionPrefectures = useMemo(() => {
    if (!activeRegion) return [];
    return getPrefecturesForRegion(activeRegion.id);
  }, [activeRegion]);

  const filteredPrefectures = useMemo(() => {
    const q = prefSearch.trim().toLowerCase();
    if (!q) return regionPrefectures;
    return regionPrefectures.filter(
      (p) =>
        p.nameFr.toLowerCase().includes(q) ||
        p.nameAr.includes(q) ||
        String(p.code).includes(q)
    );
  }, [regionPrefectures, prefSearch]);

  const hoveredRegion = useMemo(
    () => MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === hoveredRegionId) ?? null,
    [hoveredRegionId]
  );

  const activePrefecture = useMemo(
    () => regionPrefectures.find((p) => p.code === selectedPrefectureCode) ?? null,
    [regionPrefectures, selectedPrefectureCode]
  );

  const activeSummary = activeRegion ? regionSummaries[activeRegion.id] : null;

  function handleRegionPick(regionId: string, advanceToPrefecture = false) {
    setPrefSearch('');
    onSelectRegion(regionId);
    if (advanceToPrefecture) setGeoStep(2);
  }

  function handlePrefecturePick(pref: PrefectureRecord, region: RegionRecord) {
    onSelectPrefecture(pref, region);
    setGeoStep(3);
  }

  if (!regionsReady || !activeRegion) {
    return (
      <div
        data-blakty-map-root="authoritative"
        className="rounded-xl border border-burgundy/40 bg-white dark:bg-walnut-surface p-6 text-sm text-burgundy dark:text-brass-pale flex items-start gap-3"
        role="alert"
      >
        <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">
            {isAr ? 'تعذّر تحميل بيانات الخريطة الإدارية' : 'Données cartographiques indisponibles'}
          </p>
          <p className="text-xs mt-1 text-stone dark:text-sand-soft">
            {isAr
              ? 'يرجى إعادة المحاولة أو اختيار العمالة / الإقليم من القائمة المنسدلة.'
              : 'Veuillez sélectionner directement votre préfecture ou province dans la liste ci-dessous.'}
          </p>
        </div>
      </div>
    );
  }

  const previewPlate: PlateConfig | null = plateConfig
    ? { ...plateConfig, prefectureCode: activePrefecture?.code ?? plateConfig.prefectureCode }
    : null;

  return (
    <div data-blakty-map-root="authoritative" className="bg-white dark:bg-walnut-surface overflow-x-clip">
      <div className="relative overflow-hidden bg-ivory dark:bg-walnut">
        {heroBackdrop}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-2.5 pb-1 flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-soft dark:text-sand-border">
          <div className="flex flex-wrap items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale shrink-0" />
            <span className="font-semibold text-charcoal dark:text-ivory">
              {isAr ? activeRegion.nameAr : activeRegion.nameFr}
            </span>
            <span aria-hidden="true" className="text-brass-text dark:text-brass-pale">→</span>
            <span className={activePrefecture ? 'font-semibold text-charcoal dark:text-ivory' : ''}>
              {activePrefecture
                ? isAr && activePrefecture.nameAr
                  ? activePrefecture.nameAr
                  : activePrefecture.nameFr
                : isAr ? 'العمالة / الإقليم' : 'Préfecture / Province'}
            </span>
            <span aria-hidden="true" className="text-brass-text dark:text-brass-pale">→</span>
            <span className={activePrefecture ? 'font-mono font-bold text-burgundy dark:text-brass-pale' : ''}>
              {activePrefecture
                ? `${isAr ? 'الرمز' : 'Code'} ${activePrefecture.code}`
                : isAr ? 'الرمز' : 'Code'}
            </span>
          </div>
          <span className="text-[11px] font-medium text-stone dark:text-sand-soft">
            {isAr ? '12 جهة إدارية' : '12 régions du Maroc'}
          </span>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-2 pb-3 sm:pb-4 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
          {introContent && <div className="lg:col-span-5 min-w-0">{introContent}</div>}
          <div className={introContent ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <MapCanvas
              hasIntro={Boolean(introContent)}
              activeRegion={activeRegion}
              hoveredRegion={hoveredRegion}
              hoveredRegionId={hoveredRegionId}
              setHoveredRegionId={setHoveredRegionId}
              regionSummaries={regionSummaries}
              onPickRegion={handleRegionPick}
              isAr={isAr}
            />
          </div>
        </div>
      </div>

      <RegionPanel
        mode={mode}
        isAr={isAr}
        geoStep={geoStep}
        setGeoStep={setGeoStep}
        activeRegion={activeRegion}
        activePrefecture={activePrefecture}
        activeSummary={activeSummary}
        regionSummaries={regionSummaries}
        filteredPrefectures={filteredPrefectures}
        prefSearch={prefSearch}
        setPrefSearch={setPrefSearch}
        previewPlate={previewPlate}
        onPickRegion={handleRegionPick}
        onPickPrefecture={handlePrefecturePick}
        onJumpToConfigurator={onJumpToConfigurator}
        sideExtras={sideExtras}
      />
    </div>
  );
}
