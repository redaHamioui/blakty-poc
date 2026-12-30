/**
 * Floating tooltip displaying hovered Moroccan region details and prefecture codes.
 */
import type { RegionRecord } from "../../data/moroccoRegionsHierarchy";
import type { RegionCodeSummary } from "./mapData";

interface RegionHoverProps {
  hoveredRegion: RegionRecord | null;
  activeRegionId: string;
  regionSummaries: Record<string, RegionCodeSummary>;
  isAr: boolean;
}

export function RegionHover({
  hoveredRegion,
  activeRegionId,
  regionSummaries,
  isAr,
}: RegionHoverProps) {
  if (!hoveredRegion || hoveredRegion.id === activeRegionId) return null;
  const summary = regionSummaries[hoveredRegion.id];
  return (
    <div className="hidden lg:block absolute bottom-3 start-3 z-20 rounded-xl border border-brass/50 bg-white/95 dark:bg-walnut-surface/95 backdrop-blur-sm px-3.5 py-2.5 shadow-md max-w-[260px] pointer-events-none">
      <p className="text-xs font-bold text-charcoal dark:text-ivory">
        {isAr ? hoveredRegion.nameAr : hoveredRegion.nameFr}
      </p>
      <p className="text-[11px] text-stone dark:text-sand-soft">
        {isAr ? "المقر:" : "Chef-lieu :"} {hoveredRegion.capital}
      </p>
      <p className="text-[11px] font-mono font-semibold text-burgundy dark:text-brass-pale mt-0.5">
        {isAr ? "الرموز:" : "Codes :"} {summary?.label ?? "—"}
      </p>
    </div>
  );
}
