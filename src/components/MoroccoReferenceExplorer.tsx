import { useMemo, useState } from 'react';
import { MOROCCO_MAP_SOURCE } from '../data/moroccoGeoPaths';
import {
  LAST_HIERARCHY_VERIFICATION_DATE,
  MOROCCO_REGIONS_HIERARCHY,
} from '../data/moroccoRegionsHierarchy';
import {
  REGION_CALLOUT_LAYOUT,
  formatRegionCodesSummary,
} from './MoroccoInteractiveMap';

const MAP_OFFSET_X = 10;
const MAP_OFFSET_Y = 6;
const EXPANDED_VIEWBOX = { width: 672, height: 496 };

interface MoroccoReferenceExplorerProps {
  lang: 'fr' | 'ar';
}

/**
 * Pure interactive Morocco administrative map for the hero section.
 * Map only — no inputs, no dropdowns, no forms, no Step 3 mutation.
 */
export function MoroccoReferenceExplorer({
  lang,
}: MoroccoReferenceExplorerProps) {
  const isAr = lang === 'ar';
  const [selectedRegionId, setSelectedRegionId] = useState<string>('oriental');
  const [hoveredRegionId, setHoveredRegionId] = useState<string | null>(null);

  const regionSummaries = useMemo(() => {
    const map: Record<string, ReturnType<typeof formatRegionCodesSummary>> = {};
    for (const r of MOROCCO_REGIONS_HIERARCHY) {
      map[r.id] = formatRegionCodesSummary(r.id);
    }
    return map;
  }, []);

  const displayedRegion = useMemo(() => {
    const targetId = hoveredRegionId ?? selectedRegionId;
    return (
      MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === targetId) ??
      MOROCCO_REGIONS_HIERARCHY[0]
    );
  }, [hoveredRegionId, selectedRegionId]);

  const displayedSummary = regionSummaries[displayedRegion.id];

  return (
    <div
      id="explorateur-regions"
      data-blakty-map-root="informative-reference"
      aria-label={
        isAr
          ? 'خريطة جهات المغرب التوضيحية'
          : 'Carte informative des régions du Maroc'
      }
      className="rounded-2xl border border-sand-border dark:border-walnut-border bg-white/95 dark:bg-walnut-surface/95 p-2.5 sm:p-3 shadow-sm min-w-0"
    >
      {/* Compact live hover/tap readout strip — zero form controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1.5 text-[11px] sm:text-xs">
        <div className="min-w-0 flex items-center gap-2 flex-wrap">
          <span className="font-bold text-charcoal dark:text-ivory truncate">
            {isAr ? displayedRegion.nameAr : displayedRegion.nameFr}
          </span>
          <span
            className="font-mono font-bold text-burgundy dark:text-brass-pale whitespace-nowrap"
            dir="ltr"
          >
            {displayedSummary?.label ?? '—'}
          </span>
        </div>
        <span className="text-[11px] font-medium text-brass-text dark:text-brass-pale whitespace-nowrap shrink-0">
          {isAr ? 'توضيحي · غير مُلزم' : 'Informatif · non contractuel'}
        </span>
      </div>

      {/* Pure interactive SVG map (LTR wrapper preserves callout anchors in Arabic RTL) */}
      <div className="w-full overflow-hidden" dir="ltr">
        <svg
          viewBox={`0 0 ${EXPANDED_VIEWBOX.width} ${EXPANDED_VIEWBOX.height}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-auto max-h-[200px] sm:max-h-[280px] lg:max-h-[clamp(300px,calc(100svh-210px),560px)] block mx-auto touch-manipulation"
          role="group"
          aria-label={
            isAr
              ? 'خريطة الجهات الـ12 للمملكة المغربية مع رموز الترقيم'
              : 'Carte informative des 12 régions administratives du Maroc'
          }
        >
          <g transform={`translate(${MAP_OFFSET_X}, ${MAP_OFFSET_Y})`}>
            {MOROCCO_REGIONS_HIERARCHY.map((region) => {
              const isSelected = region.id === selectedRegionId;
              const isHovered = region.id === hoveredRegionId;
              const summary = regionSummaries[region.id];
              const hasUnverified =
                region.verificationStatus === 'unverified' ||
                summary?.hasUnverified;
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
                  data-ref-region-id={region.id}
                  aria-pressed={isSelected}
                  aria-label={`${region.nameFr} (${region.nameAr}) — Codes : ${summary?.label ?? '—'}`}
                  className="cursor-pointer transition-colors duration-150 outline-none focus-visible:stroke-walnut focus-visible:stroke-[2.5]"
                  onClick={() => setSelectedRegionId(region.id)}
                  onMouseEnter={() => setHoveredRegionId(region.id)}
                  onMouseLeave={() => setHoveredRegionId(null)}
                  onFocus={() => setHoveredRegionId(region.id)}
                  onBlur={() => setHoveredRegionId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedRegionId(region.id);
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

          <g className="pointer-events-none" aria-hidden="true">
            {MOROCCO_REGIONS_HIERARCHY.map((region) => {
              const layout = REGION_CALLOUT_LAYOUT[region.id];
              if (!layout) return null;
              const isSelected = region.id === selectedRegionId;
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
                <g key={`ref-leader-${region.id}`}>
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

          <g>
            {MOROCCO_REGIONS_HIERARCHY.map((region) => {
              const layout = REGION_CALLOUT_LAYOUT[region.id];
              const summary = regionSummaries[region.id];
              if (!layout || !summary) return null;
              const isSelected = region.id === selectedRegionId;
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
                  key={`ref-callout-${region.id}`}
                  data-ref-callout={region.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${region.nameFr} — Codes : ${summary.label}`}
                  className="cursor-pointer outline-none"
                  onClick={() => setSelectedRegionId(region.id)}
                  onMouseEnter={() => setHoveredRegionId(region.id)}
                  onMouseLeave={() => setHoveredRegionId(null)}
                  onFocus={() => setHoveredRegionId(region.id)}
                  onBlur={() => setHoveredRegionId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedRegionId(region.id);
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
                          fontSize="9.3"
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
                          fontSize="9.2"
                          fontWeight="700"
                          fill={codeColor}
                          className="pointer-events-none select-none"
                          fontFamily="ui-monospace, SFMono-Regular, monospace"
                        >
                          {`Codes : ${line1Tokens.join(', ')}${line2Tokens.length > 0 ? ',' : ''}`}
                        </text>
                        {line2Tokens.length > 0 && (
                          <text
                            x={layout.x + 8}
                            y={layout.y + 44}
                            fontSize="9.2"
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

      {/* Compact legend */}
      <div className="pt-1.5 mt-0.5 border-t border-sand dark:border-walnut-border flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-[11px] text-stone dark:text-sand-soft">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 bg-burgundy border border-walnut shrink-0" />
            {isAr ? 'مختارة' : 'Région choisie'}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <span className="inline-block w-2.5 h-2.5 bg-sand-border border border-brass shrink-0" />
            {isAr ? '* رموز قيد التحقق' : '* À confirmer BO/NARSA'}
          </span>
        </div>
        <span className="opacity-80 whitespace-nowrap">
          {MOROCCO_MAP_SOURCE.provider} · {LAST_HIERARCHY_VERIFICATION_DATE}
        </span>
      </div>
    </div>
  );
}
