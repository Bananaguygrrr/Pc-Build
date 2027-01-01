import type { Category, Part } from "@/domain/types";

/** Angaben und Masse, die Prüfungen und Leistungsschätzung lesen. Ein Test gleicht die Liste mit den Regeln ab. */
const INPUTS: Record<Category, string[]> = {
  cpu: ["socket", "maxPowerW", "integratedGraphics", "memoryTypes", "coolerIncluded"],
  motherboard: [
    "socket", "formFactor", "widthMm", "ramType", "moduleType", "ramSlots", "maxRamGb",
    "m2Slots", "sataPorts", "videoOutputs", "m2SataSharing", "biosConfirmedCpus",
  ],
  ram: ["ramType", "moduleType", "modules", "capacityGb", "heightMm"],
  gpu: ["lengthMm", "slots", "tdpW", "recommendedPsuW", "pcie8Pin", "pcie12v2x6"],
  ssd: ["formFactor", "protocol", "m2LengthMm"],
  psu: ["lengthMm", "wattage", "formFactor", "pcie8Pin", "pcie12v2x6"],
  case: [
    "boardForms", "eAtxMaxWidthMm", "psuForms", "maxGpuLengthMm", "maxGpuLengthWithFrontRadiatorMm",
    "maxGpuSlots", "maxCoolerHeightMm", "coolerHeightWithSideBracketMm", "maxPsuLengthMm",
    "psuLengthWithTwoTraysMm", "radiatorMounts", "radiatorsWithExtraBracketMm", "topRadiatorMaxMm", "fanMounts",
    "includedFans", "verticalGpu", "maxVerticalGpuSlots", "driveBays25",
  ],
  cooler: ["kind", "sockets", "heightMm", "radiatorMm", "radiatorWithFansMm", "ramClearanceMm", "coversRam"],
  fan: ["sizeMm"],
};

/** Unbestätigte Angaben, auf die sich Prüfungen stützen. `null`: Das Teil ist gar nicht abgeglichen. */
export function unconfirmedInputs(part: Part): string[] | null {
  if (!part.specsSource) return null;
  // Die Breite eines Mainboards zählt nur bei E-ATX.
  const irrelevant = part.category === "motherboard" && part.specs.formFactor !== "E-ATX" ? "widthMm" : null;
  return part.specsUnverified.filter((key) => key !== irrelevant && INPUTS[part.category].includes(key));
}
