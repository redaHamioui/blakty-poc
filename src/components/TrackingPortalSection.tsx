import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  KeyRound,
  LogOut,
  Mail,
  MessageCircle,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  CONTACT_PHONE_DISPLAY,
  WHATSAPP_NUMBER,
  formatWhatsAppOrderMessage,
} from '../data/catalog';
import { escapeHtml } from '../lib/escapeHtml';
import { partnerApi } from '../lib/partnerApiClient';
import { getOrderById } from '../lib/api/orders';
import { NETWORK_STATUS_META } from '../lib/partnerNetworkEngine';
import type { NetworkOrderRecord } from '../types/partnerNetwork';
import { OrderRecord } from '../types/order';
import { PlateSvgRenderer } from './PlateSvgRenderer';

const DEMO_OTP_ENABLED = import.meta.env?.VITE_DEMO_OTP === 'true';

export function filterOrdersByContact(orders: OrderRecord[], contact: string): OrderRecord[] {
  const cleaned = contact.replace(/\s+/g, '').toLowerCase();
  if (!cleaned) return [];
  return orders.filter((o) =>
    o.customer.whatsapp.replace(/\s+/g, '').toLowerCase().includes(cleaned)
  );
}

export function buildInvoiceHtml(order: OrderRecord): string {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Facture ${escapeHtml(order.id)}</title></head>
<body style="font-family:Plus Jakarta Sans,sans-serif;max-width:720px;margin:40px auto;padding:32px;border:1px solid #DDD2BC;background:#F8F4EC;color:#231E1B;">
  <h1 style="margin:0 0 4px;">BLAKTY · Bon de Commande & Facture</h1>
  <p style="margin:0 0 24px;color:#5A4F48;">Réf : ${escapeHtml(order.id)} · ${escapeHtml(order.createdAt)} · Arrêté n° 640.26</p>
  <p><strong>Client :</strong> ${escapeHtml(order.customer.fullName)} (${escapeHtml(order.customer.whatsapp)})<br/>
  <strong>Livraison :</strong> ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}</p>
  <hr style="border:none;border-top:1px solid #DDD2BC;margin:20px 0;"/>
  <p><strong>Immatriculation :</strong> ${escapeHtml(order.plate.number)} | ${escapeHtml(order.plate.arabicLetter)} | ${escapeHtml(order.plate.prefectureCode)}</p>
  <p><strong>Statut KYC Carte Grise :</strong> ${escapeHtml(order.kycStatus)} (${escapeHtml(order.kycDocName)})</p>
  <p><strong>Transporteur :</strong> ${escapeHtml(order.carrier)} · Colis ${escapeHtml(order.parcelNumber)}</p>
  <h2 style="color:#7A1F2B;">Total TTC : ${escapeHtml(order.totalDh)} DH</h2>
  <p style="font-size:12px;color:#5A4F48;margin-top:32px;">BLAKTY Maroc · ${escapeHtml(CONTACT_PHONE_DISPLAY)} · Document conforme Loi n° 09-08 CNDP</p>
</body></html>`;
}

interface TrackingPortalSectionProps {
  orders: OrderRecord[];
  onOpenB2bModal: () => void;
  onNotify: (msg: string) => void;
  onDownload: (content: string, filename: string, mime?: string) => void;
}

const STEP_RANK: Record<OrderRecord['status'], number> = {
  received: 1,
  kyc_validated: 2,
  production: 3,
  shipped: 4,
  installation_scheduled: 4,
  delivered: 5,
  rejected: 0,
  cancelled: 0,
};

type AuthChannel = 'whatsapp' | 'sms' | 'magic';

export function TrackingPortalSection({
  orders,
  onOpenB2bModal,
  onNotify,
  onDownload,
}: TrackingPortalSectionProps) {
  const [searchQuery, setSearchQuery] = useState('BK-2026-8492');
  const [netOrderResult, setNetOrderResult] = useState<NetworkOrderRecord | null>(null);
  const [netLookupLoading, setNetLookupLoading] = useState(false);
  const [netLookupError, setNetLookupError] = useState<string | null>(null);

  // Authentification sans mot de passe simulée (Magic Link / SMS / WhatsApp OTP)
  const [authChannel, setAuthChannel] = useState<AuthChannel>('whatsapp');
  const [authContact, setAuthContact] = useState('0625107400');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [loggedInUser, setLoggedInUser] = useState<string | null>(null);

  const [apiMatchedOrder, setApiMatchedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    const q = searchQuery.trim().toUpperCase();
    if (!/^BK-\d{4}-/.test(q)) {
      setApiMatchedOrder(null);
      return;
    }
    let cancelled = false;
    void getOrderById(q)
      .then((res) => {
        if (cancelled || !res?.order) return;
        const srv = res.order;
        setApiMatchedOrder({
          id: srv.id,
          createdAt: srv.createdAt,
          status: 'received',
          carrier: srv.carrier,
          parcelNumber: srv.parcelNumber,
          timeline: [],
          plate: {
            ...srv.plate,
            internationalBand: srv.plate.internationalBand,
            showRivets: true,
          },
          options: {
            rivetsKit: false,
            rivetColor: 'black',
            antiVibration: false,
            extraAccessoryIds: srv.accessoryIds,
          },
          paymentMethod: srv.paymentMethod,
          totalDh: srv.priceSnapshot.totalDh,
          kycDocName: srv.kycDocument?.originalName ?? '',
          kycStatus: 'en cours de contrôle',
          customer: {
            fullName: srv.customer.fullName,
            whatsapp: srv.customer.phone,
            city: srv.customer.city,
            address: srv.customer.address,
          },
        });
      })
      .catch(() => {
        if (!cancelled) setApiMatchedOrder(null);
      });
    return () => {
      cancelled = true;
    };
  }, [searchQuery]);

  const matchedOrder = useMemo(() => {
    if (apiMatchedOrder) return apiMatchedOrder;
    const q = searchQuery.trim().toLowerCase().replace(/\s+/g, '');
    if (!q) return null;
    return (
      orders.find(
        (o) =>
          o.id.toLowerCase().replace(/\s+/g, '') === q ||
          o.customer.whatsapp.toLowerCase().replace(/\s+/g, '').includes(q)
      ) ?? null
    );
  }, [apiMatchedOrder, orders, searchQuery]);

  const isNetworkRef = /^NET-/i.test(searchQuery.trim());

  async function handleLookupNetworkOrder() {
    const id = searchQuery.trim().toUpperCase();
    if (!/^NET-/i.test(id)) return;
    setNetLookupLoading(true);
    setNetLookupError(null);
    setNetOrderResult(null);
    try {
      const res = await partnerApi.getOrderStatus(id);
      setNetOrderResult(res.order);
    } catch (err) {
      setNetLookupError(err instanceof Error ? err.message : 'Commande réseau introuvable.');
    } finally {
      setNetLookupLoading(false);
    }
  }

  const personalOrders = useMemo(() => {
    if (!loggedInUser) return [];
    return filterOrdersByContact(orders, loggedInUser);
  }, [orders, loggedInUser]);

  function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!DEMO_OTP_ENABLED) {
      onNotify('Connexion OTP serveur non activée — utilisez la recherche par référence ci-dessus.');
      return;
    }
    if (!authContact.trim()) return;
    setOtpSent(true);
    setOtpCode('');
    onNotify(
      authChannel === 'magic'
        ? `[MODE DÉMO] Lien magique simulé pour ${authContact}`
        : `[MODE DÉMO] Code OTP de démonstration prêt pour ${authChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'}`
    );
  }

  function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!DEMO_OTP_ENABLED) return;
    if (otpCode.trim().length < 4) return;
    setLoggedInUser(authContact.trim());
    setOtpSent(false);
    onNotify('[MODE DÉMO] Espace Client ouvert');
  }

  function handleDownloadInvoice(order: OrderRecord) {
    const html = buildInvoiceHtml(order);
    onDownload(html, `facture-${order.id}.html`, 'text/html;charset=utf-8');
  }

  return (
    <section id="suivi-portal" className="py-7 sm:py-9 lg:py-10 border-t border-sand-border dark:border-walnut-border bg-sand/60 dark:bg-walnut">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal dark:text-ivory">
            Suivez votre commande
          </h2>
          <p className="mt-1.5 text-sm text-stone dark:text-sand-soft">
            Consultez l’état de vérification de votre carte grise, la fabrication et la livraison.
          </p>
        </div>

        {/* Barre de recherche publique */}
        <div className="rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-brass-text absolute start-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Numéro de commande (BK-2026-8492 ou NET-2026-xxxx) ou téléphone"
                className="w-full h-12 ps-11 pe-4 text-base sm:text-sm font-medium rounded-xl border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-charcoal dark:text-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-1 focus:border-olive"
              />
            </div>
            {isNetworkRef && (
              <button
                type="button"
                onClick={() => void handleLookupNetworkOrder()}
                disabled={netLookupLoading}
                className="h-12 px-4 rounded-xl bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold shrink-0 disabled:opacity-60"
              >
                {netLookupLoading ? 'Recherche…' : 'Suivre commande réseau'}
              </button>
            )}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-stone dark:text-sand-soft">Exemples :</span>
              {orders.slice(0, 3).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSearchQuery(o.id)}
                  className={`min-h-[44px] sm:min-h-[34px] px-3 py-2 sm:py-1.5 rounded-md font-mono font-semibold border transition-colors ${
                    matchedOrder?.id === o.id
                      ? 'bg-olive text-white border-olive'
                      : 'bg-ivory dark:bg-walnut border-sand-border dark:border-walnut-border text-charcoal dark:text-ivory'
                  }`}
                >
                  {o.id}
                </button>
              ))}
            </div>
          </div>

          {matchedOrder ? (
            <div className="space-y-8 pt-2">
              {/* Stepper visuel à 5 étapes */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="font-mono text-xl font-extrabold text-charcoal dark:text-ivory">
                      {matchedOrder.id}
                    </h3>
                    <p className="text-xs text-stone dark:text-sand-soft">
                      {matchedOrder.customer.fullName} · {matchedOrder.customer.city} · Transporteur : <strong>{matchedOrder.carrier}</strong> ({matchedOrder.parcelNumber})
                    </p>
                  </div>
                  {matchedOrder.status === 'rejected' ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold bg-burgundy/12 text-burgundy border border-burgundy/30">
                      Rejetée / Non conforme
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold bg-olive/12 text-olive dark:text-olive-light border border-olive/30">
                      <Truck className="h-3.5 w-3.5" />
                      {matchedOrder.timeline[STEP_RANK[matchedOrder.status] - 1]?.label}
                    </span>
                  )}
                </div>

                {matchedOrder.status === 'rejected' && (
                  <div className="mb-4 p-4 rounded-xl border border-burgundy/35 bg-burgundy/8 text-xs text-charcoal dark:text-ivory">
                    <p className="font-bold text-burgundy">
                      Justificatif Carte Grise non conforme — Action client requise
                    </p>
                    <p className="mt-1 text-stone dark:text-sand">
                      Motif : {matchedOrder.rejectionReason ?? 'Document illisible ou non concordant'}. Transmettez une nouvelle photo nette via WhatsApp en mentionnant {matchedOrder.id}.
                    </p>
                  </div>
                )}

                <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {matchedOrder.timeline.map((st, idx) => {
                    const currentRank = STEP_RANK[matchedOrder.status];
                    const isDone = idx + 1 <= currentRank;
                    const isCurrent = idx + 1 === currentRank;
                    return (
                      <li
                        key={st.key}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-2 ${
                          isCurrent
                            ? 'bg-walnut text-ivory border-brass'
                            : isDone
                              ? 'bg-olive/8 dark:bg-olive/20 border-olive/35 text-charcoal dark:text-ivory'
                              : 'bg-ivory dark:bg-walnut/60 border-sand-border dark:border-walnut-border text-stone dark:text-sand-soft'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`h-6 w-6 rounded-full text-[11px] font-bold flex items-center justify-center ${
                              isCurrent
                                ? 'bg-burgundy text-white'
                                : isDone
                                  ? 'bg-olive text-white'
                                  : 'bg-sand-border dark:bg-walnut-border text-stone'
                            }`}
                          >
                            {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                          </span>
                          {!isDone && <Clock className="h-3.5 w-3.5 opacity-60" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold leading-snug">{st.label}</p>
                          <p className={`text-[11px] mt-1 leading-relaxed ${isCurrent ? 'text-sand-soft' : 'opacity-80'}`}>
                            {st.description}
                          </p>
                        </div>
                        <p className={`text-[11px] font-mono pt-1 ${isCurrent ? 'text-brass-pale' : 'text-olive dark:text-olive-light'}`}>
                          {st.timestamp ?? 'En attente'}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Bloc Détails du Véhicule & Plaque + Bloc Action Client */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-sand-border dark:border-walnut-border">
                <div className="lg:col-span-7 p-5 rounded-xl bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border flex flex-col sm:flex-row items-center gap-6">
                  <div className="w-full max-w-[260px] shrink-0">
                    <PlateSvgRenderer config={matchedOrder.plate} compact />
                  </div>
                  <div className="space-y-2 text-xs flex-1">
                    <p className="text-sm font-bold text-charcoal dark:text-ivory">
                      Détails du Véhicule &amp; Plaque
                    </p>
                    <p className="text-stone dark:text-sand-soft">
                      Immatriculation : <strong dir="ltr" className="inline-block text-charcoal dark:text-ivory tabular-nums">{matchedOrder.plate.number} | <bdi>{matchedOrder.plate.arabicLetter}</bdi> | {matchedOrder.plate.prefectureCode}</strong>
                    </p>
                    <p className="text-stone dark:text-sand-soft">
                      Options : {matchedOrder.options.rivetsKit ? `Rivets (${matchedOrder.options.rivetColor === 'black' ? 'noirs' : 'blancs'})` : 'Sans rivets'} · {matchedOrder.options.antiVibration ? 'Supports anti-vibration' : 'Support standard'}
                    </p>
                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-semibold ${
                        matchedOrder.kycStatus === 'rejeté'
                          ? 'bg-burgundy/12 text-burgundy'
                          : 'bg-olive/12 text-olive dark:text-olive-light'
                      }`}
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Justificatif Carte Grise : {matchedOrder.kycStatus} ({matchedOrder.kycDocName})
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 p-5 rounded-xl bg-ivory dark:bg-walnut border border-brass/50 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-charcoal dark:text-ivory">Action Client</p>
                    <p className="text-xs text-stone dark:text-sand-soft mt-1">
                      Montant total : <strong className="font-mono text-burgundy dark:text-brass-pale">{matchedOrder.totalDh} DH TTC</strong>
                    </p>
                    {matchedOrder.priceSnapshot && (
                      <div className="mt-2 pt-2 border-t border-sand-border dark:border-walnut-border text-[11px] text-stone dark:text-sand-soft space-y-0.5 font-tabular">
                        <p>Plaques : {matchedOrder.priceSnapshot.plateSubtotalDh} DH</p>
                        {matchedOrder.priceSnapshot.accessoriesSubtotalDh + matchedOrder.priceSnapshot.cartSubtotalDh > 0 && (
                          <p>
                            Accessoires :{' '}
                            {matchedOrder.priceSnapshot.accessoriesSubtotalDh +
                              matchedOrder.priceSnapshot.cartSubtotalDh}{' '}
                            DH
                          </p>
                        )}
                        <p>
                          Livraison ({matchedOrder.priceSnapshot.deliveryZoneLabel}) :{' '}
                          {matchedOrder.priceSnapshot.deliveryFeeDh} DH
                        </p>
                        {matchedOrder.priceSnapshot.installationRequested && (
                          <p>Pose Oujda : {matchedOrder.priceSnapshot.installationFeeDh} DH</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <a
                      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${formatWhatsAppOrderMessage(matchedOrder)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Assistance WhatsApp ({matchedOrder.id})
                    </a>

                    <button
                      type="button"
                      onClick={() => handleDownloadInvoice(matchedOrder)}
                      className="w-full min-h-[44px] h-11 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-charcoal dark:text-ivory bg-white dark:bg-walnut-surface border border-sand-strong dark:border-walnut-border hover:border-olive rounded-lg transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Télécharger Facture / Bon de commande
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : isNetworkRef ? (
            <div className="space-y-3 pt-2">
              {netLookupError && (
                <p role="alert" className="text-sm text-burgundy font-medium">
                  {netLookupError}
                </p>
              )}
              {netOrderResult ? (
                <div className="p-5 rounded-xl bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-mono text-lg font-extrabold text-charcoal dark:text-ivory">
                          {netOrderResult.id}
                        </h3>
                        {netOrderResult.dataOrigin === 'MOCK_PILOT_DATA' && (
                          <span className="px-2 py-0.5 rounded bg-white dark:bg-walnut-surface border border-brass/45 text-brass-text dark:text-brass-pale text-[11px] font-mono font-bold">
                            MOCK_PILOT_DATA
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone dark:text-sand-soft">
                        {netOrderResult.city} · {netOrderResult.plate.number} | {netOrderResult.plate.prefectureCode} | {netOrderResult.plate.arabicLetter} · Atelier : <strong>{netOrderResult.assignedPartnerTradeName ?? 'En attente'}</strong>
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded text-xs font-bold border ${NETWORK_STATUS_META[netOrderResult.status].badgeClass}`}>
                      {NETWORK_STATUS_META[netOrderResult.status].labelFr}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-burgundy dark:text-brass-pale">
                      Total figé : {netOrderResult.pricingSnapshot.orderTotalDh} DH TTC
                    </span>
                    <span className="text-stone dark:text-sand-soft">
                      Vue publique sans données personnelles (téléphone, adresse et PIN masqués)
                    </span>
                  </div>
                  {netOrderResult.transitionHistory.length > 0 && (
                    <ol className="flex flex-wrap gap-2 text-[11px] font-mono">
                      {netOrderResult.transitionHistory.map((h, i) => (
                        <li
                          key={`${h.to}-${i}`}
                          className="px-2.5 py-1 rounded bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border"
                        >
                          {h.to} · {new Date(h.at).toLocaleTimeString('fr-FR')}
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ) : !netLookupLoading && !netLookupError ? (
                <p className="text-sm text-stone dark:text-sand-soft">
                  Cliquez sur « Suivre commande réseau » pour consulter le statut de {searchQuery.trim().toUpperCase()}.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-burgundy font-medium">
              Aucune commande trouvée pour « {searchQuery} ». Essayez BK-2026-8492, 0625107400 ou un identifiant NET-2026-xxxx.
            </p>
          )}
        </div>

        {/* Espace Client Personnel sans mot de passe + B2B */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-lg font-bold text-charcoal dark:text-ivory">
                  Espace Client Personnel (Sans mot de passe)
                </h3>
                <p className="text-xs text-stone dark:text-sand-soft mt-0.5">
                  Connexion sécurisée par Magic Link, SMS ou WhatsApp OTP pour consulter tout votre historique.
                </p>
              </div>
              {loggedInUser && (
                <button
                  type="button"
                  onClick={() => setLoggedInUser(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-sand-strong dark:border-walnut-border rounded-lg"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Déconnexion
                </button>
              )}
            </div>

            {!DEMO_OTP_ENABLED ? (
              <div
                role="status"
                className="p-4 rounded-xl border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs text-stone dark:text-sand-soft leading-relaxed"
              >
                L’authentification OTP / Magic Link serveur n’est pas encore activée dans cette version. Consultez l’état de votre commande directement via son identifiant ci-dessus.
              </div>
            ) : !loggedInUser ? (
              <div className="space-y-4">
                <div
                  role="alert"
                  className="px-3 py-2 rounded-lg border border-brass/60 bg-brass/12 text-[11px] font-semibold text-brass-deep dark:text-brass-pale"
                >
                  MODE DÉMO OTP ACTIF (`VITE_DEMO_OTP=true`) — Ne pas activer en production.
                </div>
                <div className="inline-flex p-1 bg-sand dark:bg-walnut rounded-lg border border-sand-border dark:border-walnut-border">
                  {([
                    { id: 'whatsapp' as const, label: 'WhatsApp OTP', icon: MessageCircle },
                    { id: 'sms' as const, label: 'SMS OTP', icon: KeyRound },
                    { id: 'magic' as const, label: 'Magic Link', icon: Mail },
                  ]).map((ch) => {
                    const Icon = ch.icon;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setAuthChannel(ch.id);
                          setOtpSent(false);
                          setAuthContact(ch.id === 'magic' ? 'client@blakty.ma' : '0625107400');
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md inline-flex items-center gap-1.5 whitespace-nowrap ${
                          authChannel === ch.id
                            ? 'bg-white dark:bg-walnut-surface text-olive dark:text-olive-light shadow-sm'
                            : 'text-stone dark:text-sand-soft'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {ch.label}
                      </button>
                    );
                  })}
                </div>

                {!otpSent ? (
                  <form onSubmit={handleSendOtp} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type={authChannel === 'magic' ? 'email' : 'tel'}
                      required
                      value={authContact}
                      onChange={(e) => setAuthContact(e.target.value)}
                      placeholder={authChannel === 'magic' ? 'votre@email.ma' : '06 25 10 74 00'}
                      className="flex-1 h-11 px-4 text-sm rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut"
                    />
                    <button
                      type="submit"
                      className="h-11 px-5 text-sm font-semibold text-white bg-olive hover:bg-olive-dark rounded-lg whitespace-nowrap"
                    >
                      {authChannel === 'magic' ? 'Envoyer Magic Link' : 'Recevoir mon code OTP'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Code OTP de démonstration (4 caractères min.)"
                      className="flex-1 h-11 px-4 font-mono text-sm font-bold tracking-widest rounded-lg border border-olive bg-ivory dark:bg-walnut"
                    />
                    <button
                      type="submit"
                      className="h-11 px-5 text-sm font-semibold text-white bg-burgundy hover:bg-burgundy-dark rounded-lg whitespace-nowrap"
                    >
                      Accéder à mon historique
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-olive dark:text-olive-light inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Connecté en tant que {loggedInUser} · {personalOrders.length} commande(s)
                </p>
                {personalOrders.length === 0 ? (
                  <p className="text-xs text-burgundy dark:text-alert-soft font-medium py-2">
                    Aucune commande trouvée pour ce contact.
                  </p>
                ) : (
                  <div className="divide-y divide-sand dark:divide-walnut-border">
                    {personalOrders.map((o) => (
                      <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <span className="font-mono font-bold text-charcoal dark:text-ivory">{o.id}</span>
                          <span className="mx-2 text-brass-text dark:text-brass-pale">·</span>
                          <span className="text-stone dark:text-sand-soft">
                            {o.plate.number} {o.plate.arabicLetter} {o.plate.prefectureCode} ({o.customer.city})
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold">{o.totalDh} DH</span>
                          <button
                            type="button"
                            onClick={() => setSearchQuery(o.id)}
                            className="font-semibold text-olive dark:text-olive-light underline underline-offset-4"
                          >
                            Voir suivi
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section B2B / Flotte */}
          <div className="lg:col-span-4 rounded-2xl border border-brass/55 bg-walnut text-ivory p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <Building2 className="h-8 w-8 text-brass-pale mb-4" />
              <h3 className="text-xl font-bold">Section B2B &amp; Flottes</h3>
              <p className="mt-2 text-xs text-sand-soft leading-relaxed">
                Accès réservé aux loueurs, concessionnaires et gestionnaires de parc : commandes par lot, plaques W18, traitement KYC groupé et facturation mensuelle avec ICE.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenB2bModal}
              className="w-full h-11 px-4 text-xs font-semibold text-walnut bg-ivory hover:bg-sand-border rounded-lg transition-colors"
            >
              Ouvrir un compte B2B / Devis lot
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
