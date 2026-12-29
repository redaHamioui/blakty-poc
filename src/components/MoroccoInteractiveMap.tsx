import { useMemo, useState, type ReactNode } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  MapPin,
  Search,
} from 'lucide-react';
import { MOROCCO_MAP_SOURCE } from '../data/moroccoGeoPaths';
import {
  MOROCCO_REGIONS_HIERARCHY,
  type PrefectureRecord,
  type RegionRecord,
  getPrefecturesForRegion,
} from '../data/moroccoRegionsHierarchy';
import { PlateConfig } from '../types/order';
import { PlateSvgRenderer } from './PlateSvgRenderer';

interface MoroccoInteractiveMapProps {
  selectedRegionId: string;
  selectedPrefectureCode: number | null;
  onSelectRegion: (regionId: string) => void;
  onSelectPrefecture: (prefecture: PrefectureRecord, region: RegionRecord) => void;
  plateConfig?: PlateConfig;
  lang?: 'fr' | 'ar';
  mode?: 'embedded';
  onJumpToConfigurator?: () => void;
  introContent?: ReactNode;
  sideExtras?: ReactNode;
  heroBackdrop?: ReactNode;
}

export interface RegionCodeSummary {
  codes: number[];
  count: number;
  hasUnverified: boolean;
  label: string;
}

interface CalloutLayout {
  shortName: string;
  x: number;
  y: number;
  w: number;
  h: number;
  side: 'left' | 'right';
}

/**
 * Coordonnées de callouts SVG non chevauchants dans le viewBox élargi (672 × 496).
 * Les polygones géographiques sources (moroccoGeoPaths.ts, 460 × 492) sont translatés
 * de (+10, +6) sans aucune altération de leurs contours geoBoundaries ADM1.
 */
const MAP_OFFSET_X = 10;
const MAP_OFFSET_Y = 6;
const EXPANDED_VIEWBOX = { width: 672, height: 496 };

export const REGION_CALLOUT_LAYOUT: Record<string, CalloutLayout> = {
  // Colonne Atlantique (ouest) — x=8..204 (large dégagement océanique)
  'tanger-tetouan-al-hoceima': {
    shortName: 'Tanger-Tétouan',
    x: 8,
    y: 8,
    w: 196,
    h: 42,
    side: 'left',
  },
  'rabat-sale-kenitra': {
    shortName: 'Rabat-Salé-Kénitra',
    x: 8,
    y: 56,
    w: 196,
    h: 42,
    side: 'left',
  },
  'casablanca-settat': {
    shortName: 'Casablanca-Settat',
    x: 8,
    y: 104,
    w: 196,
    h: 54,
    side: 'left',
  },
  'marrakech-safi': {
    shortName: 'Marrakech-Safi',
    x: 8,
    y: 164,
    w: 196,
    h: 42,
    side: 'left',
  },
  'souss-massa': {
    shortName: 'Souss-Massa',
    x: 8,
    y: 212,
    w: 196,
    h: 42,
    side: 'left',
  },
  // Colonne Est — x=468..664 (dégagement à l'est du polygone Oriental x_max=454)
  'fes-meknes': {
    shortName: 'Fès-Meknès',
    x: 468,
    y: 18,
    w: 196,
    h: 42,
    side: 'right',
  },
  oriental: {
    shortName: 'L’Oriental',
    x: 468,
    y: 70,
    w: 196,
    h: 42,
    side: 'right',
  },
  'beni-mellal-khenifra': {
    shortName: 'Béni Mellal-Khénifra',
    x: 468,
    y: 122,
    w: 196,
    h: 42,
    side: 'right',
  },
  'draa-tafilalet': {
    shortName: 'Drâa-Tafilalet',
    x: 468,
    y: 174,
    w: 196,
    h: 42,
    side: 'right',
  },
  // Colonne Sud — espace libre à l'est du Sahara atlantique (aucun croisement de ligne)
  'guelmim-oued-noun': {
    shortName: 'Guelmim-Oued Noun',
    x: 288,
    y: 242,
    w: 224,
    h: 42,
    side: 'right',
  },
  'laayoune-sakia-el-hamra': {
    shortName: 'Laâyoune-Sakia El Hamra',
    x: 288,
    y: 304,
    w: 224,
    h: 42,
    side: 'right',
  },
  'dakhla-oued-ed-dahab': {
    shortName: 'Dakhla-Oued Ed-Dahab',
    x: 288,
    y: 400,
    w: 224,
    h: 42,
    side: 'right',
  },
};

/**
 * Formate dynamiquement la synthèse des codes d'immatriculation associés à une région
 * depuis la source unique getPrefecturesForRegion (aucun code codé en dur ici).
 */
export function formatRegionCodesSummary(regionId: string): RegionCodeSummary {
  const prefs = getPrefecturesForRegion(regionId);
  const codes = prefs.map((p) => p.code);
  const hasUnverified = prefs.some((p) => p.verificationStatus === 'unverified');

  if (prefs.length === 0) {
    return { codes: [], count: 0, hasUnverified: false, label: '—' };
  }

  const parts: string[] = [];
  let i = 0;
  while (i < prefs.length) {
    let j = i;
    while (j + 1 < prefs.length && prefs[j + 1].code === prefs[j].code + 1) {
      j++;
    }
    const slice = prefs.slice(i, j + 1);
    const sliceHasUnv = slice.some((p) => p.verificationStatus === 'unverified');
    const star = sliceHasUnv ? '*' : '';
    if (slice.length >= 3) {
      parts.push(`${slice[0].code}–${slice[slice.length - 1].code}${star}`);
    } else if (slice.length === 2) {
      parts.push(
        `${slice[0].code}${slice[0].verificationStatus === 'unverified' ? '*' : ''}, ${slice[1].code}${slice[1].verificationStatus === 'unverified' ? '*' : ''}`
      );
    } else {
      parts.push(`${slice[0].code}${star}`);
    }
    i = j + 1;
  }

  return {
    codes,
    count: prefs.length,
    hasUnverified,
    label: parts.join(', '),
  };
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
    () =>
      regionPrefectures.find((p) => p.code === selectedPrefectureCode) ?? null,
    [regionPrefectures, selectedPrefectureCode]
  );

  const activeSummary = activeRegion ? regionSummaries[activeRegion.id] : null;

  function handleRegionPick(regionId: string, advanceToPrefecture = false) {
    setPrefSearch('');
    onSelectRegion(regionId);
    if (advanceToPrefecture) {
      setGeoStep(2);
    }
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
            {isAr
              ? 'تعذّر تحميل بيانات الخريطة الإدارية'
              : 'Données cartographiques indisponibles'}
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
    ? {
        ...plateConfig,
        prefectureCode: activePrefecture?.code ?? plateConfig.prefectureCode,
      }
    : null;

  return (
    <div
      data-blakty-map-root="authoritative"
      className="bg-white dark:bg-walnut-surface overflow-x-clip"
    >
      {/* Bandeau héro collé au header avec fond visuel optionnel en transparence */}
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
                : isAr
                  ? 'العمالة / الإقليم'
                  : 'Préfecture / Province'}
            </span>
            <span aria-hidden="true" className="text-brass-text dark:text-brass-pale">→</span>
            <span className="font-mono font-bold text-burgundy dark:text-brass-pale tabular-nums">
              {activePrefecture
                ? isAr
                  ? `رمز ${activePrefecture.code}`
                  : `Code ${activePrefecture.code}`
                : isAr
                  ? 'رمز اللوحة'
                  : 'Code plaque'}
            </span>
          </div>
          <span className="text-[11px] font-medium text-charcoal-soft dark:text-sand-soft whitespace-nowrap">
            {isAr ? '12 جهة إدارية' : '12 régions du Maroc'}
          </span>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-2 pb-3 sm:pb-4 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center">
          {introContent && (
            <div className="lg:col-span-5 min-w-0">
              {introContent}
            </div>
          )}

          {/* Carte géographique ADM1 réelle + callouts de codes visibles */}
          <div
            className={`${
              introContent ? 'lg:col-span-7' : 'lg:col-span-12'
            } flex flex-col justify-between bg-ivory/95 dark:bg-walnut/95 backdrop-blur-[2px] rounded-lg border border-sand-border dark:border-walnut-border p-2.5 sm:p-3 shadow-sm`}
          >
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1.5 text-[11px] sm:text-xs text-stone dark:text-sand-soft">
            <span className="truncate font-medium">
              {hoveredRegion
                ? `${isAr ? hoveredRegion.nameAr : hoveredRegion.nameFr} — ${regionSummaries[hoveredRegion.id]?.label ?? '—'}`
                : isAr
                  ? 'انقر على جهة أو على بطاقة الرموز'
                  : 'Cliquez sur une région ou sur son étiquette'}
            </span>
          </div>

          <div className="flex items-center flex-1 overflow-hidden">
            <svg
              viewBox={`0 0 ${EXPANDED_VIEWBOX.width} ${EXPANDED_VIEWBOX.height}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto max-w-[540px] lg:max-h-[395px] block mx-auto"
              role="group"
              aria-label={
                isAr
                  ? 'خريطة الجهات الـ12 للمملكة المغربية مع رموز الترقيم'
                  : 'Carte administrative des 12 régions du Maroc avec codes d’immatriculation visibles'
              }
            >
              {/* Polygones officiels ADM1 translatés (+10, +6) */}
              <g transform={`translate(${MAP_OFFSET_X}, ${MAP_OFFSET_Y})`}>
                {MOROCCO_REGIONS_HIERARCHY.map((region) => {
                  const isSelected = region.id === activeRegion.id;
                  const isHovered = region.id === hoveredRegionId;
                  const summary = regionSummaries[region.id];
                  const hasUnverified =
                    region.verificationStatus === 'unverified' || summary?.hasUnverified;
                  const fill = isSelected
                    ? '#7A1F2B'
                    : isHovered
                      ? '#A85334'
                      : hasUnverified
                        ? '#E5D5BE'
                        : '#EAE2D2';
                  const stroke = isSelected
                    ? '#1E1714'
                    : isHovered
                      ? '#7A1F2B'
                      : '#A68446';

                  return (
                    <path
                      key={region.id}
                      d={region.svgPath}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={isSelected ? 2 : isHovered ? 1.6 : 0.9}
                      strokeLinejoin="round"
                      tabIndex={0}
                      role="button"
                      data-region-id={region.id}
                      aria-pressed={isSelected}
                      aria-label={`${region.nameFr} (${region.nameAr}) — Codes : ${summary?.label ?? '—'}`}
                      className="cursor-pointer transition-colors duration-150 outline-none focus-visible:stroke-walnut focus-visible:stroke-[2.5]"
                      onClick={() => handleRegionPick(region.id, true)}
                      onMouseEnter={() => setHoveredRegionId(region.id)}
                      onMouseLeave={() => setHoveredRegionId(null)}
                      onFocus={() => setHoveredRegionId(region.id)}
                      onBlur={() => setHoveredRegionId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRegionPick(region.id, true);
                        }
                      }}
                    >
                      <title>
                        {region.nameFr} · Codes : {summary?.label ?? '—'}
                      </title>
                    </path>
                  );
                })}
              </g>

              {/* Lignes de rappel (non interactives pour ne jamais gêner les clics polygones) */}
              <g className="pointer-events-none" aria-hidden="true">
                {MOROCCO_REGIONS_HIERARCHY.map((region) => {
                  const layout = REGION_CALLOUT_LAYOUT[region.id];
                  if (!layout) return null;
                  const isSelected = region.id === activeRegion.id;
                  const isHovered = region.id === hoveredRegionId;
                  const cx = region.labelX + MAP_OFFSET_X;
                  const cy = region.labelY + MAP_OFFSET_Y;
                  const ax = layout.side === 'left' ? layout.x + layout.w : layout.x;
                  const ay = layout.y + layout.h / 2;
                  const elbowX =
                    layout.side === 'left'
                      ? Math.min(cx - 12, layout.x + layout.w + 18)
                      : Math.max(cx + 12, layout.x - 18);

                  return (
                    <g key={`leader-${region.id}`}>
                      <polyline
                        points={`${ax},${ay} ${elbowX},${ay} ${cx},${cy}`}
                        fill="none"
                        stroke={isSelected ? '#7A1F2B' : isHovered ? '#A85334' : '#8C7549'}
                        strokeWidth={isSelected ? 1.8 : 0.95}
                        strokeDasharray={isSelected ? undefined : '2.5 2'}
                        opacity={isSelected || isHovered ? 0.95 : 0.65}
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 4.2 : 2.7}
                        fill={isSelected ? '#F8F4EC' : '#7A1F2B'}
                        stroke={isSelected ? '#1E1714' : '#F8F4EC'}
                        strokeWidth={isSelected ? 1.5 : 0.9}
                      />
                    </g>
                  );
                })}
              </g>

              {/* Étiquettes de région + codes d'immatriculation directement visibles */}
              <g>
                {MOROCCO_REGIONS_HIERARCHY.map((region) => {
                  const layout = REGION_CALLOUT_LAYOUT[region.id];
                  const summary = regionSummaries[region.id];
                  if (!layout || !summary) return null;
                  const isSelected = region.id === activeRegion.id;
                  const isHovered = region.id === hoveredRegionId;
                  const boxFill = isSelected
                    ? '#7A1F2B'
                    : isHovered
                      ? '#EFE4D2'
                      : '#FFFFFF';
                  const boxStroke = isSelected
                    ? '#1E1714'
                    : isHovered
                      ? '#7A1F2B'
                      : '#C9B99C';
                  const titleColor = isSelected ? '#F8F4EC' : '#231E1B';
                  const isoColor = isSelected ? '#F0D9C0' : '#7E622E';
                  const codeColor = isSelected
                    ? '#FFFFFF'
                    : summary.hasUnverified
                      ? '#8B3E22'
                      : '#7A1F2B';

                  return (
                    <g
                      key={`callout-${region.id}`}
                      data-region-callout={region.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`${region.nameFr} — Codes : ${summary.label}`}
                      className="cursor-pointer outline-none"
                      onClick={() => handleRegionPick(region.id, true)}
                      onMouseEnter={() => setHoveredRegionId(region.id)}
                      onMouseLeave={() => setHoveredRegionId(null)}
                      onFocus={() => setHoveredRegionId(region.id)}
                      onBlur={() => setHoveredRegionId(null)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleRegionPick(region.id);
                        }
                      }}
                    >
                      <rect
                        x={layout.x}
                        y={layout.y}
                        width={layout.w}
                        height={layout.h}
                        rx="6"
                        fill={boxFill}
                        stroke={boxStroke}
                        strokeWidth={isSelected ? 1.6 : 1}
                      />
                      <text
                        x={layout.x + 8}
                        y={layout.y + 15.5}
                        fontSize="10.2"
                        fontWeight="700"
                        fill={titleColor}
                        className="pointer-events-none select-none"
                        fontFamily="Inter, system-ui, sans-serif"
                      >
                        {layout.shortName}
                      </text>
                      <text
                        x={layout.x + layout.w - 7}
                        y={layout.y + 15.5}
                        fontSize="8.5"
                        fontWeight="700"
                        textAnchor="end"
                        fill={isoColor}
                        className="pointer-events-none select-none"
                        fontFamily="ui-monospace, SFMono-Regular, monospace"
                      >
                        {region.iso}
                      </text>
                      {(() => {
                        const fullLine = `Codes : ${summary.label}`;
                        if (fullLine.length <= 29 || layout.h < 50) {
                          return (
                            <text
                              x={layout.x + 8}
                              y={layout.y + 32}
                              fontSize="9.6"
                              fontWeight="700"
                              fill={codeColor}
                              className="pointer-events-none select-none"
                              fontFamily="ui-monospace, SFMono-Regular, monospace"
                            >
                              {fullLine}
                            </text>
                          );
                        }
                        const tokens = summary.label.split(', ');
                        const line1Tokens: string[] = [];
                        const line2Tokens: string[] = [];
                        for (const tok of tokens) {
                          const candidate = ['Codes :', ...line1Tokens, tok].join(' ');
                          if (line2Tokens.length === 0 && candidate.length <= 27) {
                            line1Tokens.push(tok);
                          } else {
                            line2Tokens.push(tok);
                          }
                        }
                        return (
                          <>
                            <text
                              x={layout.x + 8}
                              y={layout.y + 31}
                              fontSize="9.3"
                              fontWeight="700"
                              fill={codeColor}
                              className="pointer-events-none select-none"
                              fontFamily="ui-monospace, SFMono-Regular, monospace"
                            >
                              Codes : {line1Tokens.join(', ')}
                              {line2Tokens.length > 0 ? ',' : ''}
                            </text>
                            {line2Tokens.length > 0 && (
                              <text
                                x={layout.x + 8}
                                y={layout.y + 44}
                                fontSize="9.3"
                                fontWeight="700"
                                fill={codeColor}
                                className="pointer-events-none select-none"
                                fontFamily="ui-monospace, SFMono-Regular, monospace"
                              >
                                {line2Tokens.join(', ')}
                              </text>
                            )}
                          </>
                        );
                      })()}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="pt-2 border-t border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone dark:text-sand-soft">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span className="inline-block w-2.5 h-2.5 bg-burgundy border border-walnut shrink-0" />
                {isAr ? 'مختارة' : 'Région choisie'}
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <span className="inline-block w-2.5 h-2.5 bg-sand-border border border-brass shrink-0" />
                {isAr ? '* يُرجى التأكيد من البطاقة الرمادية' : '* À confirmer sur carte grise'}
              </span>
            </div>
            <span className="text-[11px] opacity-80 whitespace-nowrap">{MOROCCO_MAP_SOURCE.provider}</span>
          </div>
        </div>
      </div>
      </div>

      {/* Section distincte immédiatement en dessous : Stepper géographique compact (1. Région -> 2. Préfecture -> 3. Code plaque) */}
      <div
        id="geo-stepper"
        className="border-t border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
        <nav aria-label={isAr ? 'مراحل اختيار الرمز الجغرافي' : 'Étapes de sélection géographique'}>
          <ol className="grid grid-cols-3 gap-2 sm:gap-3">
            {(
              [
                {
                  id: 1 as const,
                  label: isAr ? 'الجهة الإدارية' : 'Région administrative',
                  done: Boolean(activeRegion),
                  detail: isAr ? activeRegion.nameAr : activeRegion.nameFr,
                },
                {
                  id: 2 as const,
                  label: isAr ? 'العمالة / الإقليم' : 'Préfecture / Province',
                  done: Boolean(activePrefecture),
                  detail: activePrefecture
                    ? isAr && activePrefecture.nameAr
                      ? activePrefecture.nameAr
                      : activePrefecture.nameFr
                    : isAr
                      ? 'اختر مدينة'
                      : 'À choisir',
                },
                {
                  id: 3 as const,
                  label: isAr ? 'رمز اللوحة' : 'Code plaque',
                  done: Boolean(activePrefecture),
                  detail: activePrefecture ? `${isAr ? 'رمز' : 'Code'} ${activePrefecture.code}` : '—',
                },
              ] as const
            ).map((st) => {
              const isActive = geoStep === st.id;
              const isCompleted = st.done && !isActive && (st.id === 1 || Boolean(activePrefecture));
              return (
                <li key={st.id}>
                  <button
                    type="button"
                    onClick={() => setGeoStep(st.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`w-full min-h-[54px] px-2 sm:px-3.5 py-2 rounded-xl border text-start flex items-center gap-2 sm:gap-3 transition-colors ${
                      isActive
                        ? 'bg-burgundy text-ivory border-burgundy'
                        : isCompleted
                          ? 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border-olive/50 hover:border-burgundy'
                          : 'bg-ivory dark:bg-walnut text-stone dark:text-sand-soft border-sand-border dark:border-walnut-border hover:border-brass'
                    }`}
                  >
                    <span
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isActive
                          ? 'bg-ivory text-burgundy'
                          : isCompleted
                            ? 'bg-olive text-white'
                            : 'bg-sand-border dark:bg-walnut-border text-stone dark:text-sand-soft'
                      }`}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5" /> : st.id}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11px] sm:text-xs font-bold leading-tight truncate">
                        {st.label}
                      </span>
                      <span
                        className={`hidden sm:block text-[11px] truncate ${
                          isActive ? 'text-ivory-rose' : 'text-stone dark:text-sand-soft'
                        }`}
                      >
                        {st.detail}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* Contenu de l'étape active du stepper géographique */}
        {geoStep === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-4 items-end">
            <div>
              <label
                htmlFor={`region-select-${mode}`}
                className="block text-sm font-bold text-charcoal dark:text-ivory mb-1.5"
              >
                {isAr ? '1. اختر الجهة الإدارية (12)' : '1. Région administrative (12)'}
              </label>
              <select
                id={`region-select-${mode}`}
                value={activeRegion.id}
                onChange={(e) => handleRegionPick(e.target.value, false)}
                className="w-full h-11 px-3.5 text-sm font-semibold rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              >
                {MOROCCO_REGIONS_HIERARCHY.map((r) => (
                  <option key={r.id} value={r.id}>
                    {isAr
                      ? `${r.nameAr} — ${regionSummaries[r.id]?.label ?? ''}`
                      : `${r.nameFr} (${regionSummaries[r.id]?.label ?? ''})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-charcoal dark:text-ivory">
                    {isAr ? activeRegion.nameAr : activeRegion.nameFr}
                  </p>
                  <span className="font-mono text-[11px] font-bold text-brass-text dark:text-brass-pale">
                    {activeRegion.iso}
                  </span>
                </div>
                <p className="text-xs text-stone dark:text-sand-soft">
                  {isAr ? activeRegion.nameFr : activeRegion.nameAr} · {isAr ? 'المقر' : 'Chef-lieu'} : {activeRegion.capital}
                </p>
                <p className="text-xs font-mono font-semibold text-burgundy dark:text-brass-pale">
                  {isAr ? 'رموز الجهة:' : 'Codes associés :'} {activeSummary?.label ?? '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGeoStep(2)}
                className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {isAr ? 'اختيار العمالة / الإقليم' : 'Choisir la préfecture / province'}
                <ArrowRight className={`h-4 w-4 ${isAr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        )}

        {geoStep === 2 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-charcoal dark:text-ivory">
                  {isAr ? '2. العمالة / الإقليم' : '2. Préfecture / Province'}
                </p>
                <p className="text-xs text-stone dark:text-sand-soft">
                  {isAr ? activeRegion.nameAr : activeRegion.nameFr} · {activeSummary?.label ?? '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGeoStep(1)}
                className="text-xs font-semibold text-burgundy dark:text-brass-pale hover:underline underline-offset-4 inline-flex items-center gap-1"
              >
                <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                {isAr ? 'تغيير الجهة' : 'Changer de région'}
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-brass-text absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={prefSearch}
                onChange={(e) => setPrefSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'بحث عن عمالة، إقليم أو رمز...'
                    : 'Filtrer préfecture, province ou code...'
                }
                aria-label={
                  isAr
                    ? 'البحث عن عمالة أو إقليم'
                    : 'Filtrer les préfectures et provinces de la région'
                }
                className="w-full h-10 ps-9 pe-3 text-xs sm:text-sm rounded-lg border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              />
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[240px] overflow-y-auto code-scroll pe-1"
              role="listbox"
              aria-label={
                isAr
                  ? 'العمالات والأقاليم التابعة للجهة'
                  : 'Préfectures et provinces de la région sélectionnée'
              }
            >
              {filteredPrefectures.length === 0 ? (
                <p className="sm:col-span-2 lg:col-span-3 text-xs text-stone dark:text-sand-soft py-4 text-center">
                  {isAr
                    ? 'لا توجد عمالة مطابقة للبحث في هذه الجهة.'
                    : 'Aucune préfecture ou province ne correspond à ce filtre dans cette région.'}
                </p>
              ) : (
                filteredPrefectures.map((pref) => {
                  const isSelected = pref.code === selectedPrefectureCode;
                  const isVerified = pref.verificationStatus === 'verified';
                  return (
                    <button
                      key={pref.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      data-pref-code={pref.code}
                      onClick={() => handlePrefecturePick(pref, activeRegion)}
                      className={`w-full px-3 py-2.5 rounded-lg border text-start flex items-center justify-between gap-3 transition-colors ${
                        isSelected
                          ? 'bg-burgundy text-ivory border-burgundy'
                          : 'bg-white dark:bg-walnut text-charcoal dark:text-ivory border-sand-border dark:border-walnut-border hover:border-brass'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold truncate">
                          {isAr && pref.nameAr ? pref.nameAr : pref.nameFr}
                        </span>
                        <span
                          className={`block text-[11px] truncate ${
                            isSelected
                              ? 'text-ivory-rose'
                              : 'text-stone dark:text-sand-soft'
                          }`}
                        >
                          {isAr ? pref.nameFr : pref.nameAr}
                          {!isVerified && (
                            <> · {isAr ? 'قيد التحقق' : 'À valider BO'}</>
                          )}
                        </span>
                      </div>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {isVerified ? (
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${
                              isSelected ? 'text-ivory' : 'text-olive dark:text-olive-light'
                            }`}
                          />
                        ) : (
                          <AlertCircle
                            className={`h-3.5 w-3.5 ${
                              isSelected ? 'text-ivory' : 'text-terracotta dark:text-terracotta-pale'
                            }`}
                          />
                        )}
                        <span
                          className={`font-mono text-sm font-bold tabular-nums min-w-[26px] text-end ${
                            isSelected ? 'text-ivory' : 'text-charcoal dark:text-brass-pale'
                          }`}
                        >
                          {pref.code}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {activePrefecture && (
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGeoStep(3)}
                  className="min-h-[42px] px-4 inline-flex items-center gap-2 text-xs font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
                >
                  {isAr
                    ? `تأكيد الرمز ${activePrefecture.code}`
                    : `Voir le code plaque ${activePrefecture.code}`}
                  <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                </button>
              </div>
            )}
          </div>
        )}

        {geoStep === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-charcoal dark:text-ivory">
                  {isAr ? '3. رمز اللوحة' : '3. Code plaque'}
                </p>
                <button
                  type="button"
                  onClick={() => setGeoStep(2)}
                  className="text-xs font-semibold text-burgundy dark:text-brass-pale hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                  {isAr ? 'تغيير المدينة' : 'Changer de ville'}
                </button>
              </div>
              {activePrefecture ? (
                <div className="rounded-lg border border-burgundy/35 bg-white dark:bg-walnut p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone dark:text-sand-soft">
                    {isAr ? 'العمالة المختارة' : 'Territoire sélectionné'}
                  </p>
                  <p className="text-xs font-bold text-charcoal dark:text-ivory truncate">
                    {activePrefecture.nameFr}
                  </p>
                  {activePrefecture.verificationStatus === 'unverified' && (
                    <p className="text-[11px] text-terracotta dark:text-terracotta-pale font-medium">
                      À valider BO
                    </p>
                  )}
                </div>
                <div className="shrink-0 rounded-md bg-burgundy text-ivory px-2.5 py-1 text-center">
                  <span className="block text-[11px] uppercase tracking-wider text-ivory-rose leading-tight">
                    Code
                  </span>
                  <span
                    data-active-plate-code
                    className="block font-mono text-lg font-extrabold leading-tight tabular-nums"
                  >
                    {activePrefecture.code}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-terracotta dark:text-terracotta-pale font-medium rounded-lg border border-terracotta/30 bg-terracotta/10 p-2.5">
                {isAr
                  ? 'يرجى اختيار عمالة أو إقليم من القائمة لتحديث رمز اللوحة.'
                  : 'Sélectionnez une préfecture ou province ci-dessus pour appliquer son code à la plaque.'}
              </p>
            )}

            {previewPlate && (
              <div className="rounded-lg border border-sand-border dark:border-walnut-border bg-sand dark:bg-walnut p-2.5 flex flex-col items-center gap-1">
                <div
                  className={
                    previewPlate.format === 'car-front' || previewPlate.format === 'special'
                      ? 'w-full max-w-[260px]'
                      : previewPlate.format === 'car-rear'
                        ? 'w-full max-w-[130px]'
                        : 'w-full max-w-[100px]'
                  }
                >
                  <PlateSvgRenderer config={previewPlate} compact />
                </div>
                <span className="text-[11px] text-stone dark:text-sand-soft">
                  {activePrefecture
                    ? isAr
                      ? `الرمز المطبّق على اللوحة: ${activePrefecture.code}`
                      : `Code appliqué : ${activePrefecture.code} (${activePrefecture.nameFr})`
                    : isAr
                      ? `اختر مدينة لتحديث الرمز`
                      : `Choisissez votre ville pour mettre à jour le code`}
                </span>
              </div>
            )}
            </div>

            <div className="lg:col-span-7 space-y-3 min-w-0">
              {sideExtras}

              {onJumpToConfigurator && (
                <button
                  type="button"
                  onClick={onJumpToConfigurator}
                  className="w-full min-h-[44px] px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {activePrefecture
                    ? `Continuer avec le code ${activePrefecture.code}`
                    : 'Ouvrir le configurateur de plaque'}
                  <ArrowRight className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
