import { specSchemas, type CategorySpecs } from "@/domain/specs";
import type { Category, Color, Part } from "@/domain/types";

const SOURCE = "Beispieldaten PC-Build (Masse und Spezifikationen ungeprüft)";

/**
 * Masse in mm als [Länge, Breite, Höhe]. Bei Grafikkarten ist die Breite die Dicke,
 * bei Netzteilen die Länge die Einbautiefe.
 */
type Size = [number | null, number | null, number | null];

/** EAN/GTIN ohne führende Nullen und Herstellernummer, wie in der Preisliste. */
type Ids = [gtin: string, mpn: string];

/** Farbe und Beleuchtung nach Produktname und Herstellernummer, ungeprüft. Unklares bleibt `null`. */
const COLORS: Record<string, Color> = {
  "msi-geforce-rtx-5070-ventus-2x-oc-12gb": "black",
  "msi-geforce-rtx-5070-ti-ventus-3x-oc-16gb": "black",
  "asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb": "black",
  "asus-tuf-gaming-b850-plus-wifi": "black",
  "msi-mag-b850-tomahawk-max-wifi": "black",
  "kingston-fury-beast-ddr5-6000-2x16gb": "black",
  "kingston-fury-beast-rgb-ddr5-6000-2x16gb": "black",
  "kingston-fury-beast-ddr5-5600-2x16gb": "black",
  "kingston-fury-beast-ddr5-6000-2x32gb": "black",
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
};
const LIT = new Set([
  "kingston-fury-beast-rgb-ddr5-6000-2x16gb",
  "lian-li-o11-dynamic-evo-rgb-schwarz",
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz",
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
    specsSource: null,
    specsCheckedOn: null,
    specsUnverified: [],
    source: SOURCE,
    license: null,
    modelUrl: null,
    imageUrl: null,
  } as Part;
}

function cpu(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  socket: "AM5" | "LGA1851",
  [cores, threads]: [number, number],
  [tdpW, maxPowerW]: [number, number],
): Part {
  return part("cpu", slug, manufacturer, name, [null, null, null], {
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
  [maxRamGb, m2Count, sataPorts]: [number, number, number | null],
): Part {
  return part("motherboard", slug, manufacturer, name, [305, 244, null], {
    socket: "AM5",
    chipset,
    formFactor: "ATX",
    ramType: "DDR5",
    moduleType: "DIMM",
    ramSlots: 4,
    maxRamGb,
    m2Slots: Array.from({ length: m2Count }, () => ({ lengthsMm: [60, 80], protocols: ["NVMe"] })),
    sataPorts,
    // Erst mit Herstellerangabe erfasst, bis dahin unbekannt.
    videoOutputs: null,
    m2SataSharing: null,
    // B650-Boards können je nach Auslieferung für neuere CPUs ein BIOS-Update brauchen.
    biosConfirmedCpus: chipset === "B850" ? AM5_CPUS : ["amd-ryzen-7-7800x3d"],
  }, ids);
}

function ram(
  slug: string,
  manufacturer: string,
  name: string,
  ids: Ids,
  capacityGb: number,
  speedMts: number,
  heightMm: number,
): Part {
  return part("ram", slug, manufacturer, name, [133, null, heightMm], {
    ramType: "DDR5",
    moduleType: "DIMM",
    modules: 2,
    capacityGb,
    speedMts,
    casLatency: 36,
    heightMm,
  }, ids);
}

function gpu(slug: string, manufacturer: string, name: string, ids: Ids, size: Size, specs: CategorySpecs["gpu"]): Part {
  return part("gpu", slug, manufacturer, name, size, specs, ids);
}

function ssd(slug: string, manufacturer: string, name: string, ids: Ids, capacityGb: number): Part {
  return part("ssd", slug, manufacturer, name, [80, 22, null], {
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

function cooler(slug: string, manufacturer: string, name: string, ids: Ids, specs: CategorySpecs["cooler"]): Part {
  return part("cooler", slug, manufacturer, name, [null, null, specs.heightMm], specs, ids);
}

const SOCKETS = ["AM4", "AM5", "LGA1700", "LGA1851"];

export const parts: Part[] = [
  cpu("amd-ryzen-7-9800x3d", "AMD", "Ryzen 7 9800X3D", ["730143315289", "100-100001084WOF"], "AM5", [8, 16], [120, 162]),
  cpu("amd-ryzen-7-7800x3d", "AMD", "Ryzen 7 7800X3D", ["730143314930", "100-100000910WOF"], "AM5", [8, 16], [120, 162]),
  cpu("amd-ryzen-5-9600x", "AMD", "Ryzen 5 9600X", ["730143315609", "100-100001405WOF"], "AM5", [6, 12], [65, 88]),
  cpu("intel-core-ultra-7-265k", "Intel", "Core Ultra 7 265K", ["5032037282062", "BX80768265K"], "LGA1851", [20, 20], [125, 250]),

  gpu("msi-geforce-rtx-5070-ventus-2x-oc-12gb", "MSI", "GeForce RTX 5070 Ventus 2X OC 12 GB", ["4711377308229", "V532-003R"], [236, 50, null], {
    chip: "GeForce RTX 5070", vramGb: 12, tdpW: 250, recommendedPsuW: 650, slots: 2.5, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  // Masse bewusst nicht erfasst: Die Seite zeigt dafür «unbekannt».
  gpu("asus-dual-geforce-rtx-5070-12gb-oc", "ASUS", "Dual GeForce RTX 5070 OC 12 GB", ["4711636046213", "90YV0M17-M0NA00"], [null, null, null], {
    chip: "GeForce RTX 5070", vramGb: 12, tdpW: 250, recommendedPsuW: 650, slots: null, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  gpu("msi-geforce-rtx-5070-ti-ventus-3x-oc-16gb", "MSI", "GeForce RTX 5070 Ti Ventus 3X OC 16 GB", ["4711377301589", "V531-092R"], [303, 49, null], {
    chip: "GeForce RTX 5070 Ti", vramGb: 16, tdpW: 300, recommendedPsuW: 750, slots: 2.5, pcie8Pin: 0, pcie12v2x6: 1,
  }),
  gpu("asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb", "ASUS", "TUF Gaming Radeon RX 9070 XT OC 16 GB", ["4711387829578", "90YV0L70-M0NA00"], [330, 62, null], {
    chip: "Radeon RX 9070 XT", vramGb: 16, tdpW: 330, recommendedPsuW: 750, slots: 3.2, pcie8Pin: 3, pcie12v2x6: 0,
  }),

  board("asus-tuf-gaming-b850-plus-wifi", "ASUS", "TUF Gaming B850-Plus WiFi", ["4711387781609", "90MB1J30-M0EAY0"], "B850", [256, 3, 2]),
  board("msi-mag-b850-tomahawk-max-wifi", "MSI", "MAG B850 Tomahawk Max WiFi", ["4711377290623", "7E62-002R"], "B850", [256, 4, 4]),
  board("gigabyte-b650-eagle-ax", "Gigabyte", "B650 Eagle AX", ["4719331860158", "B650 EAGLE AX"], "B650", [256, 3, 4]),
  board("asus-prime-b650-plus-wifi", "ASUS", "Prime B650-Plus WiFi", ["4711387760895", "90MB1KP0-M0EAY0"], "B650", [192, 3, 4]),

  ram("kingston-fury-beast-ddr5-6000-2x16gb", "Kingston", "FURY Beast DDR5-6000, 2 × 16 GB", ["740617345841", "KF560C36BBE2K2-32"], 32, 6000, 35),
  ram("kingston-fury-beast-rgb-ddr5-6000-2x16gb", "Kingston", "FURY Beast RGB DDR5-6000, 2 × 16 GB", ["740617345902", "KF560C36BBE2AK2-32"], 32, 6000, 42),
  ram("kingston-fury-beast-ddr5-5600-2x16gb", "Kingston", "FURY Beast DDR5-5600, 2 × 16 GB", ["740617330793", "KF556C36BBEK2-32"], 32, 5600, 35),
  ram("kingston-fury-beast-ddr5-6000-2x32gb", "Kingston", "FURY Beast DDR5-6000, 2 × 32 GB", ["740617331707", "KF560C36BBEK2-64"], 64, 6000, 35),

  ssd("samsung-990-pro-2tb", "Samsung", "990 PRO 2 TB", ["8806094215038", "MZ-V9P2T0BW"], 2000),
  ssd("samsung-990-pro-1tb", "Samsung", "990 PRO 1 TB", ["8806094215021", "MZ-V9P1T0BW"], 1000),
  ssd("samsung-990-evo-plus-2tb", "Samsung", "990 EVO Plus 2 TB", ["8806095575650", "MZ-V9S2T0BW"], 2000),
  ssd("crucial-t500-2tb", "Crucial", "T500 2 TB", ["649528939234", "CT2000T500SSD8"], 2000),

  psu("corsair-rm850e-2025-850w", "Corsair", "RM850e (2025) 850 W", ["840006691204", "CP-9020296-EU"], 140, 850, 3),
  psu("corsair-rm850x-850w", "Corsair", "RM850x 850 W", ["840006667445", "CP-9020270-EU"], 160, 850, 4),
  psu("seasonic-focus-gx-850-v4-atx-3-1", "Seasonic", "Focus GX-850 V4 ATX 3.1", ["4711173878438", "FOCUS-GX-850-V4"], 140, 850, 3),
  psu("be-quiet-pure-power-13-m-850w", "be quiet!", "Pure Power 13 M 850 W", ["4260052192191", "BP027EU"], 160, 850, 4),

  pcCase("fractal-design-north-charcoal-black", "Fractal Design", "North Charcoal Black Mesh", ["7340172704706", "FD-C-NOR1C-01"], [447, 215, 469], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 355, maxGpuLengthWithFrontRadiatorMm: 300,
    maxGpuSlots: 7, maxCoolerHeightMm: 170, maxPsuLengthMm: 255, radiatorSizesMm: [120, 140, 240, 280, 360], driveBays25: 2,
  }),
  pcCase("nzxt-h5-flow-schwarz", "NZXT", "H5 Flow Schwarz", ["5056547205854", "CC-H52FB-01"], [465, 225, 464], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 410, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 170, maxPsuLengthMm: 200, radiatorSizesMm: [240, 280, 360], driveBays25: null,
  }),
  pcCase("lian-li-o11-dynamic-evo-rgb-schwarz", "Lian Li", "O11 Dynamic EVO RGB Schwarz", ["4718466014153", "O11DERGBX"], [478, 290, 471], {
    boardForms: ["E-ATX", "ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: 455, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: 167, maxPsuLengthMm: 220, radiatorSizesMm: [240, 280, 360], driveBays25: null,
  }),
  pcCase("be-quiet-pure-base-501-airflow-schwarz", "be quiet!", "Pure Base 501 Airflow Schwarz", ["4260052191804", "BG074"], [null, null, null], {
    boardForms: ["ATX", "mATX", "ITX"], psuForms: ["ATX"], maxGpuLengthMm: null, maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7, maxCoolerHeightMm: null, maxPsuLengthMm: null, radiatorSizesMm: null, driveBays25: null,
  }),

  cooler("noctua-nh-d15", "Noctua", "NH-D15", ["4716123315360", "NH-D15"], {
    kind: "air", sockets: SOCKETS, heightMm: 165, radiatorMm: null, ramClearanceMm: 32, coversRam: true,
  }),
  cooler("arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz", "Arctic", "Liquid Freezer III Pro 360 A-RGB", ["4895265000256", "ACFRE00184A"], {
    kind: "aio", sockets: SOCKETS, heightMm: null, radiatorMm: 360, ramClearanceMm: null, coversRam: null,
  }),
  cooler("arctic-freezer-36", "Arctic", "Freezer 36", ["4895213704120", "ACFRE00121A"], {
    kind: "air", sockets: SOCKETS, heightMm: 159, radiatorMm: null, ramClearanceMm: null, coversRam: null,
  }),
  cooler("be-quiet-dark-rock-pro-6", "be quiet!", "Dark Rock Pro 6", ["4260052193938", "BK048"], {
    kind: "air", sockets: SOCKETS, heightMm: 168, radiatorMm: null, ramClearanceMm: null, coversRam: null,
  }),
];
