import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  List,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Phone,
  Search,
  ShieldCheck,
  Star,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import {
  DEFAULT_DISCOVERY_CITY,
  DISCOVERY_CITY_CENTERS,
  formatTelHref,
  placesService,
  requestUserGeolocation,
} from '../../lib/placesService';
import type { PlateConfig } from '../../types/order';
import type { GeoPoint } from '../../types/partnerNetwork';
import type {
  WorkshopClaimPrefill,
  WorkshopFilterChip,
  WorkshopListing,
  WorkshopSearchMeta,
} from '../../types/workshopListing';
import { WorkshopDiscoveryMap } from './WorkshopDiscoveryMap';
import { SecondaryHeader } from '../layout/SecondaryHeader';

interface FindEngraverPageProps {
  plateConfig: PlateConfig;
  lang: 'fr' | 'ar';
  darkMode?: boolean;
  onToggleLang: () => void;
  onBackToStore: () => void;
  onOrderDirectBlakty: () => void;
  onOrderWithPartner: (city: string, partnerId: string) => void;
  onClaimListing: (prefill: WorkshopClaimPrefill) => void;
  onNotify: (msg: string) => void;
}

const FILTER_CHIPS: Array<{ id: WorkshopFilterChip; labelFr: string; labelAr: string }> = [
  { id: 'all', labelFr: 'Tous', labelAr: 'الكل' },
  { id: 'partners', labelFr: 'Partenaires BLAKTY', labelAr: 'شركاء BLAKTY' },
  { id: 'delivery', labelFr: 'Livraison', labelAr: 'توصيل' },
  { id: 'installation', labelFr: 'Pose disponible', labelAr: 'تركيب متاح' },
  { id: 'open_now', labelFr: 'Ouvert maintenant', labelAr: 'مفتوح الآن' },
];

export function FindEngraverPage({
  plateConfig,
  lang,
  darkMode = false,
  onToggleLang,
  onBackToStore,
  onOrderDirectBlakty,
  onOrderWithPartner,
  onClaimListing,
  onNotify,
}: FindEngraverPageProps) {
  const isAr = lang === 'ar';
  const [city, setCity] = useState<string>(DEFAULT_DISCOVERY_CITY);
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [filterChip, setFilterChip] = useState<WorkshopFilterChip>('all');
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  const [listings, setListings] = useState<WorkshopListing[]>([]);
  const [meta, setMeta] = useState<WorkshopSearchMeta | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lastFetchedKeyRef = useRef<string>('');
  const quantityMode: 'single' | 'pair' | 'moto' = useMemo(() => {
    if (plateConfig.format === 'moto') return 'moto';
    return plateConfig.quantityMode === 'pair' ? 'pair' : 'single';
  }, [plateConfig.format, plateConfig.quantityMode]);

  const effectiveCenter: GeoPoint = useMemo(() => {
    if (userLocation && city === 'All') return userLocation;
    return (
      DISCOVERY_CITY_CENTERS[city]?.center ??
      DISCOVERY_CITY_CENTERS[DEFAULT_DISCOVERY_CITY].center
    );
  }, [city, userLocation]);

  const serverFilter: WorkshopFilterChip = filterChip === 'partners' ? 'all' : filterChip;
  const requestKey = `${city}|${submittedQuery}|${serverFilter}|${effectiveCenter.lat.toFixed(3)},${effectiveCenter.lng.toFixed(3)}|${plateConfig.format}|${quantityMode}|${lang}`;

  useEffect(() => {
    if (lastFetchedKeyRef.current === requestKey) return;
    const controller = new AbortController();
    let cancelled = false;
    setLoading(true);
    setError(null);

    placesService
      .searchWorkshops(
        {
          city,
          q: submittedQuery,
          lat: effectiveCenter.lat,
          lng: effectiveCenter.lng,
          radiusKm: 25,
          filter: serverFilter,
          format: plateConfig.format,
          quantityMode,
          lang,
        },
        controller.signal
      )
      .then((res) => {
        if (cancelled) return;
        lastFetchedKeyRef.current = requestKey;
        setListings(res.listings);
        setMeta(res.meta);
        setSelectedId((prev) =>
          prev && res.listings.some((l) => l.id === prev)
            ? prev
            : (res.listings[0]?.id ?? null)
        );
      })
      .catch((err) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return;
        lastFetchedKeyRef.current = requestKey; // Latch on error to avoid auto-retry loops
        setError(err instanceof Error ? err.message : 'Erreur chargement des ateliers.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    requestKey,
    city,
    submittedQuery,
    serverFilter,
    effectiveCenter.lat,
    effectiveCenter.lng,
    plateConfig.format,
    quantityMode,
    lang,
  ]);

  const visibleListings = useMemo(() => {
    if (filterChip === 'partners') {
      return listings.filter((l) => l.kind === 'ACTIVE_PARTNER');
    }
    return listings;
  }, [listings, filterChip]);

  const activePartnerCount = useMemo(
    () => visibleListings.filter((l) => l.kind === 'ACTIVE_PARTNER').length,
    [visibleListings]
  );

  async function handleGeolocate() {
    setGeoMessage(isAr ? 'جارٍ تحديد موقعك…' : 'Localisation en cours…');
    const result = await requestUserGeolocation();
    if (result.ok) {
      setUserLocation(result.location);
      setCity('All');
      lastFetchedKeyRef.current = '';
      setGeoMessage(
        isAr
          ? 'تم تحديد موقعك — النتائج مرتبة حسب الأقرب.'
          : 'Position détectée — ateliers classés par distance.'
      );
      onNotify(isAr ? 'تم تحديث الموقع' : 'Position mise à jour');
    } else {
      setGeoMessage(
        result.reason === 'denied'
          ? isAr
            ? 'تم رفض الإذن بالموقع — اختر مدينة يدوياً من القائمة.'
            : 'Géolocalisation refusée — choisissez une ville manuellement.'
          : isAr
            ? 'تحديد الموقع غير متاح حالياً — اختر مدينة يدوياً.'
            : 'Localisation indisponible — utilisez le sélecteur de ville.'
      );
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    lastFetchedKeyRef.current = '';
    setSubmittedQuery(searchInput.trim());
  }

  function handleClaim(listing: WorkshopListing) {
    if (listing.kind !== 'PUBLIC_LISTING') return;
    onClaimListing({
      tradeName: listing.name.replace(/\s*\(Exemple Démo[^)]*\)/i, '').trim(),
      address: listing.address.replace(/\s*\(adresse illustrative\)/i, '').trim(),
      city: listing.city,
      lat: listing.location.lat,
      lng: listing.location.lng,
      phone: listing.phone ?? '',
      googlePlaceId: listing.placeId,
    });
  }

  function handleOrderPartner(listing: WorkshopListing) {
    if (listing.kind !== 'ACTIVE_PARTNER') return;
    onOrderWithPartner(listing.city, listing.partnerId);
  }

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="min-h-screen bg-ivory dark:bg-walnut text-charcoal dark:text-ivory flex flex-col"
    >
      <SecondaryHeader
        title={isAr ? 'ابحث عن ورشة قريبة منك' : 'Trouver un graveur proche'}
        subtitle={
          isAr
            ? 'خريطة الورشات مستقلة عن خريطة الجهات والأكواد الإدارية'
            : 'Carte ateliers distincte de la carte administrative des 12 régions'
        }
        leading={
          <button
            type="button"
            onClick={onBackToStore}
            className="min-h-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 hover:border-burgundy focus-ring"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? 'rotate-180' : ''}`} />
            <span>{isAr ? 'العودة' : 'Boutique'}</span>
          </button>
        }
        actions={
          <>
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[44px] min-w-[44px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-xs font-semibold focus-ring"
            >
              {isAr ? 'FR' : 'AR'}
            </button>
            <button
              type="button"
              onClick={onOrderDirectBlakty}
              className="hidden sm:inline-flex min-h-[44px] px-3.5 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-semibold items-center gap-1.5 focus-ring"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {isAr ? 'طلب مباشر BLAKTY' : 'Direct BLAKTY'}
            </button>
          </>
        }
      />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex-1 space-y-4">
        {/* Search + City + Geolocation + Filter Chips */}
        <section className="p-4 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3">
          <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="relative md:col-span-5">
              <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={
                  isAr
                    ? 'حي، عنوان أو اسم ورشة (مثال: Lazaret)...'
                    : 'Quartier, adresse ou mot-clé (ex. Lazaret, graveur…)'
                }
                className="w-full min-h-[42px] ps-9 pe-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/70 dark:bg-walnut text-sm"
              />
            </div>

            <select
              aria-label={isAr ? 'اختر المدينة' : 'Sélectionner une ville'}
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setGeoMessage(null);
              }}
              className="md:col-span-3 min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory/70 dark:bg-walnut text-sm font-medium"
            >
              {Object.entries(DISCOVERY_CITY_CENTERS).map(([key, info]) => (
                <option key={key} value={key}>
                  {isAr ? info.labelAr : info.labelFr}
                </option>
              ))}
              <option value="All">{isAr ? 'جميع المدن / حول موقعي' : 'Toutes les villes / Ma position'}</option>
            </select>

            <div className="md:col-span-4 flex gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[42px] px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-bold"
              >
                {isAr ? 'بحث' : 'Rechercher'}
              </button>
              <button
                type="button"
                onClick={() => void handleGeolocate()}
                className="min-h-[42px] px-3.5 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold text-burgundy dark:text-brass-pale inline-flex items-center gap-1.5 shrink-0 hover:border-burgundy"
              >
                <LocateFixed className="h-3.5 w-3.5" />
                {isAr ? 'موقعي' : 'Me localiser'}
              </button>
            </div>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={isAr ? 'فلاتر الورشات' : 'Filtres ateliers'}>
              {FILTER_CHIPS.map((chip) => {
                const active = filterChip === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setFilterChip(chip.id)}
                    className={`min-h-[34px] px-3 rounded border text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-burgundy text-ivory border-burgundy'
                        : 'bg-ivory/70 dark:bg-walnut border-sand-border dark:border-walnut-border text-charcoal dark:text-ivory hover:border-brass'
                    }`}
                  >
                    {isAr ? chip.labelAr : chip.labelFr}
                  </button>
                );
              })}
            </div>

            <span dir="ltr" className="text-[11px] font-mono text-stone dark:text-sand-soft inline-block">
              {plateConfig.number || '48120'} | {plateConfig.prefectureCode} | {plateConfig.arabicLetter}
            </span>
          </div>

          {geoMessage && (
            <p className="text-[11px] text-stone dark:text-sand-soft">{geoMessage}</p>
          )}
        </section>

        {/* Honest fallback notice when Google Places API key is missing or unavailable */}
        {meta?.mode === 'fallback' && (
          <div className="p-3.5 rounded-xl bg-sand dark:bg-walnut-surface border border-brass/60 flex items-start gap-2.5 text-xs text-charcoal dark:text-ivory">
            <AlertTriangle className="h-4 w-4 text-brass-text dark:text-brass-pale shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">
                {isAr
                  ? 'وضع تجريبي (DEMO / NON VÉRIFIÉ)'
                  : 'Mode démo actif — fiches publiques DEMO / NON VÉRIFIÉ'}
              </p>
              <p className="text-stone dark:text-sand-soft">
                {isAr
                  ? meta.quotaExceeded
                    ? 'تم بلوغ حصة Google Places API — عرض أمثلة تجريبية غير موثقة مؤقتاً.'
                    : 'مفتاح Google Places API غير مهيأ على الخادم — عرض أمثلة تجريبية DEMO / NON VÉRIFIÉ.'
                  : meta.fallbackReason ??
                    'Les résultats Google Places en direct ne sont pas actifs actuellement.'}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-burgundy/10 border border-burgundy/40 text-xs font-semibold text-burgundy dark:text-alert-soft">
            {error}
          </div>
        )}

        {/* Mobile List / Map Toggle */}
        <div className="flex lg:hidden p-1 rounded-lg bg-sand dark:bg-walnut-surface border border-sand-border dark:border-walnut-border">
          <button
            type="button"
            onClick={() => setMobileView('list')}
            className={`flex-1 min-h-[38px] rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
              mobileView === 'list'
                ? 'bg-white dark:bg-walnut text-burgundy dark:text-brass-pale shadow-sm'
                : 'text-stone dark:text-sand-soft'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            {isAr ? `القائمة (${visibleListings.length})` : `Liste (${visibleListings.length})`}
          </button>
          <button
            type="button"
            onClick={() => setMobileView('map')}
            className={`flex-1 min-h-[38px] rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
              mobileView === 'map'
                ? 'bg-white dark:bg-walnut text-burgundy dark:text-brass-pale shadow-sm'
                : 'text-stone dark:text-sand-soft'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            {isAr ? 'الخريطة' : 'Carte'}
          </button>
        </div>

        {/* Desktop split (List start / Map end) — RTL flips automatically */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Synchronized Workshop List */}
          <div
            className={`lg:col-span-5 space-y-3 ${mobileView === 'map' ? 'hidden lg:block' : 'block'}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone dark:text-sand-soft">
              <span>
                {loading
                  ? isAr
                    ? 'جارٍ البحث…'
                    : 'Recherche en cours…'
                  : isAr
                    ? `${visibleListings.length} ورشة (${activePartnerCount} شريك BLAKTY)`
                    : `${visibleListings.length} résultat(s) · ${activePartnerCount} partenaire(s) BLAKTY`}
              </span>
              <span className="inline-flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-burgundy" /> BLAKTY
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-walnut-surface border border-brass" /> {isAr ? 'عامة' : 'Publique'}
                </span>
              </span>
            </div>

            {!loading && visibleListings.length === 0 && (
              <div className="p-5 rounded-xl bg-white dark:bg-walnut-surface border border-sand-border dark:border-walnut-border space-y-3 text-center">
                <p className="text-sm font-bold">
                  {isAr ? 'لا توجد ورشة مطابقة لهذا البحث' : 'Aucun atelier trouvé pour ces filtres'}
                </p>
                <p className="text-xs text-stone dark:text-sand-soft">
                  {isAr
                    ? 'يمكنك توسيع الفلتر أو الطلب مباشرة عبر BLAKTY مع توصيل آمن.'
                    : 'Élargissez vos filtres ou commandez directement via BLAKTY avec livraison sécurisée.'}
                </p>
              </div>
            )}

            <div className="space-y-3 lg:max-h-[calc(100vh-250px)] lg:overflow-y-auto lg:pe-1">
              {visibleListings.map((item) => {
                const isSelected = selectedId === item.id;
                const telHref = formatTelHref(item.phone);

                if (item.kind === 'ACTIVE_PARTNER') {
                  return (
                    <article
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`p-4 rounded-xl bg-white dark:bg-walnut-surface border transition-colors cursor-pointer space-y-3 ${
                        isSelected
                          ? 'border-burgundy ring-1 ring-burgundy/30'
                          : 'border-sand-border dark:border-walnut-border hover:border-brass'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-burgundy text-ivory text-[11px] font-bold">
                              {isAr ? 'شريك BLAKTY' : 'Partenaire BLAKTY'}
                            </span>
                            {item.dataOrigin === 'MOCK_PILOT_DATA' && (
                              <span className="px-1.5 py-0.5 rounded border border-brass/50 text-brass-text dark:text-brass-pale text-[11px] font-mono">
                                MOCK_PILOT_DATA
                              </span>
                            )}
                          </div>
                          <h2 className="text-sm font-extrabold text-charcoal dark:text-ivory">
                            {item.name}
                          </h2>
                          <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-burgundy dark:text-brass-pale" />
                            <span>{item.address}</span>
                          </p>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded border text-[11px] font-bold ${
                            item.isOpenNow
                              ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                              : 'bg-sand text-stone border-sand-strong'
                          }`}
                        >
                          {item.isOpenNow ? (isAr ? 'مفتوح' : 'Ouvert') : isAr ? 'مغلق' : 'Fermé'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {item.verifiedPriceDh !== null && (
                          <span className="font-mono font-extrabold text-burgundy dark:text-brass-pale">
                            {item.verifiedPriceDh} DH
                          </span>
                        )}
                        {item.distanceKm !== null && (
                          <span className="text-stone dark:text-sand-soft">{item.distanceKm} km</span>
                        )}
                        {item.estimatedEtaMinutes !== null && (
                          <span className="inline-flex items-center gap-1 text-stone dark:text-sand-soft">
                            <Clock className="h-3 w-3" /> ~{item.estimatedEtaMinutes} min
                          </span>
                        )}
                        {item.rating !== null && (
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <Star className="h-3 w-3 text-brass fill-brass" />
                            {item.rating} ({item.ratingCount})
                          </span>
                        )}
                        {item.hoursLabel && (
                          <span className="text-[11px] text-stone dark:text-sand-soft">{item.hoursLabel}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone dark:text-sand-soft">
                        {item.services.pickup && (
                          <span className="inline-flex items-center gap-1">
                            <Store className="h-3 w-3" /> {isAr ? 'استلام' : 'Retrait'}
                          </span>
                        )}
                        {item.services.delivery && (
                          <span className="inline-flex items-center gap-1">
                            <Truck className="h-3 w-3" /> {isAr ? 'توصيل' : 'Livraison'} (+{item.deliveryFeeDh} DH)
                          </span>
                        )}
                        {item.services.installation && (
                          <span className="inline-flex items-center gap-1">
                            <Wrench className="h-3 w-3" /> {isAr ? 'تركيب' : 'Pose'} (+{item.installationFeeDh} DH)
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOrderPartner(item);
                          }}
                          className="flex-1 min-h-[40px] px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-bold"
                        >
                          {isAr ? 'اطلب من هذا الشريك' : 'Commander ici'}
                        </button>
                        <a
                          href={item.directionsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[40px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Navigation className="h-3.5 w-3.5" />
                          {isAr ? 'الاتجاهات' : 'Itinéraire'}
                        </a>
                      </div>
                    </article>
                  );
                }

                // PUBLIC_LISTING card (strictly unaffiliated — never Partner / Verified / NARSA-certified)
                return (
                  <article
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`p-4 rounded-xl bg-white/90 dark:bg-walnut-surface/90 border transition-colors cursor-pointer space-y-2.5 ${
                      isSelected
                        ? 'border-brass ring-1 ring-brass/35'
                        : 'border-sand-border dark:border-walnut-border hover:border-brass'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded bg-sand dark:bg-walnut border border-sand-strong dark:border-walnut-border text-[11px] font-mono font-bold text-stone dark:text-sand-soft">
                          {item.verificationNote}
                        </span>
                        <h2 className="text-sm font-bold text-charcoal dark:text-ivory">
                          {item.name}
                        </h2>
                        <p className="text-xs text-stone dark:text-sand-soft flex items-start gap-1">
                          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-brass-text" />
                          <span>{item.address}</span>
                        </p>
                      </div>
                      {item.isOpenNow !== null && (
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded border text-[11px] font-bold ${
                            item.isOpenNow
                              ? 'bg-olive/12 text-olive dark:text-olive-light border-olive/35'
                              : 'bg-sand text-stone border-sand-strong'
                          }`}
                        >
                          {item.isOpenNow ? (isAr ? 'مفتوح' : 'Ouvert') : isAr ? 'مغلق' : 'Fermé'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone dark:text-sand-soft">
                      {item.distanceKm !== null && <span>{item.distanceKm} km</span>}
                      {item.rating !== null ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-charcoal dark:text-ivory">
                          <Star className="h-3 w-3 text-brass fill-brass" />
                          {item.rating} ({item.ratingCount}) · Google
                        </span>
                      ) : (
                        <span className="text-[11px]">{isAr ? 'غير مقيّم' : 'Note indisponible'}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <a
                        href={item.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-olive hover:bg-olive-dark text-ivory text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        {isAr ? 'الاتجاهات' : 'Itinéraire'}
                      </a>
                      {telHref && (
                        <a
                          href={telHref}
                          onClick={(e) => e.stopPropagation()}
                          className="min-h-[38px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-ivory dark:bg-walnut text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          {isAr ? 'اتصال' : 'Appeler'}
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClaim(item);
                      }}
                      className="text-[11px] font-semibold text-burgundy dark:text-brass-pale underline underline-offset-2 text-start"
                    >
                      {isAr
                        ? 'هل أنت صاحب هذه الورشة؟ انضم إلى BLAKTY'
                        : 'Vous êtes cet atelier ? Rejoindre BLAKTY'}
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Always-visible Direct BLAKTY fallback conversion card */}
            <div className="p-4 rounded-xl bg-walnut text-ivory border border-brass/55 space-y-2.5">
              <p className="text-xs font-bold">
                {activePartnerCount === 0
                  ? isAr
                    ? 'لا يوجد شريك BLAKTY مفعّل قريب حالياً'
                    : 'Aucun partenaire BLAKTY actif à proximité pour ces critères'
                  : isAr
                    ? 'تفضل التوصيل المباشر من BLAKTY؟'
                    : 'Vous préférez un traitement centralisé ?'}
              </p>
              <button
                type="button"
                onClick={onOrderDirectBlakty}
                className="w-full min-h-[42px] px-4 rounded-lg bg-burgundy hover:bg-burgundy-dark text-ivory text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="h-4 w-4" />
                {isAr
                  ? 'اطلب مباشرة عبر BLAKTY (توصيل آمن)'
                  : 'Commander directement via BLAKTY (Livraison sécurisée)'}
              </button>
            </div>
          </div>

          {/* Interactive Google Map (Right on LTR / Left on RTL) */}
          <div
            className={`lg:col-span-7 lg:sticky lg:top-20 h-[520px] lg:h-[calc(100vh-140px)] lg:max-h-[760px] ${
              mobileView === 'list' ? 'hidden lg:block' : 'block'
            }`}
          >
            <WorkshopDiscoveryMap
              listings={visibleListings}
              selectedId={selectedId}
              onSelect={(l) => setSelectedId(l.id)}
              center={effectiveCenter}
              userLocation={userLocation}
              lang={lang}
              darkMode={darkMode}
              onOrderPartner={handleOrderPartner}
              onClaimListing={handleClaim}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
