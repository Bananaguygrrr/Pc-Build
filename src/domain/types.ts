import type { CategorySpecs } from "./specs";

export const CATEGORIES = [
  "cpu",
  "motherboard",
  "ram",
  "gpu",
  "ssd",
  "psu",
  "case",
  "cooler",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Nur von diesen Kategorien passen mehrere gleiche Teile in einen Build. */
export const MULTI_CATEGORIES: ReadonlySet<Category> = new Set(["ram", "ssd"]);

export type Color = "black" | "white" | "silver" | "other";

export interface Dimensions {
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
}

export type Part = {
  [C in Category]: {
    slug: string;
    category: C;
    manufacturer: string;
    name: string;
    gtin: string | null;
    mpn: string | null;
    specs: CategorySpecs[C];
    dimensions: Dimensions;
    /** `null` = unbekannt. */
    color: Color | null;
    /** Ob das Teil selbst leuchtet. `null` = unbekannt. */
    lighting: boolean | null;
    /** Herstellerseite, gegen die Masse und technische Daten geprüft wurden. `null` = ungeprüft. */
    specsSource: string | null;
    /** Tag der Prüfung, `YYYY-MM-DD`. */
    specsCheckedOn: string | null;
    /** Felder, die auf der Herstellerseite nicht bestätigt werden konnten. */
    specsUnverified: string[];
    source: string;
    license: string | null;
    modelUrl: string | null;
    imageUrl: string | null;
  };
}[Category];

export type PartOf<C extends Category> = Extract<Part, { category: C }>;

export interface Shop {
  id: string;
  name: string;
  country: string;
  deliversTo: string[];
  website: string;
  /** `null` = unbekannt. 0 = kostenlos. */
  shippingRappen: number | null;
  freeShippingFromRappen: number | null;
  dataSource: string;
}

export interface Branch {
  id: string;
  shopId: string;
  name: string;
  address: string;
  zip: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  pickup: boolean;
}

export interface PostalCode {
  zip: string;
  city: string;
  lat: number;
  lon: number;
}

export type Availability = "in_stock" | "orderable" | "unknown" | "unavailable";

export interface Offer {
  id: string;
  partSlug: string;
  shopId: string;
  country: string;
  currency: "CHF";
  priceRappen: number;
  /** Versand bei Einzelbestellung. `null` = unbekannt. */
  shippingRappen: number | null;
  availability: Availability;
  /** Lager- oder Liefertext des Shops. */
  deliveryNote: string | null;
  /** Marktplatzhändler. `null`, wenn der Shop selbst verkauft. */
  seller: string | null;
  /** `null` = Abholung nicht bestätigt. */
  pickup: boolean | null;
  strikePriceRappen: number | null;
  /** Kalendertag (Europe/Zurich), `YYYY-MM-DD`. */
  saleStartsOn: string | null;
  url: string;
  affiliate: boolean;
  source: string;
  /** ISO-Zeitstempel in UTC. */
  observedAt: string;
}

export type PriceState = "available" | "unavailable" | "missing";

export interface HistoryPoint {
  /** Kalendertag (Europe/Zurich), `YYYY-MM-DD`. */
  day: string;
  priceRappen: number | null;
  shippingRappen: number | null;
  state: PriceState;
}

export type RatingColor = "green" | "yellow" | "red" | "gray";

export interface Rating {
  color: RatingColor;
  provisional: boolean;
  reason: string;
  /** ISO-Zeitstempel des bewerteten Preises. */
  asOf: string;
  /** Üblicher Preis, mit dem verglichen wurde: Median der letzten 30 oder 90 Tage. */
  reference: { rappen: number; days: 30 | 90 } | null;
}

export interface WindowStats {
  validDays: number;
  average: number;
  median: number;
  min: number;
  max: number;
}

/** Angebot eines Teils mit seinem Preisverlauf. */
export interface PartOffer {
  offer: Offer;
  history: HistoryPoint[];
}

export interface RatedOffer extends Offer {
  totalRappen: number | null;
  rating: Rating;
  /** Lieferbar, gültiger Preis, weder veraltet noch ein möglicher Preisfehler. */
  buyable: boolean;
}

/** Was eine Liste von einem Angebot braucht. Der Katalog schickt nur diese Felder an den Browser. */
export type ListedOffer = Pick<RatedOffer, "shopId" | "seller" | "pickup" | "totalRappen" | "buyable"> & {
  rating: Pick<Rating, "color" | "provisional" | "reference">;
};

export interface CatalogEntry {
  part: Part;
  /** Bereits sortiert: günstigster Gesamtpreis zuerst. */
  offers: RatedOffer[];
  cheapestOfferId: string | null;
}

export interface Catalog {
  entries: CatalogEntry[];
  shops: Shop[];
  branches: Branch[];
}

export interface PartHistory {
  /** Günstigster lieferbarer Gesamtpreis pro Tag, ohne aufgefüllte Lücken. */
  days: { day: string; totalRappen: number | null }[];
  stats30: WindowStats | null;
  stats90: WindowStats | null;
  simulated: boolean;
}

export interface BuildItem {
  slug: string;
  quantity: number;
}

export type CheckStatus = "compatible" | "incompatible" | "warning" | "info" | "unknown";

export interface CheckResult {
  id: string;
  status: CheckStatus;
  message: string;
  categories: Category[];
  /** Was zu tun ist. Fehlt bei erfüllten Prüfungen. */
  fix?: string;
  /** Kategorien, deren Austausch das Problem lösen kann, die naheliegendste zuerst. */
  swap?: Category[];
  /** Platzprüfung in Millimetern, für die Masslinie. */
  clearance?: { label: string; usedMm: number; availableMm: number };
}

export interface OfferFilters {
  pickupWithinKm: number | null;
  deliveryOnly: boolean;
  domesticOnly: boolean;
}

export interface FavoriteRule {
  shopId: string;
  thresholdRappen: number;
}

export interface UserLocation {
  zip: string;
  city: string;
  lat: number;
  lon: number;
}

export interface BasketLine {
  slug: string;
  quantity: number;
  /** `null`, wenn das Teil in diesem Warenkorb nicht erhältlich ist. */
  offer: RatedOffer | null;
}

export interface Basket {
  lines: BasketLine[];
  itemsRappen: number;
  /** Versand einmal pro Shop-Bestellung. `null`, wenn er für einen Shop unbekannt ist. */
  shippingRappen: number | null;
  totalRappen: number | null;
  missingSlugs: string[];
}

export interface BuildPrices {
  /** Pro Teil das günstigste Angebot, Versand pro Shop einmal. */
  cheapestMix: Basket;
  /** Vollständige Warenkörbe zuerst, dann nach Gesamtpreis. */
  singleShops: (Basket & { shopId: string })[];
  /** Mischung nach der Lieblingsshop-Regel, `null` ohne Regel. */
  preferred: Basket | null;
}

/** Ein vorgeschlagener Tausch im Build. */
export interface SwapSuggestion {
  from: string;
  to: string;
  /** Um so viel sinkt der Gesamtpreis. Negativ, wenn der Tausch mehr kostet. */
  savingRappen: number;
}
