import {
  boolean,
  date,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const utc = (name: string) => timestamp(name, { withTimezone: true, mode: "string" });

export const countries = pgTable("countries", {
  code: text().primaryKey(),
  currency: text().notNull(),
  language: text().notNull(),
  timezone: text().notNull(),
  vatPermille: integer("vat_permille").notNull(),
  postalPattern: text("postal_pattern").notNull(),
  active: boolean().notNull(),
});

export const parts = pgTable("parts", {
  slug: text().primaryKey(),
  category: text().notNull(),
  manufacturer: text().notNull(),
  name: text().notNull(),
  gtin: text(),
  mpn: text(),
  specs: jsonb().notNull(),
  lengthMm: doublePrecision("length_mm"),
  widthMm: doublePrecision("width_mm"),
  heightMm: doublePrecision("height_mm"),
  source: text().notNull(),
  license: text(),
  modelUrl: text("model_url"),
  imageUrl: text("image_url"),
});

export const shops = pgTable("shops", {
  id: text().primaryKey(),
  name: text().notNull(),
  country: text().notNull().references(() => countries.code),
  deliversTo: jsonb("delivers_to").$type<string[]>().notNull(),
  website: text().notNull(),
  shippingRappen: integer("shipping_rappen"),
  freeShippingFromRappen: integer("free_shipping_from_rappen"),
  dataSource: text("data_source").notNull(),
});

export const storeBranches = pgTable("store_branches", {
  id: text().primaryKey(),
  shopId: text("shop_id").notNull().references(() => shops.id),
  name: text().notNull(),
  address: text().notNull(),
  zip: text().notNull(),
  city: text().notNull(),
  country: text().notNull().references(() => countries.code),
  lat: doublePrecision().notNull(),
  lon: doublePrecision().notNull(),
  pickup: boolean().notNull(),
});

export const postalCodes = pgTable(
  "postal_codes",
  {
    country: text().notNull().references(() => countries.code),
    zip: text().notNull(),
    city: text().notNull(),
    lat: doublePrecision().notNull(),
    lon: doublePrecision().notNull(),
  },
  (t) => [primaryKey({ columns: [t.country, t.zip, t.city] })],
);

export const offers = pgTable("offers", {
  id: text().primaryKey(),
  partSlug: text("part_slug").notNull().references(() => parts.slug),
  shopId: text("shop_id").notNull().references(() => shops.id),
  country: text().notNull().references(() => countries.code),
  currency: text().$type<"CHF">().notNull(),
  priceRappen: integer("price_rappen").notNull(),
  shippingRappen: integer("shipping_rappen"),
  availability: text().$type<"in_stock" | "orderable" | "unknown" | "unavailable">().notNull(),
  deliveryDays: jsonb("delivery_days").$type<[number, number]>(),
  pickup: boolean(),
  strikePriceRappen: integer("strike_price_rappen"),
  saleStartsOn: date("sale_starts_on", { mode: "string" }),
  url: text().notNull(),
  affiliate: boolean().notNull(),
  source: text().notNull(),
  observedAt: utc("observed_at").notNull(),
});

export const priceHistory = pgTable(
  "price_history",
  {
    offerId: text("offer_id").notNull().references(() => offers.id, { onDelete: "cascade" }),
    day: date({ mode: "string" }).notNull(),
    priceRappen: integer("price_rappen"),
    shippingRappen: integer("shipping_rappen"),
    state: text().$type<"available" | "unavailable" | "missing">().notNull(),
  },
  (t) => [primaryKey({ columns: [t.offerId, t.day] })],
);
