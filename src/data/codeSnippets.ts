import { MOROCCO_MAP_PATH } from './moroccoData';

export type LogoMotif = 'map' | 'crown';

export function buildFullLogoSvg(variant: 'light' | 'dark', motif: LogoMotif): string {
  const isDark = variant === 'dark';
  const bg = isDark ? '#1A1412' : '#FFFFFF';
  const border = isDark ? '#A68446' : '#1F1A17';
  const borderOpacity = isDark ? '0.78' : '1';
  const innerStroke = isDark ? '#43332A' : '#E5DAC6';
  const text = isDark ? '#F8F4EC' : '#1F1A17';
  const sealBg = isDark ? '#8B2432' : '#7A1F2B';

  const emblem =
    motif === 'map'
      ? `<g transform="translate(22 21) scale(1.62)"><path d="${MOROCCO_MAP_PATH}" fill="#F8F4EC"/></g>
    <text x="74.5" y="88" text-anchor="middle" fill="#F8F4EC" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="20" letter-spacing="0.02em">MA</text>`
      : `<path d="M35 60L39.5 34L48.5 46L56 26.5L63.5 46L72.5 34L77 60Z" fill="#F8F4EC"/>
    <rect x="35" y="64" width="42" height="4.5" rx="2.2" fill="#A68446"/>
    <circle cx="56" cy="23.5" r="2.8" fill="#F8F4EC"/>
    <text x="56" y="88.5" text-anchor="middle" fill="#F8F4EC" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="16" letter-spacing="0.1em">MA</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 112" width="480" height="112" role="img" aria-label="BLAKTY — Plaques d’immatriculation Maroc">
  <title>BLAKTY — Plaques d’immatriculation Maroc</title>
  <rect x="2" y="2" width="476" height="108" rx="16" fill="${bg}" stroke="${border}" stroke-opacity="${borderOpacity}" stroke-width="3.2"/>
  <rect x="7" y="7" width="466" height="98" rx="12" fill="none" stroke="${innerStroke}" stroke-width="0.9"/>
  <g>
    <rect x="13" y="13" width="86" height="86" rx="10" fill="${sealBg}"/>
    ${emblem}
  </g>
  <text x="219" y="74.5" text-anchor="middle" fill="${text}" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="50" letter-spacing="0.045em">B<tspan dx="-0.3">L</tspan><tspan dx="-1.6">A</tspan><tspan dx="-0.6">K</tspan><tspan dx="-1.2">T</tspan><tspan dx="-1.0">Y</tspan></text>
  <line x1="340" y1="26" x2="340" y2="86" stroke="#A68446" stroke-width="2.4" stroke-linecap="round"/>
  <text x="374" y="75" text-anchor="middle" fill="${text}" font-family="Cairo, 'Noto Sans Arabic', sans-serif" font-weight="800" font-size="48">أ</text>
  <line x1="406" y1="34" x2="406" y2="78" stroke="#A68446" stroke-opacity="0.55" stroke-width="1.4" stroke-linecap="round"/>
  <text x="438" y="74.5" text-anchor="middle" fill="${text}" font-family="'Barlow Condensed', 'DIN 1451 Engschrift', sans-serif" font-weight="700" font-size="51" letter-spacing="0.015em">48</text>
</svg>`;
}

export function buildCompactBadgeSvg(variant: 'light' | 'dark'): string {
  const isDark = variant === 'dark';
  const bg = isDark ? '#1A1412' : '#FFFFFF';
  const border = isDark ? '#A68446' : '#1F1A17';
  const borderOpacity = isDark ? '0.72' : '1';
  const text = isDark ? '#F8F4EC' : '#1F1A17';
  const sealBg = isDark ? '#8B2432' : '#7A1F2B';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 218 52" width="218" height="52" role="img" aria-label="BLAKTY Maroc — 48">
  <title>BLAKTY Maroc — 48</title>
  <rect x="1.5" y="1.5" width="215" height="49" rx="9" fill="${bg}" stroke="${border}" stroke-opacity="${borderOpacity}" stroke-width="2.1"/>
  <g>
    <rect x="7" y="7" width="38" height="38" rx="5.5" fill="${sealBg}"/>
    <g transform="translate(10.5 10.5) scale(0.69)"><path d="${MOROCCO_MAP_PATH}" fill="#F8F4EC"/></g>
    <text x="33.5" y="38.2" text-anchor="middle" fill="#F8F4EC" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="9.2" letter-spacing="0.02em">MA</text>
  </g>
  <text x="107" y="35" text-anchor="middle" fill="${text}" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="24.5" letter-spacing="0.045em">B<tspan dx="-0.2">L</tspan><tspan dx="-0.9">A</tspan><tspan dx="-0.3">K</tspan><tspan dx="-0.7">T</tspan><tspan dx="-0.5">Y</tspan></text>
  <line x1="169" y1="13" x2="169" y2="39" stroke="#A68446" stroke-width="1.75" stroke-linecap="round"/>
  <text x="193" y="35.3" text-anchor="middle" fill="${text}" font-family="'Barlow Condensed', 'DIN 1451 Engschrift', sans-serif" font-weight="700" font-size="26" letter-spacing="0.02em">48</text>
</svg>`;
}

export function buildFaviconSvg(variant: 'light' | 'dark'): string {
  const isDark = variant === 'dark';
  const bg = isDark ? '#7A1F2B' : '#1F1A17';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="BLAKTY">
  <title>BLAKTY</title>
  <rect x="2" y="2" width="60" height="60" rx="14" fill="${bg}"/>
  <rect x="10" y="14" width="4.5" height="36" rx="2.25" fill="#A68446"/>
  <text x="38" y="46.5" text-anchor="middle" fill="#F8F4EC" font-family="'Plus Jakarta Sans', Inter, system-ui, sans-serif" font-weight="800" font-size="41">B</text>
</svg>`;
}

export const TAILWIND_V4_TOKENS_SNIPPET = `/* BLAKTY v3.0 — Charte Orientale & Marocaine (ZÉRO BLEU) */
@theme {
  --color-burgundy: #7A1F2B;
  --color-burgundy-dark: #5E1620;
  --color-terracotta: #A85334;
  --color-brass: #A68446;
  --color-brass-text: #7E622E;
  --color-ivory: #F8F4EC;
  --color-sand: #EFE8DA;
  --color-sand-border: #DDD2BC;
  --color-charcoal: #231E1B;
  --color-stone: #5A4F48;
  --color-walnut: #1E1714;
  --color-walnut-surface: #2A201B;
  --color-olive: #3B5B40;
}`;

export const TAILWIND_V3_CONFIG_SNIPPET = `// tailwind.config.js — BLAKTY v3.0 (ZÉRO BLEU)
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        burgundy: '#7A1F2B',
        terracotta: '#A85334',
        brass: '#A68446',
        ivory: '#F8F4EC',
        sand: '#EFE8DA',
        charcoal: '#231E1B',
        walnut: '#1E1714',
        olive: '#3B5B40',
      },
    },
  },
};`;

export const CSS_VARIABLES_SNIPPET = `:root {
  --bk-burgundy: #7A1F2B;
  --bk-terracotta: #A85334;
  --bk-brass: #A68446;
  --bk-ivory: #F8F4EC;
  --bk-sand: #EFE8DA;
  --bk-charcoal: #231E1B;
  --bk-walnut: #1E1714;
  --bk-olive: #3B5B40;
}`;

export const BUTTONS_HTML_SNIPPET = `<button class="px-5 py-2.5 bg-burgundy hover:bg-burgundy-dark text-ivory text-sm font-semibold rounded-lg">
  Configurer ma plaque
</button>
<button class="px-5 py-2.5 bg-olive hover:bg-olive-dark text-ivory text-sm font-semibold rounded-lg">
  Valider la Carte Grise
</button>`;

export const CARD_HTML_SNIPPET = `<article class="bg-white border border-sand-border rounded-xl p-6">
  <p class="text-xs font-semibold uppercase tracking-wider text-brass-text">Arrêté n° 640.26</p>
  <h3 class="mt-2 text-lg font-bold text-charcoal">Plaque Unifiée 520 × 110 mm</h3>
  <p class="mt-1 text-sm text-stone">Fond blanc rétroréfléchissant, caractères noirs en relief, MA intégré.</p>
</article>`;
