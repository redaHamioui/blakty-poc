import { useMemo, useState } from 'react';
import { AlertCircle, Search, ShieldCheck } from 'lucide-react';
import {
  ARABIC_SERIES_LETTERS,
  MOROCCO_PREFECTURES,
} from '../data/moroccoData';
import { PLATE_GEOMETRY_SPECS } from '../data/plateValidation';
import { PlateFormatId } from '../types/order';
import { PlateSvgRenderer } from './PlateSvgRenderer';

interface InteractivePlateConfiguratorProps {
  onDownload?: (content: string, filename: string, mime?: string) => void;
}

/**
 * Aperçu de démonstration du guide de style : délègue 100 % du rendu
 * au moteur unique PlateSvgRenderer afin d'éviter toute divergence visuelle.
 */
export function InteractivePlateConfigurator({
  onDownload,
}: InteractivePlateConfiguratorProps) {
  const [plateNumber, setPlateNumber] = useState('48120');
  const [arabicLetter, setArabicLetter] = useState('أ');
  const [prefectureCode, setPrefectureCode] = useState(48);
  const [prefSearch, setPrefSearch] = useState('');
  const [format, setFormat] = useState<PlateFormatId>('car-front');
  const [includeBand, setIncludeBand] = useState(true);
  const [showRivets, setShowRivets] = useState(true);

  const selectedLetter = useMemo(
    () =>
      ARABIC_SERIES_LETTERS.find((l) => l.arabic === arabicLetter) ??
      ARABIC_SERIES_LETTERS[0],
    [arabicLetter]
  );

  const selectedPrefecture = useMemo(
    () =>
      MOROCCO_PREFECTURES.find((p) => p.code === prefectureCode) ??
      MOROCCO_PREFECTURES.find((p) => p.code === 48) ??
      MOROCCO_PREFECTURES[0],
    [prefectureCode]
  );

  const filteredPrefectures = useMemo(() => {
    const query = prefSearch.trim().toLowerCase();
    if (!query) return MOROCCO_PREFECTURES;
    return MOROCCO_PREFECTURES.filter(
      (p) =>
        String(p.code).includes(query) ||
        p.name.toLowerCase().includes(query) ||
        p.region.toLowerCase().includes(query)
    );
  }, [prefSearch]);

  const geo = PLATE_GEOMETRY_SPECS[format];
  const isValidNumber = /^\d{1,5}$/.test(plateNumber) && Number(plateNumber) >= 1;

  return (
    <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-sand dark:border-walnut-border flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-bold text-charcoal dark:text-ivory">
            Simulateur de référence · Moteur unique PlateSvgRenderer
          </h3>
          <p className="text-xs sm:text-sm text-stone dark:text-sand-soft mt-0.5">
            Proportions exactes vérifiées (520×110, 300×210, 180×200 mm) et statuts de vérification explicites.
          </p>
        </div>
        {onDownload && (
          <button
            type="button"
            onClick={() =>
              onDownload(
                JSON.stringify(
                  {
                    number: plateNumber,
                    arabicLetter: selectedLetter.arabic,
                    latinLetter: selectedLetter.latin,
                    prefectureCode,
                    format,
                    dimensionsMm: `${geo.widthMm}x${geo.heightMm}`,
                  },
                  null,
                  2
                ),
                `blakty-spec-${plateNumber}-${selectedLetter.latin}-${prefectureCode}.json`,
                'application/json'
              )
            }
            className="h-9 px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold text-charcoal dark:text-ivory hover:border-burgundy"
          >
            Exporter spec JSON
          </button>
        )}
      </div>

      <div className="p-6 sm:p-10 bg-sand dark:bg-walnut bg-drafting-grid flex flex-col items-center justify-center gap-4">
        <div
          className={
            format === 'car-front' || format === 'special'
              ? 'w-full max-w-[520px]'
              : format === 'car-rear'
                ? 'w-full max-w-[300px]'
                : 'w-full max-w-[180px]'
          }
        >
          <PlateSvgRenderer
            config={{
              format,
              specialKind: 'remorque',
              number: plateNumber,
              arabicLetter,
              prefectureCode,
              internationalBand: includeBand,
              showRivets,
              quantityMode: format === 'moto' ? 'moto' : 'pair',
              extraPairs: 0,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-stone dark:text-sand-soft">
          <span className="font-mono font-semibold text-charcoal dark:text-ivory">
            {geo.widthMm} × {geo.heightMm} mm
          </span>
          <span>{geo.sourceRef}</span>
        </div>

        {(selectedPrefecture.verificationStatus === 'unverified' ||
          selectedLetter.verificationStatus === 'unverified') && (
          <div className="max-w-lg w-full p-2.5 rounded-lg border border-terracotta/40 bg-terracotta/12 text-[11px] text-terracotta-deep dark:text-brass-pale flex items-start gap-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              [NON VÉRIFIÉ / À VALIDER] Vérifiez cette lettre ou ce code préfecture sur la Carte Grise et l’annexe PDF officielle avant fabrication.
            </span>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-3">
          <label className="block text-xs font-semibold mb-1.5">Numéro (1–5 chiffres)</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            value={plateNumber}
            onChange={(e) => setPlateNumber(e.target.value.replace(/\D/g, '').slice(0, 5))}
            className="w-full h-10 px-3 font-mono font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
          <p className={`mt-1 text-[11px] ${isValidNumber ? 'text-olive' : 'text-burgundy'}`}>
            {isValidNumber ? 'Valide' : 'Requis (1 à 99999)'}
          </p>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold mb-1.5">Lettre de série</label>
          <select
            value={arabicLetter}
            onChange={(e) => setArabicLetter(e.target.value)}
            className="w-full h-10 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            {ARABIC_SERIES_LETTERS.map((l) => (
              <option key={l.arabic} value={l.arabic}>
                {l.arabic} — {l.latin} {l.verificationStatus === 'unverified' ? '(à valider)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label className="text-xs font-semibold">Préfecture</label>
            <div className="relative">
              <Search className="h-3 w-3 text-brass-text absolute start-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={prefSearch}
                onChange={(e) => setPrefSearch(e.target.value)}
                placeholder="Filtrer"
                className="h-6 w-24 ps-6 pe-1.5 text-[11px] rounded border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut"
              />
            </div>
          </div>
          <select
            value={prefectureCode}
            onChange={(e) => setPrefectureCode(Number(e.target.value))}
            className="w-full h-10 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            {filteredPrefectures.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name} {p.verificationStatus === 'unverified' ? '(à valider)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold mb-1.5">Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as PlateFormatId)}
            className="w-full h-10 px-3 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          >
            <option value="car-front">Voiture 1 ligne (520×110)</option>
            <option value="car-rear">Voiture 2 lignes (300×210)</option>
            <option value="moto">Moto / Cyclo (180×200)</option>
            <option value="special">Remorque &gt;750 kg (rouge)</option>
          </select>
        </div>

        <div className="md:col-span-12 pt-3 border-t border-sand dark:border-walnut-border flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBand}
                onChange={(e) => setIncludeBand(e.target.checked)}
              />
              Mention MA intégrée
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showRivets}
                onChange={(e) => setShowRivets(e.target.checked)}
              />
              Rivets visibles
            </label>
          </div>
          <span className="inline-flex items-center gap-1.5 text-olive dark:text-olive-light font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" />
            Rendu synchronisé avec le configurateur principal
          </span>
        </div>
      </div>
    </div>
  );
}
