import { Check, Plus, Wrench } from 'lucide-react';
import { ACCESSORIES_CATALOG } from '../data/catalog';

interface AccessoriesSectionProps {
  selectedIds: string[];
  onToggleAccessory: (id: string) => void;
}

const MATERIAL_IMG = '/src/assets/images/blakty_material_aluminum_1798467505180.jpg';

export function AccessoriesSection({
  selectedIds,
  onToggleAccessory,
}: AccessoriesSectionProps) {
  return (
    <section id="accessoires" className="py-16 lg:py-20 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brass-text dark:text-brass-pale mb-2">
              E-Shop Accessoires Automobiles
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-charcoal dark:text-ivory text-balance">
              Fixations &amp; cadres conçus pour une pose propre
            </h2>
          </div>
          <p className="text-sm text-stone dark:text-sand-soft max-w-md">
            Ajoutez directement vos accessoires à votre récapitulatif de commande sans quitter la page.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {ACCESSORIES_CATALOG.map((item) => {
            const added = selectedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div>
                  <div className="aspect-[4/3] bg-sand dark:bg-walnut relative overflow-hidden border-b border-sand-border dark:border-walnut-border">
                    <img
                      src={MATERIAL_IMG}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-walnut/70 via-transparent to-transparent" />
                    <div className="absolute bottom-3 start-4 end-4 flex items-center justify-between text-xs text-ivory">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Wrench className="h-3.5 w-3.5 text-brass-pale" />
                        {item.category}
                      </span>
                      {item.badge && (
                        <span className="px-2 py-0.5 rounded bg-brass text-walnut font-semibold text-[11px]">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5">
                    <h3 className="text-base font-bold text-charcoal dark:text-ivory">
                      {item.name}
                    </h3>
                    <p className="mt-2 text-xs text-stone dark:text-sand-soft leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-sand dark:border-walnut-border flex items-center justify-between gap-3">
                  <span className="font-mono text-lg font-extrabold text-charcoal dark:text-ivory font-tabular">
                    {item.priceDh} DH
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleAccessory(item.id)}
                    className={`h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      added
                        ? 'bg-olive text-white'
                        : 'bg-ivory dark:bg-walnut text-charcoal dark:text-ivory border border-sand-strong dark:border-walnut-border hover:border-olive'
                    }`}
                  >
                    {added ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {added ? 'Ajouté au panier' : 'Ajouter'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
