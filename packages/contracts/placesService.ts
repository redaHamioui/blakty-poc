import type { GeoPoint, PartnerServiceFlag } from './types/partnerNetwork.ts';
import type {
  PublicWorkshopListing,
  WorkshopFilterChip,
  WorkshopSearchResponse,
} from './types/workshopListing.ts';
import type { PlateFormatId } from './types/order.ts';

export const DEFAULT_DISCOVERY_CITY = 'Oujda';

export const DISCOVERY_CITY_CENTERS: Record<string, { labelFr: string; labelAr: string; center: GeoPoint }> = {
  Oujda: { labelFr: 'Oujda (Pilote)', labelAr: 'وجدة (تجريبي)', center: { lat: 34.6814, lng: -1.9086 } },
  Berkane: { labelFr: 'Berkane', labelAr: 'بركان', center: { lat: 34.92, lng: -2.32 } },
  Nador: { labelFr: 'Nador', labelAr: 'الناظور', center: { lat: 35.1681, lng: -2.9335 } },
  Casablanca: { labelFr: 'Casablanca', labelAr: 'الدار البيضاء', center: { lat: 33.5731, lng: -7.5898 } },
  Rabat: { labelFr: 'Rabat', labelAr: 'الرباط', center: { lat: 34.0209, lng: -6.8416 } },
  Tanger: { labelFr: 'Tanger', labelAr: 'طنجة', center: { lat: 35.7595, lng: -5.834 } },
  Fès: { labelFr: 'Fès', labelAr: 'فاس', center: { lat: 34.0181, lng: -5.0078 } },
  Marrakech: { labelFr: 'Marrakech', labelAr: 'مراكش', center: { lat: 31.6295, lng: -7.9811 } },
};

export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s))).toFixed(1));
}

export function buildGoogleDirectionsUrl(lat: number, lng: number, placeId?: string | null): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${lat},${lng}`,
  });
  if (placeId && !placeId.startsWith('seed-')) {
    params.set('destination_place_id', placeId);
  }
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function formatTelHref(rawPhone: string | null): string | null {
  if (!rawPhone) return null;
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  return cleaned.length >= 6 ? `tel:${cleaned}` : null;
}

/**
 * Curated pilot fallback listings used strictly when GOOGLE_MAPS_API_KEY is not configured
 * or when the upstream Places API (New) proxy is unavailable.
 * Clearly flagged SEED_PILOT_DATA / "DEMO / NON VÉRIFIÉ" — zero invented ratings or partner claims.
 */
export const SEED_PILOT_WORKSHOPS: Omit<PublicWorkshopListing, 'distanceKm'>[] = [
  {
    id: 'pub-seed-oujda-01',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-oujda-plaque-centre',
    source: 'SEED_PILOT_DATA',
    name: 'Atelier Signalisation Auto (Exemple Démo — Oujda)',
    city: 'Oujda',
    address: 'Quartier Lazaret, secteur atelier auto, Oujda (adresse illustrative)',
    location: { lat: 34.6889, lng: -1.9154 },
    phone: '+212 5 36 00 01 01',
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.6889, -1.9154),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
  {
    id: 'pub-seed-oujda-02',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-oujda-graveur-med',
    source: 'SEED_PILOT_DATA',
    name: 'Gravure & Plaques de l’Oriental (Exemple Démo — Oujda)',
    city: 'Oujda',
    address: 'Axe Boulevard Derfoufi, Oujda (adresse illustrative)',
    location: { lat: 34.6762, lng: -1.9012 },
    phone: '+212 5 36 00 01 02',
    rating: null,
    ratingCount: 0,
    isOpenNow: false,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.6762, -1.9012),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
  {
    id: 'pub-seed-berkane-01',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-berkane-signalisation',
    source: 'SEED_PILOT_DATA',
    name: 'Service Immatriculation Locale (Exemple Démo — Berkane)',
    city: 'Berkane',
    address: 'Zone commerciale centre, Berkane (adresse illustrative)',
    location: { lat: 34.9225, lng: -2.3168 },
    phone: '+212 5 36 00 02 01',
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.9225, -2.3168),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
  {
    id: 'pub-seed-nador-01',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-nador-auto-plaque',
    source: 'SEED_PILOT_DATA',
    name: 'Atelier Plaques & Accessoires Rif (Exemple Démo — Nador)',
    city: 'Nador',
    address: 'Avenue principale, Nador (adresse illustrative)',
    location: { lat: 35.1712, lng: -2.9284 },
    phone: null,
    rating: null,
    ratingCount: 0,
    isOpenNow: null,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(35.1712, -2.9284),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
  {
    id: 'pub-seed-casa-01',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-casa-signalisation-maarif',
    source: 'SEED_PILOT_DATA',
    name: 'Atelier Gravure Auto (Exemple Démo — Casablanca)',
    city: 'Casablanca',
    address: 'Secteur Maârif, Casablanca (adresse illustrative)',
    location: { lat: 33.5824, lng: -7.6321 },
    phone: '+212 5 22 00 03 01',
    rating: null,
    ratingCount: 0,
    isOpenNow: true,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(33.5824, -7.6321),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
  {
    id: 'pub-seed-rabat-01',
    kind: 'PUBLIC_LISTING',
    placeId: 'seed-rabat-plaque-agdal',
    source: 'SEED_PILOT_DATA',
    name: 'Graveur Plaques Capitale (Exemple Démo — Rabat)',
    city: 'Rabat',
    address: 'Secteur Agdal, Rabat (adresse illustrative)',
    location: { lat: 34.0012, lng: -6.8474 },
    phone: null,
    rating: null,
    ratingCount: 0,
    isOpenNow: null,
    hoursLabel: 'Horaires non vérifiés (démo)',
    businessStatus: 'OPERATIONAL',
    googleMapsUri: null,
    directionsUrl: buildGoogleDirectionsUrl(34.0012, -6.8474),
    claimable: true,
    verificationNote: 'DEMO / NON VÉRIFIÉ',
  },
];

export interface SearchWorkshopsParams {
  city?: string;
  q?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  filter?: WorkshopFilterChip;
  format?: PlateFormatId;
  quantityMode?: 'single' | 'pair' | 'moto';
  lang?: 'fr' | 'ar';
}

export async function requestUserGeolocation(): Promise<
  | { ok: true; location: GeoPoint }
  | { ok: false; reason: 'unsupported' | 'denied' | 'timeout' | 'unavailable' }
> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { ok: false, reason: 'unsupported' };
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ok: true,
          location: {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) resolve({ ok: false, reason: 'denied' });
        else if (err.code === err.TIMEOUT) resolve({ ok: false, reason: 'timeout' });
        else resolve({ ok: false, reason: 'unavailable' });
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  });
}

export const placesService = {
  async searchWorkshops(
    params: SearchWorkshopsParams,
    signal?: AbortSignal
  ): Promise<WorkshopSearchResponse> {
    const qs = new URLSearchParams();
    if (params.city) qs.set('city', params.city);
    if (params.q?.trim()) qs.set('q', params.q.trim());
    if (params.lat !== undefined) qs.set('lat', String(params.lat));
    if (params.lng !== undefined) qs.set('lng', String(params.lng));
    if (params.radiusKm) qs.set('radiusKm', String(params.radiusKm));
    if (params.filter === 'open_now') qs.set('openNow', 'true');
    if (params.filter === 'delivery' || params.filter === 'installation') {
      qs.set('service', params.filter as PartnerServiceFlag);
    }
    if (params.format) qs.set('format', params.format);
    if (params.quantityMode) qs.set('quantityMode', params.quantityMode);
    if (params.lang) qs.set('lang', params.lang);

    const res = await fetch(`/api/network/workshops/discover?${qs.toString()}`, { signal });

    if (res.status === 429) {
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      throw new Error('Quota Google Maps Platform atteint. Veuillez réessayer plus tard.');
    }

    if (!res.ok) {
      let msg = `Erreur recherche ateliers (${res.status})`;
      try {
        const body = (await res.json()) as { error?: string; status?: string };
        if (body?.status === 'RESOURCE_EXHAUSTED' && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (body?.error) msg = body.error;
      } catch {
        // Keep HTTP fallback message
      }
      throw new Error(msg);
    }

    const data = (await res.json()) as WorkshopSearchResponse;
    if (data.meta?.quotaExceeded && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return data;
  },
};
