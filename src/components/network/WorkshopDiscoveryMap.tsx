import { useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  useAdvancedMarkerRef,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import type { GeoPoint } from '../../types/partnerNetwork';
import type { WorkshopListing } from '../../types/workshopListing';

interface WorkshopDiscoveryMapProps {
  listings: WorkshopListing[];
  selectedId: string | null;
  onSelect: (listing: WorkshopListing) => void;
  center: GeoPoint;
  userLocation: GeoPoint | null;
  lang: 'fr' | 'ar';
  darkMode?: boolean;
  onOrderPartner: (listing: WorkshopListing) => void;
  onClaimListing: (listing: WorkshopListing) => void;
}

function MapViewportSync({ center, listingsCount }: { center: GeoPoint; listingsCount: number }) {
  const map = useMap();
  const lastKeyRef = useRef('');
  const key = `${center.lat.toFixed(3)},${center.lng.toFixed(3)}|${listingsCount}`;

  useEffect(() => {
    if (!map || lastKeyRef.current === key) return;
    lastKeyRef.current = key;
    map.panTo(center);
  }, [map, center.lat, center.lng, key, center]);

  return null;
}

function WorkshopMarkerItem({
  listing,
  selected,
  onSelect,
  onOrderPartner,
  onClaimListing,
  lang,
}: {
  listing: WorkshopListing;
  selected: boolean;
  onSelect: (l: WorkshopListing) => void;
  onOrderPartner: (l: WorkshopListing) => void;
  onClaimListing: (l: WorkshopListing) => void;
  lang: 'fr' | 'ar';
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const isPartner = listing.kind === 'ACTIVE_PARTNER';
  const isAr = lang === 'ar';

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={listing.location}
        title={listing.name}
        zIndex={selected ? 50 : isPartner ? 30 : 15}
        onClick={() => onSelect(listing)}
      >
        <div
          className={`px-2 py-1 rounded border text-[11px] font-bold shadow-sm cursor-pointer transition-transform ${
            selected ? 'scale-110' : 'hover:scale-105'
          } ${
            isPartner
              ? 'bg-burgundy text-ivory border-burgundy-dark'
              : 'bg-walnut-surface text-ivory border-brass'
          }`}
        >
          {isPartner && listing.verifiedPriceDh !== null
            ? `${listing.verifiedPriceDh} DH`
            : isPartner
              ? isAr
                ? 'شريك'
                : 'BLAKTY'
              : isAr
                ? 'ورشة'
                : 'Atelier'}
        </div>
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => onSelect(listing)}>
          <div className="space-y-1.5 text-xs text-charcoal p-0.5" dir={isAr ? 'rtl' : 'ltr'}>
            <div className="flex items-start justify-between gap-2">
              <p className="font-bold leading-snug">{listing.name}</p>
              <span
                className={`shrink-0 px-1.5 py-0.5 rounded text-[11px] font-bold border ${
                  isPartner
                    ? 'bg-burgundy/10 text-burgundy border-burgundy/35'
                    : 'bg-sand text-stone border-sand-strong'
                }`}
              >
                {isPartner
                  ? isAr
                    ? 'شريك'
                    : 'Partenaire'
                  : listing.verificationNote}
              </span>
            </div>
            <p className="text-[11px] text-stone leading-snug">{listing.address}</p>
            <div className="flex items-center gap-2 pt-1">
              {isPartner ? (
                <button
                  type="button"
                  onClick={() => onOrderPartner(listing)}
                  className="px-2.5 py-1 rounded bg-burgundy text-ivory text-[11px] font-semibold"
                >
                  {isAr ? 'اطلب هنا' : 'Commander ici'}
                </button>
              ) : (
                <>
                  <a
                    href={listing.directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-olive text-ivory text-[11px] font-semibold"
                  >
                    <Navigation className="h-3 w-3" />
                    {isAr ? 'الاتجاهات' : 'Itinéraire'}
                  </a>
                  <button
                    type="button"
                    onClick={() => onClaimListing(listing)}
                    className="text-[11px] font-semibold underline text-burgundy"
                  >
                    {isAr ? 'انضم' : 'Rejoindre'}
                  </button>
                </>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

/** Warm monochrome fallback SVG grid when Google Maps JS key is missing or quota is exhausted. */
function FallbackDraftingMap({
  listings,
  selectedId,
  onSelect,
  center,
  userLocation,
  lang,
}: {
  listings: WorkshopListing[];
  selectedId: string | null;
  onSelect: (l: WorkshopListing) => void;
  center: GeoPoint;
  userLocation: GeoPoint | null;
  lang: 'fr' | 'ar';
}) {
  const isAr = lang === 'ar';
  const bounds = useMemo(() => {
    const pts = [center, ...(userLocation ? [userLocation] : []), ...listings.map((l) => l.location)];
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const padLat = Math.max(0.015, (maxLat - minLat) * 0.35);
    const padLng = Math.max(0.018, (maxLng - minLng) * 0.35);
    return {
      minLat: minLat - padLat,
      maxLat: maxLat + padLat,
      minLng: minLng - padLng,
      maxLng: maxLng + padLng,
    };
  }, [center, userLocation, listings]);

  const toXY = (pt: GeoPoint) => {
    const x = ((pt.lng - bounds.minLng) / Math.max(0.001, bounds.maxLng - bounds.minLng)) * 600;
    const y = (1 - (pt.lat - bounds.minLat) / Math.max(0.001, bounds.maxLat - bounds.minLat)) * 420;
    return { x, y };
  };

  const refPt = toXY(userLocation ?? center);

  return (
    <div className="relative h-full min-h-[420px] w-full rounded-xl overflow-hidden border border-sand-border dark:border-walnut-border bg-sand dark:bg-charcoal">
      <svg viewBox="0 0 600 420" className="w-full h-full object-cover" role="img" aria-label={isAr ? 'خريطة الورشات التجريبية' : 'Carte de découverte ateliers (mode démo)'}>
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`vx-${i}`} x1={i * 50} y1={0} x2={i * 50} y2={420} stroke="#D5C8B0" strokeOpacity="0.55" />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`hy-${i}`} x1={0} y1={i * 50} x2={600} y2={i * 50} stroke="#D5C8B0" strokeOpacity="0.55" />
        ))}
        <circle cx={refPt.x} cy={refPt.y} r="7" fill="#A68446" fillOpacity="0.28" stroke="#A68446" strokeWidth="2" />
        <circle cx={refPt.x} cy={refPt.y} r="3" fill="#7A1F2B" />

        {listings.map((item) => {
          const p = toXY(item.location);
          const isSelected = selectedId === item.id;
          const isPartner = item.kind === 'ACTIVE_PARTNER';
          const fill = isPartner ? '#7A1F2B' : '#2A201B';
          const stroke = isSelected ? '#A68446' : isPartner ? '#5E1620' : '#7E622E';
          const label = isPartner && item.verifiedPriceDh !== null ? `${item.verifiedPriceDh} DH` : isPartner ? 'BLAKTY' : 'Public';
          return (
            <g
              key={item.id}
              transform={`translate(${p.x}, ${p.y})`}
              onClick={() => onSelect(item)}
              className="cursor-pointer"
            >
              <rect x={-26} y={-14} width={52} height={24} rx={5} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.2} />
              <text x={0} y={2} textAnchor="middle" fill="#F8F4EC" fontSize="10" fontWeight="700" fontFamily="monospace">
                {label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="absolute bottom-3 start-3 end-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-ivory/92 dark:bg-walnut/92 border border-sand-border dark:border-walnut-border text-[11px] text-stone dark:text-sand-soft">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <MapPin className="h-3.5 w-3.5 text-burgundy dark:text-brass-pale" />
          {isAr
            ? 'خريطة تجريبية بديلة (مفتاح Google Maps غير نشط حالياً).'
            : 'Vue carte démo (clé Google Maps absente ou quota atteint).'}
        </span>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`plaque immatriculation ${center.lat},${center.lng}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-burgundy dark:text-brass-pale underline"
        >
          <ExternalLink className="h-3 w-3" />
          Google Maps
        </a>
      </div>
    </div>
  );
}

export function WorkshopDiscoveryMap(props: WorkshopDiscoveryMapProps) {
  const {
    listings,
    selectedId,
    onSelect,
    center,
    userLocation,
    lang,
    darkMode = false,
    onOrderPartner,
    onClaimListing,
  } = props;

  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim();
  const mapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID ?? '').trim() || 'DEMO_MAP_ID';
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    const onQuota = () => setMapFailed(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  if (!mapsApiKey || mapFailed) {
    return (
      <FallbackDraftingMap
        listings={listings}
        selectedId={selectedId}
        onSelect={onSelect}
        center={center}
        userLocation={userLocation}
        lang={lang}
      />
    );
  }

  return (
    <div className="relative h-full min-h-[460px] w-full rounded-xl overflow-hidden border border-sand-border dark:border-walnut-border bg-sand dark:bg-charcoal">
      {/* Subtle warm tone harmonizes base tiles with BLAKTY's Oriental Moroccan palette without hiding map labels */}
      <div className={`h-full w-full ${darkMode ? 'sepia-[0.08] contrast-[0.96]' : 'sepia-[0.14] saturate-[0.82] contrast-[0.98]'}`}>
        <APIProvider
          apiKey={mapsApiKey}
          libraries={['marker']}
          language={lang}
          region="MA"
        >
          <GoogleMap
            mapId={mapId}
            defaultCenter={center}
            defaultZoom={13}
            gestureHandling="greedy"
            colorScheme={darkMode ? 'DARK' : 'LIGHT'}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={true}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="h-full w-full"
          >
            <MapViewportSync center={center} listingsCount={listings.length} />

            {userLocation && (
              <AdvancedMarker position={userLocation} title={lang === 'ar' ? 'موقعك' : 'Votre position'} zIndex={40}>
                <div className="h-4 w-4 rounded-full bg-brass border-2 border-ivory shadow" />
              </AdvancedMarker>
            )}

            {listings.map((listing) => (
              <WorkshopMarkerItem
                key={listing.id}
                listing={listing}
                selected={selectedId === listing.id}
                onSelect={onSelect}
                onOrderPartner={onOrderPartner}
                onClaimListing={onClaimListing}
                lang={lang}
              />
            ))}
          </GoogleMap>
        </APIProvider>
      </div>
    </div>
  );
}
