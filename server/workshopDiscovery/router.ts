import type { Express } from 'express';
import { LruTtlCache } from '../security.ts';
import {
  PILOT_CITY_CENTERS,
  computePartnerQuote,
  getPartnerAvailability,
  haversineDistanceKm,
} from '../../packages/contracts/partnerNetworkEngine.ts';
import {
  DEFAULT_DISCOVERY_CITY,
  DISCOVERY_CITY_CENTERS,
  SEED_PILOT_WORKSHOPS,
  buildGoogleDirectionsUrl,
} from '../../packages/contracts/placesService.ts';
import type { PlateFormatId } from '../../packages/contracts/types/order.ts';
import type {
  GeoPoint,
  PartnerRecord,
  PartnerServiceFlag,
} from '../../packages/contracts/types/partnerNetwork.ts';
import type {
  ActivePartnerWorkshopListing,
  PublicWorkshopListing,
  WorkshopListing,
  WorkshopSearchResponse,
} from '../../packages/contracts/types/workshopListing.ts';

interface GooglePlacesNewPlace {
  id?: string;
  displayName?: { text?: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { openNow?: boolean };
  currentOpeningHours?: { openNow?: boolean };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  googleMapsUri?: string;
  googleMapsLinks?: { directionsUri?: string };
  businessStatus?: string;
}

interface CacheEntry {
  expiresAt: number;
  places: Array<Omit<PublicWorkshopListing, 'distanceKm'>>;
  mode: 'live' | 'fallback';
  fallbackReason?: string;
  quotaExceeded?: boolean;
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const PLACES_SEARCH_TEXT_ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';
const PLACES_FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.businessStatus',
  'places.googleMapsUri',
  'places.googleMapsLinks.directionsUri',
  'places.rating',
  'places.userRatingCount',
  'places.currentOpeningHours.openNow',
  'places.regularOpeningHours.openNow',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
].join(',');

export interface WorkshopDiscoveryDeps {
  app: Express;
  getPartners: () => PartnerRecord[];
  /** Optional custom fetch override for unit tests. */
  fetchFn?: typeof fetch;
  /** Optional explicit API key override for tests. */
  apiKeyOverride?: string;
}

function resolveCityCenter(city: string): GeoPoint {
  return (
    DISCOVERY_CITY_CENTERS[city]?.center ??
    PILOT_CITY_CENTERS[city]?.center ??
    DISCOVERY_CITY_CENTERS[DEFAULT_DISCOVERY_CITY].center
  );
}

function mapGooglePlace(
  place: GooglePlacesNewPlace,
  fallbackCity: string
): Omit<PublicWorkshopListing, 'distanceKm'> | null {
  const lat = place.location?.latitude;
  const lng = place.location?.longitude;
  if (!place.id || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const openNow =
    typeof place.currentOpeningHours?.openNow === 'boolean'
      ? place.currentOpeningHours.openNow
      : typeof place.regularOpeningHours?.openNow === 'boolean'
        ? place.regularOpeningHours.openNow
        : null;

  const phone = place.internationalPhoneNumber || place.nationalPhoneNumber || null;

  return {
    id: `pub-gp-${place.id}`,
    kind: 'PUBLIC_LISTING',
    placeId: place.id,
    source: 'google_places',
    name: place.displayName?.text?.trim() || 'Atelier (fiche publique Google)',
    city: fallbackCity,
    address: place.formattedAddress?.trim() || fallbackCity,
    location: { lat: Number(lat), lng: Number(lng) },
    phone,
    rating: typeof place.rating === 'number' ? place.rating : null,
    ratingCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : 0,
    isOpenNow: openNow,
    hoursLabel: openNow === true ? 'Ouvert' : openNow === false ? 'Fermé' : null,
    businessStatus: place.businessStatus ?? null,
    googleMapsUri: place.googleMapsUri ?? null,
    directionsUrl:
      place.googleMapsLinks?.directionsUri ||
      buildGoogleDirectionsUrl(Number(lat), Number(lng), place.id),
    claimable: true,
    verificationNote: 'Fiche publique Google',
  };
}

function buildSeedFallback(
  city: string,
  center: GeoPoint,
  query: string
): Array<Omit<PublicWorkshopListing, 'distanceKm'>> {
  const q = query.trim().toLowerCase();
  let pool = SEED_PILOT_WORKSHOPS.filter(
    (item) => city === 'All' || item.city.toLowerCase() === city.toLowerCase()
  );
  if (pool.length === 0) {
    // When user picks a city without a curated demo entry, keep nearest demos transparently labeled
    pool = [...SEED_PILOT_WORKSHOPS].sort(
      (a, b) => haversineDistanceKm(center, a.location) - haversineDistanceKm(center, b.location)
    ).slice(0, 2);
  }
  if (q && !/plaque|graveur|signalisation|auto|immatricul/.test(q)) {
    const matched = pool.filter((item) =>
      `${item.name} ${item.address} ${item.city}`.toLowerCase().includes(q)
    );
    if (matched.length > 0) return matched;
  }
  return pool;
}

export function mountWorkshopDiscoveryRoutes({
  app,
  getPartners,
  fetchFn = fetch,
  apiKeyOverride,
}: WorkshopDiscoveryDeps) {
  // Short-lived bounded in-memory LRU cache (max 500 entries, no disk persistence)
  const cache = new LruTtlCache<CacheEntry>(500, 60_000);

  app.get('/api/network/workshops/discover', async (req, res) => {
    const cityParam = String(req.query.city ?? DEFAULT_DISCOVERY_CITY).trim() || DEFAULT_DISCOVERY_CITY;
    const rawQuery = String(req.query.q ?? '').trim().slice(0, 120);
    const openNowOnly = req.query.openNow === 'true';
    const rawService = String(req.query.service ?? '').trim();
    const serviceFilter: PartnerServiceFlag | null =
      rawService === 'delivery' || rawService === 'installation' || rawService === 'pickup'
        ? rawService
        : null;
    const rawFormat = String(req.query.format ?? 'car-front');
    const format: PlateFormatId =
      rawFormat === 'car-rear' || rawFormat === 'moto' || rawFormat === 'special'
        ? rawFormat
        : 'car-front';
    const rawQty = String(req.query.quantityMode ?? 'pair');
    const quantityMode: 'single' | 'pair' | 'moto' =
      rawQty === 'single' || rawQty === 'moto' ? rawQty : 'pair';
    const lang = req.query.lang === 'ar' ? 'ar' : 'fr';

    const parsedLat = Number(req.query.lat);
    const parsedLng = Number(req.query.lng);
    const center: GeoPoint =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      Math.abs(parsedLat) <= 90 &&
      Math.abs(parsedLng) <= 180 &&
      req.query.lat !== undefined &&
      req.query.lng !== undefined
        ? { lat: parsedLat, lng: parsedLng }
        : resolveCityCenter(cityParam);

    const parsedRadiusKm = Number(req.query.radiusKm);
    const radiusKm =
      Number.isFinite(parsedRadiusKm) && parsedRadiusKm >= 1 && parsedRadiusKm <= 50
        ? parsedRadiusKm
        : 20;
    const radiusMeters = Math.round(radiusKm * 1000);

    // 1. Collect BLAKTY DB ACTIVE_PARTNER listings ONLY (never REGISTERED / VERIFIED / SUSPENDED)
    const activePartners = getPartners()
      .filter((p) => p.status === 'ACTIVE_PARTNER')
      .filter((p) => cityParam === 'All' || p.city.toLowerCase() === cityParam.toLowerCase())
      .filter((p) => (!serviceFilter ? true : Boolean(p.services[serviceFilter])))
      .filter((p) => {
        if (!rawQuery) return true;
        const q = rawQuery.toLowerCase();
        return (
          `${p.tradeName} ${p.city} ${p.address}`.toLowerCase().includes(q) ||
          /plaque|graveur|signalisation|immatricul/.test(q)
        );
      });

    const claimedPlaceIds = new Set(
      activePartners.map((p) => p.googlePlaceId).filter((id): id is string => Boolean(id))
    );

    const partnerListings: ActivePartnerWorkshopListing[] = activePartners
      .map((p) => {
        const quote = computePartnerQuote(p, format, quantityMode, serviceFilter ?? 'pickup');
        const openNow = getPartnerAvailability(p) === 'open';
        return {
          id: `partner-${p.id}`,
          kind: 'ACTIVE_PARTNER' as const,
          partnerId: p.id,
          dataOrigin: p.dataOrigin,
          name: p.tradeName,
          city: p.city,
          address: p.address,
          location: p.location,
          distanceKm: haversineDistanceKm(center, p.location),
          phone: p.phone,
          whatsapp: p.whatsapp,
          rating: p.ratingCount > 0 ? p.ratingAvg : null,
          ratingCount: p.ratingCount,
          isOpenNow: openNow,
          hoursLabel: `${p.hours.openTime}–${p.hours.closeTime}`,
          services: p.services,
          verifiedPriceDh: quote?.totalDh ?? null,
          deliveryFeeDh: p.deliveryFeeDh,
          installationFeeDh: p.installationFeeDh,
          estimatedEtaMinutes: quote?.etaMinutes ?? null,
          coverageRadiusKm: p.coverageRadiusKm,
          directionsUrl: buildGoogleDirectionsUrl(p.location.lat, p.location.lng, p.googlePlaceId),
          googlePlaceId: p.googlePlaceId ?? null,
        };
      })
      .filter((p) => (!openNowOnly ? true : p.isOpenNow === true))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

    // 2. Fetch PUBLIC_LISTING from Google Places API (New) proxy (NEVER falls back to VITE_ browser key)
    const apiKey = (
      apiKeyOverride !== undefined
        ? apiKeyOverride
        : process.env.GOOGLE_MAPS_API_KEY || ''
    ).trim();

    if (apiKeyOverride === undefined && !apiKey) {
      res.status(500).json({
        error: 'GOOGLE_MAPS_API_KEY manquant côté serveur (le repli vers VITE_GOOGLE_MAPS_API_KEY est interdit).',
      });
      return;
    }

    const searchQuery = rawQuery
      ? `${rawQuery}${cityParam !== 'All' ? ` ${cityParam}` : ' Maroc'}`
      : `plaque immatriculation graveur signalisation auto ${cityParam === 'All' ? 'Oujda' : cityParam} Maroc`;

    let rawPublic: Array<Omit<PublicWorkshopListing, 'distanceKm'>>;
    let mode: 'live' | 'fallback' = 'fallback';
    let fallbackReason: string | undefined;
    let quotaExceeded = false;

    if (!apiKey) {
      rawPublic = buildSeedFallback(cityParam, center, rawQuery);
      fallbackReason = 'Clé Google Places API non configurée côté serveur — affichage des exemples DEMO / NON VÉRIFIÉ.';
    } else {
      const cacheKey = `${lang}|${center.lat.toFixed(2)}|${center.lng.toFixed(2)}|${radiusMeters}|${searchQuery.toLowerCase()}`;
      const cached = cache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        rawPublic = cached.places;
        mode = cached.mode;
        fallbackReason = cached.fallbackReason;
        quotaExceeded = Boolean(cached.quotaExceeded);
      } else {
        try {
          const response = await fetchFn(PLACES_SEARCH_TEXT_ENDPOINT, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': PLACES_FIELD_MASK,
            },
            body: JSON.stringify({
              textQuery: searchQuery,
              languageCode: lang,
              regionCode: 'ma',
              pageSize: 12,
              locationBias: {
                circle: {
                  center: { latitude: center.lat, longitude: center.lng },
                  radius: Math.min(50000, Math.max(1000, radiusMeters)),
                },
              },
            }),
          });

          if (!response.ok) {
            // Never auto-retry 429 / 403 / 400
            let upstreamStatus = '';
            try {
              const errBody = (await response.json()) as { error?: { status?: string } };
              upstreamStatus = errBody?.error?.status ?? '';
            } catch {
              // Ignore invalid JSON body
            }
            if (response.status === 429 || upstreamStatus === 'RESOURCE_EXHAUSTED') {
              quotaExceeded = true;
              fallbackReason = 'Quota Google Places API atteint — bascule temporaire sur les exemples DEMO / NON VÉRIFIÉ.';
            } else {
              fallbackReason = `Service Google Places indisponible (${response.status}) — affichage des exemples DEMO / NON VÉRIFIÉ.`;
            }
            rawPublic = buildSeedFallback(cityParam, center, rawQuery);
            mode = 'fallback';
            cache.set(
              cacheKey,
              {
                expiresAt: Date.now() + 60_000, // short negative cache prevents retry loops
                places: rawPublic,
                mode,
                fallbackReason,
                quotaExceeded,
              },
              60_000
            );
          } else {
            const payload = (await response.json()) as { places?: GooglePlacesNewPlace[] };
            const mapped = (payload.places ?? [])
              .map((pl) => mapGooglePlace(pl, cityParam === 'All' ? DEFAULT_DISCOVERY_CITY : cityParam))
              .filter((x): x is Omit<PublicWorkshopListing, 'distanceKm'> => Boolean(x));
            rawPublic = mapped;
            mode = 'live';
            cache.set(
              cacheKey,
              {
                expiresAt: Date.now() + CACHE_TTL_MS,
                places: rawPublic,
                mode,
              },
              CACHE_TTL_MS
            );
          }
        } catch {
          rawPublic = buildSeedFallback(cityParam, center, rawQuery);
          mode = 'fallback';
          fallbackReason = 'Connexion Google Places impossible — affichage des exemples DEMO / NON VÉRIFIÉ.';
        }
      }
    }

    // Deduplicate public listings already claimed by an ACTIVE_PARTNER (matching googlePlaceId)
    // and apply service / openNow filters cleanly
    const publicListings: PublicWorkshopListing[] =
      serviceFilter === 'delivery' || serviceFilter === 'installation'
        ? [] // Public Google listings cannot guarantee delivery or installation services
        : rawPublic
            .filter((item) => !claimedPlaceIds.has(item.placeId))
            .map((item) => ({
              ...item,
              distanceKm: haversineDistanceKm(center, item.location),
            }))
            .filter((item) => (!openNowOnly ? true : item.isOpenNow === true))
            .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

    const merged: WorkshopListing[] = [...partnerListings, ...publicListings];
    const responseBody: WorkshopSearchResponse = {
      listings: merged,
      meta: {
        mode,
        googleConfigured: Boolean(apiKey),
        fallbackReason,
        quotaExceeded: quotaExceeded || undefined,
        center,
        city: cityParam,
        radiusMeters,
        query: searchQuery,
        partnerCount: partnerListings.length,
        publicCount: publicListings.length,
      },
    };

    res.json(responseBody);
  });
}
