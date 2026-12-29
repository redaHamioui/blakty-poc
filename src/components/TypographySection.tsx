import { useState } from 'react';

export function TypographySection() {
  const [sampleText, setSampleText] = useState('Votre plaque homologuée livrée en 24h partout au Royaume.');
  const [samplePlate, setSamplePlate] = useState('48120');

  return (
    <section id="typographie" className="py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
            03. Système Typographique
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
            Rigueur documentaire UI &amp; géométrie d’emboutissage routier
          </h2>
          <p className="mt-3 text-base text-stone dark:text-sand-soft leading-relaxed">
            Plus Jakarta Sans (repli Inter) assure une lecture apaisée des formulaires et justificatifs, tandis que DIN 1451 / FE-Schrift et Cairo / Noto Sans Arabic reproduisent la précision officielle des plaques marocaines.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Famille UI */}
          <div className="lg:col-span-7 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-sand dark:border-walnut-border">
                <div>
                  <h3 className="text-lg font-bold text-charcoal dark:text-ivory">Plus Jakarta Sans / Inter</h3>
                  <p className="text-xs text-stone dark:text-sand-soft">Interface UI · En-têtes officiels · Documents KYC</p>
                </div>
                <span className="text-xs font-mono text-brass-text dark:text-brass-pale whitespace-nowrap">400 · 600 · 700 · 800</span>
              </div>

              <div className="my-6">
                <label htmlFor="ui-type-tester" className="block text-xs font-medium text-stone dark:text-sand-soft mb-2">
                  Tester en direct le rendu UI
                </label>
                <input
                  id="ui-type-tester"
                  type="text"
                  value={sampleText}
                  onChange={(e) => setSampleText(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-ivory dark:bg-walnut border border-sand-strong dark:border-walnut-border rounded-lg text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
                />
                <p className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory leading-snug">
                  {sampleText || 'BLAKTY — Plaques homologuées NARSA.'}
                </p>
              </div>
            </div>

            <div className="divide-y divide-sand dark:divide-walnut-border text-sm">
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-2xl font-extrabold tracking-tight text-charcoal dark:text-ivory">Titre H1</span>
                <span className="text-xs font-mono text-stone dark:text-sand-soft shrink-0">36–56 px · ExtraBold 800 · -0.02em</span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-xl font-bold tracking-tight text-charcoal dark:text-ivory">Titre H2 Section</span>
                <span className="text-xs font-mono text-stone dark:text-sand-soft shrink-0">24–36 px · Bold 700 · -0.015em</span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-base text-charcoal-soft dark:text-sand">Corps de texte documentaire (65–75 car.)</span>
                <span className="text-xs font-mono text-stone dark:text-sand-soft shrink-0">15–16 px · Regular 400 · 1.6</span>
              </div>
              <div className="py-3 flex items-baseline justify-between gap-4">
                <span className="text-xs font-mono font-semibold text-olive dark:text-olive-light font-tabular">Arrêté n° 640.26 · 520 × 110 mm</span>
                <span className="text-xs font-mono text-stone dark:text-sand-soft shrink-0">Tabular numerals · JetBrains Mono</span>
              </div>
            </div>
          </div>

          {/* Familles Plaque d'immatriculation sur Nuit Impériale */}
          <div className="lg:col-span-5 rounded-xl border border-brass/40 bg-walnut text-ivory p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-walnut-border">
                <div>
                  <h3 className="text-lg font-bold">DIN 1451 / FE-Schrift</h3>
                  <p className="text-xs text-sand-soft">Chiffres &amp; codes latins (substitut web : Barlow Condensed)</p>
                </div>
                <span className="text-xs font-mono text-brass-pale whitespace-nowrap">Plaques</span>
              </div>

              <div className="mt-6">
                <label htmlFor="plate-type-tester" className="block text-xs font-medium text-sand-soft mb-2">
                  Prévisualiser une séquence numérique
                </label>
                <input
                  id="plate-type-tester"
                  type="text"
                  maxLength={5}
                  value={samplePlate}
                  onChange={(e) => setSamplePlate(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  className="w-full h-10 px-3 text-sm font-mono bg-walnut-surface border border-walnut-border rounded-lg text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-brass"
                />
                <div className="mt-4 py-5 px-4 rounded-lg bg-white text-charcoal flex items-center justify-between border-2 border-brass">
                  <span className="font-plate text-5xl font-bold tracking-[0.06em] plate-emboss-text">
                    {samplePlate || '48120'}
                  </span>
                  <span className="h-10 w-[2px] bg-charcoal" aria-hidden="true" />
                  <span className="font-arabic-plate text-4xl font-extrabold" dir="rtl">
                    أ
                  </span>
                  <span className="h-8 w-[1.5px] bg-brass-text" aria-hidden="true" />
                  <span className="font-plate text-4xl font-bold">48</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-walnut-border">
              <h4 className="text-sm font-bold mb-1">Cairo / Noto Sans Arabic</h4>
              <p className="text-xs text-sand-soft mb-4">
                Séries arabes officielles sélectionnées pour leur lisibilité instantanée et leur fidélité d’emboutissage.
              </p>
              <div className="grid grid-cols-6 gap-2 text-center" dir="rtl">
                {['أ', 'ب', 'د', 'ه', 'و', 'ط'].map((glyph) => (
                  <div
                    key={glyph}
                    className="py-2 rounded-md bg-walnut-surface border border-walnut-border font-arabic-plate text-2xl font-bold text-ivory"
                  >
                    {glyph}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
