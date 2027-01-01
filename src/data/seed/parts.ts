import { specSchemas, type CategorySpecs } from "@/domain/specs";
import type { Category, Color, Part } from "@/domain/types";

const SOURCE = "Stammdaten PC-Build";

/** Tag, an dem die Werte mit den Angaben der Hersteller abgeglichen wurden. */
const CHECKED_ON = "2026-12-31";

/**
 * Teile, deren Herstellerangaben vorlagen: Adresse, die Felder, die dort nicht standen, und das Prüfdatum, wenn es
 * nicht `CHECKED_ON` ist. Alle anderen gelten als ungeprüft, meist weil der Hersteller automatische Abrufe ablehnt.
 */
const VERIFIED: Record<string, [source: string, unverified: string[], checkedOn?: string]> = {
  "amd-ryzen-7-9800x3d": [
    "https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-7-9800x3d.html",
    ["maxPowerW", "lighting"],
  ],
  "amd-ryzen-7-7800x3d": [
    "https://www.amd.com/en/products/processors/desktops/ryzen/7000-series/amd-ryzen-7-7800x3d.html",
    ["maxPowerW", "lighting"],
  ],
  "amd-ryzen-5-9600x": [
    "https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-5-9600x.html",
    ["maxPowerW", "lighting"],
  ],
  "msi-geforce-rtx-5070-ventus-2x-oc-12gb": [
    "https://storage-asset.msi.com/datasheet/vga/global/GeForce-RTX-5070-12G-VENTUS-2X-OC.pdf",
    ["slots", "color", "lighting"],
  ],
  "asus-dual-geforce-rtx-5070-12gb-oc": [
    "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5070-o12g/techspec/",
    ["tdpW", "lighting"],
  ],
  "msi-geforce-rtx-5070-ti-ventus-3x-oc-16gb": [
    "https://storage-asset.msi.com/datasheet/vga/global/GeForce-RTX-5070-Ti-16G-VENTUS-3X-OC.pdf",
    ["slots", "color", "lighting"],
  ],
  "asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb": [
    "https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rx9070xt-o16g-gaming/techspec/",
    ["tdpW", "color"],
  ],
  "intel-core-ultra-7-265k": [
    "https://www.intel.com/content/www/us/en/products/sku/241063/intel-core-ultra-7-processor-265k-30m-cache-up-to-5-50-ghz/specifications.html",
    ["lighting"],
    "2027-01-01",
  ],
  "sapphire-pulse-radeon-rx-9070-xt-16gb": [
    "https://www.sapphiretech.com/en/consumer/pulse-radeon-rx-9070-xt-16g-gddr6",
    ["color", "lighting"],
    "2027-01-01",
  ],
  "asus-tuf-gaming-b850-plus-wifi": [
    "https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b850-plus-wifi/techspec/",
    ["color"],
  ],
  "msi-mag-b850-tomahawk-max-wifi": [
    "https://storage-asset.msi.com/datasheet/mb/global/MAG-B850-TOMAHAWK-MAX-WIFI.pdf",
    ["formFactor", "maxRamGb", "m2Slots", "lengthMm", "widthMm", "color"],
  ],
  "asus-prime-b650-plus-wifi": [
    "https://www.asus.com/motherboards-components/motherboards/prime/prime-b650-plus-wifi/techspec/",
    [],
  ],
  "kingston-fury-beast-ddr5-6000-2x16gb": [
    "https://www.kingston.com/datasheets/KF560C36BBE2K2-32.pdf",
    [],
    "2027-01-01",
  ],
  "kingston-fury-beast-rgb-ddr5-6000-2x16gb": [
    "https://www.kingston.com/datasheets/KF560C36BBE2AK2-32.pdf",
    [],
    "2027-01-01",
  ],
  "kingston-fury-beast-ddr5-5600-2x16gb": [
    "https://www.kingston.com/datasheets/KF556C36BBEK2-32.pdf",
    [],
    "2027-01-01",
  ],
  "kingston-fury-beast-ddr5-6000-2x32gb": [
    "https://www.kingston.com/datasheets/KF560C36BBEK2-64.pdf",
    [],
    "2027-01-01",
  ],
  "klevv-fit-v-ddr5-6000-2x16gb": [
    "https://www.klevv.com/ken/products_details/memory/Klevv_FITV",
    ["lighting"],
    "2027-01-01",
  ],
  "samsung-990-pro-2tb": [
    "https://download.semiconductor.samsung.com/resources/data-sheet/Samsung_NVMe_SSD_990_PRO_Datasheet_Rev.1.0.pdf",
    ["lighting"],
  ],
  "samsung-990-pro-1tb": [
    "https://download.semiconductor.samsung.com/resources/data-sheet/Samsung_NVMe_SSD_990_PRO_Datasheet_Rev.1.0.pdf",
    ["lighting"],
  ],
  "samsung-990-evo-plus-2tb": [
    "https://download.semiconductor.samsung.com/resources/data-sheet/samsung_nvme_ssd_990_evo_plus_datasheet_rev.1.0.pdf",
    ["lighting"],
  ],
  "be-quiet-light-base-500-black": [
    "https://www.bequiet.com/en-row/products/light-base-500-black",
    [],
  ],
  "be-quiet-silent-loop-3-360mm": [
    "https://www.bequiet.com/en-row/products/silent-loop-3-360mm",
    [],
  ],
  "be-quiet-pure-wings-3-120mm-pwm": [
    "https://www.bequiet.com/en-row/products/pure-wings-3-120mm-pwm",
    [],
  ],
  "be-quiet-silent-wings-4-120mm-pwm": [
    "https://www.bequiet.com/en-row/products/silent-wings-4-120mm-pwm",
    [],
  ],
  "be-quiet-light-wings-lx-120mm-pwm": [
    "https://www.bequiet.com/en-row/products/bl120",
    [],
  ],
  "be-quiet-pure-wings-3-140mm-pwm": [
    "https://www.bequiet.com/en-row/products/pure-wings-3-140mm-pwm",
    [],
  ],
  "be-quiet-pure-power-13-m-850w": [
    "https://www.bequiet.com/en-eur/products/pure-power-13-m-850w",
    ["lighting"],
  ],
  "fractal-design-north-charcoal-black": [
    "https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/",
    ["lighting"],
  ],
  "nzxt-h5-flow-schwarz": [
    "https://support.nzxt.com/hc/en-us/articles/40225168535451-H5-Flow-2024-Specs",
    ["psuForms"],
  ],
  "lian-li-o11-dynamic-evo-rgb-schwarz": [
    "https://lian-li.com/product/o11d-evo-rgb/",
    [],
  ],
  "be-quiet-pure-base-501-airflow-schwarz": [
    "https://www.bequiet.com/en-row/products/pure-base-501-airflow-black",
    [],
  ],
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz": [
    "https://www.arctic.de/media/a0/1e/82/1741775611/Spec_Sheet_Liquid_Freezer_III_Pro_360_A-RGB_EN.pdf",
    ["color"],
  ],
  "arctic-freezer-36": [
    "https://www.arctic.de/media/6b/50/57/1709195123/Spec_Sheet_Freezer_36_EN.pdf",
    ["lighting"],
  ],
  "be-quiet-dark-rock-pro-6": [
    "https://www.bequiet.com/en-us/products/dark-rock-pro-6",
    ["lighting"],
  ],
};

/**
 * Masse in mm als [Länge, Breite, Höhe]. Bei Grafikkarten ist die Breite die Dicke,
 * bei Netzteilen die Länge die Einbautiefe.
 */
type Size = [number | null, number | null, number | null];

/** EAN/GTIN ohne führende Nullen und Herstellernummer. `null`, wenn keine vorliegt. */
type Ids = [gtin: string | null, mpn: string | null];

/** Farbe nach Produktname und Herstellernummer. Unklares bleibt `null`. */
const COLORS: Record<string, Color> = {
  "msi-geforce-rtx-5070-ventus-2x-oc-12gb": "black",
  "msi-geforce-rtx-5070-ti-ventus-3x-oc-16gb": "black",
  "asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb": "black",
  "sapphire-pulse-radeon-rx-9070-xt-16gb": "black",
  "asus-tuf-gaming-b850-plus-wifi": "black",
  "msi-mag-b850-tomahawk-max-wifi": "black",
  "kingston-fury-beast-ddr5-6000-2x16gb": "black",
  "kingston-fury-beast-rgb-ddr5-6000-2x16gb": "black",
  "kingston-fury-beast-ddr5-5600-2x16gb": "black",
  "kingston-fury-beast-ddr5-6000-2x32gb": "black",
  "klevv-fit-v-ddr5-6000-2x16gb": "black",
  "corsair-rm850e-2025-850w": "black",
  "corsair-rm850x-850w": "black",
  "seasonic-focus-gx-850-v4-atx-3-1": "black",
  "be-quiet-pure-power-13-m-850w": "black",
  "fractal-design-north-charcoal-black": "black",
  "nzxt-h5-flow-schwarz": "black",
  "lian-li-o11-dynamic-evo-rgb-schwarz": "black",
  "be-quiet-pure-base-501-airflow-schwarz": "black",
  "noctua-nh-d15": "other",
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz": "black",
  "be-quiet-dark-rock-pro-6": "black",
  "gigabyte-b850-aorus-elite-wifi7": "black",
  "be-quiet-light-base-500-black": "black",
  "be-quiet-silent-loop-3-360mm": "black",
  "be-quiet-pure-wings-3-120mm-pwm": "black",
  "be-quiet-silent-wings-4-120mm-pwm": "black",
  "be-quiet-light-wings-lx-120mm-pwm": "black",
  "be-quiet-pure-wings-3-140mm-pwm": "black",
};
const LIT = new Set([
  "asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb",
  "kingston-fury-beast-rgb-ddr5-6000-2x16gb",
  "lian-li-o11-dynamic-evo-rgb-schwarz",
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz",
  "be-quiet-silent-loop-3-360mm",
  "be-quiet-light-wings-lx-120mm-pwm",
]);
/** Mainboards mit unbekannter Beleuchtung. */
const LIGHTING_UNKNOWN = new Set<Category>(["motherboard"]);

function looks(slug: string, category: Category): { color: Color | null; lighting: boolean | null } {
  return {
    color: COLORS[slug] ?? null,
    lighting: LIT.has(slug) ? true : LIGHTING_UNKNOWN.has(category) ? null : false,
  };
}

function part<C extends Category>(
  category: C,
  slug: string,
  manufacturer: string,
  name: string,
  [lengthMm, widthMm, heightMm]: Size,
  specs: CategorySpecs[C],
  [gtin, mpn]: Ids,
): Part {
  return {
    slug,
    category,
    manufacturer,
    name,
    gtin,
    mpn,
    specs: specSchemas[category].parse(specs),
    dimensions: { lengthMm, widthMm, heightMm },
    ...looks(slug, category),
    specsSource: VERIFIED[slug]?.[0] ?? null,
    specsCheckedOn: VERIFIED[slug] ? (VERIFIED[slug][2] ?? CHECKED_ON) : null,
    specsUnverified: VERIFIED[slug]?.[1] ?? [],
    source: SOURCE,
    license: null,
    modelUrl: null,
    imageUrl: null,
  } as Part;
}

/**
 * Trägerplatine je Sockel als [Länge, Breite, Höhe]. Beim LGA1851 ist die Länge die Höhe auf dem Mainboard.
 * AM5 mit 40 × 40 mm nennt AMD nicht auf den Produktseiten, sondern in einer Mitteilung:
 * https://www.amd.com/en/newsroom/press-releases/2023-11-14-amd-expands-ryzen-embedded-processor-family-for-h.html
 */
const CPU_PACKAGE: Record<"AM5" | "LGA1851", Size> = { AM5: [40, 40, null], LGA1851: [45, 37.5, null] };

function cpu(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  socket: "AM5" | "LGA1851",
  [cores, threads]: [number, number],
  [tdpW, maxPowerW]: [number, number],
): Part {
  return part("cpu", slug, manufacturer, name, CPU_PACKAGE[socket], {
    socket,
    cores,
    threads,
    tdpW,
    maxPowerW,
    integratedGraphics: true,
    memoryTypes: ["DDR5"],
    coolerIncluded: false,
  }, ids);
}

const AM5_CPUS = ["amd-ryzen-7-9800x3d", "amd-ryzen-7-7800x3d", "amd-ryzen-5-9600x"];

function board(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  chipset: "B650" | "B850",
  known: {
    maxRamGb: number;
    sataPorts: number;
    /** Je M.2-Platz die Längen in mm, für die er ausgelegt ist. `null`, wenn unbekannt. */
    m2: number[][] | null;
    videoOutputs: CategorySpecs["motherboard"]["videoOutputs"];
  },
): Part {
  return part("motherboard", slug, manufacturer, name, [305, 244, null], {
    socket: "AM5",
    chipset,
    formFactor: "ATX",
    ramType: "DDR5",
    moduleType: "DIMM",
    ramSlots: 4,
    maxRamGb: known.maxRamGb,
    m2Slots: known.m2?.map((lengthsMm) => ({ lengthsMm, protocols: ["NVMe"] })) ?? null,
    sataPorts: known.sataPorts,
    videoOutputs: known.videoOutputs,
    // Ob M.2-Plätze SATA-Anschlüsse abschalten, sagt keine der Quellen ausdrücklich.
    m2SataSharing: null,
    // B650-Boards können je nach Auslieferung für neuere CPUs ein BIOS-Update brauchen.
    biosConfirmedCpus: chipset === "B850" ? AM5_CPUS : ["amd-ryzen-7-7800x3d"],
  }, ids);
}

/** Kits mit zwei Modulen. Die Breite ist die Dicke eines Riegels. */
function ram(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  [capacityGb, speedMts, casLatency]: [number, number, number],
  [lengthMm, widthMm, heightMm]: [number, number, number],
): Part {
  return part("ram", slug, manufacturer, name, [lengthMm, widthMm, heightMm], {
    ramType: "DDR5",
    moduleType: "DIMM",
    modules: 2,
    capacityGb,
    speedMts,
    casLatency,
    heightMm,
  }, ids);
}

function gpu(slug: string, manufacturer: string, name: string, ids: Ids, size: Size, specs: CategorySpecs["gpu"]): Part {
  return part("gpu", slug, manufacturer, name, size, specs, ids);
}

function ssd(slug: string, manufacturer: string, name: string, ids: Ids, capacityGb: number, size: Size): Part {
  return part("ssd", slug, manufacturer, name, size, {
    capacityGb,
    formFactor: "M.2",
    protocol: "NVMe",
    m2LengthMm: 80,
  }, ids);
}

function psu(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  lengthMm: number,
  wattage: number,
  pcie8Pin: number,
): Part {
  return part("psu", slug, manufacturer, name, [lengthMm, 150, 86], {
    wattage,
    formFactor: "ATX",
    efficiency: "80 Plus Gold",
    pcie8Pin,
    pcie12v2x6: 1,
  }, ids);
}

function pcCase(slug: string, manufacturer: string, name: string, ids: Ids, size: Size, specs: CategorySpecs["case"]): Part {
  return part("case", slug, manufacturer, name, size, specs, ids);
}

/** Masse bei Luftkühlern vom ganzen Kühler, bei Wasserkühlungen vom Radiator ohne Lüfter. */
function cooler(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  specs: CategorySpecs["cooler"],
  [lengthMm, widthMm, heightMm = specs.heightMm]: [number | null, number | null, (number | null)?] = [null, null],
): Part {
  return part("cooler", slug, manufacturer, name, [lengthMm, widthMm, heightMm], specs, ids);
}

function fan(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  [sizeMm, maxRpm, airflowM3h]: [number, number, number],
): Part {
  return part("fan", slug, manufacturer, name, [sizeMm, sizeMm, 25], { sizeMm, maxRpm, airflowM3h }, ids);
}

const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];

export const parts: Part[] = [
  cpu("amd-ryzen-7-9800x3d", "AMD", "Ryzen 7 9800X3D", ["730143315289", "100-100001084WOF"], "AM5", [8, 16], [120, 162]),
  cpu("amd-ryzen-7-7800x3d", "AMD", "Ryzen 7 7800X3D", ["730143314930", "100-100000910WOF"], "AM5", [8, 16], [120, 162]),
  cpu("amd-ryzen-5-9600x", "AMD", "Ryzen 5 9600X", ["730143315609", "100-100001405WOF"], "AM5", [6, 12], [65, 88]),
  cpu("intel-core-ultra-7-265k", "Intel", "Core Ultra 7 265K", ["5032037282062", "BX80768265K"], "LGA1851", [20, 20], [125, 250]),

  gpu("msi-geforce-rtx-5070-ventus-2x-oc-12gb", "MSI", "GeForce RTX 5070 Ventus 2X OC 12 GB", ["4711377308229", "V532-003R"], [236, 50, 126], {
    chip: "GeForce RTX 5070", vramGb: 12, tdpW: 250, recommendedPsuW: 650, slots: 2.5, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  gpu("asus-dual-geforce-rtx-5070-12gb-oc", "ASUS", "Dual GeForce RTX 5070 OC 12 GB", ["4711636046213", "90YV0M17-M0NA00"], [249, 50.6, 126], {
    chip: "GeForce RTX 5070", vramGb: 12, tdpW: 250, recommendedPsuW: 750, slots: 2.53, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  gpu("msi-geforce-rtx-5070-ti-ventus-3x-oc-16gb", "MSI", "GeForce RTX 5070 Ti Ventus 3X OC 16 GB", ["4711377301589", "V531-092R"], [303, 49, 121], {
    chip: "GeForce RTX 5070 Ti", vramGb: 16, tdpW: 300, recommendedPsuW: 750, slots: 2.5, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  gpu("asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb", "ASUS", "TUF Gaming Radeon RX 9070 XT OC 16 GB", ["4711387829578", "90YV0L70-M0NA00"], [330, 62.5, 140], {
    chip: "Radeon RX 9070 XT", vramGb: 16, tdpW: 330, recommendedPsuW: 850, slots: 3.125, pcie8Pin: 3, pcie12v2x6: 0,
  }),
  // Sapphire nennt die Kartenhöhe «W» und die Dicke «H».
  gpu("sapphire-pulse-radeon-rx-9070-xt-16gb", "Sapphire", "Pulse Radeon RX 9070 XT 16 GB", [null, "11348-03-20G"], [320, 61.6, 120.25], {
    chip: "Radeon RX 9070 XT", vramGb: 16, tdpW: 304, recommendedPsuW: 750, slots: 3, pcie8Pin: 2, pcie12v2x6: 0,
  }),

  board("asus-tuf-gaming-b850-plus-wifi", "ASUS", "TUF Gaming B850-Plus WiFi", ["4711387781609", "90MB1J30-M0EAY0"], "B850", {
    maxRamGb: 256, sataPorts: 4, m2: [[80], [42, 60, 80, 110], [80]], videoOutputs: ["HDMI", "DisplayPort"],
  }),
  board("msi-mag-b850-tomahawk-max-wifi", "MSI", "MAG B850 Tomahawk Max WiFi", ["4711377290623", "7E62-002R"], "B850", {
    maxRamGb: 256, sataPorts: 4, m2: [[60, 80], [60, 80], [60, 80], [60, 80]], videoOutputs: ["HDMI"],
  }),
  board("gigabyte-b650-eagle-ax", "Gigabyte", "B650 Eagle AX", ["4719331860158", "B650 EAGLE AX"], "B650", {
    maxRamGb: 256, sataPorts: 4, m2: [[60, 80], [60, 80], [60, 80]], videoOutputs: null,
  }),
  board("asus-prime-b650-plus-wifi", "ASUS", "Prime B650-Plus WiFi", ["4711387760895", "90MB1KP0-M0EAY0"], "B650", {
    maxRamGb: 192, sataPorts: 4, m2: [[42, 60, 80, 110], [42, 60, 80, 110]], videoOutputs: ["HDMI", "DisplayPort"],
  }),
  // Die Herstellerseite lehnt automatische Abrufe ab, die Angaben gelten darum als ungeprüft.
  board("gigabyte-b850-aorus-elite-wifi7", "Gigabyte", "B850 AORUS ELITE WIFI7", [null, null], "B850", {
    maxRamGb: 256, sataPorts: 4, m2: null, videoOutputs: ["DisplayPort"],
  }),

  ram("kingston-fury-beast-ddr5-6000-2x16gb", "Kingston", "FURY Beast DDR5-6000, 2 × 16 GB", ["740617345841", "KF560C36BBE2K2-32"], [32, 6000, 36], [133.35, 6.62, 34.9]),
  ram("kingston-fury-beast-rgb-ddr5-6000-2x16gb", "Kingston", "FURY Beast RGB DDR5-6000, 2 × 16 GB", ["740617345902", "KF560C36BBE2AK2-32"], [32, 6000, 36], [133.35, 7.11, 42.23]),
  ram("kingston-fury-beast-ddr5-5600-2x16gb", "Kingston", "FURY Beast DDR5-5600, 2 × 16 GB", ["740617330793", "KF556C36BBEK2-32"], [32, 5600, 36], [133.35, 6.62, 34.9]),
  ram("kingston-fury-beast-ddr5-6000-2x32gb", "Kingston", "FURY Beast DDR5-6000, 2 × 32 GB", ["740617331707", "KF560C36BBEK2-64"], [64, 6000, 36], [133.35, 6.62, 34.9]),
  ram("klevv-fit-v-ddr5-6000-2x16gb", "KLEVV", "FIT V DDR5-6000, 2 × 16 GB", ["4895194968795", "KD5AGU880-60A300L"], [32, 6000, 30], [136.34, 6.2, 33.21]),

  ssd("samsung-990-pro-2tb", "Samsung", "990 PRO 2 TB", ["8806094215038", "MZ-V9P2T0BW"], 2000, [80, 22, 2.3]),
  ssd("samsung-990-pro-1tb", "Samsung", "990 PRO 1 TB", ["8806094215021", "MZ-V9P1T0BW"], 1000, [80, 22, 2.3]),
  ssd("samsung-990-evo-plus-2tb", "Samsung", "990 EVO Plus 2 TB", ["8806095575650", "MZ-V9S2T0BW"], 2000, [80.15, 22.15, 2.38]),
  ssd("crucial-t500-2tb", "Crucial", "T500 2 TB", ["649528939234", "CT2000T500SSD8"], 2000, [80, 22, null]),

  psu("corsair-rm850e-2025-850w", "Corsair", "RM850e (2025) 850 W", ["840006691204", "CP-9020296-EU"], 140, 850, 3),
  // Corsairs Seiten lehnen Abrufe ab. Suchauszüge daraus nennen drei 8-Pin-Kabel, das ist der vorsichtigere Wert.
  psu("corsair-rm850x-850w", "Corsair", "RM850x 850 W", ["840006667445", "CP-9020270-EU"], 160, 850, 3),
  psu("seasonic-focus-gx-850-v4-atx-3-1", "Seasonic", "Focus GX-850 V4 ATX 3.1", ["4711173878438", "FOCUS-GX-850-V4"], 140, 850, 3),
  psu("be-quiet-pure-power-13-m-850w", "be quiet!", "Pure Power 13 M 850 W", ["4260052192191", "BP027EU"], 160, 850, 4),

  pcCase("fractal-design-north-charcoal-black", "Fractal Design", "North Charcoal Black Mesh", ["7340172704706", "FD-C-NOR1C-01"], [447, 215, 469], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 355, maxGpuLengthWithFrontRadiatorMm: 300,
    maxGpuSlots: 7, maxCoolerHeightMm: 170, coolerHeightWithSideBracketMm: 145, maxPsuLengthMm: 255,
    psuLengthWithTwoTraysMm: 155,
    radiatorMounts: { rear: [120], top: [120, 240], front: [120, 140, 240, 280, 360], side: [240, 280] },
    fanMounts: { rear: { "120": 1 }, top: { "120": 2, "140": 2 }, front: { "120": 3, "140": 2 }, side: { "120": 2, "140": 2 } },
    includedFans: [{ position: "front", sizeMm: 140, count: 2 }], verticalGpu: null, driveBays25: 4,
  }),
  pcCase("nzxt-h5-flow-schwarz", "NZXT", "H5 Flow Schwarz", ["5056547205854", "CC-H52FB-01"], [430, 225, 465], {
    boardForms: ["E-ATX", "ATX", "mATX", "ITX"], eAtxMaxWidthMm: 277, psuForms: ["ATX"], maxGpuLengthMm: 410, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 170, maxPsuLengthMm: 200,
    radiatorMounts: { top: [120, 140, 240, 280], front: [120, 140, 240, 280, 360] }, topRadiatorMaxMm: 55,
    fanMounts: { rear: { "120": 1 }, top: { "120": 2, "140": 2 }, front: { "120": 3, "140": 2 }, bottom: { "120": 2 } },
    includedFans: [{ position: "front", sizeMm: 120, count: 1 }, { position: "rear", sizeMm: 120, count: 1 }],
    verticalGpu: "kit", driveBays25: 2,
  }),
  pcCase("lian-li-o11-dynamic-evo-rgb-schwarz", "Lian Li", "O11 Dynamic EVO RGB Schwarz", ["4718466014153", "O11DERGBX"], [478, 290, 471], {
    boardForms: ["E-ATX", "ATX", "mATX", "ITX"], eAtxMaxWidthMm: 280, psuForms: ["ATX"], maxGpuLengthMm: 455, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 167, maxPsuLengthMm: 220,
    radiatorMounts: { top: [240, 360, 420], side: [240, 280, 360], bottom: [240, 280, 360] }, radiatorsWithExtraBracketMm: [420],
    fanMounts: { rear: { "120": 1 }, top: { "120": 3, "140": 3 }, side: { "120": 3, "140": 3 }, bottom: { "120": 3, "140": 3 } },
    includedFans: null, verticalGpu: "kit", maxVerticalGpuSlots: 4, driveBays25: 8,
  }),
  pcCase("be-quiet-pure-base-501-airflow-schwarz", "be quiet!", "Pure Base 501 Airflow Schwarz", ["4260052191804", "BG074"], [450, 231, 463], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 368, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 178, maxPsuLengthMm: 180,
    radiatorMounts: { rear: [120, 140], top: [120, 240], front: [120, 140, 240, 280, 360] },
    fanMounts: { rear: { "120": 1, "140": 1 }, top: { "120": 2, "140": 2 }, front: { "120": 3, "140": 2 } },
    includedFans: [{ position: "front", sizeMm: 140, count: 1 }, { position: "rear", sizeMm: 140, count: 1 }],
    verticalGpu: "kit", maxVerticalGpuSlots: 5, driveBays25: 5,
  }),
  pcCase("be-quiet-light-base-500-black", "be quiet!", "Light Base 500 Black", ["4260052193808", "BGW83"], [432, 305, 436], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 400, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 185, maxPsuLengthMm: 200,
    radiatorMounts: { rear: [120], top: [120, 240, 280, 360], side: [120, 240] },
    fanMounts: { rear: { "120": 1, "140": 1 }, top: { "120": 3, "140": 2 }, side: { "120": 3 }, bottom: { "120": 3 } },
    includedFans: [{ position: "side", sizeMm: 120, count: 3 }, { position: "rear", sizeMm: 120, count: 1 }],
    verticalGpu: "kit", maxVerticalGpuSlots: 4, driveBays25: 2,
  }),

  // Länge und Breite nach Suchauszügen von noctua.at, die Seite selbst lehnt Abrufe ab.
  cooler("noctua-nh-d15", "Noctua", "NH-D15", ["4716123315360", "NH-D15"], {
    kind: "air", sockets: SOCKETS, heightMm: 165, radiatorMm: null, ramClearanceMm: 32, coversRam: true,
  }, [161, 150]),
  cooler("arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz", "Arctic", "Liquid Freezer III Pro 360 A-RGB", ["4895265000256", "ACFRE00184A"], {
    kind: "aio", sockets: SOCKETS, heightMm: null, radiatorMm: 360, radiatorWithFansMm: 66, ramClearanceMm: null,
    coversRam: null,
  }, [398, 120, 38]),
  cooler("arctic-freezer-36", "Arctic", "Freezer 36", ["4895213704120", "ACFRE00121A"], {
    kind: "air", sockets: SOCKETS, heightMm: 159, radiatorMm: null, ramClearanceMm: null, coversRam: null,
  }, [104, 126]),
  cooler("be-quiet-dark-rock-pro-6", "be quiet!", "Dark Rock Pro 6", ["4260052193938", "BK048"], {
    kind: "air", sockets: [...SOCKETS, "LGA1200", "LGA1155", "LGA1151", "LGA1150"], heightMm: 169, radiatorMm: null, ramClearanceMm: null, coversRam: null,
  }, [147, 140]),
  cooler("be-quiet-silent-loop-3-360mm", "be quiet!", "Silent Loop 3 360mm", ["4260052192542", "BW025"], {
    kind: "aio", sockets: [...SOCKETS, "LGA1200", "LGA1155", "LGA1151", "LGA1150", "TR5", "TR4"], heightMm: null,
    radiatorMm: 360, ramClearanceMm: null, coversRam: null,
  }, [397, 120, 27]),

  fan("be-quiet-pure-wings-3-120mm-pwm", "be quiet!", "Pure Wings 3 120mm PWM", ["4260052190777", "BL105"], [120, 1600, 84.8]),
  fan("be-quiet-silent-wings-4-120mm-pwm", "be quiet!", "Silent Wings 4 120mm PWM", ["4260052188859", "BL093"], [120, 1600, 82.7]),
  fan("be-quiet-light-wings-lx-120mm-pwm", "be quiet!", "Light Wings LX 120mm PWM", ["4260052191583", "BL120"], [120, 1600, 87.5]),
  fan("be-quiet-pure-wings-3-140mm-pwm", "be quiet!", "Pure Wings 3 140mm PWM", ["4260052190807", "BL108"], [140, 1200, 97.5]),
];
