import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { useModalA11y } from './hooks/useModalA11y';
import {
  MapPin,
  Menu,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Store,
  Sun,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { BlaktyCompactBadge } from './components/BlaktyLogos';
import { Picture } from './components/ui/Picture';
import heroAvif640 from './assets/images/hero-worldwide-plates-640.avif';
import heroAvif1024 from './assets/images/hero-worldwide-plates-1024.avif';
import heroWebp640 from './assets/images/hero-worldwide-plates-640.webp';
import heroWebp1024 from './assets/images/hero-worldwide-plates-1024.webp';
import heroJpg1024 from './assets/images/hero-worldwide-plates-1024.jpg';
import { BlaktyFooter } from './components/BlaktyFooter';
import { InfoLegalModal, type InfoModalKey } from './components/InfoLegalModal';
import { CartDrawer } from './components/CartDrawer';
import { ActiveModal, HeaderModals } from './components/HeaderModals';
import { BrandToast } from './components/BrandToast';
import { createOrder, mapOrderRecordToCreatePayload } from './lib/api/orders';
import type { AuthUser } from './lib/adminApiClient';
import type { NetworkAuthUser } from './lib/partnerApiClient';
import type { WorkshopClaimPrefill } from './types/workshopListing';

const AdminAuthGate = lazy(() => import('./components/admin/AdminAuthGate').then((m) => ({ default: m.AdminAuthGate })));
const AdminSettingsPage = lazy(() => import('./components/admin/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })));
const PartnerOnboardingForm = lazy(() => import('./components/network/PartnerOnboardingForm').then((m) => ({ default: m.PartnerOnboardingForm })));
const PartnerPortalPage = lazy(() => import('./components/network/PartnerPortalPage').then((m) => ({ default: m.PartnerPortalPage })));
const FindEngraverPage = lazy(() => import('./components/network/FindEngraverPage').then((m) => ({ default: m.FindEngraverPage })));
const CarteGriseWizard = lazy(() => import('./components/carteGrise/CarteGriseWizard').then((m) => ({ default: m.CarteGriseWizard })));
const MoroccoReferenceExplorer = lazy(() => import('./components/MoroccoReferenceExplorer').then((m) => ({ default: m.MoroccoReferenceExplorer })));
const EshopSection = lazy(() => import('./components/EshopSection').then((m) => ({ default: m.EshopSection })));
const TrackingPortalSection = lazy(() => import('./components/TrackingPortalSection').then((m) => ({ default: m.TrackingPortalSection })));

function RouteFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center p-8 text-stone text-sm">
      <div className="inline-flex items-center gap-3 rounded-xl border border-sand-border bg-white px-4 py-3 shadow-xs">
        <span className="h-3 w-3 rounded-full bg-burgundy animate-pulse" />
        <span>Chargement de l’espace BLAKTY…</span>
      </div>
    </div>
  );
}
import {
  ADMIN_INITIAL_ORDERS_EXTRA,
  INITIAL_AUDIT_LOGS,
} from './data/adminSchemas';
import { INITIAL_DEMO_ORDERS } from './data/catalog';
import { findRegionForPrefectureCode } from './data/moroccoRegionsHierarchy';
import {
  type CommercialPricingConfig,
  DEFAULT_PRICING_CONFIG,
  getManagedPrice,
} from './data/pricingConfig';
import { buildSeedTransactionsFromOrders } from './lib/payments';
import type {
  AdminAuditEntry,
  CartItem,
  EshopProduct,
  OrderRecord,
  PaymentTransaction,
  PlateConfig,
} from './types/order';

const STORAGE_KEY_ORDERS = 'blakty_orders_v3';
const STORAGE_KEY_TRANSACTIONS = 'blakty_transactions_v1';
const STORAGE_KEY_AUDIT = 'blakty_audit_v1';
const STORAGE_KEY_CART = 'blakty_cart_v1';
const STORAGE_KEY_PRICING = 'blakty_pricing_v1';

const DEFAULT_PLATE: PlateConfig = {
  format: 'car-front',
  specialKind: 'remorque',
  number: '48120',
  arabicLetter: 'أ',
  prefectureCode: 48,
  internationalBand: true,
  showRivets: true,
  quantityMode: 'pair',
  extraPairs: 0,
};

export default function App() {
  const [viewMode, setViewMode] = useState<'storefront' | 'admin' | 'partner' | 'onboarding' | 'discover'>(() => {
    if (typeof window === 'undefined') return 'storefront';
    if (window.location.pathname.startsWith('/admin')) return 'admin';
    if (window.location.pathname.startsWith('/graveur')) return 'partner';
    if (window.location.pathname.startsWith('/partenaires')) return 'onboarding';
    if (window.location.pathname.startsWith('/trouver-un-graveur')) return 'discover';
    return 'storefront';
  });
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(null);
  const [partnerToken, setPartnerToken] = useState<string | null>(null);
  const [partnerUser, setPartnerUser] = useState<NetworkAuthUser | null>(null);
  const [onboardingPrefill, setOnboardingPrefill] = useState<WorkshopClaimPrefill | null>(null);
  const [discoveryPick, setDiscoveryPick] = useState<{ city: string; partnerId: string } | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [lang, setLang] = useState<'fr' | 'ar'>('fr');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  useModalA11y({
    isOpen: mobileMenuOpen,
    onClose: () => setMobileMenuOpen(false),
    containerRef: mobileMenuRef,
  });
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [infoModal, setInfoModal] = useState<InfoModalKey>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [plateConfig, setPlateConfig] = useState<PlateConfig>(DEFAULT_PLATE);
  const [selectedRegionId, setSelectedRegionId] = useState<string>(
    () => findRegionForPrefectureCode(DEFAULT_PLATE.prefectureCode)?.id ?? 'oriental'
  );
  const [extraAccessoryIds, setExtraAccessoryIds] = useState<string[]>([]);

  const [pricingConfig, _setPricingConfig] = useState<CommercialPricingConfig>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_PRICING);
      if (saved) {
        const parsed = JSON.parse(saved) as CommercialPricingConfig;
        if (parsed && Array.isArray(parsed.items)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_PRICING_CONFIG;
  });

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_CART);
      if (saved) {
        const parsed = JSON.parse(saved) as CartItem[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_ORDERS);
      if (saved) {
        const parsed = JSON.parse(saved) as OrderRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [...ADMIN_INITIAL_ORDERS_EXTRA, ...INITIAL_DEMO_ORDERS];
  });

  const [transactions, setTransactions] = useState<PaymentTransaction[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
      if (saved) {
        const parsed = JSON.parse(saved) as PaymentTransaction[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return buildSeedTransactionsFromOrders([...ADMIN_INITIAL_ORDERS_EXTRA, ...INITIAL_DEMO_ORDERS]);
  });

  const [auditLogs, setAuditLogs] = useState<AdminAuditEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_AUDIT);
      if (saved) {
        const parsed = JSON.parse(saved) as AdminAuditEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return INITIAL_AUDIT_LOGS;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onPop = () => {
      const p = window.location.pathname;
      if (p.startsWith('/admin')) setViewMode('admin');
      else if (p.startsWith('/graveur')) setViewMode('partner');
      else if (p.startsWith('/partenaires')) setViewMode('onboarding');
      else if (p.startsWith('/trouver-un-graveur')) setViewMode('discover');
      else setViewMode('storefront');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_PRICING, JSON.stringify(pricingConfig));
    } catch {
      // Ignore quota
    }
  }, [pricingConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore quota
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
    } catch {
      // Ignore quota
    }
  }, [transactions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_AUDIT, JSON.stringify(auditLogs));
    } catch {
      // Ignore quota
    }
  }, [auditLogs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_CART, JSON.stringify(cartItems));
    } catch {
      // Ignore quota
    }
  }, [cartItems]);

  const isAr = lang === 'ar';
  const totalCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  function showToast(message: string) {
    setToast(message);
    window.clearTimeout((window as unknown as { __blaktyToast?: number }).__blaktyToast);
    (window as unknown as { __blaktyToast?: number }).__blaktyToast = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }

  function handleDownload(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Téléchargé : ${filename}`);
  }

  function scrollToCarteGrisePipeline() {
    setMobileMenuOpen(false);
    document.getElementById('parcours')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleAddToCart(product: EshopProduct, effectivePriceDh?: number) {
    const priceToUse = effectivePriceDh ?? getManagedPrice(pricingConfig, product.id, product.priceDh);
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id
            ? { ...i, quantity: i.quantity + 1, priceDh: priceToUse }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          priceDh: priceToUse,
          quantity: 1,
          image: product.images[0],
          supplierName: product.supplier.name,
          sku: product.supplier.sku,
        },
      ];
    });
    showToast(isAr ? `أُضيف إلى السلة: ${product.nameAr ?? product.name}` : `Ajouté au panier : ${product.name}`);
  }

  function handleUpdateCartQty(productId: string, delta: number) {
    setCartItems((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  }

  function handleRemoveCartItem(productId: string) {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  }

  function handleToggleExtraAccessory(id: string) {
    setExtraAccessoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function addAuditLog(entry: Omit<AdminAuditEntry, 'id' | 'timestamp'>) {
    const timestamp = `${new Date().toLocaleDateString('fr-FR')} · ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    const newEntry: AdminAuditEntry = {
      ...entry,
      id: `AUD-${Math.floor(200 + Math.random() * 799)}`,
      timestamp,
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  }

  function handleOrderCreated(order: OrderRecord, transaction: PaymentTransaction) {
    setOrders((prev) => [order, ...prev]);
    setTransactions((prev) => [transaction, ...prev]);
    setCartItems([]);
    // Additive dual-write to /api/orders; localStorage remains fallback if API fails
    void createOrder(mapOrderRecordToCreatePayload(order)).catch((err) => {
      console.error('Dual-write POST /api/orders failed (localStorage fallback kept):', err);
    });
    addAuditLog({
      actor: 'Parcours Client',
      action: 'Nouvelle commande',
      target: order.id,
      details: `${order.plate.number} | ${order.plate.arabicLetter} | ${order.plate.prefectureCode} (${order.customer.city}) — ${order.totalDh} DH · elig=${order.eligibilitySnapshot?.status ?? 'n/a'} · doc=${order.documentStatus ?? 'pending_upload'} · pay=${transaction.status}.`,
      severity: 'warning',
    });
  }

  function openAdminPanel() {
    window.history.pushState({}, '', '/admin/settings');
    setMobileMenuOpen(false);
    setViewMode('admin');
    window.scrollTo({ top: 0 });
  }

  function openPartnerPortal() {
    window.history.pushState({}, '', '/graveur');
    setMobileMenuOpen(false);
    setViewMode('partner');
    window.scrollTo({ top: 0 });
  }

  function openPartnerOnboarding(prefill: WorkshopClaimPrefill | null = null) {
    setOnboardingPrefill(prefill);
    window.history.pushState({}, '', '/partenaires');
    setMobileMenuOpen(false);
    setViewMode('onboarding');
    window.scrollTo({ top: 0 });
  }

  function openFindEngraver() {
    window.history.pushState({}, '', '/trouver-un-graveur');
    setMobileMenuOpen(false);
    setViewMode('discover');
    window.scrollTo({ top: 0 });
  }

  function backToStorefront() {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setViewMode('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const quotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (viewMode === 'discover') {
    return (
      <Suspense fallback={<RouteFallback />}>
        {quotaBanner}
        <FindEngraverPage
          plateConfig={plateConfig}
          lang={lang}
          darkMode={darkMode}
          onToggleLang={() => setLang((prev) => (prev === 'fr' ? 'ar' : 'fr'))}
          onBackToStore={backToStorefront}
          onOrderDirectBlakty={() => {
            backToStorefront();
            window.setTimeout(() => scrollToCarteGrisePipeline(), 120);
          }}
          onOrderWithPartner={(city, partnerId) => {
            setDiscoveryPick({ city, partnerId });
            backToStorefront();
            showToast(
              isAr
                ? 'تم حفظ اختيار الورشة — ستظهر في الخطوة 6 بعد رفع البطاقة الرمادية'
                : 'Atelier sélectionné — il sera proposé à l’étape 6 après import de votre carte grise'
            );
            window.setTimeout(() => scrollToCarteGrisePipeline(), 120);
          }}
          onClaimListing={(prefill) => openPartnerOnboarding(prefill)}
          onNotify={showToast}
        />
        <BrandToast message={toast} />
      </Suspense>
    );
  }

  if (viewMode === 'partner') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <PartnerPortalPage
          onBackToStore={backToStorefront}
          onOpenOnboarding={() => openPartnerOnboarding(null)}
          onNotify={showToast}
          lang={lang}
          initialToken={partnerToken}
          initialUser={partnerUser}
        />
        <BrandToast message={toast} />
      </Suspense>
    );
  }

  if (viewMode === 'onboarding') {
    return (
      <Suspense fallback={<RouteFallback />}>
        <PartnerOnboardingForm
          onBack={backToStorefront}
          initialPrefill={onboardingPrefill}
          onRegistered={(tk, usr) => {
            setPartnerToken(tk);
            setPartnerUser(usr);
            setOnboardingPrefill(null);
            showToast('Atelier inscrit (statut REGISTERED)');
          }}
          lang={lang}
        />
        <BrandToast message={toast} />
      </Suspense>
    );
  }

  if (viewMode === 'admin') {
    const backToStore = () => {
      if (window.location.pathname.startsWith('/admin')) {
        window.history.pushState({}, '', '/');
      }
      setViewMode('storefront');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    if (!adminToken || !adminUser) {
      return (
        <Suspense fallback={<RouteFallback />}>
          <AdminAuthGate
            onAuthenticated={(token, user) => {
              setAdminToken(token);
              setAdminUser(user);
            }}
            onBackToStore={backToStore}
          />
          <BrandToast message={toast} />
        </Suspense>
      );
    }
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminSettingsPage
          token={adminToken}
          user={adminUser}
          onLogout={() => {
            setAdminToken(null);
            setAdminUser(null);
            showToast('Session Back-Office fermée');
          }}
          onBackToStore={backToStore}
          onNotify={showToast}
        />
        <BrandToast message={toast} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory transition-colors duration-200 overflow-x-clip">
      {quotaBanner}
      {/* Navigation principale — fixée en permanence au défilement */}
      <header className="fixed top-0 inset-x-0 z-40 h-[calc(3.5rem+env(safe-area-inset-top))] lg:h-[calc(60px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] bg-ivory/95 dark:bg-walnut/95 backdrop-blur-md border-b border-sand-border dark:border-walnut-border shadow-[0_1px_8px_-2px_rgba(35,30,27,0.08)]">
        <div className="max-w-7xl h-full mx-auto px-2 sm:px-6 flex items-center justify-between gap-1 sm:gap-6">
          {/* Zone 1 : Marque */}
          <a
            href="#accueil"
            className="shrink-0 min-h-[44px] inline-flex items-center rounded-lg focus-ring"
            aria-label="BLAKTY — Accueil"
          >
            <BlaktyCompactBadge
              variant={darkMode ? 'dark' : 'light'}
              className="h-6 max-w-[96px] sm:max-w-none sm:h-[34px] w-auto"
            />
          </a>

          {/* Zone 2 : 5 liens essentiels */}
          <nav
            aria-label={isAr ? 'القائمة الرئيسية' : 'Navigation principale'}
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-charcoal-soft dark:text-sand"
          >
            <button
              type="button"
              onClick={scrollToCarteGrisePipeline}
              className="hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              {isAr ? 'البطاقة واللوحة' : 'Carte grise & Plaque'}
            </button>
            <a
              href="#accessoires"
              className="hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              {isAr ? 'إكسسوارات' : 'Accessoires'}
            </a>
            <a
              href="#suivi-portal"
              className="inline-flex items-center gap-1.5 hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              <User className="h-3.5 w-3.5 text-burgundy dark:text-sand-strong" />
              {isAr ? 'فضاء العميل' : 'Espace Client'}
            </a>
            <button
              type="button"
              onClick={() => setActiveModal('b2b')}
              className="hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              {isAr ? 'المهنيون' : 'Professionnels'}
            </button>
            <button
              type="button"
              onClick={openFindEngraver}
              className="hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              {isAr ? 'أقرب ورشة' : 'Trouver un graveur'}
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('contact')}
              className="hover:text-burgundy dark:hover:text-sand-strong transition-colors whitespace-nowrap shrink-0 rounded focus-ring"
            >
              {isAr ? 'اتصل بنا' : 'Contact'}
            </button>
          </nav>

          {/* Zone 3 : Utilitaires compacts (44px touch targets) */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openAdminPanel}
              aria-label={isAr ? 'إدارة الموقع' : 'Ouvrir l’espace administration'}
              className="hidden sm:inline-flex min-h-[44px] px-3 items-center gap-1.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold text-burgundy dark:text-brass-pale hover:border-burgundy transition-colors whitespace-nowrap focus-ring"
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>{isAr ? 'الإدارة' : 'Admin'}</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={isAr ? 'فتح السلة' : 'Ouvrir le panier'}
              className="min-h-[44px] min-w-[44px] p-1.5 sm:px-3 inline-flex items-center justify-center gap-0.5 sm:gap-1.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold hover:border-burgundy focus-ring"
            >
              <ShoppingBag className="h-4 w-4 text-burgundy dark:text-sand-strong shrink-0" />
              <span className="font-mono tabular-nums">{totalCartQty}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'fr' ? 'ar' : 'fr'))}
              aria-label={isAr ? 'Passer en français' : 'التبديل إلى العربية'}
              className="min-h-[44px] min-w-[44px] p-1.5 sm:px-3 inline-flex items-center justify-center rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold text-charcoal dark:text-sand-strong hover:border-burgundy whitespace-nowrap focus-ring"
            >
              {isAr ? 'FR' : 'AR'}
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Mode clair' : 'Mode sombre'}
              className="min-h-[44px] min-w-[44px] p-1.5 inline-flex items-center justify-center rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-charcoal dark:text-sand-strong focus-ring"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={isAr ? 'فتح القائمة' : 'Ouvrir le menu'}
              className="lg:hidden min-h-[44px] min-w-[44px] p-1.5 inline-flex items-center justify-center rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface focus-ring"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Menu mobile accessible avec verrouillage scroll, Escape et backdrop */}
        {mobileMenuOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-0 z-30 bg-walnut/50 backdrop-blur-[1px]"
            />
            <div
              id="mobile-nav-menu"
              ref={mobileMenuRef}
              role="dialog"
              aria-modal="true"
              aria-label={isAr ? 'القائمة الرئيسية' : 'Menu de navigation'}
              className="lg:hidden relative z-40 max-h-[calc(100svh-3.5rem-env(safe-area-inset-top))] overflow-y-auto bg-ivory dark:bg-walnut border-b border-sand-border dark:border-walnut-border px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-1 text-sm font-semibold shadow-lg"
            >
              <button
                type="button"
                onClick={scrollToCarteGrisePipeline}
                className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
              >
                {isAr ? 'البطاقة الرمادية واللوحة' : 'Carte grise & Plaque'}
              </button>
              <a
                href="#accessoires"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center min-h-[44px] px-2 rounded-lg hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
              >
                {isAr ? 'إكسسوارات' : 'Accessoires'}
              </a>
              <a
                href="#suivi-portal"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 min-h-[44px] px-2 rounded-lg hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
              >
                <User className="h-4 w-4 text-burgundy dark:text-sand-strong" />
                {isAr ? 'فضاء العميل وتتبع الطلب' : 'Espace Client & Suivi'}
              </a>
              <button
                type="button"
                onClick={() => {
                  setActiveModal('b2b');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
              >
                {isAr ? 'المهنيون' : 'Professionnels'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveModal('contact');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
              >
                {isAr ? 'اتصل بنا' : 'Contact'}
              </button>
              <div className="pt-2 mt-2 border-t border-sand-border dark:border-walnut-border space-y-1">
                <button
                  type="button"
                  onClick={openFindEngraver}
                  className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg text-burgundy dark:text-brass-pale hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
                >
                  {isAr ? 'ابحث عن ورشة قريبة' : 'Trouver un graveur proche'}
                </button>
                <button
                  type="button"
                  onClick={openPartnerPortal}
                  className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg text-charcoal-soft dark:text-sand hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
                >
                  {isAr ? 'فضاء الورشة (Graveur)' : 'Espace Graveur (Partenaires)'}
                </button>
                <button
                  type="button"
                  onClick={() => openPartnerOnboarding(null)}
                  className="flex items-center w-full min-h-[44px] text-start px-2 rounded-lg text-charcoal-soft dark:text-sand hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
                >
                  {isAr ? 'سجّل ورشتك مجاناً' : 'Devenir atelier partenaire'}
                </button>
                <button
                  type="button"
                  onClick={openAdminPanel}
                  className="flex items-center gap-2 w-full min-h-[44px] text-start px-2 rounded-lg text-burgundy dark:text-brass-pale hover:bg-sand/60 dark:hover:bg-walnut-surface focus-ring"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {isAr ? 'إدارة الطلبات والأسعار (Admin)' : 'Espace administration (Admin)'}
                </button>
              </div>
            </div>
          </>
        )}
      </header>

      <main id="accueil" className="pt-[calc(3.5rem+env(safe-area-inset-top))] lg:pt-[calc(60px+env(safe-area-inset-top))] mt-0">
        {/* Hero fluide sur mobile, 100% plein écran sur desktop avec fond de plaques subtil (z-0) */}
        <section className="relative overflow-hidden flex flex-col lg:min-h-[calc(100svh-60px)] border-b border-sand-border dark:border-walnut-border bg-gradient-to-b from-sand/90 via-ivory to-ivory dark:from-walnut-surface dark:via-walnut dark:to-walnut">
          {/* Fond décoratif pleine section (plaques embouties, faible opacité, non interactif) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          >
            <Picture
              avifSrcSet={`${heroAvif640} 640w, ${heroAvif1024} 1024w`}
              webpSrcSet={`${heroWebp640} 640w, ${heroWebp1024} 1024w`}
              src={heroJpg1024}
              sizes="100vw"
              width={1024}
              height={572}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              alt=""
              className="h-full w-full object-cover object-center opacity-[0.10] mix-blend-multiply saturate-[0.75] dark:opacity-[0.06] dark:mix-blend-luminosity"
            />
          </div>

          {/* Bandeau réglementaire Arrêté n° 640.26 — occupe sa hauteur naturelle */}
          {bannerVisible && (
            <div className="relative z-10 bg-burgundy text-ivory px-4 sm:px-6 py-2 text-xs">
              <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
                <p className="flex-1 text-center leading-tight">
                  {isAr ? (
                    <>
                      القرار الوزاري رقم 640.26 (الجريدة الرسمية رقم 7531 بتاريخ 3 غشت 2026): أجل 31/12/2026 يهمّ السير الدولي فقط؛ وداخل المغرب عند أول تفويت للمركبة.{' '}
                      <button
                        type="button"
                        onClick={scrollToCarteGrisePipeline}
                        className="underline underline-offset-2 font-semibold whitespace-nowrap"
                      >
                        استيراد البطاقة الرمادية
                      </button>
                    </>
                  ) : (
                    <>
                      Arrêté ministériel n° 640.26 (BO n° 7531 du 3 août 2026) : échéance du 31/12/2026 pour la circulation internationale uniquement ; au Maroc, remplacement lors de la prochaine mutation.{' '}
                      <button
                        type="button"
                        onClick={scrollToCarteGrisePipeline}
                        className="underline underline-offset-2 font-semibold whitespace-nowrap"
                      >
                        Importer ma carte grise
                      </button>
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setBannerVisible(false)}
                  aria-label={isAr ? 'إغلاق التنبيه' : 'Fermer l’information'}
                  className="min-h-[44px] min-w-[44px] -my-2 -me-2 inline-flex items-center justify-center rounded hover:bg-white/15 shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="relative z-10 flex-1 flex items-center">
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 lg:py-8 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
              <div className="lg:col-span-5 flex flex-col justify-start space-y-3 sm:space-y-4 min-w-0 pt-0 mt-0">
                <h1
                  className={`mt-0 pt-0 py-0 font-bold tracking-tight text-charcoal dark:text-ivory text-balance text-[clamp(2.25rem,3.2vw+0.75rem,3.75rem)] leading-[1.08] ${
                    isAr ? 'lg:leading-[1.15]' : ''
                  }`}
                >
                  {isAr
                    ? 'بطاقتك الرمادية، لوحتك، طلبك.'
                    : 'Votre carte grise, votre plaque, votre commande.'}
                </h1>

                <p className="text-sm sm:text-base text-stone dark:text-sand-soft leading-relaxed max-w-[44ch] text-pretty">
                  {isAr
                    ? 'ارفع وجهَي البطاقة الرمادية مرة واحدة. نستخرج ما هو مقروء بصدق، نتحقق من تطابق الجهة على خريطة المغرب الإدارية، ثم نحوّلك للطلب المباشر أو لورشة شريكة مفعّلة.'
                    : 'Importez votre carte grise recto/verso en toute confidentialité. Vérifiez les champs extraits, confirmez la région sur la carte administrative du Maroc, puis choisissez votre mode de réception.'}
                </p>

                <div className="flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2 min-[360px]:gap-3 pt-1 w-full min-w-0">
                  <button
                    type="button"
                    onClick={scrollToCarteGrisePipeline}
                    className="w-full min-[360px]:w-auto flex-auto sm:flex-none min-w-0 min-h-[46px] sm:min-h-[48px] bg-burgundy hover:bg-burgundy-dark border-2 border-transparent text-ivory font-semibold rounded-xl px-2.5 sm:px-5 py-2.5 sm:py-3 text-xs min-[360px]:text-[11px] sm:text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-1.5 min-[360px]:gap-1 sm:gap-2 whitespace-nowrap cursor-pointer focus-ring"
                  >
                    <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span>{isAr ? 'استيراد بطاقتي الرمادية' : 'Importer ma carte grise'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={openFindEngraver}
                    className="w-full min-[360px]:w-auto flex-auto sm:flex-none min-w-0 min-h-[46px] sm:min-h-[48px] bg-transparent border-2 border-walnut text-walnut dark:border-sand-soft dark:text-ivory font-semibold rounded-xl px-2.5 sm:px-5 py-2.5 sm:py-3 text-xs min-[360px]:text-[11px] sm:text-sm hover:bg-walnut hover:text-ivory dark:hover:bg-ivory dark:hover:text-walnut transition-all inline-flex items-center justify-center gap-1.5 min-[360px]:gap-1 sm:gap-2 whitespace-nowrap cursor-pointer focus-ring"
                  >
                    <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span>{isAr ? 'أقرب ورشة حفر' : 'Trouver un graveur proche'}</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 flex flex-col justify-start min-w-0 pt-0 mt-0">
                <div className="w-full">
                  <Suspense fallback={<RouteFallback />}>
                    <MoroccoReferenceExplorer lang={lang} />
                  </Suspense>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pipeline unique obligatoire en 6 étapes : Carte grise -> Revue -> Carte Maroc -> Titulaire/Demandeur -> Plaque -> Commande/Routage */}
        <Suspense fallback={<RouteFallback />}>
          <CarteGriseWizard
          basePlateConfig={plateConfig}
          onPlateConfigDerived={setPlateConfig}
          selectedRegionId={selectedRegionId}
          onSelectRegion={setSelectedRegionId}
          pricingConfig={pricingConfig}
          selectedExtraAccessoryIds={extraAccessoryIds}
          onToggleExtraAccessory={handleToggleExtraAccessory}
          cartItems={cartItems}
          onOrderCreated={handleOrderCreated}
          onOpenFindEngraver={openFindEngraver}
          onOpenPartnerPortal={openPartnerPortal}
          onOpenPartnerOnboarding={() => openPartnerOnboarding(null)}
          preferredPartnerPick={discoveryPick}
          onNotify={showToast}
          lang={lang}
        />
        </Suspense>

        {/* Accès réseau local & espace graveurs (sans contourner l'étape carte grise pour commander) */}
        <section
          id="reseau-local"
          aria-label={isAr ? 'شبكة الورشات المحلية' : 'Réseau local et ateliers partenaires'}
          className="py-7 sm:py-9 lg:py-10 border-b border-sand-border dark:border-walnut-border bg-sand/45 dark:bg-walnut-surface/45"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-bold text-brass-text dark:text-brass-pale">
                {isAr ? 'الشبكة المحلية للورشات' : 'Réseau local & ateliers'}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {isAr
                  ? 'خريطة الورشات منفصلة عن الخريطة الإدارية للمغرب'
                  : 'Trouvez un atelier près de chez vous ou rejoignez le réseau BLAKTY'}
              </h2>
              <p className="text-xs sm:text-sm text-stone dark:text-sand-soft">
                {isAr
                  ? 'يمكنكم تصفح الورشات القريبة مجاناً دون رفع البطاقة الرمادية، لكن تأكيد الطلب يتطلب دائماً استكمال مسار البطاقة الرمادية.'
                  : 'La consultation de la carte des ateliers est libre sans carte grise. Toute commande passe ensuite par votre dossier carte grise validé à l’étape 6.'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openFindEngraver}
                className="min-h-[44px] px-4 rounded-xl bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Store className="h-4 w-4" />
                {isAr ? 'خريطة الورشات' : 'Carte des graveurs'}
              </button>
              <button
                type="button"
                onClick={openPartnerPortal}
                className="min-h-[44px] px-4 rounded-xl border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface hover:border-burgundy text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <Wrench className="h-4 w-4 text-burgundy dark:text-brass-pale" />
                {isAr ? 'فضاء الورشة' : 'Espace Graveur'}
              </button>
              <button
                type="button"
                onClick={() => openPartnerOnboarding(null)}
                className="min-h-[44px] px-4 rounded-xl border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface hover:border-burgundy text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                {isAr ? 'تسجيل ورشة' : 'Devenir partenaire'}
              </button>
            </div>
          </div>
        </section>

        {/* Catalogue Accessoires */}
        <Suspense fallback={<RouteFallback />}>
          <EshopSection
            pricingConfig={pricingConfig}
            onAddToCart={handleAddToCart}
            onJumpToPlateConfigurator={scrollToCarteGrisePipeline}
            lang={lang}
          />

          {/* Suivi de commande & Espace Pro */}
          <TrackingPortalSection
            orders={orders}
            onOpenB2bModal={() => setActiveModal('b2b')}
            onNotify={showToast}
            onDownload={handleDownload}
          />
        </Suspense>
      </main>

      <BlaktyFooter
        darkMode={darkMode}
        motif="map"
        onStartJourney={scrollToCarteGrisePipeline}
        onOpenB2b={() => setActiveModal('b2b')}
        onOpenInfo={setInfoModal}
        onOpenAdmin={openAdminPanel}
        lang={lang}
      />

      <InfoLegalModal activeKey={infoModal} onClose={() => setInfoModal(null)} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onCrossSellPlate={() => {
          setCartOpen(false);
          scrollToCarteGrisePipeline();
        }}
        onCheckout={() => {
          setCartOpen(false);
          scrollToCarteGrisePipeline();
        }}
      />

      <HeaderModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        orders={orders}
        pricingConfig={pricingConfig}
        onB2bRequest={(summary) =>
          addAuditLog({
            actor: 'Portail BLAKTY PRO',
            action: 'Demande de devis B2B',
            target: 'B2B-LEAD',
            details: summary,
            severity: 'info',
          })
        }
        onNotify={showToast}
      />

      <BrandToast message={toast} />
    </div>
  );
}
