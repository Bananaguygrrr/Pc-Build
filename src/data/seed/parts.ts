import { specSchemas, type CategorySpecs } from "@/domain/specs";
import type { Category, Part } from "@/domain/types";

const SOURCE = "Beispieldaten PC-Build (Masse und Spezifikationen ungeprüft)";

/**
 * Masse in mm als [Länge, Breite, Höhe]. Bei Grafikkarten ist die Breite die Dicke,
 * bei Netzteilen die Länge die Einbautiefe.
 */
type Size = [number | null, number | null, number | null];

function part<C extends Category>(
  category: C,
  slug: string,
  manufacturer: string,
  name: string,
  [lengthMm, widthMm, heightMm]: Size,
  specs: CategorySpecs[C],
): Part {
  return {
    slug,
    category,
    manufacturer,
    name,
    gtin: null,
    mpn: null,
    specs: specSchemas[category].parse(specs),
    dimensions: { lengthMm, widthMm, heightMm },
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
  socket: string,
  [cores, threads]: [number, number],
  [tdpW, maxPowerW]: [number, number],
  integratedGraphics: boolean,
  coolerIncluded: boolean,
): Part {
  return part("cpu", slug, manufacturer, name, [null, null, null], {
    socket,
    cores,
    threads,
    tdpW,
    maxPowerW,
    integratedGraphics,
    memoryTypes: socket === "AM5" ? ["DDR5"] : ["DDR4", "DDR5"],
    coolerIncluded,
  });
}

type Board = CategorySpecs["motherboard"];

function board(
  slug: string,
  manufacturer: string,
  name: string,
  size: Size,
  specs: Omit<Board, "moduleType" | "m2Slots"> & { m2Count: number },
): Part {
  const { m2Count, ...rest } = specs;
  return part("motherboard", slug, manufacturer, name, size, {
    ...rest,
    moduleType: "DIMM",
    m2Slots: Array.from({ length: m2Count }, () => ({ lengthsMm: [60, 80], protocols: ["NVMe"] })),
  });
}

function ram(
  slug: string,
  manufacturer: string,
  name: string,
  ramType: "DDR4" | "DDR5",
  capacityGb: number,
  [speedMts, casLatency]: [number, number],
  heightMm: number | null,
): Part {
  return part("ram", slug, manufacturer, name, [133, null, heightMm], {
    ramType,
    moduleType: "DIMM",
    modules: 2,
    capacityGb,
    speedMts,
    casLatency,
    heightMm,
  });
}

function gpu(
  slug: string,
  manufacturer: string,
  name: string,
  size: Size,
  specs: CategorySpecs["gpu"],
): Part {
  return part("gpu", slug, manufacturer, name, size, specs);
}

function ssd(slug: string, manufacturer: string, name: string, capacityGb: number, formFactor: "M.2" | "2.5"): Part {
  const m2 = formFactor === "M.2";
  return part("ssd", slug, manufacturer, name, m2 ? [80, 22, 2] : [100, 70, 7], {
    capacityGb,
    formFactor,
    protocol: m2 ? "NVMe" : "SATA",
    m2LengthMm: m2 ? 80 : null,
  });
}

function psu(
  slug: string,
  manufacturer: string,
  name: string,
  lengthMm: number,
  wattage: number,
  formFactor: "ATX" | "SFX",
  efficiency: string,
  [pcie8Pin, pcie12v2x6]: [number, number],
): Part {
  const size: Size = formFactor === "ATX" ? [lengthMm, 150, 86] : [lengthMm, 125, 64];
  return part("psu", slug, manufacturer, name, size, { wattage, formFactor, efficiency, pcie8Pin, pcie12v2x6 });
}

function cooler(slug: string, manufacturer: string, name: string, specs: CategorySpecs["cooler"]): Part {
  return part("cooler", slug, manufacturer, name, [null, null, specs.heightMm], specs);
}

const AIR_SOCKETS = ["AM4", "AM5", "LGA1200", "LGA1700", "LGA1851"];

export const parts: Part[] = [
  cpu("amd-ryzen-5-7600", "AMD", "Ryzen 5 7600", "AM5", [6, 12], [65, 88], true, true),
  cpu("amd-ryzen-7-9800x3d", "AMD", "Ryzen 7 9800X3D", "AM5", [8, 16], [120, 162], true, false),
  cpu("intel-core-i5-14600k", "Intel", "Core i5-14600K", "LGA1700", [14, 20], [125, 181], true, false),
  cpu("intel-core-i5-12400f", "Intel", "Core i5-12400F", "LGA1700", [6, 12], [65, 117], false, true),

  board("msi-mag-b650-tomahawk-wifi", "MSI", "MAG B650 Tomahawk WiFi", [305, 244, null], {
    socket: "AM5",
    chipset: "B650",
    formFactor: "ATX",
    ramType: "DDR5",
    ramSlots: 4,
    maxRamGb: 256,
    m2Count: 3,
    sataPorts: 6,
    biosConfirmedCpus: ["amd-ryzen-5-7600"],
  }),
  board("gigabyte-b650m-ds3h", "Gigabyte", "B650M DS3H", [244, 244, null], {
    socket: "AM5",
    chipset: "B650",
    formFactor: "mATX",
    ramType: "DDR5",
    ramSlots: 4,
    maxRamGb: 192,
    m2Count: 2,
    sataPorts: 4,
    biosConfirmedCpus: ["amd-ryzen-5-7600"],
  }),
  board("msi-pro-b760m-a-wifi-ddr4", "MSI", "PRO B760M-A WiFi DDR4", [244, 244, null], {
    socket: "LGA1700",
    chipset: "B760",
    formFactor: "mATX",
    ramType: "DDR4",
    ramSlots: 4,
    maxRamGb: 128,
    m2Count: 2,
    sataPorts: 4,
    biosConfirmedCpus: ["intel-core-i5-12400f"],
  }),
  board("asus-rog-strix-b650e-i", "ASUS", "ROG Strix B650E-I Gaming WiFi", [170, 170, null], {
    socket: "AM5",
    chipset: "B650E",
    formFactor: "ITX",
    ramType: "DDR5",
    ramSlots: 2,
    maxRamGb: 96,
    m2Count: 2,
    sataPorts: 2,
    biosConfirmedCpus: ["amd-ryzen-5-7600"],
  }),

  ram("corsair-vengeance-ddr5-6000-32gb", "Corsair", "Vengeance DDR5-6000 CL30, 2 × 16 GB", "DDR5", 32, [6000, 30], 35),
  ram("gskill-trident-z5-rgb-ddr5-6000-32gb", "G.Skill", "Trident Z5 RGB DDR5-6000 CL30, 2 × 16 GB", "DDR5", 32, [6000, 30], 44),
  ram("corsair-vengeance-lpx-ddr4-3200-32gb", "Corsair", "Vengeance LPX DDR4-3200 CL16, 2 × 16 GB", "DDR4", 32, [3200, 16], 31),
  // Höhe bewusst nicht erfasst: Beispiel für eine fehlende Angabe.
  ram("kingston-fury-beast-ddr5-5600-16gb", "Kingston", "FURY Beast DDR5-5600 CL40, 2 × 8 GB", "DDR5", 16, [5600, 40], null),

  gpu("asus-dual-rtx-4060-oc", "ASUS", "Dual GeForce RTX 4060 OC 8 GB", [227, 50, 123], {
    chip: "GeForce RTX 4060",
    vramGb: 8,
    tdpW: 115,
    recommendedPsuW: 550,
    slots: 2.5,
    pcie8Pin: 1,
    pcie12v2x6: 0,
  }),
  gpu("msi-rtx-4070-super-ventus-2x", "MSI", "GeForce RTX 4070 SUPER Ventus 2X OC 12 GB", [242, 43, 125], {
    chip: "GeForce RTX 4070 SUPER",
    vramGb: 12,
    tdpW: 220,
    recommendedPsuW: 650,
    slots: 2.2,
    pcie8Pin: 0,
    pcie12v2x6: 1,
  }),
  gpu("sapphire-pulse-rx-7800-xt", "Sapphire", "Pulse Radeon RX 7800 XT 16 GB", [280, 52, 124], {
    chip: "Radeon RX 7800 XT",
    vramGb: 16,
    tdpW: 263,
    recommendedPsuW: 700,
    slots: 2.5,
    pcie8Pin: 2,
    pcie12v2x6: 0,
  }),
  gpu("asus-tuf-rtx-5080-oc", "ASUS", "TUF Gaming GeForce RTX 5080 OC 16 GB", [348, 72, 146], {
    chip: "GeForce RTX 5080",
    vramGb: 16,
    tdpW: 360,
    recommendedPsuW: 850,
    slots: 3.6,
    pcie8Pin: 0,
    pcie12v2x6: 1,
  }),

  ssd("samsung-990-pro-1tb", "Samsung", "990 PRO 1 TB", 1000, "M.2"),
  ssd("wd-black-sn850x-2tb", "WD", "Black SN850X 2 TB", 2000, "M.2"),
  ssd("kingston-nv3-1tb", "Kingston", "NV3 1 TB", 1000, "M.2"),
  ssd("samsung-870-evo-1tb", "Samsung", "870 EVO 1 TB", 1000, "2.5"),

  psu("bequiet-pure-power-12-m-750w", "be quiet!", "Pure Power 12 M 750 W", 160, 750, "ATX", "80 Plus Gold", [4, 1]),
  psu("corsair-rm850x", "Corsair", "RM850x 850 W", 160, 850, "ATX", "80 Plus Gold", [4, 1]),
  psu("bequiet-system-power-10-450w", "be quiet!", "System Power 10 450 W", 140, 450, "ATX", "80 Plus Bronze", [1, 0]),
  psu("corsair-sf750", "Corsair", "SF750 750 W", 100, 750, "SFX", "80 Plus Platinum", [4, 1]),

  part("case", "fractal-pop-air", "Fractal Design", "Pop Air", [473, 215, 454], {
    boardForms: ["ATX", "mATX", "ITX"],
    psuForms: ["ATX"],
    maxGpuLengthMm: 405,
    maxGpuLengthWithFrontRadiatorMm: 375,
    maxGpuSlots: 7,
    maxCoolerHeightMm: 170,
    maxPsuLengthMm: 250,
    radiatorSizesMm: [120, 140, 240, 280, 360],
    driveBays25: 4,
  }),
  part("case", "cooler-master-masterbox-q300l", "Cooler Master", "MasterBox Q300L", [387, 230, 381], {
    boardForms: ["mATX", "ITX"],
    psuForms: ["ATX"],
    maxGpuLengthMm: 360,
    maxGpuLengthWithFrontRadiatorMm: 330,
    maxGpuSlots: 4,
    maxCoolerHeightMm: 159,
    maxPsuLengthMm: 160,
    radiatorSizesMm: [120, 240],
    driveBays25: 2,
  }),
  part("case", "fractal-terra", "Fractal Design", "Terra", [343, 153, 218], {
    boardForms: ["ITX"],
    psuForms: ["SFX", "SFX-L"],
    maxGpuLengthMm: 322,
    maxGpuLengthWithFrontRadiatorMm: 322,
    maxGpuSlots: 3,
    maxCoolerHeightMm: 77,
    maxPsuLengthMm: 130,
    radiatorSizesMm: [],
    driveBays25: 2,
  }),
  part("case", "nzxt-h5-flow", "NZXT", "H5 Flow", [446, 227, 464], {
    boardForms: ["ATX", "mATX", "ITX"],
    psuForms: ["ATX"],
    maxGpuLengthMm: 365,
    maxGpuLengthWithFrontRadiatorMm: null,
    maxGpuSlots: 7,
    maxCoolerHeightMm: null,
    maxPsuLengthMm: 200,
    radiatorSizesMm: [120, 140, 240, 280],
    driveBays25: 2,
  }),

  cooler("thermalright-peerless-assassin-120-se", "Thermalright", "Peerless Assassin 120 SE", {
    kind: "air",
    sockets: AIR_SOCKETS,
    heightMm: 155,
    radiatorMm: null,
    ramClearanceMm: 42,
  }),
  cooler("noctua-nh-d15-chromax-black", "Noctua", "NH-D15 chromax.black", {
    kind: "air",
    sockets: AIR_SOCKETS,
    heightMm: 165,
    radiatorMm: null,
    ramClearanceMm: 32,
  }),
  cooler("arctic-liquid-freezer-iii-240", "Arctic", "Liquid Freezer III 240", {
    kind: "aio",
    sockets: ["AM4", "AM5", "LGA1700", "LGA1851"],
    heightMm: null,
    radiatorMm: 240,
    ramClearanceMm: null,
  }),
];
