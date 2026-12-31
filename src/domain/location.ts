import type {
  Branch,
  OfferFilters,
  PostalCode,
  RatedOffer,
  Shop,
  UserLocation,
} from "@/domain/types";

type Point = Pick<PostalCode, "lat" | "lon">;

const EARTH_RADIUS_KM = 6371;

/** Luftlinie nach der Haversine-Formel. */
export function distanceKm(from: Point, to: Point): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((to.lat - from.lat) * rad) / 2) ** 2 +
    Math.cos(from.lat * rad) *
      Math.cos(to.lat * rad) *
      Math.sin(((to.lon - from.lon) * rad) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Schweizer PLZ als vierstelliger Text, auch aus «CH-8001»; sonst `null`. */
export function normalizeZip(input: string): string | null {
  return /^\s*(?:CH[\s-]*)?([1-9]\d{3})\s*$/i.exec(input)?.[1] ?? null;
}

export function findByZip(codes: PostalCode[], zip: string): PostalCode[] {
  return codes.filter((code) => code.zip === zip);
}

function nearest<T extends Point>(points: T[], origin: Point): { point: T; km: number } | null {
  let best: { point: T; km: number } | null = null;
  for (const point of points) {
    const km = distanceKm(origin, point);
    if (!best || km < best.km) best = { point, km };
  }
  return best;
}

export function nearestPostalCode(
  codes: PostalCode[],
  lat: number,
  lon: number,
): PostalCode | null {
  return nearest(codes, { lat, lon })?.point ?? null;
}

export function nearestBranch(
  branches: Branch[],
  shopId: string,
  origin: UserLocation,
): { branch: Branch; km: number } | null {
  const found = nearest(
    branches.filter((branch) => branch.shopId === shopId),
    origin,
  );
  return found && { branch: found.point, km: found.km };
}

export function filterOffers<T extends Pick<RatedOffer, "shopId" | "pickup">>(
  offers: T[],
  filters: OfferFilters,
  context: { shops: Shop[]; branches: Branch[]; location: UserLocation | null; country: string },
): T[] {
  const { shops, branches, location, country } = context;
  const shopById = new Map(shops.map((shop) => [shop.id, shop]));
  const pickupBranches = branches.filter((branch) => branch.pickup);

  return offers.filter((offer) => {
    const shop = shopById.get(offer.shopId);
    if (filters.deliveryOnly && !shop?.deliversTo.includes(country)) return false;
    if (filters.domesticOnly && shop?.country !== country) return false;
    // Ohne Standort gibt es keine Entfernung, der Abholfilter bleibt dann wirkungslos.
    if (filters.pickupWithinKm === null || !location) return true;
    if (offer.pickup === false) return false;
    const closest = nearestBranch(pickupBranches, offer.shopId, location);
    return closest !== null && closest.km <= filters.pickupWithinKm;
  });
}
