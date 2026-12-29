import { useMemo, useRef, useState } from 'react';
import { useModalA11y } from '../hooks/useModalA11y';
import {
  AlertCircle,
  Eye,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { DROPSHIPPING_PRODUCTS, ESHOP_CATEGORIES } from '../data/eshopData';
import { CommercialPricingConfig, getManagedPrice } from '../data/pricingConfig';
import { isCatalogProductPublishable } from '../lib/catalogueRules';
import { EshopProduct, ProductCategory } from '../types/order';

interface EshopSectionProps {
  pricingConfig: CommercialPricingConfig;
  onAddToCart: (product: EshopProduct, effectivePriceDh: number) => void;
  onJumpToPlateConfigurator: () => void;
  lang?: 'fr' | 'ar';
}

type SortOption = 'default' | 'price-asc' | 'price-desc' | 'available-first';

export function EshopSection({
  pricingConfig,
  onAddToCart,
  onJumpToPlateConfigurator,
  lang = 'fr',
}: EshopSectionProps) {
  const isAr = lang === 'ar';
  const [category, setCategory] = useState<'Tous' | ProductCategory>('Tous');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [activeProduct, setActiveProduct] = useState<EshopProduct | null>(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const modalRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useModalA11y({
    isOpen: Boolean(activeProduct),
    onClose: () => setActiveProduct(null),
    containerRef: modalRef,
    initialFocusRef: closeBtnRef,
  });

  const visibleProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = DROPSHIPPING_PRODUCTS.filter((p) => {
      if (!isCatalogProductPublishable(p)) return false;
      const managed = pricingConfig.items.find((i) => i.id === p.id);
      if (managed && !managed.active) return false;
      if (category !== 'Tous' && p.category !== category) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.nameAr ?? '').includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.supplier.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort(
        (a, b) =>
          getManagedPrice(pricingConfig, a.id, a.priceDh) -
          getManagedPrice(pricingConfig, b.id, b.priceDh)
      );
    } else if (sortBy === 'price-desc') {
      sorted.sort(
        (a, b) =>
          getManagedPrice(pricingConfig, b.id, b.priceDh) -
          getManagedPrice(pricingConfig, a.id, a.priceDh)
      );
    } else if (sortBy === 'available-first') {
      const rank = (a: EshopProduct) =>
        a.availability === 'available' ? 0 : a.availability === 'limited' ? 1 : 2;
      sorted.sort((a, b) => rank(a) - rank(b));
    }
    return sorted;
  }, [category, query, sortBy, pricingConfig]);

  const relatedProducts = useMemo(() => {
    if (!activeProduct) return [];
    return DROPSHIPPING_PRODUCTS.filter(
      (p) => p.id !== activeProduct.id && isCatalogProductPublishable(p)
    )
      .sort((a, b) =>
        a.category === activeProduct.category && b.category !== activeProduct.category
          ? -1
          : 1
      )
      .slice(0, 2);
  }, [activeProduct]);

  function openProduct(product: EshopProduct) {
    setActiveProduct(product);
    setActiveImgIdx(0);
  }

  function renderAvailabilityText(product: EshopProduct) {
    if (product.availability === 'planned') {
      return (
        <span className="text-[11px] font-medium text-terracotta dark:text-terracotta-pale">
          Catalogue prévu (hors stock)
        </span>
      );
    }
    if (product.availability === 'limited') {
      return (
        <span className="text-[11px] font-medium text-brass-text dark:text-brass-pale">
          Stock limité (démo)
        </span>
      );
    }
    return (
      <span className="text-[11px] font-medium text-olive dark:text-olive-light">
        Disponible (démo MVP)
      </span>
    );
  }

  function renderImageFallback(title: string) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-sand dark:bg-walnut text-brass-text dark:text-brass-pale text-center">
        <Package className="h-8 w-8 mb-2 opacity-70" />
        <span className="text-xs font-medium line-clamp-2">{title}</span>
      </div>
    );
  }

  const activeLivePrice = activeProduct
    ? getManagedPrice(pricingConfig, activeProduct.id, activeProduct.priceDh)
    : 0;

  return (
    <section id="accessoires" className="py-7 sm:py-9 lg:py-10 border-t border-sand-border dark:border-walnut-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
              {isAr ? 'إكسسوارات السيارات والتركيب' : 'Accessoires compatibles'}
            </h2>
            <p className="mt-1.5 text-sm text-stone dark:text-sand-soft">
              {isAr
                ? 'تثبيت اللوحات، حاملات الدراجات، ومستلزمات السلامة بأسعار واضحة بالدرهم.'
                : 'Fixations, transport et sécurité sélectionnés pour ne jamais masquer votre immatriculation.'}
            </p>
            <p className="mt-2 text-xs text-stone dark:text-sand-soft">
              {isAr
                ? 'كتالوج تجريبي فقط. لا تُعرض المنتجات الموسومة بغير المطابقة؛ وتبقى مطابقة المنتجات المعروضة غير معتمدة قانونياً.'
                : 'Catalogue de démonstration : les produits marqués non conformes sont exclus. Les références affichées ne constituent pas une certification juridique.'}
            </p>
          </div>
        </div>

        {/* Barre de filtrage, recherche et tri */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-brass-text absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'بحث: حامل دراجات، فيلم، سجاد، مثلث...'
                    : 'Rechercher : porte-vélos, film UV, tapis, rivets...'
                }
                aria-label="Rechercher un accessoire"
                className="w-full min-h-[44px] h-11 ps-10 pe-4 text-base sm:text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="eshop-sort" className="text-xs text-stone dark:text-sand-soft whitespace-nowrap">
                Trier :
              </label>
              <select
                id="eshop-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[44px] h-11 px-3 text-base sm:text-xs font-semibold rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-burgundy"
              >
                <option value="default">Pertinence</option>
                <option value="available-first">Disponibles d’abord</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ESHOP_CATEGORIES.map((cat) => {
              const active = category === cat;
              const count =
                cat === 'Tous'
                  ? DROPSHIPPING_PRODUCTS.filter(isCatalogProductPublishable).length
                  : DROPSHIPPING_PRODUCTS.filter(
                      (p) => isCatalogProductPublishable(p) && p.category === cat
                    ).length;
              if (count === 0 && cat !== 'Tous') return null;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] sm:min-h-[36px] px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-burgundy text-ivory border-burgundy'
                      : 'bg-white dark:bg-walnut-surface text-charcoal-soft dark:text-sand border-sand-border dark:border-walnut-border hover:border-brass'
                  }`}
                >
                  {cat} <span className="opacity-70 font-mono">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Grille catalogue uniforme 3 colonnes */}
        {visibleProducts.length === 0 ? (
          <div className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-charcoal dark:text-ivory">
              Aucun produit trouvé pour « {query} ».
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('Tous');
              }}
              className="text-xs font-semibold text-burgundy dark:text-brass-pale underline underline-offset-4"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {visibleProducts.map((product) => {
              const livePrice = getManagedPrice(pricingConfig, product.id, product.priceDh);
              const isPlanned = product.availability === 'planned';
              const imgSrc = product.images[0];
              const isBroken = failedImages[imgSrc];

              return (
                <article
                  key={product.id}
                  className="rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => openProduct(product)}
                      className="block w-full aspect-[4/3] bg-sand dark:bg-walnut relative overflow-hidden border-b border-sand-border dark:border-walnut-border group text-start"
                    >
                      {isBroken ? (
                        renderImageFallback(product.name)
                      ) : (
                        <img
                          src={imgSrc}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [imgSrc]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      <span className="absolute bottom-3 end-3 h-8 px-2.5 rounded-md bg-white/95 text-charcoal text-[11px] font-semibold inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                        <Eye className="h-3.5 w-3.5" />
                        Voir fiche
                      </span>
                    </button>

                    <div className="p-5 space-y-2">
                      <p className="text-[11px] text-brass-text dark:text-brass-pale font-medium flex flex-wrap items-center gap-1.5">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.supplier.sku}</span>
                      </p>

                      <button
                        type="button"
                        onClick={() => openProduct(product)}
                        className="text-start text-base font-bold text-charcoal dark:text-ivory hover:text-burgundy dark:hover:text-brass-pale transition-colors leading-snug"
                      >
                        {isAr && product.nameAr ? product.nameAr : product.name}
                      </button>

                      <p className="text-xs text-stone dark:text-sand-soft leading-relaxed">
                        {product.shortDescription}
                      </p>

                      {product.legalNote && (
                        <p className="pt-1 text-[11px] text-terracotta dark:text-terracotta-pale flex items-start gap-1.5 leading-snug">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          <span>Restriction réglementaire / note légale dans la fiche.</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-sand dark:border-walnut-border flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-xl font-extrabold text-charcoal dark:text-ivory font-tabular">
                        {isPlanned ? `Est. ${livePrice} DH` : `${livePrice} DH`}
                      </span>
                      <span className="block">{renderAvailabilityText(product)}</span>
                    </div>
                    {isPlanned ? (
                      <button
                        type="button"
                        onClick={() => openProduct(product)}
                        className="min-h-[44px] h-11 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal dark:text-ivory bg-sand dark:bg-walnut border border-sand-strong dark:border-walnut-border hover:border-burgundy rounded-lg transition-colors whitespace-nowrap"
                      >
                        Détails
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAddToCart(product, livePrice)}
                        className="min-h-[44px] h-11 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Ajouter
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fiche Produit Détaillée (Modal) */}
      {activeProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-walnut/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={activeProduct.name}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveProduct(null);
          }}
        >
          <div
            ref={modalRef}
            tabIndex={-1}
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-brass/50 bg-ivory dark:bg-walnut-surface text-charcoal dark:text-ivory shadow-2xl focus-visible:outline-none"
          >
            <div className="px-6 py-4 border-b border-sand-border dark:border-walnut-border bg-white dark:bg-walnut flex items-center justify-between sticky top-0 z-10">
              <div className="text-xs text-brass-text dark:text-brass-pale font-semibold">
                {activeProduct.category} · {activeProduct.supplier.sku}
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="Fermer la fiche produit"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-sand dark:hover:bg-walnut-surface focus-ring"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Galerie & produits compatibles */}
              <div className="lg:col-span-6 space-y-4">
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-sand-border dark:border-walnut-border bg-sand">
                  {failedImages[activeProduct.images[activeImgIdx] ?? activeProduct.images[0]] ? (
                    renderImageFallback(activeProduct.name)
                  ) : (
                    <img
                      src={activeProduct.images[activeImgIdx] ?? activeProduct.images[0]}
                      alt={activeProduct.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                {activeProduct.images.length > 1 && (
                  <div className="flex gap-2">
                    {activeProduct.images.map((src, idx) => (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setActiveImgIdx(idx)}
                        className={`w-20 aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors ${
                          activeImgIdx === idx ? 'border-burgundy' : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={src} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-sand-border dark:border-walnut-border space-y-2">
                  <p className="text-xs font-semibold text-brass-text dark:text-brass-pale">
                    Avis clients vérifiés
                  </p>
                  <p className="text-xs text-stone dark:text-sand-soft">
                    Aucun avis client réel vérifié n’est encore publié pour cette référence. BLAKTY n’affiche aucun avis fabriqué.
                  </p>
                </div>

                {relatedProducts.length > 0 && (
                  <div className="pt-4 border-t border-sand-border dark:border-walnut-border space-y-2.5">
                    <p className="text-xs font-semibold text-brass-text dark:text-brass-pale">
                      Produits complémentaires
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {relatedProducts.map((rel) => (
                        <button
                          key={rel.id}
                          type="button"
                          onClick={() => openProduct(rel)}
                          className="p-2.5 rounded-lg border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut hover:border-burgundy text-start transition-colors"
                        >
                          <p className="text-xs font-semibold line-clamp-1">{rel.name}</p>
                          <p className="text-[11px] font-mono text-brass-text dark:text-brass-pale">
                            {getManagedPrice(pricingConfig, rel.id, rel.priceDh)} DH
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Détails & Achat */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold leading-snug">{activeProduct.name}</h3>
                    {activeProduct.nameAr && (
                      <p className="text-sm text-stone dark:text-sand-soft font-arabic-plate mt-1" dir="rtl">
                        {activeProduct.nameAr}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-mono text-3xl font-extrabold text-burgundy dark:text-brass-pale font-tabular">
                      {activeProduct.availability === 'planned'
                        ? `Est. ${activeLivePrice} DH`
                        : `${activeLivePrice} DH`}{' '}
                      <span className="text-xs font-sans font-medium text-stone dark:text-sand-soft">TTC</span>
                    </p>
                    {renderAvailabilityText(activeProduct)}
                  </div>

                  <p className="text-sm text-stone dark:text-sand-soft leading-relaxed">
                    {activeProduct.fullDescription}
                  </p>

                  {activeProduct.legalNote && (
                    <div className="p-3.5 rounded-lg bg-terracotta/12 border border-terracotta/40 text-xs flex items-start gap-2.5 text-terracotta-deep dark:text-brass-pale">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Note légale &amp; restrictions</p>
                        <p className="mt-0.5 leading-relaxed">{activeProduct.legalNote}</p>
                      </div>
                    </div>
                  )}

                  <div className="p-3.5 rounded-lg bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-olive shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Compatibilité</p>
                      <p className="text-stone dark:text-sand-soft mt-0.5">{activeProduct.compatibilityNote}</p>
                    </div>
                  </div>

                  {activeProduct.installationRequirement && (
                    <div className="p-3.5 rounded-lg bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs flex items-start gap-2.5">
                      <Wrench className="h-4 w-4 text-brass-text shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Pose &amp; installation</p>
                        <p className="text-stone dark:text-sand-soft mt-0.5">{activeProduct.installationRequirement}</p>
                      </div>
                    </div>
                  )}

                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {activeProduct.specs.map((spec) => (
                      <li key={spec} className="p-2.5 rounded bg-white dark:bg-walnut border border-sand-border dark:border-walnut-border">
                        {spec}
                      </li>
                    ))}
                  </ul>

                  <p className="text-[11px] text-stone dark:text-sand-soft">
                    Approvisionnement : {activeProduct.supplier.name} · {activeProduct.supplier.stockStatus} · {activeProduct.supplier.dispatchDelay}.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-sand-border dark:border-walnut-border">
                  {activeProduct.availability === 'planned' ? (
                    <div className="p-3 rounded-lg bg-sand dark:bg-walnut border border-sand-strong dark:border-walnut-border text-xs text-stone dark:text-sand-soft text-center">
                      Référence prévue au catalogue — non disponible à la commande pour le moment.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onAddToCart(activeProduct, activeLivePrice);
                        setActiveProduct(null);
                      }}
                      className="w-full h-12 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-ivory bg-burgundy hover:bg-burgundy-dark rounded-lg transition-colors"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Ajouter au panier — {activeLivePrice} DH
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setActiveProduct(null);
                      onJumpToPlateConfigurator();
                    }}
                    className="w-full min-h-[44px] h-11 text-xs font-semibold text-olive dark:text-olive-light bg-white dark:bg-walnut border border-olive/35 rounded-lg hover:bg-olive/5 transition-colors"
                  >
                    {activeProduct.crossSellPlateNote} → Configurer ma plaque
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
