import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  PackageCheck,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Save,
  Star,
  Store,
  Tag,
  XCircle,
} from 'lucide-react';
import { partnerApi, type NetworkAuthUser } from '../../lib/partnerApiClient';
import { MOCK_PILOT_PARTNERS, NETWORK_STATUS_META } from '../../lib/partnerNetworkEngine';
import type {
  CommissionLedgerEntry,
  DispatchOfferRecord,
  NetworkOrderRecord,
  NetworkOrderStatus,
  PartnerRecord,
  PartnerReviewRecord,
  PartnerServiceFlag,
} from '../../types/partnerNetwork';
import { SecondaryHeader } from '../layout/SecondaryHeader';
import { ErrorState } from '../ui/ErrorState';
import { SkeletonCard } from '../ui/Skeleton';

interface PartnerPortalPageProps {
  onBackToStore: () => void;
  onOpenOnboarding: () => void;
  onNotify: (msg: string) => void;
  lang: 'fr' | 'ar';
  initialToken?: string | null;
  initialUser?: NetworkAuthUser | null;
}

type PortalTab = 'dashboard' | 'orders' | 'capacity' | 'catalogue' | 'location' | 'payouts' | 'profile';

function formatWaLink(rawPhone: string, message: string): string {
  let digits = rawPhone.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = `212${digits.slice(1)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function PartnerPortalPage({
  onBackToStore,
  onOpenOnboarding,
  onNotify,
  lang,
  initialToken = null,
  initialUser = null,
}: PartnerPortalPageProps) {
  const isAr = lang === 'ar';
  const [token, setToken] = useState<string | null>(initialToken);
  const [user, setUser] = useState<NetworkAuthUser | null>(initialUser);
  const [demoMode, setDemoMode] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<PortalTab>('dashboard');
  const [partner, setPartner] = useState<PartnerRecord | null>(null);
  const [stats, setStats] = useState<{
    pendingOffers: number;
    activeOrders: number;
    completedOrders: number;
    netRevenueDh: number;
    accruedFeesDh: number;
  } | null>(null);
  const [offers, setOffers] = useState<
    Array<
      DispatchOfferRecord & {
        city: string;
        plateFormat: string;
        quantityMode: string;
        fulfillmentService: PartnerServiceFlag;
      }
    >
  >([]);
  const [orders, setOrders] = useState<NetworkOrderRecord[]>([]);
  const [ledger, setLedger] = useState<CommissionLedgerEntry[]>([]);
  const [reviews, setReviews] = useState<PartnerReviewRecord[]>([]);
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});
  const [declineReasons, setDeclineReasons] = useState<Record<string, string>>({});
  const [disputeOpenFor, setDisputeOpenFor] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  async function refreshPortal(activeToken: string) {
    setLoading(true);
    setError(null);
    try {
      const [meRes, ofRes, orRes, lgRes] = await Promise.all([
        partnerApi.getPartnerMe(activeToken),
        partnerApi.getPartnerOffers(activeToken),
        partnerApi.getPartnerOrders(activeToken),
        partnerApi.getPartnerLedger(activeToken),
      ]);
      setPartner(meRes.partner);
      setStats(meRes.stats);
      setReviews(meRes.reviews);
      setOffers(ofRes.offers);
      setOrders(orRes.orders);
      setLedger(lgRes.entries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur chargement Espace Graveur.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) void refreshPortal(token);
  }, [token]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await partnerApi.loginNetwork(loginEmail, loginPass);
      if (res.user.role !== 'partner') {
        setAuthError('Ce compte n’est pas un compte atelier partenaire.');
        return;
      }
      setDemoMode(false);
      setToken(res.token);
      setUser(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Identifiants invalides.');
    }
  }

  async function handlePilotLogin(partnerId: string) {
    setAuthError(null);
    try {
      const res = await partnerApi.startPilotPartnerSession(partnerId);
      setDemoMode(res.demoMode);
      setToken(res.token);
      setUser(res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Mode pilote indisponible.');
    }
  }

  async function handleOfferAction(offerId: string, action: 'accept' | 'decline') {
    if (!token) return;
    try {
      const reason = declineReasons[offerId]?.trim() || 'Indisponible actuellement';
      const res = await partnerApi.respondToOffer(
        token,
        offerId,
        action,
        action === 'decline' ? reason : undefined
      );
      onNotify(
        action === 'accept'
          ? `Offre acceptée — commande ${res.order.id} assignée.`
          : res.cascadedOffer
            ? `Offre refusée — cascadée vers ${res.cascadedOffer.partnerTradeName}.`
            : 'Offre refusée (aucun autre atelier disponible).'
      );
      await refreshPortal(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action offre impossible.');
    }
  }

  async function handleOpenDispute(orderId: string) {
    if (!token || disputeReason.trim().length < 5) {
      setError(isAr ? 'اكتب سبباً واضحاً للنزاع (5 أحرف على الأقل).' : 'Précisez le motif du litige (5 caractères min).');
      return;
    }
    setError(null);
    try {
      await partnerApi.openDispute(token, orderId, disputeReason.trim());
      setDisputeOpenFor(null);
      setDisputeReason('');
      onNotify(isAr ? `تم فتح نزاع للطلب ${orderId}` : `Litige ouvert pour ${orderId}`);
      await refreshPortal(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ouverture de litige impossible.');
    }
  }

  async function handleOrderTransition(orderId: string, nextStatus: NetworkOrderStatus) {
    if (!token) return;
    try {
      const res = await partnerApi.transitionPartnerOrder(
        token,
        orderId,
        nextStatus,
        undefined,
        pinInputs[orderId]
      );
      onNotify(
        res.ledgerEntry
          ? `Commande ${orderId} terminée · commission verrouillée (${res.ledgerEntry.commissionAmountDh} DH)`
          : `Statut mis à jour : ${nextStatus}`
      );
      await refreshPortal(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transition refusée.');
    }
  }

  async function handleSavePartnerPatch(patch: Partial<PartnerRecord>) {
    if (!token) return;
    try {
      const res = await partnerApi.updatePartnerMe(token, patch);
      setPartner(res.partner);
      onNotify('Paramètres atelier enregistrés.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.');
    }
  }

  function countdownLabel(expiresAt: string) {
    const rem = Math.max(0, Math.floor((new Date(expiresAt).getTime() - tick) / 1000));
    const m = Math.floor(rem / 60);
    const s = rem % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-ivory dark:bg-walnut flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold text-burgundy dark:text-brass-pale">
              {isAr ? 'فضاء الورشة — BLAKTY' : 'Espace Graveur — BLAKTY'}
            </span>
            <button
              type="button"
              onClick={onBackToStore}
              className="min-h-[36px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border text-xs font-semibold inline-flex items-center gap-1"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isAr ? 'المتجر' : 'Boutique'}
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <h1 className="text-lg font-extrabold text-charcoal dark:text-ivory">
              {isAr ? 'تسجيل دخول الشريك' : 'Connexion atelier partenaire'}
            </h1>
            {authError && (
              <div role="alert" className="p-2.5 rounded-lg bg-burgundy/10 border border-burgundy/40 text-xs font-semibold text-burgundy">
                {authError}
              </div>
            )}
            <input type="email" required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="atelier@..." className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut text-sm" />
            <input type="password" required value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder={isAr ? 'كلمة المرور' : 'Mot de passe'} className="w-full min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut text-sm" />
            <button type="submit" className="w-full min-h-[44px] rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-sm font-bold">
              {isAr ? 'دخول' : 'Se connecter'}
            </button>
          </form>

          <div className="pt-4 border-t border-sand dark:border-walnut-border space-y-2">
            <p className="text-[11px] font-bold text-brass-text dark:text-brass-pale font-mono">
              MOCK_PILOT_DATA — {isAr ? 'دخول تجريبي سريع' : 'Accès pilote local (POC)'}
            </p>
            <div className="grid gap-1.5">
              {MOCK_PILOT_PARTNERS.filter((p) => p.status === 'ACTIVE_PARTNER').slice(0, 3).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => void handlePilotLogin(p.id)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-sand-border dark:border-walnut-border hover:border-burgundy text-start text-xs font-semibold flex items-center justify-between"
                >
                  <span className="truncate">{p.tradeName}</span>
                  <span className="text-[11px] text-stone shrink-0">{p.city}</span>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenOnboarding}
            className="w-full min-h-[40px] rounded-lg border border-burgundy/40 text-xs font-bold text-burgundy dark:text-brass-pale"
          >
            {isAr ? 'سجّل ورشتك مجاناً' : 'Inscrire un nouvel atelier (pilote gratuit)'}
          </button>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: PortalTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: isAr ? 'الملخص' : 'Résumé', icon: LayoutDashboard },
    { id: 'orders', label: isAr ? 'الطلبات' : 'Commandes', icon: PackageCheck },
    { id: 'capacity', label: isAr ? 'التوفر' : 'Capacité', icon: PauseCircle },
    { id: 'catalogue', label: isAr ? 'الأسعار' : 'Tarifs', icon: Tag },
    { id: 'location', label: isAr ? 'الموقع' : 'Zone', icon: MapPin },
    { id: 'payouts', label: isAr ? 'العمولات' : 'Paiements', icon: Coins },
    { id: 'profile', label: isAr ? 'التقييمات' : 'Profil', icon: Star },
  ];

  const openOffers = offers.filter((o) => o.status === 'OFFERED');

  return (
    <div className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory pb-10">
      <SecondaryHeader
        eyebrow={`Espace Graveur ${demoMode ? '· MOCK_PILOT_DATA' : ''}`}
        title={partner?.tradeName ?? user.displayName}
        actions={
          <>
            <button type="button" onClick={() => void refreshPortal(token)} aria-label="Actualiser" className="min-h-[44px] min-w-[44px] rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface inline-flex items-center justify-center focus-ring">
              <RefreshCw className="h-4 w-4" />
            </button>
            <button type="button" onClick={onBackToStore} className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold focus-ring">
              {isAr ? 'المتجر' : 'Boutique'}
            </button>
            <button type="button" onClick={() => { setToken(null); setUser(null); }} aria-label="Quitter" className="min-h-[44px] min-w-[44px] rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface inline-flex items-center justify-center text-burgundy focus-ring">
              <LogOut className="h-4 w-4" />
            </button>
          </>
        }
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4">
        {/* Scrollable mobile-first tabs */}
        <nav className="overflow-x-auto pb-1">
          <div className="flex items-center gap-1.5 min-w-max">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                    active
                      ? 'bg-burgundy text-ivory border-burgundy'
                      : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                  {t.id === 'orders' && openOffers.length > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-brass text-ivory text-[11px] font-mono">
                      {openOffers.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {error && <ErrorState message={error} onRetry={() => void refreshPortal(token)} />}

        {loading && !partner && <SkeletonCard count={4} />}

        {/* DASHBOARD */}
        {tab === 'dashboard' && partner && stats && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-stone dark:text-sand-soft">{isAr ? 'حالة الحساب' : 'Statut atelier'}</p>
                <p className="font-mono font-bold text-sm text-burgundy dark:text-brass-pale">{partner.status}</p>
              </div>
              <span className={`px-2.5 py-1 rounded text-xs font-bold border ${partner.dispatchPaused ? 'bg-terracotta/15 text-terracotta-deep border-terracotta/40' : 'bg-olive/15 text-olive border-olive/40'}`}>
                {partner.dispatchPaused ? (isAr ? 'متوقف مؤقتاً' : 'Dispatch en pause') : isAr ? 'متاح للطلبات' : 'Prêt à recevoir'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: isAr ? 'صافي الأرباح' : 'Revenu net', val: `${stats.netRevenueDh} DH` },
                { label: isAr ? 'الطلبات النشطة' : 'Commandes actives', val: `${stats.activeOrders}` },
                { label: isAr ? 'نسبة القبول' : 'Acceptation', val: `${partner.acceptanceRatePct}%` },
                { label: 'SLA', val: `${partner.slaOnTimePct}%` },
              ].map((m) => (
                <div key={m.label} className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                  <p className="text-[11px] text-stone dark:text-sand-soft">{m.label}</p>
                  <p className="text-xl font-extrabold font-mono mt-1">{m.val}</p>
                </div>
              ))}
            </div>

            {openOffers.length > 0 && (
              <div className="p-4 rounded-xl border border-brass/60 bg-brass/10 flex items-center justify-between gap-3">
                <p className="text-xs font-bold">
                  {openOffers.length} offre(s) en attente de réponse (TTL actif)
                </p>
                <button type="button" onClick={() => setTab('orders')} className="min-h-[36px] px-3 rounded-lg bg-burgundy text-ivory text-xs font-semibold">
                  Traiter
                </button>
              </div>
            )}
          </div>
        )}

        {/* ORDERS & OFFERS QUEUE */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <h2 className="text-sm font-extrabold">{isAr ? 'العروض الواردة (بمهلة زمنية)' : 'Offres dispatch en attente'}</h2>
            {openOffers.length === 0 ? (
              <p className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border text-xs text-stone">
                {isAr ? 'لا توجد عروض معلقة حالياً.' : 'Aucune offre en attente pour le moment.'}
              </p>
            ) : (
              openOffers.map((of) => (
                <div key={of.id} className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-brass space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold font-mono">{of.orderId} · Offre #{of.attemptOrder}</p>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {of.city} · {of.plateFormat} ({of.quantityMode}) · {of.fulfillmentService} · {of.distanceKm} km
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-burgundy text-ivory font-mono text-xs font-bold">
                      <Clock className="h-3 w-3" /> {countdownLabel(of.expiresAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono font-bold text-burgundy dark:text-brass-pale">{of.quotedTotalDh} DH TTC</span>
                    <span className="text-xs text-stone">ETA ~{of.estimatedEtaMinutes} min</span>
                  </div>
                  <input
                    type="text"
                    value={declineReasons[of.id] ?? ''}
                    onChange={(e) => setDeclineReasons({ ...declineReasons, [of.id]: e.target.value })}
                    placeholder={isAr ? 'سبب الرفض (اختياري)…' : 'Motif si refus (optionnel : surcharge, rupture…)'}
                    className="w-full min-h-[36px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={() => void handleOfferAction(of.id, 'accept')} className="min-h-[44px] rounded-lg bg-olive text-ivory text-xs font-bold inline-flex items-center justify-center gap-1.5 focus-ring">
                      <CheckCircle2 className="h-4 w-4" /> {isAr ? 'قبول' : 'Accepter'}
                    </button>
                    <button type="button" onClick={() => void handleOfferAction(of.id, 'decline')} className="min-h-[44px] rounded-lg border border-burgundy/50 text-burgundy dark:text-alert-soft text-xs font-bold inline-flex items-center justify-center gap-1.5 focus-ring">
                      <XCircle className="h-4 w-4" /> {isAr ? 'رفض (تحويل تلقائي)' : 'Refuser (cascade)'}
                    </button>
                  </div>
                </div>
              ))
            )}

            <h2 className="text-sm font-extrabold pt-2">{isAr ? 'طلباتي المسندة' : 'Mes commandes assignées'}</h2>
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold font-mono">{o.id}</p>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {o.customerName} · {o.city} · {o.plate.number} | {o.plate.prefectureCode} | {o.plate.arabicLetter}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${NETWORK_STATUS_META[o.status].badgeClass}`}>
                      {isAr ? NETWORK_STATUS_META[o.status].labelAr : NETWORK_STATUS_META[o.status].labelFr}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold">{o.pricingSnapshot.orderTotalDh} DH</span>
                    <a
                      href={formatWaLink(
                        o.customerPhone,
                        `Bonjour ${o.customerName}, point sur votre commande BLAKTY ${o.id}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-olive dark:text-olive-light"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp (manuel)
                    </a>
                  </div>
                  {o.status === 'ACCEPTED' && (
                    <button type="button" onClick={() => void handleOrderTransition(o.id, 'IN_PRODUCTION')} className="w-full min-h-[40px] rounded-lg bg-burgundy text-ivory text-xs font-bold">
                      {isAr ? 'بدء التصنيع' : 'Passer EN GRAVURE'}
                    </button>
                  )}
                  {o.status === 'IN_PRODUCTION' && (
                    <button type="button" onClick={() => void handleOrderTransition(o.id, 'READY')} className="w-full min-h-[40px] rounded-lg bg-brass text-ivory text-xs font-bold">
                      {isAr ? 'جاهزة للتسليم' : 'Marquer PRÊTE'}
                    </button>
                  )}
                  {o.status === 'READY' && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        value={pinInputs[o.id] ?? ''}
                        onChange={(e) => setPinInputs({ ...pinInputs, [o.id]: e.target.value })}
                        placeholder="PIN 4 chiffres (optionnel)"
                        className="flex-1 min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut text-xs font-mono"
                      />
                      <button type="button" onClick={() => void handleOrderTransition(o.id, 'COMPLETED')} className="min-h-[40px] px-4 rounded-lg bg-olive text-ivory text-xs font-bold shrink-0">
                        {isAr ? 'إنهاء وتسليم' : 'Clôturer'}
                      </button>
                    </div>
                  )}
                  {o.dispute ? (
                    <p className="text-[11px] font-semibold text-burgundy dark:text-alert-soft inline-flex items-center gap-1">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {isAr ? 'نزاع :' : 'Litige :'} {o.dispute.reason} ({o.dispute.status})
                    </p>
                  ) : disputeOpenFor === o.id ? (
                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <input
                        type="text"
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        placeholder={isAr ? 'اشرح سبب النزاع…' : 'Décrivez le litige (ex. client injoignable, erreur plaque)…'}
                        className="flex-1 min-h-[36px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut text-xs"
                      />
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => void handleOpenDispute(o.id)} className="min-h-[36px] px-3 rounded-lg bg-burgundy text-ivory text-xs font-bold">
                          {isAr ? 'إرسال' : 'Déclarer'}
                        </button>
                        <button type="button" onClick={() => { setDisputeOpenFor(null); setDisputeReason(''); }} className="min-h-[36px] px-2.5 rounded-lg border border-sand-strong text-xs font-semibold">
                          {isAr ? 'إلغاء' : 'Annuler'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setDisputeOpenFor(o.id); setDisputeReason(''); }}
                      className="text-[11px] font-semibold text-burgundy dark:text-brass-pale underline inline-flex items-center gap-1"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {isAr ? 'الإبلاغ عن مشكل / نزاع' : 'Signaler un litige'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CAPACITY & AVAILABILITY */}
        {tab === 'capacity' && partner && (
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-4">
            <h2 className="text-sm font-extrabold">{isAr ? 'السعة والتوفر الفوري' : 'Capacité & disponibilité temps réel'}</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleSavePartnerPatch({ isOpenManual: !partner.isOpenManual })}
                className={`min-h-[42px] px-4 rounded-lg border text-xs font-bold inline-flex items-center gap-2 ${partner.isOpenManual ? 'bg-olive text-ivory border-olive' : 'border-sand-strong'}`}
              >
                <Store className="h-4 w-4" />
                {partner.isOpenManual ? 'Atelier OUVERT' : 'Atelier FERMÉ'}
              </button>
              <button
                type="button"
                onClick={() => void handleSavePartnerPatch({ dispatchPaused: !partner.dispatchPaused })}
                className={`min-h-[42px] px-4 rounded-lg border text-xs font-bold inline-flex items-center gap-2 ${partner.dispatchPaused ? 'bg-terracotta text-ivory border-terracotta' : 'border-sand-strong'}`}
              >
                {partner.dispatchPaused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
                {partner.dispatchPaused ? 'Reprendre le dispatch' : 'Mettre en pause le dispatch'}
              </button>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs font-semibold space-y-1">
                <span>Plafond quotidien de commandes</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={partner.dailyCapacity}
                  onChange={(e) => setPartner({ ...partner, dailyCapacity: Number(e.target.value) })}
                  className="block w-32 min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut font-mono"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Ouverture</span>
                <input
                  type="time"
                  value={partner.hours.openTime}
                  onChange={(e) => setPartner({ ...partner, hours: { ...partner.hours, openTime: e.target.value } })}
                  className="block min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut font-mono"
                />
              </label>
              <label className="text-xs font-semibold space-y-1">
                <span>Fermeture</span>
                <input
                  type="time"
                  value={partner.hours.closeTime}
                  onChange={(e) => setPartner({ ...partner, hours: { ...partner.hours, closeTime: e.target.value } })}
                  className="block min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/50 dark:bg-walnut font-mono"
                />
              </label>
              <button type="button" onClick={() => void handleSavePartnerPatch({ dailyCapacity: partner.dailyCapacity, hours: partner.hours })} className="min-h-[40px] px-4 rounded-lg bg-burgundy text-ivory text-xs font-bold inline-flex items-center gap-1.5">
                <Save className="h-3.5 w-3.5" /> Enregistrer
              </button>
            </div>
            <p className="text-xs text-stone">Commandes comptabilisées aujourd’hui : <strong>{partner.todayOrderCount} / {partner.dailyCapacity}</strong> · Horaires : <strong>{partner.hours.openTime}–{partner.hours.closeTime}</strong></p>
          </div>
        )}

        {/* CATALOGUE & PRICING */}
        {tab === 'catalogue' && partner && (
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-4">
            <h2 className="text-sm font-extrabold">Formats supportés, services & tarifs atelier (MAD)</h2>
            <p className="text-[11px] text-stone">Toute commande déjà passée conserve son snapshot tarifaire et de commission figé.</p>
            <div className="space-y-2">
              {partner.formatRates.map((r, idx) => (
                <div key={r.format} className="p-3 rounded-lg border border-sand-border dark:border-walnut-border flex flex-wrap items-center gap-2 text-xs">
                  <input type="checkbox" checked={r.enabled} onChange={(e) => {
                    const copy = [...partner.formatRates];
                    copy[idx] = { ...r, enabled: e.target.checked };
                    setPartner({ ...partner, formatRates: copy });
                  }} />
                  <span className="font-mono font-bold w-24">{r.format}</span>
                  <input type="number" min={40} value={r.manufacturingPriceDh} onChange={(e) => {
                    const copy = [...partner.formatRates];
                    copy[idx] = { ...r, manufacturingPriceDh: Number(e.target.value) };
                    setPartner({ ...partner, formatRates: copy });
                  }} className="w-20 min-h-[36px] px-2 rounded border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut" />
                  <span>DH</span>
                  <input type="number" min={15} value={r.estimatedEtaMinutes} onChange={(e) => {
                    const copy = [...partner.formatRates];
                    copy[idx] = { ...r, estimatedEtaMinutes: Number(e.target.value) };
                    setPartner({ ...partner, formatRates: copy });
                  }} className="w-20 min-h-[36px] px-2 rounded border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut" />
                  <span>min ETA</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-sand dark:border-walnut-border text-xs">
              <div className="space-y-2">
                <p className="font-bold">Services proposés</p>
                <div className="flex flex-wrap gap-3">
                  {([
                    { key: 'pickup' as const, label: 'Retrait atelier' },
                    { key: 'delivery' as const, label: 'Livraison locale' },
                    { key: 'installation' as const, label: 'Pose véhicule' },
                  ]).map((s) => (
                    <label key={s.key} className="inline-flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={partner.services[s.key]}
                        onChange={(e) =>
                          setPartner({
                            ...partner,
                            services: { ...partner.services, [s.key]: e.target.checked },
                          })
                        }
                      />
                      {s.label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="space-y-1 font-semibold">
                  <span>Frais livraison (DH)</span>
                  <input
                    type="number"
                    min={0}
                    value={partner.deliveryFeeDh}
                    onChange={(e) => setPartner({ ...partner, deliveryFeeDh: Number(e.target.value) })}
                    className="block w-24 min-h-[36px] px-2 rounded border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut"
                  />
                </label>
                <label className="space-y-1 font-semibold">
                  <span>Frais pose (DH)</span>
                  <input
                    type="number"
                    min={0}
                    value={partner.installationFeeDh}
                    onChange={(e) => setPartner({ ...partner, installationFeeDh: Number(e.target.value) })}
                    className="block w-24 min-h-[36px] px-2 rounded border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut"
                  />
                </label>
              </div>
            </div>
            <button type="button" onClick={() => void handleSavePartnerPatch({ formatRates: partner.formatRates, services: partner.services, deliveryFeeDh: partner.deliveryFeeDh, installationFeeDh: partner.installationFeeDh })} className="min-h-[42px] px-5 rounded-lg bg-burgundy text-ivory text-xs font-bold inline-flex items-center gap-1.5">
              <Save className="h-4 w-4" /> Enregistrer mes tarifs
            </button>
          </div>
        )}

        {/* LOCATION */}
        {tab === 'location' && partner && (
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3">
            <h2 className="text-sm font-extrabold">Coordonnées GPS & rayon de couverture</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1 font-semibold">
                <span>Latitude</span>
                <input type="number" step="0.0001" value={partner.location.lat} onChange={(e) => setPartner({ ...partner, location: { ...partner.location, lat: Number(e.target.value) } })} className="w-full min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="space-y-1 font-semibold">
                <span>Longitude</span>
                <input type="number" step="0.0001" value={partner.location.lng} onChange={(e) => setPartner({ ...partner, location: { ...partner.location, lng: Number(e.target.value) } })} className="w-full min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut" />
              </label>
              <label className="space-y-1 font-semibold">
                <span>Rayon (km)</span>
                <input type="number" min={3} max={100} value={partner.coverageRadiusKm} onChange={(e) => setPartner({ ...partner, coverageRadiusKm: Number(e.target.value) })} className="w-full min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border font-mono bg-ivory/50 dark:bg-walnut" />
              </label>
            </div>
            <button type="button" onClick={() => void handleSavePartnerPatch({ location: partner.location, coverageRadiusKm: partner.coverageRadiusKm })} className="min-h-[40px] px-4 rounded-lg bg-burgundy text-ivory text-xs font-bold">
              Sauvegarder la zone
            </button>
          </div>
        )}

        {/* PAYOUTS & COMMISSIONS */}
        {tab === 'payouts' && partner && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border flex flex-wrap justify-between gap-2 text-xs">
              <span>Taux de commission actuel : <strong className="font-mono">{partner.commissionRatePct}%</strong></span>
              <span>Frais cumulés : <strong className="font-mono text-burgundy">{stats?.accruedFeesDh ?? 0} DH</strong></span>
            </div>
            <div className="rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border overflow-x-auto">
              <table className="w-full text-xs text-start">
                <thead className="bg-sand dark:bg-walnut border-b border-sand-border dark:border-walnut-border">
                  <tr>
                    <th className="p-3">Commande</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Comm.</th>
                    <th className="p-3">Net atelier</th>
                    <th className="p-3">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand dark:divide-walnut-border">
                  {ledger.map((e) => (
                    <tr key={e.ledgerId}>
                      <td className="p-3 font-mono font-bold">{e.orderRef}</td>
                      <td className="p-3 font-mono">{e.orderTotalDh} DH</td>
                      <td className="p-3 font-mono">{e.commissionRatePct}% ({e.commissionAmountDh} DH)</td>
                      <td className="p-3 font-mono font-bold text-olive dark:text-olive-light">{e.partnerPayoutDh} DH</td>
                      <td className="p-3">{e.settlementStatus}</td>
                    </tr>
                  ))}
                  {ledger.length === 0 && (
                    <tr><td colSpan={5} className="p-4 text-stone">Aucune écriture pour le moment.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROFILE & REVIEWS */}
        {tab === 'profile' && partner && (
          <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold">{partner.tradeName}</h2>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold">
                <Star className="h-4 w-4 text-brass fill-brass" />
                {partner.ratingCount > 0 ? `${partner.ratingAvg} (${partner.ratingCount})` : 'Nouveau'}
              </span>
            </div>
            <p className="text-xs text-stone dark:text-sand-soft">{partner.legalName} · {partner.address}</p>
            <p className="text-[11px] text-brass-text dark:text-brass-pale">
              Les avis ne peuvent être publiés que par un client ayant une commande TERMINÉE vérifiée.
            </p>
            {reviews.length === 0 ? (
              <p className="text-xs text-stone">Aucun avis vérifié enregistré.</p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span>{rev.customerName}</span>
                    <span>{rev.rating}/5</span>
                  </div>
                  <p className="text-stone dark:text-sand-soft">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
}
