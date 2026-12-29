import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSearch,
  Lock,
  PackageSearch,
  Scale,
} from 'lucide-react';
import {
  ACCESSORY_RESEARCH_MATRIX,
  KYC_SERVER_SECURITY_SPEC,
  LEGACY_AUDIT_FINDINGS,
  REGULATORY_JSON_EXPORT,
  REGULATORY_SOURCES,
  REGULATORY_VERSION,
} from '../data/regulatoryData';

interface ComplianceAuditSectionProps {
  onDownload: (content: string, filename: string, mime?: string) => void;
}

type AuditTab = 'sources' | 'audit' | 'research' | 'security';

export function ComplianceAuditSection({
  onDownload,
}: ComplianceAuditSectionProps) {
  const [tab, setTab] = useState<AuditTab>('sources');

  return (
    <section
      id="conformite"
      className="py-14 lg:py-18 border-t border-sand-border dark:border-walnut-border bg-sand/55 dark:bg-walnut"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
              Transparence Institutionnelle &amp; Gouvernance
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
              Registre réglementaire, audit &amp; sécurité KYC
            </h2>
            <p className="mt-1.5 text-sm text-stone dark:text-sand-soft">
              BLAKTY est une plateforme commerciale privée indépendante : aucune affiliation publique n’est revendiquée et toute donnée non corroborée est marquée [NON VÉRIFIÉ / À VALIDER].
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onDownload(
                REGULATORY_JSON_EXPORT,
                `blakty-regulatory-data-${REGULATORY_VERSION}.json`,
                'application/json'
              )
            }
            className="h-10 px-4 rounded-lg border border-brass/60 bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory text-xs font-semibold inline-flex items-center gap-2 self-start lg:self-auto hover:border-burgundy whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
            Télécharger JSON réglementaire
          </button>
        </div>

        {/* Onglets */}
        <div className="flex flex-wrap gap-2">
          {([
            { id: 'sources' as const, label: 'Sources officielles', icon: Scale },
            { id: 'audit' as const, label: 'Audit blakty.com', icon: FileSearch },
            { id: 'research' as const, label: 'Étude accessoires P0–P2', icon: PackageSearch },
            { id: 'security' as const, label: 'Sécurité KYC serveur', icon: Lock },
          ]).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                  active
                    ? 'bg-burgundy text-ivory border-burgundy'
                    : 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory border-sand-border dark:border-walnut-border hover:border-brass'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Contenu */}
        {tab === 'sources' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {REGULATORY_SOURCES.map((src) => (
              <article
                key={src.id}
                className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-charcoal dark:text-ivory">
                    {src.title}
                  </h3>
                  <span
                    className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                      src.status === 'verified'
                        ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                        : 'bg-terracotta/15 text-terracotta dark:text-terracotta-pale border-terracotta/40'
                    }`}
                  >
                    {src.status === 'verified' ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        Vérifié
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-3 w-3" />
                        À valider
                      </>
                    )}
                  </span>
                </div>
                <p className="font-mono text-[11px] text-brass-text dark:text-brass-pale">
                  {src.reference} · {src.authority}
                </p>
                <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                  {src.scope}
                </p>
              </article>
            ))}
          </div>
        )}

        {tab === 'audit' && (
          <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start min-w-[640px]">
                <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Axe</th>
                    <th className="px-4 py-3 font-semibold">Observation</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 font-semibold">Recommandation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand dark:divide-walnut-border">
                  {LEGACY_AUDIT_FINDINGS.map((row) => (
                    <tr key={row.category}>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{row.category}</td>
                      <td className="px-4 py-3 text-stone dark:text-sand-soft">{row.observation}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold border ${
                            row.type === 'Vérifié'
                              ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                              : 'bg-terracotta/15 text-terracotta dark:text-terracotta-pale border-terracotta/40'
                          }`}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">{row.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'research' && (
          <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-start min-w-[760px]">
                <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Priorité</th>
                    <th className="px-4 py-3 font-semibold">SKU / Produit</th>
                    <th className="px-4 py-3 font-semibold">Fournisseur</th>
                    <th className="px-4 py-3 font-semibold text-end">Coût est.</th>
                    <th className="px-4 py-3 font-semibold text-end">Prix vente</th>
                    <th className="px-4 py-3 font-semibold text-end">Marge est.</th>
                    <th className="px-4 py-3 font-semibold">Conformité</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand dark:divide-walnut-border">
                  {ACCESSORY_RESEARCH_MATRIX.map((item) => (
                    <tr key={item.sku}>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded font-mono text-[11px] font-bold ${
                            item.priority === 'P0'
                              ? 'bg-burgundy text-ivory'
                              : item.priority === 'P1'
                                ? 'bg-terracotta/20 text-terracotta dark:text-terracotta-pale'
                                : 'bg-sand dark:bg-walnut text-stone dark:text-sand-soft'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{item.product}</p>
                        <p className="font-mono text-[11px] text-brass-text dark:text-brass-pale">{item.sku}</p>
                      </td>
                      <td className="px-4 py-3 text-stone dark:text-sand-soft">{item.supplierStatus}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums">{item.purchaseCostDh}</td>
                      <td className="px-4 py-3 text-end font-mono font-bold tabular-nums">{item.retailPriceDh} DH</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums text-olive dark:text-olive-light">{item.grossMarginEst}</td>
                      <td className="px-4 py-3 text-[11px]">{item.complianceStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'security' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {KYC_SERVER_SECURITY_SPEC.map((spec) => (
              <div
                key={spec.layer}
                className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-charcoal dark:text-ivory">
                    {spec.layer}
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 rounded text-[11px] font-semibold bg-brass/18 text-brass-text dark:text-brass-pale border border-brass/40">
                    {spec.status}
                  </span>
                </div>
                <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                  {spec.detail}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
