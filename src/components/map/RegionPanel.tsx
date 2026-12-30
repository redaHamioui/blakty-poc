/**
 * 3-step geographic selection panel (region -> prefecture/province -> code confirmation).
 */
import type { ReactNode } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Search } from "lucide-react";
import { MOROCCO_REGIONS_HIERARCHY, type PrefectureRecord, type RegionRecord } from "../../data/moroccoRegionsHierarchy";
import type { PlateConfig } from "../../types/order";
import { PlateSvgRenderer } from "../PlateSvgRenderer";
import type { RegionCodeSummary } from "./mapData";

interface RegionPanelProps {
  mode: "hero" | "embedded";
  isAr: boolean;
  geoStep: 1 | 2 | 3;
  setGeoStep: (step: 1 | 2 | 3) => void;
  activeRegion: RegionRecord;
  activePrefecture: PrefectureRecord | null;
  activeSummary: RegionCodeSummary | null;
  regionSummaries: Record<string, RegionCodeSummary>;
  filteredPrefectures: PrefectureRecord[];
  prefSearch: string;
  setPrefSearch: (v: string) => void;
  previewPlate: PlateConfig | null;
  onPickRegion: (regionId: string, advanceToPrefecture?: boolean) => void;
  onPickPrefecture: (pref: PrefectureRecord, region: RegionRecord) => void;
  onJumpToConfigurator?: () => void;
  sideExtras?: ReactNode;
}

export function RegionPanel({ mode, isAr, geoStep, setGeoStep, activeRegion, activePrefecture, activeSummary, regionSummaries, filteredPrefectures, prefSearch, setPrefSearch, previewPlate, onPickRegion, onPickPrefecture, onJumpToConfigurator, sideExtras }: RegionPanelProps) {
  const selectedPrefectureCode = activePrefecture?.code ?? null;
  const handleRegionPick = onPickRegion;
  const handlePrefecturePick = onPickPrefecture;
  return (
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
  );
}
