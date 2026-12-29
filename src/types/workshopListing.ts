import type { GeoPoint, PartnerDataOrigin, PartnerServiceFlag } from './partnerNetwork';

export type WorkshopListingKind = 'ACTIVE_PARTNER' | 'PUBLIC_LISTING';
export type PublicListingSource = 'google_places' | 'SEED_PILOT_DATA';

export interface WorkshopClaimPrefill {
  tradeName: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  googlePlaceId: string;
}

export interface WorkshopListingBase {
  id: string;
  kind: WorkshopListingKind;
  name: string;
  city: string;
  address: string;
  location: GeoPoint;
  distanceKm: number | null;
  phone: string | null;
  rating: number | null;
  ratingCount: number;
  isOpenNow: boolean | null;
  hoursLabel: string | null;
}

/** Verified BLAKTY workshop from database — eligible for direct ordering and dispatch. */
export interface ActivePartnerWorkshopListing extends WorkshopListingBase {
  kind: 'ACTIVE_PARTNER';
  partnerId: string;
  dataOrigin: PartnerDataOrigin;
  services: Record<PartnerServiceFlag, boolean>;
  verifiedPriceDh: number | null;
  deliveryFeeDh: number;
  installationFeeDh: number;
  estimatedEtaMinutes: number | null;
  coverageRadiusKm: number;
  whatsapp: string;
  directionsUrl: string;
  googlePlaceId: string | null;
}

/**
 * Unaffiliated public workshop from Google Places API (New) proxy
 * or clearly flagged SEED_PILOT_DATA fallback.
 * Never labeled as BLAKTY Partner, Verified, or NARSA-certified.
 */
export interface PublicWorkshopListing extends WorkshopListingBase {
  kind: 'PUBLIC_LISTING';
  placeId: string;
  source: PublicListingSource;
  businessStatus: string | null;
  googleMapsUri: string | null;
  directionsUrl: string;
  claimable: true;
  /** Always explicit: public listings are never certified or verified by BLAKTY. */
  verificationNote: 'DEMO / NON VÉRIFIÉ' | 'Fiche publique Google';
}

export type WorkshopListing = ActivePartnerWorkshopListing | PublicWorkshopListing;

export type WorkshopFilterChip =
  | 'all'
  | 'partners'
  | 'delivery'
  | 'installation'
  | 'open_now';

export interface WorkshopSearchMeta {
  mode: 'live' | 'fallback';
  googleConfigured: boolean;
  fallbackReason?: string;
  quotaExceeded?: boolean;
  center: GeoPoint;
  city: string;
  radiusMeters: number;
  query: string;
  partnerCount: number;
  publicCount: number;
}

export interface WorkshopSearchResponse {
  listings: WorkshopListing[];
  meta: WorkshopSearchMeta;
}
