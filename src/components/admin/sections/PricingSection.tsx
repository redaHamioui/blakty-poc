/**
 * Admin server pricing configuration and audit history section.
 */
import { History, Save } from "lucide-react";
import type { ExtendedPricingConfig } from "../../../types/adminPlatform";

interface PricingSectionProps {
  pricing: ExtendedPricingConfig;
  setPricing: (next: ExtendedPricingConfig) => void;
  isAdmin: boolean;
  saving: boolean;
  onSavePricing: () => Promise<void>;
}

export function PricingSection({
  pricing,
  setPricing,
  isAdmin,
  saving,
  onSavePricing,
}: PricingSectionProps) {
  const handleSavePricing = onSavePricing;
  return (
    <>
          <div className="space-y-5">
            <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-brass/55 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-sm font-extrabold">
                  Tarification autoritaire serveur — Version v{pricing.version} ({pricing.currency})
                </h2>
                <p className="text-xs text-stone dark:text-sand-soft">
                  Aucun prix n’est modifiable rétroactivement : chaque commande conserve son snapshot figé et hashé.
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSavePricing()}
                  className="min-h-[42px] px-5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Enregistrement…' : 'Enregistrer la grille serveur'}
                </button>
              )}
            </div>

            {/* Dates d'effet + Pose Oujda */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Date d’effet début (effective_from)
                </label>
                <input
                  type="date"
                  disabled={!isAdmin}
                  value={pricing.effectiveFrom}
                  onChange={(e) => setPricing({ ...pricing, effectiveFrom: e.target.value })}
                  className="w-full h-9 px-2.5 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Date d’effet fin (effective_to)
                </label>
                <input
                  type="date"
                  disabled={!isAdmin}
                  value={pricing.effectiveTo ?? ''}
                  onChange={(e) => setPricing({ ...pricing, effectiveTo: e.target.value || null })}
                  className="w-full h-9 px-2.5 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1">
                  Pose Oujda (DH)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!isAdmin}
                  value={pricing.installationOujdaFeeDh}
                  onChange={(e) =>
                    setPricing({ ...pricing, installationOujdaFeeDh: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full h-9 px-2.5 font-mono text-xs font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut tabular-nums"
                />
              </div>
              <div className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex items-center justify-between">
                <span className="text-xs font-semibold">Pose Oujda active</span>
                <input
                  type="checkbox"
                  disabled={!isAdmin}
                  checked={pricing.installationOujdaActive}
                  onChange={(e) => setPricing({ ...pricing, installationOujdaActive: e.target.checked })}
                  className="h-4 w-4 accent-burgundy"
                />
              </div>
            </div>

            {/* Plaques voiture, moto & spéciales */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border">
                <h3 className="text-xs font-bold">Plaques Voiture, Moto &amp; Formats Spéciaux (DH TTC)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[640px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-3 py-2.5">Format</th>
                      <th className="px-3 py-2.5 text-end">Base (DH)</th>
                      <th className="px-3 py-2.5 text-end">Supplément finition (DH)</th>
                      <th className="px-3 py-2.5 text-end">Total TTC</th>
                      <th className="px-4 py-2.5 text-center">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.plates.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-2.5 uppercase font-mono text-[11px] text-brass-text dark:text-brass-pale">
                          {p.vehicleKind}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold">{p.label}</p>
                          <p className="text-[11px] text-stone dark:text-sand-soft">{p.sublabel}</p>
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <input
                            type="number"
                            min={0}
                            disabled={!isAdmin}
                            value={p.basePriceDh}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id ? { ...x, basePriceDh: Math.max(0, Number(e.target.value) || 0) } : x
                                ),
                              })
                            }
                            aria-label={`Prix base ${p.label}`}
                            className="w-24 h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-end">
                          <input
                            type="number"
                            min={0}
                            disabled={!isAdmin}
                            value={p.finishSurchargeDh}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id
                                    ? { ...x, finishSurchargeDh: Math.max(0, Number(e.target.value) || 0) }
                                    : x
                                ),
                              })
                            }
                            aria-label={`Supplément finition ${p.label}`}
                            className="w-20 h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-end font-mono font-bold text-burgundy dark:text-brass-pale">
                          {p.basePriceDh + p.finishSurchargeDh} DH
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            disabled={!isAdmin}
                            checked={p.active}
                            onChange={(e) =>
                              setPricing({
                                ...pricing,
                                plates: pricing.plates.map((x) =>
                                  x.id === p.id ? { ...x, active: e.target.checked } : x
                                ),
                              })
                            }
                            aria-label={`Activer ${p.label}`}
                            className="h-4 w-4 accent-olive"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Accessoires & Dropshipping (achat réf. / vente / bundles) */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border">
                <h3 className="text-xs font-bold">Accessoires, Dropshipping &amp; Bundles (achat réf. / vente)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[660px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">SKU</th>
                      <th className="px-3 py-2.5">Produit / Bundle</th>
                      <th className="px-3 py-2.5 text-end">Achat réf. (DH)</th>
                      <th className="px-3 py-2.5 text-end">Vente TTC (DH)</th>
                      <th className="px-3 py-2.5 text-end">Marge brute</th>
                      <th className="px-4 py-2.5 text-center">Actif</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.accessories.map((a) => {
                      const margin = a.salePriceDh - a.costRefDh;
                      return (
                        <tr key={a.id}>
                          <td className="px-4 py-2.5 font-mono text-[11px]">{a.sku}</td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold">
                              {a.label} {a.isBundle ? '· Bundle' : ''}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <input
                              type="number"
                              min={0}
                              disabled={!isAdmin}
                              value={a.costRefDh}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, costRefDh: Math.max(0, Number(e.target.value) || 0) } : x
                                  ),
                                })
                              }
                              className="w-20 h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-end">
                            <input
                              type="number"
                              min={0}
                              disabled={!isAdmin}
                              value={a.salePriceDh}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, salePriceDh: Math.max(0, Number(e.target.value) || 0) } : x
                                  ),
                                })
                              }
                              className="w-20 h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                            />
                          </td>
                          <td
                            className={`px-3 py-2.5 text-end font-mono font-semibold ${
                              margin >= 0 ? 'text-olive dark:text-olive-light' : 'text-burgundy'
                            }`}
                          >
                            {margin} DH
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            <input
                              type="checkbox"
                              disabled={!isAdmin}
                              checked={a.active}
                              onChange={(e) =>
                                setPricing({
                                  ...pricing,
                                  accessories: pricing.accessories.map((x) =>
                                    x.id === a.id ? { ...x, active: e.target.checked } : x
                                  ),
                                })
                              }
                              className="h-4 w-4 accent-olive"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Zones de livraison + B2B + Codes promo */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 space-y-3">
                <h3 className="text-xs font-bold">Zones de livraison &amp; délais</h3>
                {pricing.deliveryZones.map((z) => (
                  <div
                    key={z.id}
                    className="grid grid-cols-1 sm:grid-cols-[1fr_90px_110px_auto] gap-2 items-center border-b border-sand dark:border-walnut-border pb-2.5 last:border-b-0 last:pb-0 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{z.label}</p>
                      <p className="text-[11px] text-stone dark:text-sand-soft">{z.citiesHint}</p>
                    </div>
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={z.feeDh}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, feeDh: Math.max(0, Number(e.target.value) || 0) } : x
                          ),
                        })
                      }
                      aria-label={`Frais livraison ${z.label}`}
                      className="h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                    <input
                      type="text"
                      disabled={!isAdmin}
                      value={z.estimatedDelay}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, estimatedDelay: e.target.value } : x
                          ),
                        })
                      }
                      aria-label={`Délai ${z.label}`}
                      className="h-8 px-2 text-[11px] rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                    <input
                      type="checkbox"
                      disabled={!isAdmin}
                      checked={z.active}
                      onChange={(e) =>
                        setPricing({
                          ...pricing,
                          deliveryZones: pricing.deliveryZones.map((x) =>
                            x.id === z.id ? { ...x, active: e.target.checked } : x
                          ),
                        })
                      }
                      aria-label={`Activer zone ${z.label}`}
                      className="h-4 w-4 accent-olive"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border p-4 space-y-4">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold">Paliers Pro / B2B</h3>
                  {pricing.b2bTiers.map((t) => (
                    <div key={t.id} className="grid grid-cols-[1fr_76px_76px] gap-2 items-center text-xs">
                      <span className="font-medium truncate">{t.label}</span>
                      <input
                        type="number"
                        min={1}
                        disabled={!isAdmin}
                        value={t.minUnits}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            b2bTiers: pricing.b2bTiers.map((x) =>
                              x.id === t.id ? { ...x, minUnits: Math.max(1, Number(e.target.value) || 1) } : x
                            ),
                          })
                        }
                        aria-label={`Seuil unités ${t.label}`}
                        className="h-8 px-2 text-end font-mono rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                      <input
                        type="number"
                        min={0}
                        max={60}
                        disabled={!isAdmin}
                        value={t.discountPct}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            b2bTiers: pricing.b2bTiers.map((x) =>
                              x.id === t.id
                                ? { ...x, discountPct: Math.max(0, Math.min(60, Number(e.target.value) || 0)) }
                                : x
                            ),
                          })
                        }
                        aria-label={`Remise % ${t.label}`}
                        className="h-8 px-2 text-end font-mono font-bold rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-sand dark:border-walnut-border space-y-2.5">
                  <h3 className="text-xs font-bold">Codes promotionnels</h3>
                  {pricing.promoCodes.map((pr) => (
                    <div key={pr.id} className="grid grid-cols-[1fr_70px_auto] gap-2 items-center text-xs">
                      <span className="font-mono font-bold">
                        {pr.code}{' '}
                        <span className="font-sans font-normal text-[11px] text-stone dark:text-sand-soft">
                          ({pr.effectiveFrom} → {pr.effectiveTo})
                        </span>
                      </span>
                      <span className="font-mono font-semibold text-end">-{pr.discountPct}%</span>
                      <input
                        type="checkbox"
                        disabled={!isAdmin}
                        checked={pr.active}
                        onChange={(e) =>
                          setPricing({
                            ...pricing,
                            promoCodes: pricing.promoCodes.map((x) =>
                              x.id === pr.id ? { ...x, active: e.target.checked } : x
                            ),
                          })
                        }
                        aria-label={`Activer code ${pr.code}`}
                        className="h-4 w-4 accent-olive"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Historique tarifaire */}
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
              <div className="px-4 py-3 border-b border-sand dark:border-walnut-border flex items-center gap-2">
                <History className="h-4 w-4 text-brass-text" />
                <h3 className="text-xs font-bold">Historique &amp; audit des prix ({pricing.history.length})</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start min-w-[640px]">
                  <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-3 py-2.5">Auteur</th>
                      <th className="px-3 py-2.5">Ligne</th>
                      <th className="px-3 py-2.5">Ancien</th>
                      <th className="px-3 py-2.5">Nouveau</th>
                      <th className="px-4 py-2.5">Effet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand dark:divide-walnut-border">
                    {pricing.history.slice(0, 20).map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-2 font-mono text-[11px]">
                          {new Date(h.timestamp).toLocaleString('fr-FR')}
                        </td>
                        <td className="px-3 py-2">{h.actor}</td>
                        <td className="px-3 py-2 font-semibold">{h.targetLabel}</td>
                        <td className="px-3 py-2 font-mono text-stone dark:text-sand-soft">{h.previousValue}</td>
                        <td className="px-3 py-2 font-mono font-bold text-olive dark:text-olive-light">
                          {h.newValue}
                        </td>
                        <td className="px-4 py-2 font-mono text-[11px]">
                          {h.effectiveFrom}
                          {h.effectiveTo ? ` → ${h.effectiveTo}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
    </>
  );
}
