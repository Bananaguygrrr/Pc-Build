import type { Availability } from "@/domain/types";

/** Ein Angebot der Beispieldaten samt Preisszenario. */
export interface SeedRow {
  partSlug: string;
  shopId: string;
  /** Üblicher Marktpreis des Teils in Franken. */
  usualChf: number;
  /** Heutiger Preis im Verhältnis zum üblichen Preis dieses Shops. */
  todayFactor?: number;
  /** Beworbene Aktion seit diesem Tag. */
  saleStartsOn?: string;
  strikeFactor?: number;
  /** Preis vor der Aktion angehoben (Fake-Rabatt). */
  raisedBeforeSale?: boolean;
  availability?: Availability;
  /** Nur so viele Tage Verlauf vorhanden. */
  historyDays?: number;
  observedAt?: string;
}

const shopIds = {
  g: "galaxus",
  d: "digitec",
  b: "brack",
  i: "interdiscount",
  m: "mediamarkt",
  p: "pixelgipfel",
  a: "alternate",
};

/** [Teil, üblicher Preis in CHF, Shops als Kürzel]. */
const assortment: [string, number, string][] = [
  ["amd-ryzen-5-7600", 189, "gdbm"],
  ["amd-ryzen-7-9800x3d", 449, "gdbpa"],
  ["intel-core-i5-14600k", 239, "gdbm"],
  ["intel-core-i5-12400f", 119, "gdbi"],
  ["msi-mag-b650-tomahawk-wifi", 199, "gdbmp"],
  ["gigabyte-b650m-ds3h", 119, "gdbi"],
  ["msi-pro-b760m-a-wifi-ddr4", 139, "gdb"],
  ["asus-rog-strix-b650e-i", 279, "gdbp"],
  ["corsair-vengeance-ddr5-6000-32gb", 129, "gdbm"],
  ["gskill-trident-z5-rgb-ddr5-6000-32gb", 149, "gdbi"],
  ["corsair-vengeance-lpx-ddr4-3200-32gb", 89, "gdbm"],
  ["kingston-fury-beast-ddr5-5600-16gb", 69, "gdi"],
  ["asus-dual-rtx-4060-oc", 289, "gdbim"],
  ["msi-rtx-4070-super-ventus-2x", 619, "gdbpa"],
  ["sapphire-pulse-rx-7800-xt", 529, "gdbpa"],
  ["asus-tuf-rtx-5080-oc", 1399, "gdbpa"],
  ["samsung-990-pro-1tb", 119, "gdbim"],
  ["wd-black-sn850x-2tb", 179, "gdbm"],
  ["kingston-nv3-1tb", 69, "gdbi"],
  ["samsung-870-evo-1tb", 99, "gdbm"],
  ["bequiet-pure-power-12-m-750w", 109, "gdbm"],
  ["corsair-rm850x", 139, "gdbi"],
  ["bequiet-system-power-10-450w", 55, "gdb"],
  ["corsair-sf750", 169, "gdb"],
  ["fractal-pop-air", 89, "gdbi"],
  ["cooler-master-masterbox-q300l", 49, "gdbm"],
  ["fractal-terra", 179, "gdb"],
  ["nzxt-h5-flow", 89, "gdb"],
  ["thermalright-peerless-assassin-120-se", 39, "gdbm"],
  ["noctua-nh-d15-chromax-black", 109, "gdbm"],
  ["arctic-liquid-freezer-iii-240", 89, "gdb"],
];

type Scenario = Partial<Omit<SeedRow, "partSlug" | "shopId" | "usualChf">>;

const discount: Scenario = { todayFactor: 0.91, saleStartsOn: "2026-12-27", strikeFactor: 1 };
const fakeDiscount: Scenario = { saleStartsOn: "2026-12-23", strikeFactor: 1.12, raisedBeforeSale: true };

/** Abweichungen vom Normalfall, je `Teil@Shop`. */
const scenarios: Record<string, Scenario> = {
  // Grün: deutlich unter dem üblichen Preis.
  "amd-ryzen-5-7600@galaxus": discount,
  "amd-ryzen-7-9800x3d@digitec": { todayFactor: 0.91 },
  "samsung-990-pro-1tb@brack": discount,
  // Rot: deutlich über dem üblichen Preis.
  "msi-mag-b650-tomahawk-wifi@mediamarkt": { todayFactor: 1.16 },
  "msi-rtx-4070-super-ventus-2x@pixelgipfel": { todayFactor: 1.14 },
  // Rot: Rabatt nach vorheriger Preiserhöhung.
  "corsair-vengeance-ddr5-6000-32gb@mediamarkt": fakeDiscount,
  "sapphire-pulse-rx-7800-xt@brack": fakeDiscount,
  // Grau: nicht lieferbar, veraltet, zu wenig Verlauf.
  "asus-tuf-rtx-5080-oc@digitec": { availability: "unavailable" },
  "nzxt-h5-flow@brack": { observedAt: "2026-12-26T05:00:00Z" },
  "kingston-fury-beast-ddr5-5600-16gb@galaxus": { historyDays: 10 },
  "kingston-fury-beast-ddr5-5600-16gb@digitec": { historyDays: 10 },
  "kingston-fury-beast-ddr5-5600-16gb@interdiscount": { historyDays: 10 },
  // Vorläufig: 14 bis 23 Tage Verlauf.
  "arctic-liquid-freezer-iii-240@galaxus": { historyDays: 18 },
  "arctic-liquid-freezer-iii-240@digitec": { historyDays: 18 },
  "arctic-liquid-freezer-iii-240@brack": { historyDays: 18 },
  // Verfügbarkeit unbekannt oder mit Wartezeit.
  "samsung-870-evo-1tb@mediamarkt": { availability: "unknown" },
  "asus-tuf-rtx-5080-oc@alternate": { availability: "orderable" },
  "fractal-terra@brack": { availability: "orderable" },
  "noctua-nh-d15-chromax-black@digitec": { availability: "orderable" },
};

export const seedRows: SeedRow[] = assortment.flatMap(([partSlug, usualChf, codes]) =>
  [...codes].map((code) => {
    const shopId = shopIds[code as keyof typeof shopIds];
    return { partSlug, shopId, usualChf, ...scenarios[`${partSlug}@${shopId}`] };
  }),
);
