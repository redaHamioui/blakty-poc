import {
  LAST_HIERARCHY_VERIFICATION_DATE,
  MOROCCO_PREFECTURES_HIERARCHY,
  MOROCCO_REGIONS_HIERARCHY,
  type PrefectureRecord,
  type RegionRecord,
  getPrefecturesForRegion,
} from '../data/moroccoRegionsHierarchy.ts';

export interface ReferenceSearchResult {
  region: RegionRecord;
  prefecture: PrefectureRecord | null;
  matchKind: 'region' | 'prefecture' | 'code';
}

export interface UnverifiedCodesReport {
  datasetVersionDate: string;
  totalRegions: number;
  unverifiedRegions: RegionRecord[];
  totalPrefectures: number;
  unverifiedPrefectures: PrefectureRecord[];
  missingNumericGaps: number[];
}

/**
 * Pure search across Morocco's 12 regions and versioned prefectures/provinces dataset.
 * Never invents missing codes (e.g. 60, 78, 79, 80, 84 return []).
 */
export function searchMoroccoReference(query: string): ReferenceSearchResult[] {
  const raw = query.trim();
  if (!raw) return [];
  const q = raw.toLowerCase();
  const isNumeric = /^\d+$/.test(raw);

  const results: ReferenceSearchResult[] = [];
  const seenKeys = new Set<string>();

  const pushUnique = (item: ReferenceSearchResult) => {
    const key = `${item.region.id}:${item.prefecture?.code ?? 'region'}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    results.push(item);
  };

  if (isNumeric) {
    const exactCode = Number(raw);
    for (const pref of MOROCCO_PREFECTURES_HIERARCHY) {
      if (pref.code === exactCode || String(pref.code).includes(raw)) {
        const region = MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === pref.regionId);
        if (region) {
          pushUnique({ region, prefecture: pref, matchKind: 'code' });
        }
      }
    }
    return results.sort((a, b) => {
      const aExact = a.prefecture?.code === exactCode ? 0 : 1;
      const bExact = b.prefecture?.code === exactCode ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return (a.prefecture?.code ?? 0) - (b.prefecture?.code ?? 0);
    });
  }

  for (const region of MOROCCO_REGIONS_HIERARCHY) {
    if (
      region.nameFr.toLowerCase().includes(q) ||
      region.nameAr.includes(raw) ||
      region.capital.toLowerCase().includes(q) ||
      region.iso.toLowerCase().includes(q)
    ) {
      pushUnique({ region, prefecture: null, matchKind: 'region' });
    }
  }

  for (const pref of MOROCCO_PREFECTURES_HIERARCHY) {
    if (
      pref.nameFr.toLowerCase().includes(q) ||
      pref.nameAr.includes(raw) ||
      String(pref.code).includes(raw)
    ) {
      const region = MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === pref.regionId);
      if (region) {
        pushUnique({ region, prefecture: pref, matchKind: 'prefecture' });
      }
    }
  }

  return results;
}

/**
 * Filters sub-regions (prefectures/provinces) belonging strictly to one region.
 */
export function filterRegionPrefectures(
  regionId: string,
  query: string
): PrefectureRecord[] {
  const list = getPrefecturesForRegion(regionId);
  const raw = query.trim();
  if (!raw) return list;
  const q = raw.toLowerCase();
  return list.filter(
    (p) =>
      p.nameFr.toLowerCase().includes(q) ||
      p.nameAr.includes(raw) ||
      String(p.code).includes(raw)
  );
}

/**
 * Builds an honest audit summary of unverified regions/codes and omitted numeric gaps (1..86).
 */
export function getUnverifiedCodesReport(): UnverifiedCodesReport {
  const unverifiedRegions = MOROCCO_REGIONS_HIERARCHY.filter(
    (r) => r.verificationStatus === 'unverified'
  );
  const unverifiedPrefectures = MOROCCO_PREFECTURES_HIERARCHY.filter(
    (p) => p.verificationStatus === 'unverified'
  ).sort((a, b) => a.code - b.code);

  const presentCodes = new Set(MOROCCO_PREFECTURES_HIERARCHY.map((p) => p.code));
  const missingNumericGaps: number[] = [];
  for (let c = 1; c <= 86; c += 1) {
    if (!presentCodes.has(c)) missingNumericGaps.push(c);
  }

  return {
    datasetVersionDate: LAST_HIERARCHY_VERIFICATION_DATE,
    totalRegions: MOROCCO_REGIONS_HIERARCHY.length,
    unverifiedRegions,
    totalPrefectures: MOROCCO_PREFECTURES_HIERARCHY.length,
    unverifiedPrefectures,
    missingNumericGaps,
  };
}
