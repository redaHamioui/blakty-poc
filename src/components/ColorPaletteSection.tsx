import { useState } from 'react';
import { Copy, ShieldCheck } from 'lucide-react';
import { BLAKTY_COLORS } from '../data/moroccoData';

interface ColorPaletteSectionProps {
  onCopy: (text: string, label: string) => void;
}

const FAMILIES = [
  'Toutes',
  'Identité Orientale',
  'Neutres Architecturaux',
  'Noyer Sombre',
  'Statut',
] as const;

export function ColorPaletteSection({ onCopy }: ColorPaletteSectionProps) {
  const [activeFamily, setActiveFamily] = useState<(typeof FAMILIES)[number]>('Toutes');

  const visibleColors =
    activeFamily === 'Toutes'
      ? BLAKTY_COLORS
      : BLAKTY_COLORS.filter((c) => c.family === activeFamily);

  return (
    <section id="couleurs" className="py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
              02. Système Chromatique v3.0 · Zéro Bleu
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
              Identité orientale &amp; sobriété institutionnelle marocaine
            </h2>
            <p className="mt-3 text-base text-stone dark:text-sand-soft leading-relaxed">
              Fond ivoire architectural par défaut, bourgogne impérial réservé aux actions clés, terre cuite en accent chaleureux, laiton brossé pour les filets d’authenticité et olive atlas pour les validations — sans aucun bleu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-sand dark:bg-walnut-surface rounded-lg border border-sand-border dark:border-walnut-border">
            {FAMILIES.map((family) => (
              <button
                key={family}
                type="button"
                onClick={() => setActiveFamily(family)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeFamily === family
                    ? 'bg-white dark:bg-walnut text-charcoal dark:text-ivory shadow-sm'
                    : 'text-stone dark:text-sand-soft hover:text-charcoal dark:hover:text-white'
                }`}
              >
                {family}
              </button>
            ))}
          </div>
        </div>

        {/* Grille des nuances avec ratios WCAG sur Ivoire, Blanc et Nuit Impériale */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleColors.map((color) => (
            <div
              key={color.cssVar}
              className="group rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => onCopy(color.hex, `Code HEX ${color.hex} copié`)}
                className="relative h-28 w-full text-start p-4 flex flex-col justify-between transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-olive"
                style={{
                  backgroundColor: color.hex,
                  color: color.textDark ? '#231E1B' : '#F8F4EC',
                  borderBottom:
                    color.hex === '#F8F4EC' || color.hex === '#EFE8DA' || color.hex === '#DDD2BC'
                      ? '1px solid #DDD2BC'
                      : 'none',
                }}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-85">
                    {color.family}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    <Copy className="h-3 w-3" />
                    Copier
                  </span>
                </div>
                <span className="font-mono text-xl font-semibold tracking-tight font-tabular">
                  {color.hex}
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-charcoal dark:text-ivory">{color.name}</h3>
                  <p className="mt-1 text-xs text-stone dark:text-sand-soft leading-relaxed">
                    {color.usage}
                  </p>
                </div>

                <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-1.5 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => onCopy(`var(${color.cssVar})`, `Variable ${color.cssVar} copiée`)}
                    className="flex items-center justify-between w-full text-stone dark:text-sand-soft hover:text-olive dark:hover:text-brass-pale transition-colors"
                  >
                    <span>Token v3</span>
                    <span className="font-semibold text-charcoal dark:text-ivory">{color.cssVar}</span>
                  </button>
                  <div className="flex items-center justify-between text-stone dark:text-sand-soft font-tabular">
                    <span>Sur ivoire</span>
                    <span className="font-semibold text-charcoal dark:text-ivory">{color.contrastOnIvory}</span>
                  </div>
                  <div className="flex items-center justify-between text-stone dark:text-sand-soft font-tabular">
                    <span>Sur nuit</span>
                    <span className="font-semibold text-charcoal dark:text-ivory">{color.contrastOnNight}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Règle d'or des couleurs nationales */}
        <div className="mt-10 rounded-xl border border-brass/45 bg-white dark:bg-walnut-surface p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-olive dark:text-olive-light" />
              <h3 className="text-sm font-bold text-charcoal dark:text-ivory">
                Règle d’or des couleurs nationales — Zéro collision rouge / vert
              </h3>
            </div>
            <span className="text-xs text-stone dark:text-sand-soft">
              Contraste WCAG AA/AAA vérifié sur papier ivoire #F8F4EC
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-burgundy dark:text-alert-soft">Rouge Royal · #7A1F2B</span>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">5.83:1</span>
              </div>
              <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                Réservé aux boutons d’action clés, échéances Arrêté 640.26 et alertes. Toujours posé sur ivoire ou blanc.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-olive dark:text-olive-light">Vert Atlas · #3B5B40</span>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">7.09:1</span>
              </div>
              <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                Réservé aux dossiers validés, conformité NARSA et fond Nuit Impériale. Jamais juxtaposé en texte sur fond rouge.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-brass-text dark:text-brass-pale">Or Zellige · #A68446</span>
                <span className="text-[11px] font-mono text-stone dark:text-sand-soft">4.66:1 (texte)</span>
              </div>
              <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                Sert de tampon visuel entre les neutres ivoire et les couleurs régaliennes (bordures 1 px, séparateurs, badges d’authenticité).
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
