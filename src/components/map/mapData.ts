/**
 * Geographic callout layout and regional code summary helpers for MoroccoInteractiveMap.
 */
import { getPrefecturesForRegion } from "../../data/moroccoRegionsHierarchy";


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
export const MAP_OFFSET_X = 10;
export const MAP_OFFSET_Y = 6;
export const EXPANDED_VIEWBOX = { width: 672, height: 496 };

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
