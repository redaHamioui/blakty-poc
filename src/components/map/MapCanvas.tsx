/**
 * Interactive 12-region SVG map canvas with desktop callouts and hover details.
 */
import { MOROCCO_REGIONS_HIERARCHY, type RegionRecord } from "../../data/moroccoRegionsHierarchy";
import { MOROCCO_MAP_SOURCE } from "../../data/moroccoGeoPaths";
import { EXPANDED_VIEWBOX, MAP_OFFSET_X, MAP_OFFSET_Y, REGION_CALLOUT_LAYOUT, type RegionCodeSummary } from "./mapData";
import { RegionHover } from "./RegionHover";

interface MapCanvasProps {
  hasIntro: boolean;
  activeRegion: RegionRecord;
  hoveredRegion: RegionRecord | null;
  hoveredRegionId: string | null;
  setHoveredRegionId: (id: string | null) => void;
  regionSummaries: Record<string, RegionCodeSummary>;
  onPickRegion: (regionId: string, advanceToPrefecture?: boolean) => void;
  isAr: boolean;
}

export function MapCanvas({ hasIntro, activeRegion, hoveredRegion, hoveredRegionId, setHoveredRegionId, regionSummaries, onPickRegion, isAr }: MapCanvasProps) {
  const introContent = hasIntro;
  const handleRegionPick = onPickRegion;
  return (
    <div className="relative">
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

      <RegionHover hoveredRegion={hoveredRegion} activeRegionId={activeRegion.id} regionSummaries={regionSummaries} isAr={isAr} />
    </div>
  );
}
