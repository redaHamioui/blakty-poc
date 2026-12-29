import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import { partnerApi } from '../../lib/partnerApiClient';
import { NETWORK_STATUS_META, PILOT_CITY_CENTERS } from '../../lib/partnerNetworkEngine';
import type { PlateConfig } from '../../types/order';
import type {
  DispatchOfferRecord,
  GeoPoint,
  NetworkOrderRecord,
  OrderRoutingMode,
  PartnerServiceFlag,
  PublicPartnerCard,
} from '../../types/partnerNetwork';
import { PartnerNetworkMap } from './PartnerNetworkMap';
import { SkeletonCard } from '../ui/Skeleton';

interface PartnerRoutingSelectorProps {
  plateConfig: PlateConfig;
  onUseDirectBlakty: () => void;
  onOpenPartnerPortal: () => void;
  onOpenPartnerOnboarding: () => void;
  onOpenFindEngraver?: () => void;
  preferredPartnerPick?: { city: string; partnerId: string } | null;
  onNotify: (msg: string) => void;
  lang: 'fr' | 'ar';
}

export function PartnerRoutingSelector({
  plateConfig,
  onUseDirectBlakty,
  onOpenPartnerPortal,
  onOpenPartnerOnboarding,
  onOpenFindEngraver,
  preferredPartnerPick = null,
  onNotify,
  lang,
}: PartnerRoutingSelectorProps) {
  const isAr = lang === 'ar';
  const [routingMode, setRoutingMode] = useState<OrderRoutingMode>('nearest_partner');
  const [cityFilter, setCityFilter] = useState<string>('Oujda');
  const [searchQuery, setSearchQuery] = useState('');
  const [service, setService] = useState<PartnerServiceFlag>('pickup');
  const [userLocation, setUserLocation] = useState<GeoPoint>(PILOT_CITY_CENTERS.Oujda.center);
  const [partners, setPartners] = useState<PublicPartnerCard[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<PublicPartnerCard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    order: NetworkOrderRecord;
    initialOffer: DispatchOfferRecord | null;
    rankedCount: number;
  } | null>(null);

  const quantityMode: 'single' | 'pair' | 'moto' = useMemo(() => {
    if (plateConfig.format === 'moto') return 'moto';
    return plateConfig.quantityMode === 'pair' ? 'pair' : 'single';
  }, [plateConfig.format, plateConfig.quantityMode]);

  async function loadPartners() {
    setLoading(true);
    setError(null);
    try {
      const res = await partnerApi.searchPublicPartners({
        city: cityFilter,
        q: searchQuery,
        format: plateConfig.format,
        quantityMode,
        service,
        lat: userLocation.lat,
        lng: userLocation.lng,
      });
      setPartners(res.partners);
      if (res.partners.length === 0) {
        setSelectedPartner(null);
      } else if (!selectedPartner || !res.partners.some((p) => p.id === selectedPartner.id)) {
        setSelectedPartner(res.partners[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement du réseau partenaire.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPartners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cityFilter, service, plateConfig.format, quantityMode, userLocation.lat, userLocation.lng]);

  useEffect(() => {
    if (!preferredPartnerPick) return;
    setRoutingMode('nearest_partner');
    setCityFilter(preferredPartnerPick.city);
    const info = PILOT_CITY_CENTERS[preferredPartnerPick.city];
    if (info) setUserLocation(info.center);
  }, [preferredPartnerPick]);

  useEffect(() => {
    if (!preferredPartnerPick || partners.length === 0) return;
    const match = partners.find((p) => p.id === preferredPartnerPick.partnerId);
    if (match) setSelectedPartner(match);
  }, [preferredPartnerPick, partners]);

  const filteredPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return partners;
    return partners.filter((p) =>
      `${p.tradeName} ${p.city} ${p.address}`.toLowerCase().includes(q)
    );
  }, [partners, searchQuery]);

  function handleRequestGeolocation() {
    setGeoStatus(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoStatus(
        isAr
          ? 'تحديد الموقع غير مدعوم — اختر المدينة يدوياً أو انقر على الخريطة.'
          : 'Géolocalisation indisponible — sélectionnez une ville ou cliquez sur la carte.'
      );
      return;
    }
    setGeoStatus(isAr ? 'جارٍ تحديد موقعك…' : 'Localisation en cours…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setCityFilter('All');
        setGeoStatus(
          isAr
            ? 'تم تحديث موقعك بنجاح.'
            : 'Position mise à jour. Ateliers triés par distance.'
        );
      },
      () => {
        setGeoStatus(
          isAr
            ? 'تعذّر الوصول للموقع — استخدم اختيار المدينة أو الخريطة يدوياً.'
            : 'Accès position refusé — utilisez le filtre ville ou cliquez manuellement sur la carte.'
        );
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (routingMode === 'direct_blakty') {
      onUseDirectBlakty();
      return;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setError(isAr ? 'المرجو إدخال الاسم ورقم الهاتف.' : 'Nom et numéro WhatsApp / téléphone requis.');
      return;
    }
    if (routingMode === 'nearest_partner' && !selectedPartner) {
      setError(isAr ? 'اختر ورشة على الخريطة أو القائمة.' : 'Sélectionnez un atelier sur la carte ou la liste.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await partnerApi.createNetworkOrder({
        idempotencyKey: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        routingMode,
        selectedPartnerId: routingMode === 'nearest_partner' ? selectedPartner?.id : null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        city: cityFilter === 'All' ? selectedPartner?.city ?? 'Oujda' : cityFilter,
        address: address.trim() || (service === 'pickup' ? 'Retrait atelier' : cityFilter),
        customerLocation: userLocation,
        plate: {
          format: plateConfig.format,
          number: plateConfig.number || '48120',
          arabicLetter: plateConfig.arabicLetter || 'أ',
          prefectureCode: plateConfig.prefectureCode,
          quantityMode,
        },
        fulfillmentService: service,
        kycRequired: false,
      });
      setCustomerToken(res.customerToken ?? null);
      setCreatedResult({
        order: res.order,
        initialOffer: res.initialOffer,
        rankedCount: res.rankedCandidates.length,
      });
      onNotify(
        isAr
          ? `تم إرسال الطلب ${res.order.id} إلى شبكة الورشات`
          : `Demande ${res.order.id} envoyée au réseau partenaire`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de créer la commande réseau.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshCascade() {
    if (!createdResult) return;
    try {
      const res = await partnerApi.advanceCascade(createdResult.order.id, customerToken);
      const latestOffer = res.offers[0] ?? null;
      setCreatedResult({ ...createdResult, order: res.order, initialOffer: latestOffer });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur actualisation dispatch.');
    }
  }

  return (
    <section
      id="reseau-local"
      className="py-5 sm:py-6 px-4 sm:px-6 border-t border-sand-border dark:border-walnut-border bg-ivory dark:bg-walnut"
    >
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-charcoal dark:text-ivory">
              {isAr
                ? 'شبكة الورشات المحلية BLAKTY — 3 طرق للطلب'
                : 'Réseau local BLAKTY — 3 modes de commande'}
            </h2>
            <p className="text-sm text-stone dark:text-sand-soft max-w-2xl">
              {isAr
                ? 'اختر ورشة قريبة، أو دع النظام يجد لك أفضل مصنّع، أو اطلب مباشرة عبر BLAKTY. الورشات المعروضة شريكة مستقلة وليست مصنّفة كجهات رسمية.'
                : 'Choisissez votre mode d’exécution après configuration de la plaque. Aucune carte grise requise pour parcourir les ateliers. Les partenaires ne sont jamais présentés comme agréés État/NARSA.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onOpenFindEngraver && (
              <button
                type="button"
                onClick={onOpenFindEngraver}
                className="min-h-[40px] px-3.5 rounded-lg border border-brass bg-sand/80 dark:bg-walnut-surface text-xs font-semibold text-charcoal dark:text-brass-pale hover:border-burgundy"
              >
                {isAr ? 'خريطة الورشات الشاملة' : 'Trouver un graveur proche'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenPartnerPortal}
              className="min-h-[40px] px-3.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold text-burgundy dark:text-brass-pale hover:border-burgundy"
            >
              {isAr ? 'فضاء الورشة (Graveur)' : 'Espace Graveur'}
            </button>
            <button
              type="button"
              onClick={onOpenPartnerOnboarding}
              className="min-h-[40px] px-3.5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold"
            >
              {isAr ? 'سجّل ورشتك مجاناً' : 'Devenir atelier partenaire'}
            </button>
          </div>
        </div>

        {/* 3 Order Mode Radio Cards */}
        <div role="radiogroup" aria-label={isAr ? 'طرق الطلب' : 'Modes de routage commande'} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              id: 'nearest_partner' as OrderRoutingMode,
              title: isAr ? 'الخيار A — أقرب ورشة' : 'Option A — Atelier le plus proche',
              desc: isAr
                ? 'استكشف الخريطة واختر الورشة حسب المسافة والسعر والتقييم.'
                : 'Sélection directe sur la carte géolocalisée avec prix, délais et itinéraire.',
              icon: MapPin,
            },
            {
              id: 'smart_match' as OrderRoutingMode,
              title: isAr ? 'الخيار B — Smart Match' : 'Option B — Smart Match',
              desc: isAr
                ? 'يبحث BLAKTY تلقائياً عن أفضل ورشة متاحة مع انتقال تلقائي عند الرفض.'
                : 'BLAKTY propose au meilleur atelier disponible (cascade automatique si refus/expiration).',
              icon: Sparkles,
            },
            {
              id: 'direct_blakty' as OrderRoutingMode,
              title: isAr ? 'الخيار C — Direct BLAKTY' : 'Option C — Direct BLAKTY',
              desc: isAr
                ? 'المسار المركزي الكلاسيكي (دفع عند الاستلام أو توصيل وطني).'
                : 'Parcours centralisé classique avec paiement COD ou virement et suivi central.',
              icon: ShieldCheck,
            },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = routingMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setRoutingMode(opt.id);
                  setCreatedResult(null);
                }}
                className={`p-4 rounded-xl border text-start transition-colors ${
                  active
                    ? 'border-burgundy bg-white dark:bg-walnut-surface ring-1 ring-burgundy/30'
                    : 'border-sand-border dark:border-walnut-border bg-white/70 dark:bg-walnut-surface/60 hover:border-brass'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-burgundy dark:text-brass-pale' : 'text-stone'}`} />
                  <span className="text-sm font-bold text-charcoal dark:text-ivory">{opt.title}</span>
                </div>
                <p className="text-xs text-stone dark:text-sand-soft mt-1.5 leading-relaxed">{opt.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Service selector for A & B */}
        {routingMode !== 'direct_blakty' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone dark:text-sand-soft">
              {isAr ? 'الخدمة المطلوبة :' : 'Service souhaité :'}
            </span>
            {([
              { id: 'pickup', label: isAr ? 'استلام من الورشة' : 'Retrait atelier', icon: Store },
              { id: 'delivery', label: isAr ? 'توصيل محلي' : 'Livraison locale', icon: Truck },
              { id: 'installation', label: isAr ? 'تركيب' : 'Pose sur véhicule', icon: Wrench },
            ] as const).map((s) => {
              const Icon = s.icon;
              const active = service === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setService(s.id)}
                  className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-burgundy text-ivory border-burgundy'
                      : 'bg-white dark:bg-walnut-surface border-sand-border dark:border-walnut-border text-charcoal dark:text-ivory'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {s.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleRequestGeolocation}
              className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5 text-burgundy dark:text-brass-pale hover:border-burgundy"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {isAr ? 'موقعي الحالي' : 'Me localiser'}
            </button>
            {geoStatus && (
              <span className="text-[11px] text-stone dark:text-sand-soft">{geoStatus}</span>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 rounded-lg border border-burgundy/40 bg-burgundy/10 text-xs font-semibold text-burgundy dark:text-alert-soft">
            {error}
          </div>
        )}

        {/* Option A: Partner Map */}
        {routingMode === 'nearest_partner' && (
          <div className="p-4 sm:p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface">
            {loading && partners.length === 0 ? (
              <SkeletonCard count={2} />
            ) : (
              <PartnerNetworkMap
                partners={filteredPartners}
                selectedPartnerId={selectedPartner?.id ?? null}
                onSelectPartner={setSelectedPartner}
                userLocation={userLocation}
                onChangeUserLocation={setUserLocation}
                cityFilter={cityFilter}
                onCityFilterChange={(next) => {
                  setCityFilter(next);
                  const info = PILOT_CITY_CENTERS[next];
                  if (info) setUserLocation(info.center);
                }}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                lang={lang}
              />
            )}
          </div>
        )}

        {/* Option C: Direct shortcut */}
        {routingMode === 'direct_blakty' ? (
          <div className="p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-charcoal dark:text-ivory">
                {isAr ? 'المسار المركزي Direct BLAKTY' : 'Traitement centralisé Direct BLAKTY'}
              </p>
              <p className="text-xs text-stone dark:text-sand-soft">
                {isAr
                  ? 'أكمل طلبك في خطوة التأكيد أعلاه مع التوصيل الوطني والدفع عند الاستلام.'
                  : 'Poursuivez votre commande dans l’étape finale classique (tarification MAD, livraison nationale, COD).'}
              </p>
            </div>
            <button
              type="button"
              onClick={onUseDirectBlakty}
              className="min-h-[44px] px-5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold shrink-0"
            >
              {isAr ? 'الانتقال لتأكيد الطلب' : 'Aller au checkout Direct BLAKTY'}
            </button>
          </div>
        ) : createdResult ? (
          <div className="p-5 rounded-xl border border-olive/45 bg-olive/8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-olive dark:text-olive-light font-bold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                {isAr ? `تم إرسال الطلب ${createdResult.order.id}` : `Demande ${createdResult.order.id} transmise`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {createdResult.order.dataOrigin === 'MOCK_PILOT_DATA' && (
                  <span className="px-2 py-0.5 rounded bg-sand dark:bg-walnut border border-brass/45 text-brass-text dark:text-brass-pale text-[11px] font-mono font-bold">
                    MOCK_PILOT_DATA
                  </span>
                )}
                <span className={`px-2.5 py-1 rounded text-[11px] font-bold border ${NETWORK_STATUS_META[createdResult.order.status].badgeClass}`}>
                  {isAr
                    ? NETWORK_STATUS_META[createdResult.order.status].labelAr
                    : NETWORK_STATUS_META[createdResult.order.status].labelFr}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-charcoal dark:text-ivory">
              <div className="p-3 rounded-lg bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <p className="text-stone dark:text-sand-soft">{isAr ? 'السعر المجمد' : 'Tarif serveur figé'}</p>
                <p className="font-mono font-bold text-base mt-0.5">{createdResult.order.pricingSnapshot.orderTotalDh} DH</p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <p className="text-stone dark:text-sand-soft">{isAr ? 'الورشة المستهدفة' : 'Offre dispatch active'}</p>
                <p className="font-semibold mt-0.5">{createdResult.initialOffer?.partnerTradeName ?? (isAr ? 'في انتظار التعيين' : 'En attente d’atelier')}</p>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
                <p className="text-stone dark:text-sand-soft">{isAr ? 'رمز التسليم PIN' : 'PIN de remise (optionnel)'}</p>
                <p className="font-mono font-bold text-base mt-0.5">{createdResult.order.handoffPin}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => void handleRefreshCascade()}
                className="min-h-[38px] px-3.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface font-semibold inline-flex items-center gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {isAr ? 'تحديث حالة العرض' : 'Actualiser la cascade'}
              </button>
              <button
                type="button"
                onClick={onOpenPartnerPortal}
                className="min-h-[38px] px-3.5 rounded-lg bg-burgundy text-ivory font-semibold"
              >
                {isAr ? 'اختبار القبول من فضاء الورشة' : 'Voir / accepter côté Espace Graveur'}
              </button>
              {createdResult.initialOffer && (
                <span className="inline-flex items-center gap-1 text-stone dark:text-sand-soft">
                  <Clock className="h-3.5 w-3.5" />
                  {isAr ? 'ينتهي العرض في :' : 'Expiration offre :'} {new Date(createdResult.initialOffer.expiresAt).toLocaleTimeString('fr-FR')}
                </span>
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmitOrder}
            className="p-4 sm:p-5 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-charcoal dark:text-ivory">
                {routingMode === 'smart_match'
                  ? isAr
                    ? 'Smart Match سيختار أفضل ورشة متاحة تلقائياً'
                    : 'Smart Match classera les ateliers par distance, disponibilité, délai, qualité et prix.'
                  : `${isAr ? 'الورشة المختارة :' : 'Atelier sélectionné :'} ${selectedPartner?.tradeName ?? '—'}`}
              </span>
              <span className="font-mono text-burgundy dark:text-brass-pale font-bold">
                {plateConfig.number || '48120'} | {plateConfig.prefectureCode} | {plateConfig.arabicLetter}
              </span>
            </div>

            {routingMode === 'nearest_partner' && selectedPartner && (
              <div className="p-3 rounded-lg bg-ivory dark:bg-walnut border border-sand-border dark:border-walnut-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold text-charcoal dark:text-ivory">
                    <span>{selectedPartner.tradeName}</span>
                    {selectedPartner.dataOrigin === 'MOCK_PILOT_DATA' && (
                      <span className="px-1.5 py-0.5 rounded bg-white dark:bg-walnut-surface border border-brass/45 text-brass-text dark:text-brass-pale text-[11px] font-mono">
                        MOCK_PILOT_DATA
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone dark:text-sand-soft">
                    {selectedPartner.city} · {selectedPartner.hours.openTime}–{selectedPartner.hours.closeTime} · ETA ~{selectedPartner.estimatedEtaMinutes ?? 60} min · {service === 'pickup' ? (isAr ? 'استلام من الورشة' : 'Retrait atelier') : service === 'delivery' ? (isAr ? 'توصيل محلي' : 'Livraison locale') : (isAr ? 'تركيب' : 'Pose sur véhicule')}
                  </p>
                </div>
                <div className="text-end font-mono">
                  <p className="font-bold text-burgundy dark:text-brass-pale">
                    {selectedPartner.matchingPriceDh ?? '—'} DH TTC
                  </p>
                  <p className="text-[11px] text-stone dark:text-sand-soft">
                    {service === 'delivery'
                      ? `${isAr ? 'يشمل التوصيل' : 'Dont livraison'} : ${selectedPartner.deliveryFeeDh} DH`
                      : service === 'installation'
                        ? `${isAr ? 'يشمل التركيب' : 'Dont pose'} : ${selectedPartner.installationFeeDh} DH`
                        : isAr ? 'بدون رسوم إضافية' : 'Sans frais additionnels'}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={isAr ? 'الاسم الكامل' : 'Nom complet'}
                className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut text-sm"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder={isAr ? 'رقم واتساب / الهاتف' : 'WhatsApp / Téléphone (+212...)'}
                className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut text-sm"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={isAr ? 'الحي أو العنوان (اختياري للاستلام)' : 'Quartier / adresse (optionnel si retrait)'}
                className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/60 dark:bg-walnut text-sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[11px] text-stone dark:text-sand-soft">
                {isAr
                  ? 'السعر النهائي يُحسب ويُجمّد على الخادم. لا يُطلب إرفاق البطاقة الرمادية لتصفح الشبكة.'
                  : 'Le prix et la commission sont calculés et figés côté serveur. Aucune validation immédiate requise pour parcourir.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold shrink-0 disabled:opacity-60"
              >
                {submitting
                  ? isAr
                    ? 'جارٍ الإرسال…'
                    : 'Envoi…'
                  : routingMode === 'smart_match'
                    ? isAr
                      ? 'ابحث لي عن أفضل ورشة'
                      : 'Lancer Smart Match'
                    : isAr
                      ? 'إرسال الطلب إلى الورشة المختارة'
                      : 'Envoyer la demande à cet atelier'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
