import { useId } from 'react';
import { ARABIC_SERIES_LETTERS } from '../data/moroccoData';
import {
  PLATE_GEOMETRY_SPECS,
  getPlateColorSpec,
} from '../data/plateValidation';
import { PlateConfig } from '../types/order';

interface PlateSvgRendererProps {
  config: PlateConfig;
  className?: string;
  compact?: boolean;
  stampKey?: string;
}

/**
 * Moteur unique et déterministe de rendu SVG des plaques marocaines.
 * Basé sur les spécifications vérifiées dans docs/quality/MOROCCAN_PLATE_TECHNICAL_SPEC.md :
 * - Voiture 1 ligne : exact 520 × 110 mm (ratio 4,727:1) — Arrêté n° 640.26 (BO n° 7531)
 * - Voiture arrière 2 lignes : exact 300 × 210 mm (ratio 1,429:1) — Arrêté n° 640.26
 * - Moto / Cyclomoteur 2 lignes : exact 180 × 200 mm (ratio 0,900:1) — effet 01/01/2027
 * - Remorque PTAC > 750 kg : fond rouge, caractères blancs
 * - W18 & Collection : marqués explicitement comme aperçus illustratifs [À VALIDER]
 */
export function PlateSvgRenderer({
  config,
  className = 'w-full h-auto',
  compact = false,
  stampKey,
}: PlateSvgRendererProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `bk-plate-bg-${uid}`;
  const sheenId = `bk-plate-sheen-${uid}`;
  const embossId = `bk-plate-emboss-${uid}`;

  const geo = PLATE_GEOMETRY_SPECS[config.format];
  const color = getPlateColorSpec(config.format, config.specialKind);

  const isW18 = config.format === 'special' && config.specialKind === 'w18';
  const isCollection = config.format === 'special' && config.specialKind === 'collection';
  const isRemorque = config.format === 'special' && config.specialKind === 'remorque';

  const displayNumber = (config.number || '').trim() || '48120';
  const letterObj =
    ARABIC_SERIES_LETTERS.find((l) => l.arabic === config.arabicLetter) ??
    ARABIC_SERIES_LETTERS[0];
  const displayLetter = isW18 ? 'W18' : letterObj.arabic;
  const displayLatin = isW18 ? '' : letterObj.latin;
  const displayPref = isW18 ? 'PRO' : String(config.prefectureCode);

  const rivetsSvg = (coords: [number, number][]) =>
    config.showRivets && !compact
      ? coords.map(([cx, cy], idx) => (
          <g key={idx} aria-hidden="true">
            <circle
              cx={cx}
              cy={cy}
              r="4.2"
              fill={isRemorque ? '#F4D9DA' : '#DDD2BC'}
              stroke={isRemorque ? '#6E1216' : '#5A4F48'}
              strokeWidth="1"
            />
            <circle cx={cx - 1} cy={cy - 1} r="1.2" fill="#FFFFFF" opacity="0.9" />
          </g>
        ))
      : null;

  const ariaLabel = `Plaque marocaine ${geo.widthMm}×${geo.heightMm}mm — ${displayNumber} ${displayLetter}${displayLatin ? ` (${displayLatin})` : ''} ${displayPref}${color.verificationStatus === 'unverified' ? ' (aperçu illustratif à valider)' : ''}`;

  // Format 1 ligne : exact 520 × 110 mm (Voiture Avant ou Spéciale)
  if (geo.lines === 1) {
    const W = 520;
    const H = 110;
    const maZoneW = config.internationalBand ? 54 : 0;
    const padX = 12;
    const contentLeft = maZoneW + padX;
    const contentRight = W - padX;
    const contentWidth = contentRight - contentLeft;
    const sep1 = contentLeft + contentWidth * 0.54;
    const sep2 = contentLeft + contentWidth * 0.785;
    const numX = (contentLeft + sep1) / 2;
    const letX = (sep1 + sep2) / 2;
    const prefX = (sep2 + contentRight) / 2;
    const numberFontSize = displayNumber.length >= 5 ? 60 : displayNumber.length === 4 ? 64 : 66;

    return (
      <svg
        key={stampKey}
        xmlns="http://www.w3.org/2000/svg"
        viewBox={`0 0 ${W} ${H}`}
        className={`${className} ${stampKey ? 'animate-plate-stamp' : ''}`}
        role="img"
        aria-label={ariaLabel}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color.bgStart} />
            <stop offset="100%" stopColor={color.bgEnd} />
          </linearGradient>
          <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={isCollection ? '0.07' : isRemorque ? '0.16' : '0.42'} />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.06" />
          </linearGradient>
          <filter id={embossId} x="-5%" y="-10%" width="110%" height="125%">
            <feDropShadow
              dx="0"
              dy="1.2"
              stdDeviation="0.55"
              floodColor={isCollection || isRemorque ? '#000000' : '#5A4F48'}
              floodOpacity={isCollection || isRemorque ? '0.42' : '0.26'}
            />
          </filter>
        </defs>

        {/* Corps exact 520 × 110 */}
        <rect
          x="3"
          y="3"
          width={W - 6}
          height={H - 6}
          rx="10"
          fill={`url(#${gradId})`}
          stroke={color.borderStroke}
          strokeWidth="4"
        />
        <rect x="3" y="3" width={W - 6} height={H - 6} rx="10" fill={`url(#${sheenId})`} />
        <rect
          x="8"
          y="8"
          width={W - 16}
          height={H - 16}
          rx="6.5"
          fill="none"
          stroke={color.innerRule}
          strokeWidth="1"
          opacity="0.72"
        />

        {/* Zone MA intégrée à gauche (Arrêté n° 640.26) */}
        {config.internationalBand && (
          <g>
            <text
              x="31"
              y="62"
              textAnchor="middle"
              fill={color.ink}
              filter={`url(#${embossId})`}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="22"
              letterSpacing="0.05em"
            >
              MA
            </text>
            <line
              x1={maZoneW + 2}
              y1="19"
              x2={maZoneW + 2}
              y2="91"
              stroke={color.divider}
              strokeWidth="1.6"
              opacity="0.5"
            />
          </g>
        )}

        {rivetsSvg([
          [contentLeft + 8, 20],
          [contentRight - 8, 20],
        ])}

        {/* Numéro d'ordre */}
        <text
          x={numX}
          y="74"
          textAnchor="middle"
          fill={color.ink}
          filter={`url(#${embossId})`}
          fontFamily="DIN 1451 Engschrift, Barlow Condensed, sans-serif"
          fontWeight="700"
          fontSize={numberFontSize}
          letterSpacing="0.04em"
        >
          {displayNumber}
        </text>

        <line x1={sep1} y1="18" x2={sep1} y2="92" stroke={color.divider} strokeWidth="2.8" strokeLinecap="round" />

        {/* Lettre arabe + équivalent latin intégré (ou W18 provisoire) */}
        {isW18 ? (
          <text
            x={letX}
            y="69"
            textAnchor="middle"
            fill={color.ink}
            filter={`url(#${embossId})`}
            fontFamily="DIN 1451 Engschrift, Barlow Condensed, sans-serif"
            fontWeight="700"
            fontSize="40"
          >
            W18
          </text>
        ) : (
          <g>
            <text
              x={letX}
              y="60"
              textAnchor="middle"
              fill={color.ink}
              filter={`url(#${embossId})`}
              fontFamily="Cairo, Noto Sans Arabic, sans-serif"
              fontWeight="800"
              fontSize="40"
            >
              {displayLetter}
            </text>
            <text
              x={letX}
              y="89"
              textAnchor="middle"
              fill={color.mutedInk}
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="19"
              letterSpacing="0.05em"
            >
              {displayLatin}
            </text>
          </g>
        )}

        <line x1={sep2} y1="18" x2={sep2} y2="92" stroke={color.divider} strokeWidth="2.8" strokeLinecap="round" />

        {/* Code préfecture / province */}
        <text
          x={prefX}
          y={isW18 ? '68' : '73'}
          textAnchor="middle"
          fill={color.ink}
          filter={`url(#${embossId})`}
          fontFamily="DIN 1451 Engschrift, Barlow Condensed, sans-serif"
          fontWeight="700"
          fontSize={isW18 ? '32' : '52'}
        >
          {displayPref}
        </text>

        {!compact && (
          <text
            x={W - 14}
            y="100.5"
            textAnchor="end"
            fill={color.mutedInk}
            fontFamily="JetBrains Mono, monospace"
            fontSize="6.5"
            fontWeight="600"
          >
            {isW18
              ? 'W18 · ILLUSTRATIF À VALIDER BO'
              : isCollection
                ? 'COLLECTION · NON HOMOLOGUÉ'
                : isRemorque
                  ? 'REMORQUE >750KG · 520×110'
                  : '520×110 · ARRÊTÉ 640.26'}
          </text>
        )}
      </svg>
    );
  }

  // Format 2 lignes : exact 300 × 210 mm (Voiture Arrière) ou exact 180 × 200 mm (Moto / Cyclomoteur)
  const isMoto = config.format === 'moto';
  const W = geo.widthMm;
  const H = geo.heightMm;
  const center = W / 2;
  const topLineY = isMoto ? 82 : 88;
  const dividerY = isMoto ? 104 : 110;

  return (
    <svg
      key={stampKey}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${H}`}
      className={`${className} ${stampKey ? 'animate-plate-stamp' : ''}`}
      role="img"
      aria-label={ariaLabel}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={color.bgStart} />
          <stop offset="100%" stopColor={color.bgEnd} />
        </linearGradient>
        <filter id={embossId} x="-5%" y="-10%" width="110%" height="125%">
          <feDropShadow dx="0" dy="1.2" stdDeviation="0.55" floodColor="#5A4F48" floodOpacity="0.26" />
        </filter>
      </defs>

      <rect
        x="3.5"
        y="3.5"
        width={W - 7}
        height={H - 7}
        rx={isMoto ? 10 : 12}
        fill={`url(#${gradId})`}
        stroke={color.borderStroke}
        strokeWidth="4"
      />
      <rect
        x="8.5"
        y="8.5"
        width={W - 17}
        height={H - 17}
        rx={isMoto ? 7 : 8}
        fill="none"
        stroke={color.innerRule}
        strokeWidth="1"
        opacity="0.72"
      />

      {rivetsSvg([
        [20, 20],
        [W - 20, 20],
      ])}

      {config.internationalBand && (
        <text
          x={isMoto ? 18 : 24}
          y={isMoto ? 40 : 48}
          fill={color.ink}
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontWeight="800"
          fontSize={isMoto ? 12 : 17}
          letterSpacing="0.05em"
        >
          MA
        </text>
      )}

      {/* Ligne 1 : Numéro d'ordre */}
      <text
        x={center + (config.internationalBand ? (isMoto ? 10 : 12) : 0)}
        y={topLineY}
        textAnchor="middle"
        fill={color.ink}
        filter={`url(#${embossId})`}
        fontFamily="DIN 1451 Engschrift, Barlow Condensed, sans-serif"
        fontWeight="700"
        fontSize={isMoto ? (displayNumber.length >= 5 ? 44 : 48) : 66}
        letterSpacing="0.04em"
      >
        {displayNumber}
      </text>

      <line
        x1={isMoto ? 14 : 18}
        y1={dividerY}
        x2={W - (isMoto ? 14 : 18)}
        y2={dividerY}
        stroke={color.divider}
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Ligne 2 : Double alphabet (Arabe + Latin) | Préfecture */}
      <text
        x={center - (isMoto ? 36 : 58)}
        y={isMoto ? 148 : 158}
        textAnchor="middle"
        fill={color.ink}
        filter={`url(#${embossId})`}
        fontFamily="Cairo, Noto Sans Arabic, sans-serif"
        fontWeight="800"
        fontSize={isMoto ? 36 : 48}
      >
        {displayLetter}
      </text>
      <text
        x={center - (isMoto ? 36 : 58)}
        y={isMoto ? 174 : 184}
        textAnchor="middle"
        fill={color.mutedInk}
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontWeight="800"
        fontSize={isMoto ? 15 : 18}
      >
        {displayLatin}
      </text>

      <line
        x1={center}
        y1={dividerY + 12}
        x2={center}
        y2={H - (isMoto ? 18 : 22)}
        stroke={color.divider}
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      <text
        x={center + (isMoto ? 36 : 58)}
        y={isMoto ? 164 : 172}
        textAnchor="middle"
        fill={color.ink}
        filter={`url(#${embossId})`}
        fontFamily="DIN 1451 Engschrift, Barlow Condensed, sans-serif"
        fontWeight="700"
        fontSize={isMoto ? 42 : 58}
      >
        {config.prefectureCode}
      </text>

      {!compact && (
        <text
          x={W - 14}
          y={H - 11}
          textAnchor="end"
          fill={color.mutedInk}
          fontFamily="JetBrains Mono, monospace"
          fontSize={isMoto ? '5.5' : '6.5'}
          fontWeight="600"
        >
          {isMoto ? '180×200 · 01/01/2027' : '300×210 · ARRÊTÉ 640.26'}
        </text>
      )}
    </svg>
  );
}
