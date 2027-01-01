/** Suche, Filter, Sortierung und Vergleichsauswahl für Katalog und Teileauswahl. Läuft im Browser. */
import { categoryNames } from "@/i18n/de";
import { catalog as texts } from "@/i18n/de/catalog";
import { part as partTexts } from "@/i18n/de/part";
import { CATEGORIES, type Category, type Color, type Part, type ListedOffer, type RatingColor } from "./types";

/** Ein Teil in einer Liste, mit seinem günstigsten Angebot nach den Standortfiltern. */
export interface Listing {
  part: Part;
  offer: ListedOffer | null;
}

/** `null` = nicht gefiltert. Ein unbekannter Wert passt nie zu einem aktiven Filter. */
export interface PartFilters {
  maxRappen: number | null;
  manufacturer: string | null;
  socket: string | null;
  capacityGb: number | null;
  minWattage: number | null;
  color: Color | null;
  lighting: boolean | null;
}

export const NO_FILTERS: PartFilters = {
  maxRappen: null,
  manufacturer: null,
  socket: null,
  capacityGb: null,
  minWattage: null,
  color: null,
  lighting: null,
};

export const SORT_KEYS = ["price", "price-desc", "rating", "name"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

const COLORS: Color[] = ["black", "white", "silver", "other"];
const SOCKET_CATEGORIES: Category[] = ["cpu", "motherboard", "cooler"];
const CAPACITY_CATEGORIES: Category[] = ["ram", "gpu", "ssd"];

/** «2 TB» statt «2000 GB». */
export function capacityLabel(gb: number): string {
  return gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`;
}

function socketsOf(part: Part): string[] {
  if (part.category === "cooler") return part.specs.sockets ?? [];
  if (part.category === "cpu" || part.category === "motherboard") return part.specs.socket ? [part.specs.socket] : [];
  return [];
}

function capacityOf(part: Part): number | null {
  if (part.category === "ram" || part.category === "ssd") return part.specs.capacityGb;
  return part.category === "gpu" ? part.specs.vramGb : null;
}

function wattageOf(part: Part): number | null {
  return part.category === "psu" ? part.specs.wattage : null;
}

/** Namen kommen beim Sortieren vieler Teile immer wieder, zerlegt wird jeder nur einmal. */
const tokens = new Map<string, string[]>();

function sortTokens(text: string): string[] {
  let found = tokens.get(text);
  if (!found) {
    found = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/\d+|\D/g) ?? [];
    tokens.set(text, found);
  }
  return found;
}

/**
 * Sortiert wie im Telefonbuch, Zahlen nach ihrem Wert. Von Hand, weil `localeCompare` mit Sprache beim ersten
 * Aufruf die Sprachdaten lädt und ein Handy spürbar aufhält.
 */
function compareText(a: string, b: string): number {
  const left = sortTokens(a);
  const right = sortTokens(b);
  for (let i = 0; i < left.length && i < right.length; i++) {
    const x = left[i]!;
    const y = right[i]!;
    const difference = /^\d/.test(x) && /^\d/.test(y) ? Number(x) - Number(y) : Number(x > y) - Number(x < y);
    if (difference !== 0) return difference;
  }
  return left.length - right.length;
}

export function compareByName(a: Part, b: Part): number {
  return compareText(`${a.manufacturer} ${a.name}`, `${b.manufacturer} ${b.name}`);
}

/** Zur Auswahl stehende Filterwerte der angezeigten Teile. */
export function facetsOf(category: Category | null, parts: Part[]) {
  const unique = <T>(values: (T | null)[]) => [...new Set(values.filter((value): value is T => value !== null))];
  return {
    manufacturers: unique(parts.map((part) => part.manufacturer)).sort(compareText),
    // Sockel, Kapazität und Leistung sind erst innerhalb einer Kategorie vergleichbar.
    sockets: category ? unique(parts.flatMap(socketsOf)).sort() : [],
    capacities: category ? unique(parts.map(capacityOf)).sort((a, b) => a - b) : [],
    wattages: category ? unique(parts.map(wattageOf)).sort((a, b) => a - b) : [],
    colors: COLORS.filter((color) => parts.some((part) => part.color === color)),
    lighting: parts.some((part) => part.lighting !== null),
  };
}

export type Facets = ReturnType<typeof facetsOf>;

const UMLAUT_BASE: Record<string, string> = { ä: "a", ö: "o", ü: "u" };
const UMLAUT_SPELLED: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue" };

/** Kleinschreibung ohne Akzente, Zahl und Einheit zusammen: «32 GB» → «32gb», «2 × 16» → «2x16». */
function fold(text: string, umlauts: Record<string, string>): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[äöü]/g, (letter) => umlauts[letter]!)
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("×", "x")
    .replace(/mt\/s|mhz/g, "mts")
    .replace(/(\d)\s*watt\b/g, "$1w")
    .replace(/(\d)\s+(gb|tb|w|mts|mm)\b/g, "$1$2")
    .replace(/(\d)\s*x\s*(?=\d)/g, "$1x");
}

/** Alles, wonach man ein Teil sucht: Name, Kategorie, wichtigste Werte, Artikelnummern. */
function searchFields(part: Part): (string | null)[] {
  const unit = (value: number | null, suffix: string) => (value === null ? null : `${value} ${suffix}`);
  const capacity = capacityOf(part);
  const values: (string | null)[] = (() => {
    switch (part.category) {
      case "cpu":
        return [part.specs.socket];
      case "motherboard":
        return [part.specs.socket, part.specs.chipset, part.specs.formFactor, part.specs.ramType];
      case "ram":
        return [part.specs.ramType, part.specs.moduleType, unit(part.specs.speedMts, "MT/s")];
      case "gpu":
        return [part.specs.chip];
      case "ssd":
        return [part.specs.protocol, part.specs.formFactor];
      case "fan":
        return [unit(part.specs.sizeMm, "mm")];
      case "psu":
        return [unit(part.specs.wattage, "W"), part.specs.formFactor, part.specs.efficiency];
      case "case":
        return part.specs.boardForms ?? [];
      case "cooler":
        return [
          ...socketsOf(part),
          part.specs.kind === "aio" ? partTexts.aio : partTexts.air,
          unit(part.specs.radiatorMm, "mm"),
        ];
    }
  })();
  return [
    `${part.manufacturer} ${part.name}`,
    categoryNames[part.category],
    ...values,
    unit(capacity, "GB"),
    capacity === null ? null : capacityLabel(capacity),
    part.color && part.color !== "other" ? texts.colors[part.color] : null,
    part.lighting ? texts.litKeywords : null,
    part.mpn,
    part.gtin,
  ];
}

/** Der Suchtext ändert sich nie, bei Tausenden Teilen lohnt es sich, ihn zu behalten. */
const searchTexts = new WeakMap<Part, string>();

function searchText(part: Part): string {
  let text = searchTexts.get(part);
  if (text !== undefined) return text;
  // « | » trennt die Felder, damit beim Falten nichts über eine Feldgrenze zusammenwächst.
  const fields = searchFields(part)
    .filter((field) => field !== null)
    .join(" | ");
  // Name ohne Leerzeichen für «rtx5070», Zahlen bleiben aber getrennt («DDR5-6000» enthält keine «5600»).
  const joinedName = fold(`${part.manufacturer} ${part.name}`, UMLAUT_BASE)
    .replace(/(?<=\d)[^a-z0-9]+(?=\d)/g, "|")
    .replace(/[^a-z0-9|]/g, "");
  text = [
    fold(fields, UMLAUT_BASE),
    fold(fields, UMLAUT_SPELLED),
    joinedName,
    // Artikelnummern auch ohne Bindestrich.
    fold(part.mpn ?? "", UMLAUT_BASE).replace(/[^a-z0-9]/g, ""),
  ].join(" | ");
  searchTexts.set(part, text);
  return text;
}

/**
 * Zahlen zählen nur ab ihrem Anfang: «16gb» trifft weder «116gb» noch die Module in «2x16gb»,
 * gemeint ist die Gesamtkapazität. Ein bis zwei Buchstaben wie «ti» oder «xt» stecken in vielen Wörtern und
 * zählen nur als ganzes Wort, beim letzten Wort, das noch getippt wird, als Wortanfang.
 */
function matcher(term: string, typing: boolean): (text: string) => boolean {
  if (/^[a-z]{1,2}$/.test(term)) {
    const word = new RegExp(`(?<![a-z])${term}${typing ? "" : "(?![a-z])"}`);
    return (text) => word.test(text);
  }
  if (!/^\d/.test(term)) return (text) => text.includes(term);
  const inside = /^\d+(gb|tb)$/.test(term) ? /\dx?$/ : /\d$/;
  return (text) => {
    for (let at = text.indexOf(term); at >= 0; at = text.indexOf(term, at + 1)) {
      if (!inside.test(text.slice(Math.max(0, at - 2), at))) return true;
    }
    return false;
  };
}

/** Alle Wörter müssen vorkommen, in beliebiger Reihenfolge. */
function queryMatcher(query: string): (part: Part) => boolean {
  const terms = fold(query, UMLAUT_BASE)
    .split(/[\s|,;«»"“”]+/)
    .filter(Boolean)
    // Eine EAN mit führenden Nullen findet die gespeicherte ohne.
    .map((term) => (/^0+\d{8,}$/.test(term) ? term.replace(/^0+/, "") : term));
  const matchers = terms.map((term, i) => matcher(term, i === terms.length - 1));
  if (matchers.length === 0) return () => true;
  return (part) => {
    const text = searchText(part);
    return matchers.every((matches) => matches(text));
  };
}

function matchesFilters({ part, offer }: Listing, filters: PartFilters): boolean {
  const { maxRappen, manufacturer, socket, capacityGb, minWattage, color, lighting } = filters;
  const price = offer?.totalRappen ?? null;
  const wattage = wattageOf(part);
  return (
    (maxRappen === null || (price !== null && price <= maxRappen)) &&
    (manufacturer === null || part.manufacturer === manufacturer) &&
    (socket === null || socketsOf(part).includes(socket)) &&
    (capacityGb === null || capacityOf(part) === capacityGb) &&
    (minWattage === null || (wattage !== null && wattage >= minWattage)) &&
    (color === null || part.color === color) &&
    (lighting === null || part.lighting === lighting)
  );
}

export function filterListings<T extends Listing>(list: T[], query: string, filters: PartFilters): T[] {
  const matches = queryMatcher(query);
  return list.filter((listing) => matchesFilters(listing, filters) && matches(listing.part));
}

const RATING_RANK: Record<RatingColor, number> = { green: 0, yellow: 1, red: 2, gray: 3 };

/** `byName`: Die Liste steht schon nach Namen, bei Gleichstand gilt ihre Reihenfolge. */
export function sortListings<T extends Listing>(list: T[], sort: SortKey, byName = false): T[] {
  // Ohne Preis steht ein Teil immer hinten, auch absteigend.
  const byPrice = (a: Listing, b: Listing, direction: 1 | -1) => {
    const x = a.offer?.totalRappen ?? null;
    const y = b.offer?.totalRappen ?? null;
    if (x === null || y === null) return Number(x === null) - Number(y === null);
    return direction * (x - y);
  };
  const rank = ({ offer }: Listing) => RATING_RANK[offer?.rating.color ?? "gray"];
  const orders: Record<SortKey, (a: Listing, b: Listing) => number> = {
    price: (a, b) => byPrice(a, b, 1),
    "price-desc": (a, b) => byPrice(a, b, -1),
    rating: (a, b) => rank(a) - rank(b) || byPrice(a, b, 1),
    name: () => 0,
  };
  return list.toSorted((a, b) => orders[sort](a, b) || (byName ? 0 : compareByName(a.part, b.part)));
}

/** Was die Katalogseite in der Adresse führt. */
export interface CatalogState {
  query: string;
  category: Category | null;
  filters: PartFilters;
  sort: SortKey;
}

/** «1’000», «99.90» oder «99,90» in Rappen. `null` = leer, `undefined` = kein Preis. */
export function parsePrice(input: string): number | null | undefined {
  const value = input.replace(/[’'\s]/g, "").replace(",", ".");
  if (value === "") return null;
  return /^\d{1,6}(\.\d{0,2})?$/.test(value) ? Math.round(Number(value) * 100) : undefined;
}

const COLOR_PARAMS: Record<Color, string> = { black: "schwarz", white: "weiss", silver: "silber", other: "andere" };
const SORT_PARAMS: Record<SortKey, string> = { price: "preis", "price-desc": "preis-ab", rating: "ampel", name: "name" };

/** Liest die Adresse der Katalogseite. Ungültiges fällt weg. */
export function readCatalogState(params: URLSearchParams): CatalogState {
  const int = (key: string) => (/^\d{1,6}$/.test(params.get(key) ?? "") ? Number(params.get(key)) : null);
  const text = (key: string) => params.get(key)?.slice(0, 60) || null;
  const category = CATEGORIES.find((candidate) => candidate === params.get("kategorie")) ?? null;
  const light = params.get("licht");
  return {
    query: params.get("q")?.slice(0, 100) ?? "",
    category,
    filters: {
      maxRappen: parsePrice(params.get("preis") ?? "") ?? null,
      manufacturer: text("hersteller"),
      socket: category && SOCKET_CATEGORIES.includes(category) ? text("sockel") : null,
      capacityGb: category && CAPACITY_CATEGORIES.includes(category) ? int("gb") : null,
      minWattage: category === "psu" ? int("watt") : null,
      color: COLORS.find((color) => COLOR_PARAMS[color] === params.get("farbe")) ?? null,
      lighting: light === "ja" ? true : light === "nein" ? false : null,
    },
    sort: SORT_KEYS.find((key) => SORT_PARAMS[key] === params.get("sort")) ?? "price",
  };
}

/** Query-String der Katalogseite ohne «?», Standardwerte fehlen. */
export function catalogQuery({ query, category, filters, sort }: CatalogState): string {
  const { maxRappen, manufacturer, socket, capacityGb, minWattage, color, lighting } = filters;
  const values = {
    q: query,
    kategorie: category,
    preis: maxRappen === null ? null : maxRappen / 100,
    hersteller: manufacturer,
    sockel: socket,
    gb: capacityGb,
    watt: minWattage,
    farbe: color && COLOR_PARAMS[color],
    licht: lighting === null ? null : lighting ? "ja" : "nein",
    sort: sort === "price" ? null : SORT_PARAMS[sort],
  };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Liest «?teile=a,b,c»: gültige Teile ohne Doppelte, höchstens `max`. */
export function parseCompare(value: string, max: number) {
  const wanted = [...new Set(value.split(",").filter(Boolean))];
  const valid = wanted.filter((slug) => slug.length <= 80 && SLUG.test(slug));
  return { slugs: valid.slice(0, max), broken: valid.length < wanted.length, tooMany: valid.length > max };
}

export function compareHref(slugs: string[]): string {
  return slugs.length > 0 ? `/vergleich?teile=${slugs.join(",")}` : "/vergleich";
}

/**
 * Nimmt ein Teil in den Vergleich oder heraus. Verglichen wird nur eine Kategorie:
 * Ein Teil einer anderen beginnt die Auswahl neu.
 */
export function toggleCompare(compare: string[], slug: string, sameCategory: (other: string) => boolean, max: number) {
  if (compare.includes(slug)) return { compare: compare.filter((other) => other !== slug), change: "removed" as const };
  if (!compare.every(sameCategory)) return { compare: [slug], change: "restarted" as const };
  if (compare.length >= max) return { compare, change: "full" as const };
  return { compare: [...compare, slug], change: "added" as const };
}
