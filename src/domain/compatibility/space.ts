import type { Category, CheckResult, CheckStatus } from "@/domain/types";
import { compatText as text } from "@/i18n/de/compat";
import { result, type Build } from "./build";

interface Fit {
  id: string;
  categories: Category[];
  label: string;
  usedMm: number | null;
  availableMm: number | null;
  ok: (spare: number) => string;
  over: (over: number) => string;
  unknown: string;
  overStatus?: CheckStatus;
}

function fit({ id, categories, label, usedMm, availableMm, ok, over, unknown, overStatus }: Fit): CheckResult {
  if (usedMm === null || availableMm === null) return result(id, "unknown", categories, unknown);
  const clearance = { label, usedMm, availableMm };
  return usedMm > availableMm
    ? result(id, overStatus ?? "incompatible", categories, over(usedMm - availableMm), clearance)
    : result(id, "compatible", categories, ok(availableMm - usedMm), clearance);
}

function boardForm({ motherboard, case: pcCase }: Build): CheckResult[] {
  if (!motherboard || !pcCase) return [];
  const categories: Category[] = ["motherboard", "case"];
  const form = motherboard.specs.formFactor;
  const supported = pcCase.specs.boardForms;

  if (form === null || supported === null) {
    return [result("board-form", "unknown", categories, text.boardFormUnknown)];
  }
  return [
    supported.includes(form)
      ? result("board-form", "compatible", categories, text.boardFormOk(form))
      : result("board-form", "incompatible", categories, text.boardFormMismatch(form, supported)),
  ];
}

function gpuLength({ gpu, case: pcCase, cooler }: Build): CheckResult[] {
  if (!gpu || !pcCase) return [];
  const usedMm = gpu.dimensions.lengthMm;
  const { maxGpuLengthMm: max, maxGpuLengthWithFrontRadiatorMm: reduced } = pcCase.specs;
  const aio = cooler?.specs.kind === "aio";
  const base = {
    id: "gpu-length",
    categories: ["gpu", "case"] as Category[],
    label: text.labels.gpuLength,
    usedMm,
    ok: text.gpuLengthOk,
    over: text.gpuTooLong,
    unknown: text.gpuLengthUnknown,
  };

  // Ohne AIO und bei Karten, die selbst ohne Radiator nicht passen, zählt das volle Mass.
  if (!aio || (usedMm !== null && max !== null && usedMm > max)) {
    return [fit({ ...base, availableMm: max })];
  }
  return [
    fit({
      ...base,
      availableMm: reduced,
      categories: ["gpu", "case", "cooler"],
      ok: text.gpuLengthOkWithRadiator,
      over: text.gpuRadiatorNotInFront,
      overStatus: "warning",
    }),
  ];
}

function gpuSlots({ gpu, case: pcCase }: Build): CheckResult[] {
  if (!gpu || !pcCase) return [];
  const categories: Category[] = ["gpu", "case"];
  const { slots } = gpu.specs;
  const max = pcCase.specs.maxGpuSlots;

  if (slots === null || max === null) {
    return [result("gpu-slots", "unknown", categories, text.gpuSlotsUnknown)];
  }
  return [
    slots > max
      ? result("gpu-slots", "warning", categories, text.gpuTooThick(slots, max))
      : result("gpu-slots", "compatible", categories, text.gpuSlotsOk(slots, max)),
  ];
}

function coolerSocket({ cpu, cooler }: Build): CheckResult[] {
  if (!cpu || !cooler) return [];
  const categories: Category[] = ["cooler", "cpu"];
  const { socket } = cpu.specs;
  const { sockets } = cooler.specs;

  if (socket === null || sockets === null) {
    return [result("cooler-socket", "unknown", categories, text.coolerSocketUnknown)];
  }
  return [
    sockets.includes(socket)
      ? result("cooler-socket", "compatible", categories, text.coolerSocketOk(socket))
      : result("cooler-socket", "incompatible", categories, text.coolerSocketMismatch(socket)),
  ];
}

function coolerHeight({ cooler, case: pcCase }: Build): CheckResult[] {
  if (cooler?.specs.kind !== "air" || !pcCase) return [];
  return [
    fit({
      id: "cooler-height",
      categories: ["cooler", "case"],
      label: text.labels.coolerHeight,
      usedMm: cooler.specs.heightMm,
      availableMm: pcCase.specs.maxCoolerHeightMm,
      ok: text.coolerHeightOk,
      over: text.coolerTooTall,
      unknown: text.coolerHeightUnknown,
    }),
  ];
}

function ramClearance({ cooler, ram }: Build): CheckResult[] {
  // Ein AIO-Pumpenkopf ragt in der Regel nicht über den Speicher; geprüft wird er nur mit Herstellerangabe.
  if (!cooler || !ram.length) return [];
  if (cooler.specs.kind === "aio" && cooler.specs.ramClearanceMm === null) return [];

  const heights = ram.map(({ part }) => part.specs.heightMm);
  return [
    fit({
      id: "ram-clearance",
      categories: ["ram", "cooler"],
      label: text.labels.ramHeight,
      usedMm: heights.every((height) => height !== null) ? Math.max(...heights) : null,
      availableMm: cooler.specs.ramClearanceMm,
      ok: text.ramClearanceOk,
      over: text.ramTooTall,
      unknown: text.ramClearanceUnknown,
      overStatus: "warning",
    }),
  ];
}

function radiator({ cooler, case: pcCase }: Build): CheckResult[] {
  if (cooler?.specs.kind !== "aio" || !pcCase) return [];
  const categories: Category[] = ["cooler", "case"];
  const size = cooler.specs.radiatorMm;
  const supported = pcCase.specs.radiatorSizesMm;

  if (size === null || supported === null) {
    return [result("radiator", "unknown", categories, text.radiatorUnknown)];
  }
  return [
    supported.includes(size)
      ? result("radiator", "compatible", categories, text.radiatorOk(size))
      : result("radiator", "incompatible", categories, text.radiatorMismatch(size, supported)),
  ];
}

function psuSpace({ psu, case: pcCase }: Build): CheckResult[] {
  if (!psu || !pcCase) return [];
  const categories: Category[] = ["psu", "case"];
  const form = psu.specs.formFactor;
  const supported = pcCase.specs.psuForms;

  return [
    form === null || supported === null
      ? result("psu-form", "unknown", categories, text.psuFormUnknown)
      : supported.includes(form)
        ? result("psu-form", "compatible", categories, text.psuFormOk(form))
        : result("psu-form", "incompatible", categories, text.psuFormMismatch(form, supported)),
    fit({
      id: "psu-length",
      categories,
      label: text.labels.psuLength,
      usedMm: psu.dimensions.lengthMm,
      availableMm: pcCase.specs.maxPsuLengthMm,
      ok: text.psuLengthOk,
      over: text.psuTooLong,
      unknown: text.psuLengthUnknown,
    }),
  ];
}

export const spaceRules = [
  boardForm,
  gpuLength,
  gpuSlots,
  coolerSocket,
  coolerHeight,
  ramClearance,
  radiator,
  psuSpace,
];
