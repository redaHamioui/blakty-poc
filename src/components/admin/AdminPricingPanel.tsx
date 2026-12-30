import { useState } from 'react';
import {
  Check,
  Coins,
  History,
  Lock,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  CommercialPricingConfig,
  DEFAULT_PRICING_CONFIG,
  ManagedPriceItem,
  PriceCategory,
} from '../../data/pricingConfig';
import { AdminAuditEntry } from '../../types/order';

interface AdminPricingPanelProps {
  pricingConfig: CommercialPricingConfig;
  onSavePricing: (next: CommercialPricingConfig) => void;
  onAddAuditLog: (entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_LABELS: Record<PriceCategory, string> = {
  plate: 'Plaques d’immatriculation',
  accessory: 'Accessoires & Upsells E-Shop',
  delivery: 'Frais de livraison par zone',
};

export function AdminPricingPanel({
  pricingConfig,
  onSavePricing,
  onAddAuditLog,
  onNotify,
}: AdminPricingPanelProps) {
  const [filterCat, setFilterCat] = useState<'all' | PriceCategory>('all');
  const [draftItems, setDraftItems] = useState<ManagedPriceItem[]>(pricingConfig.items);
  const [effectiveDate, setEffectiveDate] = useState(pricingConfig.effectiveDate);
  const [vol10, setVol10] = useState(pricingConfig.volumeDiscount10Pct);
  const [vol50, setVol50] = useState(pricingConfig.volumeDiscount50Pct);
  const [savedFlag, setSavedFlag] = useState(false);

  const visibleItems =
    filterCat === 'all'
      ? draftItems
      : draftItems.filter((i) => i.category === filterCat);

  function updateItem(id: string, patch: Partial<ManagedPriceItem>) {
    setSavedFlag(false);
    setDraftItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleSaveAll() {
    const timestamp = `${new Date().toLocaleDateString('fr-FR')} · ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    const newHistory = [...pricingConfig.history];

    let changedCount = 0;
    for (const nextItem of draftItems) {
      const prevItem = pricingConfig.items.find((i) => i.id === nextItem.id);
      if (!prevItem) continue;
      const oldTotal = prevItem.basePriceDh + prevItem.surchargeDh;
      const newTotal = nextItem.basePriceDh + nextItem.surchargeDh;
      if (oldTotal !== newTotal || prevItem.active !== nextItem.active) {
        changedCount += 1;
        newHistory.unshift({
          id: `PRC-${Math.floor(100 + Math.random() * 899)}`,
          timestamp,
          effectiveDate,
          actor: 'Admin BLAKTY',
          itemId: nextItem.id,
          itemLabel: nextItem.label,
          oldTotalDh: oldTotal,
          newTotalDh: newTotal,
        });
      }
    }

    onSavePricing({
      ...pricingConfig,
      effectiveDate,
      volumeDiscount10Pct: vol10,
      volumeDiscount50Pct: vol50,
      items: draftItems,
      history: newHistory.slice(0, 30),
    });

    onAddAuditLog({
      actor: 'Admin BLAKTY',
      action: 'Mise à jour grille tarifaire',
      target: `${changedCount} ligne(s)`,
      details: `Date d’effet : ${effectiveDate}. Remises B2B : -${vol10}% (10+) / -${vol50}% (50+). Commandes existantes verrouillées.`,
      severity: 'warning',
    });

    setSavedFlag(true);
    onNotify(
      changedCount > 0
        ? `Grille enregistrée (${changedCount} modification(s)) — active en direct`
        : 'Grille tarifaire enregistrée'
    );
  }

  function handleResetDefaults() {
    setDraftItems(DEFAULT_PRICING_CONFIG.items);
    setEffectiveDate(DEFAULT_PRICING_CONFIG.effectiveDate);
    setVol10(DEFAULT_PRICING_CONFIG.volumeDiscount10Pct);
    setVol50(DEFAULT_PRICING_CONFIG.volumeDiscount50Pct);
    setSavedFlag(false);
    onNotify('Valeurs par défaut restaurées (cliquez Enregistrer pour appliquer)');
  }

  return (
    <div className="space-y-6">
      {/* Bandeau d'information gouvernance */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-brass/55 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-bold inline-flex items-center gap-2 text-charcoal dark:text-ivory">
            <Coins className="h-4 w-4 text-burgundy dark:text-brass-pale" />
            Administration → Paramètres Commerciaux → Gestion des Prix
          </h2>
          <p className="text-xs text-stone dark:text-sand-soft max-w-2xl">
            Toute modification est immédiatement reflétée dans le Configurateur, l’E-Shop et le Tunnel de commande. Les commandes déjà passées conservent leur tarif historique verrouillé (aucune rétroactivité).
          </p>
          <p className="text-[11px] font-medium text-brass-text dark:text-brass-pale inline-flex items-center gap-1.5">
            <Lock className="h-3 w-3" />
            Devise : <strong>MAD (DH TTC)</strong> · Note MVP : en production, le calcul final s’exécute côté serveur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="h-10 px-3.5 rounded-lg border border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            className="h-10 px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold inline-flex items-center gap-1.5"
          >
            {savedFlag ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {savedFlag ? 'Enregistré' : 'Enregistrer la grille'}
          </button>
        </div>
      </div>

      {/* Paramètres globaux : Date d'effet & Remises volume */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1.5">
            Date d’effet de la grille
          </label>
          <input
            type="date"
            value={effectiveDate}
            onChange={(e) => {
              setEffectiveDate(e.target.value);
              setSavedFlag(false);
            }}
            className="w-full h-10 px-3 font-mono text-xs rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
          />
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1.5">
            Remise volume 10+ unités (%)
          </label>
          <input
            type="number"
            min={0}
            max={50}
            value={vol10}
            onChange={(e) => {
              setVol10(Math.max(0, Math.min(50, Number(e.target.value) || 0)));
              setSavedFlag(false);
            }}
            className="w-full h-10 px-3 font-mono text-sm font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut tabular-nums"
          />
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <label className="block text-[11px] font-semibold text-stone dark:text-sand-soft mb-1.5">
            Remise volume 50+ unités (%)
          </label>
          <input
            type="number"
            min={0}
            max={60}
            value={vol50}
            onChange={(e) => {
              setVol50(Math.max(0, Math.min(60, Number(e.target.value) || 0)));
              setSavedFlag(false);
            }}
            className="w-full h-10 px-3 font-mono text-sm font-bold rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut tabular-nums"
          />
        </div>
      </div>

      {/* Filtre catégories */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'all' as const, label: `Tout (${draftItems.length})` },
          { id: 'plate' as const, label: 'Plaques' },
          { id: 'accessory' as const, label: 'Accessoires' },
          { id: 'delivery' as const, label: 'Livraison' },
        ]).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilterCat(c.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              filterCat === c.id
                ? 'bg-burgundy text-ivory border-burgundy'
                : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border text-charcoal dark:text-ivory'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Tableau d'édition centralisé */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start min-w-[680px]">
            <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
              <tr>
                <th className="px-4 py-3 font-semibold">Catégorie</th>
                <th className="px-4 py-3 font-semibold">Produit / Zone</th>
                <th className="px-4 py-3 font-semibold text-end">Prix base (DH)</th>
                <th className="px-4 py-3 font-semibold text-end">Supplément (DH)</th>
                <th className="px-4 py-3 font-semibold text-end">Final TTC</th>
                <th className="px-4 py-3 font-semibold text-center">Actif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {visibleItems.map((item) => {
                const finalPrice = item.basePriceDh + item.surchargeDh;
                return (
                  <tr
                    key={item.id}
                    className={item.active ? '' : 'opacity-55 bg-sand/40 dark:bg-walnut/40'}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-[11px] font-medium text-brass-text dark:text-brass-pale">
                      {CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-charcoal dark:text-ivory">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-stone dark:text-sand-soft">
                        {item.sublabel}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-end">
                      <input
                        type="number"
                        min={0}
                        value={item.basePriceDh}
                        onChange={(e) =>
                          updateItem(item.id, {
                            basePriceDh: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        aria-label={`Prix de base ${item.label}`}
                        className="w-24 h-8 px-2 text-end font-mono font-bold tabular-nums rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                    </td>
                    <td className="px-4 py-3 text-end">
                      <input
                        type="number"
                        min={0}
                        value={item.surchargeDh}
                        onChange={(e) =>
                          updateItem(item.id, {
                            surchargeDh: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        aria-label={`Supplément ${item.label}`}
                        className="w-20 h-8 px-2 text-end font-mono tabular-nums rounded border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                      />
                    </td>
                    <td className="px-4 py-3 text-end font-mono font-extrabold tabular-nums text-burgundy dark:text-brass-pale whitespace-nowrap">
                      {finalPrice} DH
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => updateItem(item.id, { active: !item.active })}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold border transition-colors ${
                          item.active
                            ? 'bg-olive text-ivory border-olive'
                            : 'bg-sand dark:bg-walnut text-stone dark:text-sand-soft border-sand-strong dark:border-walnut-border'
                        }`}
                      >
                        {item.active ? 'Actif' : 'Désactivé'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historique des modifications de prix */}
      <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-hidden">
        <div className="px-5 py-3.5 border-b border-sand dark:border-walnut-border flex items-center gap-2">
          <History className="h-4 w-4 text-brass-text dark:text-brass-pale" />
          <h3 className="text-sm font-bold">Historique des modifications tarifaires</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start min-w-[560px]">
            <thead className="bg-sand dark:bg-walnut text-stone dark:text-sand-soft uppercase text-[11px] tracking-wider">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Date saisie</th>
                <th className="px-4 py-2.5 font-semibold">Date d’effet</th>
                <th className="px-4 py-2.5 font-semibold">Ligne tarifaire</th>
                <th className="px-4 py-2.5 font-semibold text-end">Ancien</th>
                <th className="px-4 py-2.5 font-semibold text-end">Nouveau</th>
                <th className="px-4 py-2.5 font-semibold">Auteur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand dark:divide-walnut-border">
              {pricingConfig.history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{h.timestamp}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px]">{h.effectiveDate}</td>
                  <td className="px-4 py-2.5 font-semibold">{h.itemLabel}</td>
                  <td className="px-4 py-2.5 text-end font-mono tabular-nums text-stone">
                    {h.oldTotalDh} DH
                  </td>
                  <td className="px-4 py-2.5 text-end font-mono font-bold tabular-nums text-olive dark:text-olive-light">
                    {h.newTotalDh} DH
                  </td>
                  <td className="px-4 py-2.5">{h.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
