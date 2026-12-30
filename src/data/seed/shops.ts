import type { countries as countryTable } from "@/db/schema";
import type { Branch, Shop } from "@/domain/types";

export const countries: (typeof countryTable.$inferSelect)[] = [
  { code: "CH", currency: "CHF", language: "de", timezone: "Europe/Zurich", vatPermille: 81, postalPattern: "^\\d{4}$", active: true },
  // Nur als Sitz eines Versandhändlers, noch kein eigener Markt.
  { code: "DE", currency: "EUR", language: "de", timezone: "Europe/Berlin", vatPermille: 190, postalPattern: "^\\d{5}$", active: false },
];

function shop(
  id: string,
  name: string,
  shippingRappen: number | null,
  freeShippingFromRappen: number | null,
  country = "CH",
): Shop {
  return {
    id,
    name,
    country,
    deliversTo: ["CH"],
    website: `https://www.${id}.ch`,
    shippingRappen,
    freeShippingFromRappen,
    dataSource: "Beispieldaten nach Recherche vom 30.12.2026",
  };
}

export const shops: Shop[] = [
  shop("galaxus", "Galaxus", 490, 5000),
  shop("digitec", "Digitec", 490, 5000),
  shop("brack", "Brack", 590, 5000),
  shop("interdiscount", "Interdiscount", null, null),
  shop("mediamarkt", "MediaMarkt", 600, 5000),
  shop("pixelgipfel", "Pixelgipfel", 1050, null),
  shop("alternate", "Alternate", 1600, null, "DE"),
];

/** [Shops, Ort, PLZ, Adresse, Breite, Länge]. Koordinaten ungefähr. */
const locations: [string[], string, string, string, number, number][] = [
  [["galaxus", "digitec"], "Zürich", "8005", "Pfingstweidstrasse 60b", 47.3888, 8.5173],
  [["galaxus", "digitec"], "Bern", "3008", "Laupenstrasse 18", 46.9478, 7.4319],
  [["galaxus", "digitec"], "Basel", "4051", "Markthalle", 47.5482, 7.5878],
  [["galaxus", "digitec"], "Lausanne", "1007", "Rue du Grand-Pré 2B", 46.5236, 6.6189],
  [["galaxus", "digitec"], "St. Gallen", "9015", "Bionstrasse 1", 47.4108, 9.3234],
  [["brack"], "Mägenwil", "5506", "Abholschalter, Lage ungefähr", 47.411, 8.232],
  [["brack"], "Willisau", "6130", "Abholschalter, Lage ungefähr", 47.123, 7.99],
  [["interdiscount"], "Bern", "3011", "Innenstadt, Lage ungefähr", 46.9481, 7.4446],
  [["interdiscount"], "Luzern", "6003", "Innenstadt, Lage ungefähr", 47.0502, 8.3093],
  [["mediamarkt"], "Dietikon", "8953", "Lage ungefähr", 47.404, 8.402],
  [["mediamarkt"], "Basel", "4057", "Lage ungefähr", 47.5657, 7.5966],
  [["pixelgipfel"], "Winterthur", "8404", "Sulzerallee 80", 47.5021, 8.7605],
];

export const branches: Branch[] = locations.flatMap(([shopIds, city, zip, address, lat, lon]) =>
  shopIds.map((shopId) => ({
    id: `${shopId}-${zip}`,
    shopId,
    name: `${shops.find((entry) => entry.id === shopId)?.name} ${city} (Beispiel)`,
    address,
    zip,
    city,
    country: "CH",
    lat,
    lon,
    pickup: true,
  })),
);
