import { useRef } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { CartItem } from '../types/order';
import { useModalA11y } from '../hooks/useModalA11y';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onCrossSellPlate: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onCrossSellPlate,
  onCheckout,
}: CartDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useModalA11y({
    isOpen: open,
    onClose,
    containerRef: drawerRef,
    initialFocusRef: closeBtnRef,
  });

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.priceDh * item.quantity, 0);
  const suppliers = Array.from(new Set(items.map((i) => i.supplierName)));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-walnut/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Panier d’accessoires"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="w-full max-w-md bg-ivory dark:bg-walnut text-charcoal dark:text-ivory h-full flex flex-col border-s border-brass/40 shadow-2xl focus-visible:outline-none"
      >
        {/* En-tête panier */}
        <div className="px-6 py-4 bg-white dark:bg-walnut-surface border-b border-sand-border dark:border-walnut-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-olive dark:text-olive-light" />
            <h3 className="text-base font-bold">
              Panier ({items.reduce((s, i) => s + i.quantity, 0)})
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer le panier"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-sand dark:hover:bg-walnut focus-ring"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Liste des articles */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <ShoppingBag className="h-10 w-10 text-brass mx-auto opacity-70" />
              <p className="text-sm font-semibold">Votre panier d’accessoires est vide</p>
              <p className="text-xs text-stone dark:text-sand-soft">
                Ajoutez des supports, rivets ou étuis Carte Grise pour accompagner vos plaques homologuées.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="p-3.5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex gap-3.5"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-16 w-20 object-cover rounded-lg border border-sand-border shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold leading-snug line-clamp-2">{item.name}</p>
                  <p className="text-[11px] text-brass-text dark:text-brass-pale mt-0.5">
                    Expédié par {item.supplierName}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center border border-sand-strong dark:border-walnut-border rounded-md bg-ivory dark:bg-walnut">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, -1)}
                        aria-label="Réduire la quantité"
                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 flex items-center justify-center hover:bg-sand-border dark:hover:bg-walnut-border"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-mono font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, 1)}
                        aria-label="Augmenter la quantité"
                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:h-8 sm:w-8 flex items-center justify-center hover:bg-sand-border dark:hover:bg-walnut-border"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2">
                      <span className="font-mono text-sm font-bold">{item.priceDh * item.quantity} DH</span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        aria-label="Retirer du panier"
                        className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:p-1.5 inline-flex items-center justify-center text-stone hover:text-burgundy"
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Cross-selling automatique plaques */}
          <div className="p-4 rounded-xl bg-walnut text-ivory border border-brass/50 space-y-2.5">
            <p className="text-[11px] font-mono uppercase tracking-wider text-brass-pale">
              Association recommandée
            </p>
            <p className="text-sm font-bold leading-snug">
              Paire de plaques homologuées MA (520 × 110 mm) — 189 DH
            </p>
            <p className="text-xs text-sand-soft">
              Conformité Arrêté n° 640.26 pour la circulation internationale dès le 31/12/2026.
            </p>
            <button
              type="button"
              onClick={onCrossSellPlate}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-walnut bg-ivory hover:bg-sand-border rounded-lg transition-colors"
            >
              Configurer mes plaques
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Pied de panier */}
        <div className="p-6 bg-white dark:bg-walnut-surface border-t border-sand-border dark:border-walnut-border space-y-3">
          {suppliers.length > 0 && (
            <p className="text-[11px] text-stone dark:text-sand-soft flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-olive shrink-0" />
              {suppliers.length} colis fournisseur{suppliers.length > 1 ? 's' : ''} · COD 48h partout au Maroc
            </p>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-semibold">Sous-total accessoires TTC</span>
            <span className="font-mono text-2xl font-extrabold text-burgundy font-tabular">
              {subtotal} DH
            </span>
          </div>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={onCheckout}
            className="w-full h-11 px-5 text-sm font-semibold text-white bg-burgundy hover:bg-burgundy-dark disabled:bg-sand-strong disabled:cursor-not-allowed rounded-lg transition-colors"
          >
            Valider mon panier avec ma commande
          </button>
        </div>
      </div>
    </div>
  );
}
