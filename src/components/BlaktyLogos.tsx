import { useId, useState } from 'react';
import { Copy, Download, Eye, Ruler } from 'lucide-react';
import {
  type LogoMotif,
  buildCompactBadgeSvg,
  buildFaviconSvg,
  buildFullLogoSvg,
} from '../data/codeSnippets';
import { MOROCCO_MAP_PATH } from '../data/moroccoData';

interface BlaktyFullLogoProps {
  variant?: 'light' | 'dark';
  motif?: LogoMotif;
  showConstruction?: boolean;
  className?: string;
}

export function BlaktyFullLogo({
  variant = 'light',
  motif = 'map',
  showConstruction = false,
  className = 'w-full h-auto',
}: BlaktyFullLogoProps) {
  const isDark = variant === 'dark';
  const bg = isDark ? '#1A1412' : '#FFFFFF';
  const outerBorder = isDark ? '#A68446' : '#1F1A17';
  const outerOpacity = isDark ? 0.78 : 1;
  const innerStroke = isDark ? '#43332A' : '#E5DAC6';
  const textColor = isDark ? '#F8F4EC' : '#1F1A17';
  const sealBg = isDark ? '#8B2432' : '#7A1F2B';
  const titleId = `blakty-full-title-${variant}-${motif}-${useId().replace(/:/g, '')}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={showConstruction ? '-28 -28 536 168' : '0 0 480 112'}
      className={`blakty-logo blakty-logo-full ${className}`}
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>BLAKTY — Plaques d’immatriculation Maroc</title>

      {showConstruction && (
        <g aria-hidden="true">
          <rect
            x="-20"
            y="-20"
            width="520"
            height="152"
            rx="20"
            fill="none"
            stroke="#7A1F2B"
            strokeWidth="1"
            strokeDasharray="5 4"
            opacity="0.65"
          />
          <line x1="0" y1="-22" x2="0" y2="134" stroke="#7E622E" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.6" />
          <line x1="100" y1="-22" x2="100" y2="134" stroke="#7E622E" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.6" />
          <line x1="340" y1="-22" x2="340" y2="134" stroke="#7E622E" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.6" />
          <line x1="406" y1="-22" x2="406" y2="134" stroke="#7E622E" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.6" />
          <line x1="480" y1="-22" x2="480" y2="134" stroke="#7E622E" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.6" />
          <text
            x="240"
            y="130"
            textAnchor="middle"
            fill="#7A1F2B"
            fontFamily="JetBrains Mono, monospace"
            fontSize="9.5"
            fontWeight="600"
          >
            480 × 112 (4.28:1) · BOURGOGNE #7A1F2B · LAITON #A68446 · R CONCENTRIQUE
          </text>
        </g>
      )}

      {/* Cadre plaque extérieur — rayon concentrique */}
      <rect
        className="blakty-frame"
        x="2"
        y="2"
        width="476"
        height="108"
        rx="16"
        fill={bg}
        stroke={outerBorder}
        strokeOpacity={outerOpacity}
        strokeWidth="3.2"
      />
      {/* Filet architectural intérieur discret */}
      <rect
        x="7"
        y="7"
        width="466"
        height="98"
        rx="12"
        fill="none"
        stroke={innerStroke}
        strokeWidth="0.9"
      />

      {/* Sceau Bourgogne Impérial — alignement concentrique (pad 13px → r=10) */}
      <g className="blakty-seal">
        <rect x="13" y="13" width="86" height="86" rx="10" fill={sealBg} />
        {motif === 'map' ? (
          <>
            <g transform="translate(22 21) scale(1.62)">
              <path d={MOROCCO_MAP_PATH} fill="#F8F4EC" />
            </g>
            <text
              x="74.5"
              y="88"
              textAnchor="middle"
              fill="#F8F4EC"
              fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
              fontWeight="800"
              fontSize="20"
              letterSpacing="0.02em"
            >
              MA
            </text>
          </>
        ) : (
          <>
            <path
              d="M35 60L39.5 34L48.5 46L56 26.5L63.5 46L72.5 34L77 60Z"
              fill="#F8F4EC"
            />
            <rect x="35" y="64" width="42" height="4.5" rx="2.2" fill="#A68446" />
            <circle cx="56" cy="23.5" r="2.8" fill="#F8F4EC" />
            <text
              x="56"
              y="88.5"
              textAnchor="middle"
              fill="#F8F4EC"
              fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
              fontWeight="800"
              fontSize="16"
              letterSpacing="0.1em"
            >
              MA
            </text>
          </>
        )}
      </g>

      {/* Logotype BLAKTY — crénage optique manuel */}
      <text
        className="blakty-wordmark"
        x="219"
        y="74.5"
        textAnchor="middle"
        fill={textColor}
        fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="50"
        letterSpacing="0.045em"
      >
        B<tspan dx="-0.3">L</tspan><tspan dx="-1.6">A</tspan><tspan dx="-0.6">K</tspan><tspan dx="-1.2">T</tspan><tspan dx="-1.0">Y</tspan>
      </text>

      {/* Séparateur vertical Laiton Brossé */}
      <line
        className="blakty-divider"
        x1="340"
        y1="26"
        x2="340"
        y2="86"
        stroke="#A68446"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Lettre arabe de série */}
      <text
        className="blakty-code"
        x="374"
        y="75"
        textAnchor="middle"
        fill={textColor}
        fontFamily="Cairo, 'Noto Sans Arabic', sans-serif"
        fontWeight="800"
        fontSize="48"
      >
        أ
      </text>

      {/* Micro-séparateur discret */}
      <line
        x1="406"
        y1="34"
        x2="406"
        y2="78"
        stroke="#A68446"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Code préfecture Oujda (48) — graisse accordée au wordmark */}
      <text
        className="blakty-code"
        x="438"
        y="74.5"
        textAnchor="middle"
        fill={textColor}
        fontFamily="'Barlow Condensed', 'DIN 1451 Engschrift', sans-serif"
        fontWeight="700"
        fontSize="51"
        letterSpacing="0.015em"
      >
        48
      </text>
    </svg>
  );
}

export function BlaktyCompactBadge({
  variant = 'light',
  className = 'h-8 w-auto',
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  const isDark = variant === 'dark';
  const bg = isDark ? '#1A1412' : '#FFFFFF';
  const border = isDark ? '#A68446' : '#1F1A17';
  const borderOpacity = isDark ? 0.72 : 1;
  const text = isDark ? '#F8F4EC' : '#1F1A17';
  const sealBg = isDark ? '#8B2432' : '#7A1F2B';
  const titleId = `blakty-compact-title-${variant}-${useId().replace(/:/g, '')}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 218 52"
      className={`blakty-logo blakty-logo-compact ${className}`}
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>BLAKTY Maroc — 48</title>

      {/* Cadre plaque extérieur — net dès 28px de hauteur */}
      <rect
        className="blakty-frame"
        x="1.5"
        y="1.5"
        width="215"
        height="49"
        rx="9"
        fill={bg}
        stroke={border}
        strokeOpacity={borderOpacity}
        strokeWidth="2.1"
      />

      {/* Sceau Bourgogne Impérial (marge régulière 7px, rayon concentrique 5.5px) */}
      <g className="blakty-seal">
        <rect x="7" y="7" width="38" height="38" rx="5.5" fill={sealBg} />
        <g transform="translate(10.5 10.5) scale(0.69)">
          <path d={MOROCCO_MAP_PATH} fill="#F8F4EC" />
        </g>
        <text
          x="33.5"
          y="38.2"
          textAnchor="middle"
          fill="#F8F4EC"
          fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
          fontWeight="800"
          fontSize="9.2"
          letterSpacing="0.02em"
        >
          MA
        </text>
      </g>

      {/* Logotype BLAKTY — centré optiquement entre x=45 et x=169 */}
      <text
        className="blakty-wordmark"
        x="107"
        y="35"
        textAnchor="middle"
        fill={text}
        fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="24.5"
        letterSpacing="0.045em"
      >
        B<tspan dx="-0.2">L</tspan><tspan dx="-0.9">A</tspan><tspan dx="-0.3">K</tspan><tspan dx="-0.7">T</tspan><tspan dx="-0.5">Y</tspan>
      </text>

      {/* Séparateur vertical Laiton Brossé */}
      <line
        className="blakty-divider"
        x1="169"
        y1="13"
        x2="169"
        y2="39"
        stroke="#A68446"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Code préfecture 48 — graisse et hauteur d'œil harmonisées */}
      <text
        className="blakty-code"
        x="193"
        y="35.3"
        textAnchor="middle"
        fill={text}
        fontFamily="'Barlow Condensed', 'DIN 1451 Engschrift', sans-serif"
        fontWeight="700"
        fontSize="26"
        letterSpacing="0.02em"
      >
        48
      </text>
    </svg>
  );
}

export function BlaktyFavicon({
  variant = 'dark',
  className = 'h-16 w-16',
}: {
  variant?: 'light' | 'dark';
  className?: string;
}) {
  const isDark = variant === 'dark';
  const bg = isDark ? '#7A1F2B' : '#1F1A17';
  const stripe = '#A68446';
  const glyph = '#F8F4EC';
  const titleId = `blakty-fav-title-${variant}-${useId().replace(/:/g, '')}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      className={`blakty-logo blakty-logo-icon ${className}`}
      role="img"
      aria-labelledby={titleId}
    >
      <title id={titleId}>BLAKTY</title>
      {/* Icône épurée lisible dès 16×16px : sceau uni + filet laiton + monogramme B */}
      <rect x="2" y="2" width="60" height="60" rx="14" fill={bg} />
      <rect x="10" y="14" width="4.5" height="36" rx="2.25" fill={stripe} />
      <text
        x="38"
        y="46.5"
        textAnchor="middle"
        fill={glyph}
        fontFamily="'Plus Jakarta Sans', Inter, system-ui, sans-serif"
        fontWeight="800"
        fontSize="41"
      >
        B
      </text>
    </svg>
  );
}

interface LogoSystemSectionProps {
  motif: LogoMotif;
  onMotifChange: (motif: LogoMotif) => void;
  onCopy: (text: string, label: string) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
}

export function LogoSystemSection({
  motif,
  onMotifChange,
  onCopy,
  onDownload,
}: LogoSystemSectionProps) {
  const [showGrid, setShowGrid] = useState(true);

  return (
    <section id="identite" className="py-16 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
              Identité Orientale BLAKTY v3.0 · Zéro Bleu
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-charcoal dark:text-ivory">
              Système de marque &amp; logos vectoriels 4:1
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex p-1 bg-sand dark:bg-walnut-surface rounded-lg border border-sand-border dark:border-walnut-border">
              <button
                type="button"
                onClick={() => onMotifChange('map')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  motif === 'map'
                    ? 'bg-white dark:bg-walnut text-charcoal dark:text-ivory shadow-sm'
                    : 'text-stone dark:text-sand-soft'
                }`}
              >
                Carte du Maroc
              </button>
              <button
                type="button"
                onClick={() => onMotifChange('crown')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md ${
                  motif === 'crown'
                    ? 'bg-white dark:bg-walnut text-charcoal dark:text-ivory shadow-sm'
                    : 'text-stone dark:text-sand-soft'
                }`}
              >
                Couronne stylisée
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowGrid((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border ${
                showGrid
                  ? 'bg-burgundy text-ivory border-burgundy'
                  : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border'
              }`}
            >
              {showGrid ? <Ruler className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showGrid ? 'Grille active' : 'Grille'}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden">
          <div className={`p-6 sm:p-12 flex justify-center ${showGrid ? 'bg-drafting-grid' : 'bg-ivory dark:bg-walnut'}`}>
            <div className="w-full max-w-2xl">
              <BlaktyFullLogo variant="light" motif={motif} showConstruction={showGrid} />
            </div>
          </div>
          <div className="px-5 py-3.5 border-t border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-stone dark:text-sand-soft">
              Bourgogne Impérial #7A1F2B · Laiton Brossé #A68446 · Noyer Foncé #1E1714
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onCopy(buildFullLogoSvg('light', motif), 'SVG logo copié')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sand dark:bg-walnut font-semibold"
              >
                <Copy className="h-3.5 w-3.5" />
                Copier SVG
              </button>
              <button
                type="button"
                onClick={() => onDownload(buildFullLogoSvg('light', motif), `blakty-logo-v3-${motif}.svg`, 'image/svg+xml')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-burgundy text-ivory font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                SVG
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-walnut text-ivory flex flex-col justify-between gap-4">
            <BlaktyFullLogo variant="dark" motif={motif} />
            <div className="flex items-center justify-between text-xs pt-2 border-t border-walnut-border">
              <span>Version Noyer Sombre</span>
              <button
                type="button"
                onClick={() => onDownload(buildFullLogoSvg('dark', motif), `blakty-logo-noyer-${motif}.svg`, 'image/svg+xml')}
                className="font-semibold text-brass-text dark:text-brass-pale hover:underline focus-ring rounded"
              >
                Télécharger
              </button>
            </div>
          </div>
          <div className="p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface flex flex-col items-center justify-between gap-4">
            <BlaktyCompactBadge variant="light" className="h-11 w-auto" />
            <div className="w-full flex items-center justify-between text-xs pt-2 border-t border-sand dark:border-walnut-border">
              <span>Badge Compact</span>
              <button
                type="button"
                onClick={() => onDownload(buildCompactBadgeSvg('light'), 'blakty-badge-v3.svg', 'image/svg+xml')}
                className="font-semibold text-burgundy dark:text-brass-pale hover:underline"
              >
                Télécharger
              </button>
            </div>
          </div>
          <div className="p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface flex flex-col items-center justify-between gap-4">
            <BlaktyFavicon variant="dark" className="h-14 w-14" />
            <div className="w-full flex items-center justify-between text-xs pt-2 border-t border-sand dark:border-walnut-border">
              <span>Favicon « B » MA-48</span>
              <button
                type="button"
                onClick={() => onDownload(buildFaviconSvg('dark'), 'blakty-favicon-v3.svg', 'image/svg+xml')}
                className="font-semibold text-burgundy dark:text-brass-pale hover:underline"
              >
                Télécharger
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
