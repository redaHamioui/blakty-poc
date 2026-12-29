import { MOROCCO_PREFECTURES, type Prefecture } from './moroccoData.ts';
import { MOROCCO_GEO_PATHS, MOROCCO_MAP_SOURCE } from './moroccoGeoPaths.ts';
import { MOROCCO_REGIONS_12, type VerificationStatus } from './regulatoryData.ts';

export const LAST_HIERARCHY_VERIFICATION_DATE = '2026-12-28';

export interface RegionRecord {
  id: string;
  iso: string;
  nameFr: string;
  nameAr: string;
  capital: string;
  svgPath: string;
  labelX: number;
  labelY: number;
  sourceLabel: string;
  sourceUrl: string;
  verificationStatus: VerificationStatus;
  lastVerified: string;
}

export interface PrefectureRecord {
  id: string;
  regionId: string;
  nameFr: string;
  nameAr: string;
  code: number;
  sourceRef: string;
  verificationStatus: VerificationStatus;
  lastVerified: string;
}

const PREFECTURE_ARABIC_NAMES: Record<number, string> = {
  1: 'الرباط',
  2: 'سلا',
  3: 'سلا الجديدة',
  4: 'الصخيرات - تمارة',
  5: 'الخميسات',
  6: 'الدار البيضاء أنفا',
  7: 'عين السبع - الحي المحمدي',
  8: 'الحي الحسني',
  9: 'بن مسيك',
  10: 'مولاي رشيد',
  11: 'الفداء - مرس السلطان',
  12: 'مشور الدار البيضاء',
  13: 'سيدي البرنوصي',
  14: 'المحمدية',
  15: 'فاس الجديد',
  16: 'فاس المدينة',
  17: 'زواغة مولاي يعقوب',
  18: 'صفرو',
  19: 'بولمان',
  20: 'مكناس',
  21: 'مكناس الإسماعيلية',
  22: 'الحاجب',
  23: 'إفران',
  24: 'خنيفرة',
  25: 'الرشيدية',
  26: 'مراكش المنارة',
  27: 'مراكش المدينة',
  28: 'سيدي يوسف بن علي',
  29: 'الحوز',
  30: 'شيشاوة',
  31: 'قلعة السراغنة',
  32: 'الصويرة',
  33: 'أكادير إداوتنان',
  34: 'إنزكان أيت ملول',
  35: 'اشتوكة أيت باها',
  36: 'تارودانت',
  37: 'تيزنيت',
  38: 'ورزازات',
  39: 'زاكورة',
  40: 'طنجة أصيلة',
  41: 'الفحص أنجرة',
  42: 'العرائش',
  43: 'شفشاون',
  44: 'تطوان',
  45: 'الحسيمة',
  46: 'تازة',
  47: 'تاونات',
  48: 'وجدة أنجاد',
  49: 'بركان',
  50: 'الناظور',
  51: 'تاوريرت',
  52: 'جرادة',
  53: 'فكيك',
  54: 'آسفي',
  55: 'الجديدة',
  56: 'سطات',
  57: 'خريبكة / سيدي بنور (غير مؤكد)',
  58: 'بنسليمان / اليوسفية (غير مؤكد)',
  59: 'القنيطرة / الرحامنة (غير مؤكد)',
  61: 'بني ملال',
  62: 'أزيلال',
  63: 'السمارة',
  64: 'كلميم',
  65: 'طانطان',
  66: 'طاطا',
  67: 'آسا الزاك',
  68: 'العيون',
  69: 'بوجدور',
  70: 'وادي الذهب (الداخلة)',
  71: 'أوسرد',
  72: 'عين الشق',
  73: 'النواصر',
  74: 'مديونة',
  75: 'المضيق الفنيدق',
  76: 'الدريوش',
  77: 'جرسيف',
  81: 'برشيد',
  82: 'سيدي سليمان',
  83: 'ميدلت',
  85: 'تنغير',
  86: 'وزان',
};

function mapRegionNameToId(regionName: string): string {
  const n = regionName.toLowerCase();
  if (n.includes('tanger')) return 'tanger-tetouan-al-hoceima';
  if (n.includes('oriental')) return 'oriental';
  if (n.includes('fès') || n.includes('fes')) return 'fes-meknes';
  if (n.includes('rabat')) return 'rabat-sale-kenitra';
  if (n.includes('béni mellal') || n.includes('beni mellal')) return 'beni-mellal-khenifra';
  if (n.includes('casablanca')) return 'casablanca-settat';
  if (n.includes('marrakech')) return 'marrakech-safi';
  if (n.includes('drâa') || n.includes('draa')) return 'draa-tafilalet';
  if (n.includes('souss')) return 'souss-massa';
  if (n.includes('guelmim')) return 'guelmim-oued-noun';
  if (n.includes('laâyoune') || n.includes('laayoune')) return 'laayoune-sakia-el-hamra';
  if (n.includes('dakhla')) return 'dakhla-oued-ed-dahab';
  return 'casablanca-settat';
}

export const MOROCCO_REGIONS_HIERARCHY: RegionRecord[] = MOROCCO_REGIONS_12.map((r) => {
  const geo = MOROCCO_GEO_PATHS[r.id];
  return {
    id: r.id,
    iso: geo?.iso ?? '',
    nameFr: r.name,
    nameAr: r.nameAr,
    capital: r.capital,
    svgPath: geo?.svgPath ?? r.svgPath,
    labelX: geo?.labelX ?? r.labelX,
    labelY: geo?.labelY ?? r.labelY,
    sourceLabel: `${MOROCCO_MAP_SOURCE.provider} (${MOROCCO_MAP_SOURCE.license})`,
    sourceUrl:
      'https://github.com/wmgeolab/geoBoundaries/raw/9469f09/releaseData/gbOpen/MAR/ADM1/geoBoundaries-MAR-ADM1_simplified.geojson',
    verificationStatus: r.verificationStatus,
    lastVerified: LAST_HIERARCHY_VERIFICATION_DATE,
  };
});

export const MOROCCO_PREFECTURES_HIERARCHY: PrefectureRecord[] = MOROCCO_PREFECTURES.map(
  (p: Prefecture) => ({
    id: `pref-${p.code}`,
    regionId: mapRegionNameToId(p.region),
    nameFr: p.name,
    nameAr: PREFECTURE_ARABIC_NAMES[p.code] ?? '',
    code: p.code,
    sourceRef: p.source,
    verificationStatus: p.verificationStatus,
    lastVerified: LAST_HIERARCHY_VERIFICATION_DATE,
  })
);

export function getPrefecturesForRegion(regionId: string): PrefectureRecord[] {
  return MOROCCO_PREFECTURES_HIERARCHY.filter((p) => p.regionId === regionId).sort(
    (a, b) => a.code - b.code
  );
}

export function findRegionForPrefectureCode(code: number): RegionRecord | undefined {
  const pref = MOROCCO_PREFECTURES_HIERARCHY.find((p) => p.code === code);
  if (!pref) return undefined;
  return MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === pref.regionId);
}

export function getRegionById(regionId: string): RegionRecord | undefined {
  return MOROCCO_REGIONS_HIERARCHY.find((r) => r.id === regionId);
}
