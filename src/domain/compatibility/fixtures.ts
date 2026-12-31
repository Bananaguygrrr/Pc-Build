import type { CategorySpecs } from "@/domain/specs";
import type { Category, Dimensions, PartOf } from "@/domain/types";

const specs: CategorySpecs = {
  cpu: {
    socket: "AM5",
    cores: 6,
    threads: 12,
    tdpW: 65,
    maxPowerW: 90,
    integratedGraphics: true,
    memoryTypes: ["DDR5"],
    coolerIncluded: false,
  },
  motherboard: {
    socket: "AM5",
    chipset: "B650",
    formFactor: "ATX",
    ramType: "DDR5",
    moduleType: "DIMM",
    ramSlots: 4,
    maxRamGb: 128,
    m2Slots: [
      { lengthsMm: [80, 110], protocols: ["NVMe", "SATA"] },
      { lengthsMm: [80], protocols: ["NVMe"] },
    ],
    sataPorts: 2,
    videoOutputs: ["HDMI"],
    m2SataSharing: [],
    biosConfirmedCpus: ["test-cpu"],
  },
  ram: {
    ramType: "DDR5",
    moduleType: "DIMM",
    modules: 2,
    capacityGb: 32,
    speedMts: 6000,
    casLatency: 30,
    heightMm: 34,
  },
  gpu: { chip: "Test", vramGb: 12, tdpW: 260, recommendedPsuW: 650, slots: 2.5, pcie8Pin: 2, pcie12v2x6: 0 },
  ssd: { capacityGb: 1000, formFactor: "M.2", protocol: "NVMe", m2LengthMm: 80 },
  psu: { wattage: 750, formFactor: "ATX", efficiency: "Gold", pcie8Pin: 3, pcie12v2x6: 1 },
  case: {
    boardForms: ["ATX", "mATX", "ITX"],
    psuForms: ["ATX"],
    maxGpuLengthMm: 355,
    maxGpuLengthWithFrontRadiatorMm: 300,
    maxGpuSlots: 3,
    maxCoolerHeightMm: 170,
    maxPsuLengthMm: 200,
    radiatorMounts: { front: [240, 360] },
    fanMounts: { rear: { "120": 1 }, top: { "120": 3, "140": 2 }, front: { "120": 3, "140": 2 } },
    includedFans: [],
    verticalGpu: "built-in",
    driveBays25: 2,
  },
  cooler: { kind: "air", sockets: ["AM5", "LGA1700"], heightMm: 155, radiatorMm: null, ramClearanceMm: 40, coversRam: true },
  fan: { sizeMm: 120, maxRpm: 1600, airflowM3h: 85 },
};

const lengths: Partial<Record<Category, number>> = { gpu: 304, psu: 150 };

export function part<C extends Category>(
  category: C,
  overrides: Partial<CategorySpecs[C]> = {},
  dimensions: Partial<Dimensions> = {},
): PartOf<C> {
  return {
    slug: `test-${category}`,
    category,
    manufacturer: "Muster",
    name: category,
    gtin: null,
    mpn: null,
    specs: { ...specs[category], ...overrides },
    dimensions: { lengthMm: lengths[category] ?? null, widthMm: null, heightMm: null, ...dimensions },
    color: "black",
    lighting: false,
    specsSource: null,
    specsCheckedOn: null,
    specsUnverified: [],
    source: "test",
    license: null,
    modelUrl: null,
    imageUrl: null,
  } as unknown as PartOf<C>;
}
