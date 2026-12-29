import { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import {
  BUTTONS_HTML_SNIPPET,
  CARD_HTML_SNIPPET,
  CSS_VARIABLES_SNIPPET,
  type LogoMotif,
  TAILWIND_V3_CONFIG_SNIPPET,
  TAILWIND_V4_TOKENS_SNIPPET,
  buildCompactBadgeSvg,
  buildFaviconSvg,
  buildFullLogoSvg,
} from '../data/codeSnippets';
import { PALETTE_CHANGELOG } from '../data/moroccoData';

interface CodeExportSectionProps {
  motif: LogoMotif;
  onCopy: (text: string, label: string) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
}

type CodeTab =
  | 'tokens-v4'
  | 'tokens-v3'
  | 'css-vars'
  | 'svg-full'
  | 'svg-dark'
  | 'svg-badge'
  | 'svg-favicon'
  | 'buttons'
  | 'cards';

export function CodeExportSection({
  motif,
  onCopy,
  onDownload,
}: CodeExportSectionProps) {
  const [activeTab, setActiveTab] = useState<CodeTab>('tokens-v4');

  const tabs: { id: CodeTab; label: string; filename: string; mime: string; content: string }[] = [
    {
      id: 'tokens-v4',
      label: 'Tailwind v4',
      filename: 'blakty-tokens-v3.css',
      mime: 'text/css',
      content: TAILWIND_V4_TOKENS_SNIPPET,
    },
    {
      id: 'tokens-v3',
      label: 'Tailwind v3 Config',
      filename: 'tailwind.config.js',
      mime: 'text/javascript',
      content: TAILWIND_V3_CONFIG_SNIPPET,
    },
    {
      id: 'css-vars',
      label: 'Variables CSS',
      filename: 'blakty-variables-v3.css',
      mime: 'text/css',
      content: CSS_VARIABLES_SNIPPET,
    },
    {
      id: 'svg-full',
      label: 'SVG Clair',
      filename: `blakty-logo-complet-${motif}.svg`,
      mime: 'image/svg+xml',
      content: buildFullLogoSvg('light', motif),
    },
    {
      id: 'svg-dark',
      label: 'SVG Noyer Sombre',
      filename: `blakty-logo-noyer-${motif}.svg`,
      mime: 'image/svg+xml',
      content: buildFullLogoSvg('dark', motif),
    },
    {
      id: 'svg-badge',
      label: 'SVG Badge',
      filename: 'blakty-badge-compact.svg',
      mime: 'image/svg+xml',
      content: buildCompactBadgeSvg('light'),
    },
    {
      id: 'svg-favicon',
      label: 'SVG Favicon',
      filename: 'blakty-favicon-ma48.svg',
      mime: 'image/svg+xml',
      content: buildFaviconSvg('dark'),
    },
    {
      id: 'buttons',
      label: 'Boutons HTML',
      filename: 'blakty-buttons-v3.html',
      mime: 'text/html',
      content: BUTTONS_HTML_SNIPPET,
    },
    {
      id: 'cards',
      label: 'Carte HTML',
      filename: 'blakty-card-v3.html',
      mime: 'text/html',
      content: CARD_HTML_SNIPPET,
    },
  ];

  const current = tabs.find((t) => t.id === activeTab) ?? tabs[0];

  return (
    <section id="code" className="py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6 space-y-10">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
            05. Spécifications &amp; Export Code
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
            Tokens Tailwind v3 / v4, alias hérités et SVG prêts à déployer
          </h2>
          <p className="mt-3 text-base text-stone dark:text-sand-soft leading-relaxed">
            Les nouveaux tokens métier (--bk-*) coexistent proprement avec les anciens alias (--blakty-*) pour migrer blakty.ma et blakty.com sans aucune régression visuelle.
          </p>
        </div>

        <div className="rounded-xl border border-walnut-border bg-walnut overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-walnut-border bg-walnut">
            <div className="flex flex-wrap items-center gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-olive text-white'
                      : 'text-sand-soft hover:text-ivory hover:bg-walnut-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onCopy(current.content, `${current.label} copié`)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ivory bg-walnut-surface hover:bg-olive-deep border border-walnut-border rounded-md transition-colors whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" />
                Copier
              </button>
              <button
                type="button"
                onClick={() => onDownload(current.content, current.filename, current.mime)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-walnut bg-ivory hover:bg-sand-border rounded-md transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                Télécharger
              </button>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-walnut-border/80 flex items-center justify-between text-xs font-mono text-brass-pale">
            <span>{current.filename}</span>
            <span>{current.content.split('\n').length} lignes</span>
          </div>

          <pre className="p-5 sm:p-6 overflow-x-auto code-scroll text-xs sm:text-sm leading-relaxed font-mono text-ivory-sage max-h-[460px]">
            <code>{current.content}</code>
          </pre>
        </div>

        {/* Changelog rapide v1 -> v2 */}
        <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6">
          <h3 className="text-base font-bold text-charcoal dark:text-ivory mb-5">
            Journal des versions de la charte (Migration sans rupture)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PALETTE_CHANGELOG.map((entry) => (
              <div
                key={entry.version}
                className="p-5 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs font-mono font-bold text-olive dark:text-olive-light">
                    {entry.version} · {entry.title}
                  </span>
                  <span className="text-[11px] text-stone dark:text-sand-soft whitespace-nowrap">
                    {entry.date}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-stone dark:text-sand-soft leading-relaxed list-disc ps-4">
                  {entry.changes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
