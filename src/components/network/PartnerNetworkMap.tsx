import { useMemo, useState } from 'react';
import {
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Search,
  Star,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import { PILOT_CITY_CENTERS } from '../../lib/partnerNetworkEngine';
import type { GeoPoint, PublicPartnerCard } from '../../types/partnerNetwork';

interface PartnerNetworkMapProps {
  partners: PublicPartnerCard[];
  selectedPartnerId: string | null;
  onSelectPartner: (partner: PublicPartnerCard) => void;
  userLocation: GeoPoint;
  onChangeUserLocation?: (loc: GeoPoint) => void;
  cityFilter: string;
  onCityFilterChange: (city: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  lang: 'fr' | 'ar';
  compact?: boolean;
}

/**
 * Interactive geolocated Partner Network Map — STRICTLY SEPARATE from MoroccoInteractiveMap
 * (administrative region/prefecture code map). Uses local equirectangular lat/lng projection
 * with zero external map API key requirement and strict NO-BLUE BLAKTY palette.
 */
export function PartnerNetworkMap({
  partners,
  selectedPartnerId,
  onSelectPartner,
  userLocation,
  onChangeUserLocation,
  cityFilter,
  onCityFilterChange,
  searchQuery,
  onSearchQueryChange,
  lang,
  compact = false,
}: PartnerNetworkMapProps) {
  const isAr = lang === 'ar';
  const [viewMode, setViewMode] = useState<'split' | 'list'>('split');

  const centerInfo = PILOT_CITY_CENTERS[cityFilter] ?? PILOT_CITY_CENTERS.Oujda;

  // Compute projection bounds in SVG 600x320 space
  const projection = useMemo(() => {
    const W = 600;
    const H = compact ? 260 : 320;
    const latCenter = centerInfo.center.lat;
    const lngCenter = centerInfo.center.lng;
    const kmPerDegLat = 111;
    const kmPerDegLng = Math.max(20, 111 * Math.cos((latCenter * Math.PI) / 180));
    const spanKm = centerInfo.zoomKm;
    const halfSpanLat = spanKm / 2 / kmPerDegLat;
    const halfSpanLng = (spanKm * (W / H)) / 2 / kmPerDegLng;

    const toXY = (pt: GeoPoint) => ({
      x: ((pt.lng - (lngCenter - halfSpanLng)) / (2 * halfSpanLng)) * W,
      y: ((latCenter + halfSpanLat - pt.lat) / (2 * halfSpanLat)) * H,
    });

    const toLatLng = (x: number, y: number): GeoPoint => ({
      lat: Number((latCenter + halfSpanLat - (y / H) * (2 * halfSpanLat)).toFixed(5)),
      lng: Number((lngCenter - halfSpanLng + (x / W) * (2 * halfSpanLng)).toFixed(5)),
    });

    const kmToPx = (km: number) => (km / (spanKm * (W / H))) * W;
    return { W, H, toXY, toLatLng, kmToPx };
  }, [centerInfo, compact]);

  const selectedPartner =
    partners.find((p) => p.id === selectedPartnerId) ?? partners[0] ?? null;

  function statusLabel(avail: PublicPartnerCard['availability']) {
    if (avail === 'open') return isAr ? 'مفتوح' : 'Ouvert';
    if (avail === 'closed') return isAr ? 'مغلق حالياً' : 'Fermé';
    return isAr ? 'غير متاح' : 'Indisponible';
  }

  function statusColor(avail: PublicPartnerCard['availability']) {
    if (avail === 'open') return '#3B5B40'; // Olive
    if (avail === 'closed') return '#A68446'; // Brass
    return '#786D65'; // Stone
  }

  function handleSvgClick(e: React.MouseEvent<SVGSVGElement>) {
    if (!onChangeUserLocation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * projection.W;
    const y = ((e.clientY - rect.top) / rect.height) * projection.H;
    onChangeUserLocation(projection.toLatLng(x, y));
  }

  const userPt = projection.toXY(userLocation);

  return (
    <div className="space-y-4">
      {/* Toolbar : city filter + search + map/list toggle */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="h-4 w-4 text-brass-text absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder={
              isAr ? 'ابحث باسم الورشة أو العنوان...' : 'Rechercher un atelier, quartier ou ville…'
            }
            className="w-full min-h-[42px] ps-9 pe-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-sm text-charcoal dark:text-ivory"
          />
        </div>
        <select
          aria-label={isAr ? 'اختر المدينة' : 'Zone pilote'}
          value={cityFilter}
          onChange={(e) => onCityFilterChange(e.target.value)}
          className="min-h-[42px] px-3 rounded-lg border border-sand-strong dark:border-walnut-border bg-white dark:bg-walnut-surface text-sm font-medium text-charcoal dark:text-ivory"
        >
          {Object.entries(PILOT_CITY_CENTERS).map(([key, val]) => (
            <option key={key} value={key}>
              {val.label}
            </option>
          ))}
        </select>
        <div className="inline-flex rounded-lg border border-sand-strong dark:border-walnut-border overflow-hidden shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`min-h-[42px] px-3 text-xs font-semibold ${
              viewMode === 'split'
                ? 'bg-burgundy text-ivory'
                : 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory'
            }`}
          >
            {isAr ? 'خريطة' : 'Carte'}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`min-h-[42px] px-3 text-xs font-semibold ${
              viewMode === 'list'
                ? 'bg-burgundy text-ivory'
                : 'bg-white dark:bg-walnut-surface text-charcoal dark:text-ivory'
            }`}
          >
            {isAr ? 'قائمة' : 'Liste'}
          </button>
        </div>
      </div>

      {/* Distinct legend / non-certification note */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone dark:text-sand-soft">
        <span>
          {isAr
            ? 'خريطة الورشات الشريكة (مستقلة عن خريطة الجهات والأرقام الإدارية) — لا يتطلب رفع البطاقة الرمادية للتصفح.'
            : 'Carte du réseau d’ateliers (distincte de la carte des 12 régions). Aucune carte grise requise pour parcourir.'}
        </span>
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-olive" /> {isAr ? 'مفتوح' : 'Ouvert'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-brass" /> {isAr ? 'مغلق' : 'Fermé'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-burgundy" /> {isAr ? 'موقعك' : 'Votre point'}
          </span>
        </span>
      </div>

      <div className={`grid gap-4 ${viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Geolocated interactive SVG map */}
        {viewMode === 'split' && (
          <div className="lg:col-span-7 rounded-xl border border-sand-border dark:border-walnut-border bg-sand dark:bg-walnut overflow-hidden">
            <svg
              viewBox={`0 0 ${projection.W} ${projection.H}`}
              role="img"
              aria-label={
                isAr
                  ? 'خريطة تفاعلية لشبكة ورشات BLAKTY'
                  : 'Carte interactive géolocalisée des ateliers partenaires BLAKTY'
              }
              onClick={handleSvgClick}
              className="w-full h-auto block cursor-crosshair select-none"
            >
              {/* Warm drafting grid background (no blue) */}
              <rect width={projection.W} height={projection.H} fill="currentColor" className="text-ivory-rose dark:text-charcoal" />
              {Array.from({ length: 12 }).map((_, i) => (
                <line
                  key={`v-${i}`}
                  x1={(i + 1) * (projection.W / 12)}
                  y1={0}
                  x2={(i + 1) * (projection.W / 12)}
                  y2={projection.H}
                  stroke="#A68446"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
              ))}
              {Array.from({ length: 7 }).map((_, i) => (
                <line
                  key={`h-${i}`}
                  x1={0}
                  y1={(i + 1) * (projection.H / 7)}
                  x2={projection.W}
                  y2={(i + 1) * (projection.H / 7)}
                  stroke="#A68446"
                  strokeOpacity="0.16"
                  strokeWidth="1"
                />
              ))}

              {/* Coverage radius ring for selected partner */}
              {selectedPartner && (() => {
                const pt = projection.toXY(selectedPartner.location);
                const r = Math.min(240, Math.max(18, projection.kmToPx(selectedPartner.coverageRadiusKm)));
                return (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={r}
                    fill="#7A1F2B"
                    fillOpacity="0.06"
                    stroke="#7A1F2B"
                    strokeDasharray="4 4"
                    strokeOpacity="0.4"
                    strokeWidth="1.2"
                  />
                );
              })()}

              {/* User reference point */}
              <g transform={`translate(${Math.min(projection.W - 14, Math.max(14, userPt.x))}, ${Math.min(projection.H - 14, Math.max(14, userPt.y))})`}>
                <circle r="11" fill="#7A1F2B" fillOpacity="0.18" />
                <circle r="5" fill="#7A1F2B" stroke="#F8F4EC" strokeWidth="2" />
              </g>

              {/* Partner pins (selected rendered last so label is always unobstructed) */}
              {[...partners]
                .sort((a, b) => (a.id === selectedPartner?.id ? 1 : b.id === selectedPartner?.id ? -1 : 0))
                .map((p) => {
                  const pt = projection.toXY(p.location);
                  const clampedX = Math.min(projection.W - 36, Math.max(36, pt.x));
                  const clampedY = Math.min(projection.H - 28, Math.max(38, pt.y));
                  const isSelected = selectedPartner?.id === p.id;
                  const fill = isSelected ? '#7A1F2B' : statusColor(p.availability);
                  const badgeW = isSelected ? 48 : 42;
                  const labelText = p.tradeName.replace(/\s*\(PILOT\)/i, '').slice(0, 26);
                  const labelW = Math.max(108, labelText.length * 5.6 + 18);
                  const labelOffsetX =
                    clampedX - labelW / 2 < 8
                      ? 8 - (clampedX - labelW / 2)
                      : clampedX + labelW / 2 > projection.W - 8
                        ? projection.W - 8 - (clampedX + labelW / 2)
                        : 0;
                  return (
                    <g
                      key={p.id}
                      transform={`translate(${clampedX}, ${clampedY})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPartner(p);
                      }}
                      className="cursor-pointer"
                    >
                      {isSelected && <circle r="22" fill="#7A1F2B" fillOpacity="0.14" />}
                      <rect
                        x={-badgeW / 2}
                        y={-12}
                        width={badgeW}
                        height={24}
                        rx="6"
                        fill={fill}
                        stroke="#F8F4EC"
                        strokeWidth="2"
                      />
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#F8F4EC"
                        fontFamily="monospace"
                      >
                        {p.matchingPriceDh ? `${p.matchingPriceDh}` : 'P'}
                      </text>
                      {isSelected && (
                        <g transform={`translate(${labelOffsetX}, -22)`}>
                          <rect
                            x={-labelW / 2}
                            y="-15"
                            width={labelW}
                            height="18"
                            rx="4"
                            fill="#231E1B"
                            fillOpacity="0.94"
                          />
                          <text
                            y="-3"
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="600"
                            fill="#F8F4EC"
                          >
                            {labelText}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

              {/* Coordinates caption with readable backdrop */}
              <rect
                x="8"
                y={projection.H - 24}
                width={projection.W - 16}
                height="18"
                rx="4"
                fill="currentColor"
                fillOpacity="0.82"
                className="text-ivory dark:text-walnut"
              />
              <text x="14" y={projection.H - 11} fontSize="10" fill="#5A4F48" fontFamily="monospace">
                {centerInfo.label} · {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
                {onChangeUserLocation ? (isAr ? ' (انقر لتحريك موقعك)' : ' (cliquez pour déplacer votre point)') : ''}
              </text>
            </svg>
          </div>
        )}

        {/* Searchable partner list & selected detail card */}
        <div className={`${viewMode === 'split' ? 'lg:col-span-5' : ''} space-y-2.5 max-h-[380px] overflow-y-auto pe-1`}>
          {partners.length === 0 ? (
            <div className="p-6 rounded-xl border border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface text-center text-sm text-stone dark:text-sand-soft">
              {isAr
                ? 'لا توجد ورشة نشطة تطابق بحثكم حالياً.'
                : 'Aucun atelier actif ne correspond à votre filtre actuel.'}
            </div>
          ) : (
            partners.map((p) => {
              const isSelected = selectedPartner?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPartner(p)}
                  className={`w-full text-start p-3.5 rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-burgundy bg-burgundy/5 dark:bg-burgundy/15'
                      : 'border-sand-border dark:border-walnut-border bg-white dark:bg-walnut-surface hover:border-brass'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-charcoal dark:text-ivory truncate">
                        {p.tradeName}
                      </p>
                      <p className="text-xs text-stone dark:text-sand-soft flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 shrink-0 text-burgundy dark:text-brass-pale" />
                        <span className="truncate">{p.city} · {p.address}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[11px] font-bold border ${
                        p.availability === 'open'
                          ? 'bg-olive/15 text-olive border-olive/40 dark:text-olive-light'
                          : 'bg-brass/15 text-brass-text border-brass/40 dark:text-brass-pale'
                      }`}
                    >
                      {statusLabel(p.availability)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-charcoal-soft dark:text-sand">
                    <span className="font-mono font-bold text-burgundy dark:text-brass-pale">
                      {p.matchingPriceDh ?? '—'} DH
                    </span>
                    {p.distanceKm !== null && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Navigation className="h-3 w-3" /> {p.distanceKm.toFixed(1)} km
                      </span>
                    )}
                    {p.estimatedEtaMinutes !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> ~{p.estimatedEtaMinutes} min
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 text-brass fill-brass" />
                      {p.ratingCount > 0 ? `${p.ratingAvg} (${p.ratingCount})` : isAr ? 'جديد' : 'Nouveau'}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone dark:text-sand-soft">
                    <span className="inline-flex items-center gap-2">
                      {p.services.pickup && (
                        <span className="inline-flex items-center gap-1">
                          <Store className="h-3 w-3" /> {isAr ? 'استلام' : 'Retrait'}
                        </span>
                      )}
                      {p.services.delivery && (
                        <span className="inline-flex items-center gap-1">
                          <Truck className="h-3 w-3" /> {isAr ? 'توصيل' : 'Livraison'}
                        </span>
                      )}
                      {p.services.installation && (
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="h-3 w-3" /> {isAr ? 'تركيب' : 'Pose'}
                        </span>
                      )}
                    </span>
                    <span>
                      {p.hours.openTime}–{p.hours.closeTime}
                    </span>
                  </div>

                  <div className="mt-2 pt-2 border-t border-sand dark:border-walnut-border flex items-center justify-between text-[11px]">
                    <a
                      href={p.directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1 font-semibold text-burgundy dark:text-brass-pale hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      {isAr ? 'الاتجاهات' : 'Itinéraire'}
                    </a>
                    {p.dataOrigin === 'MOCK_PILOT_DATA' && (
                      <span className="font-mono text-[11px] text-brass-text dark:text-brass-pale">
                        MOCK_PILOT_DATA
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
