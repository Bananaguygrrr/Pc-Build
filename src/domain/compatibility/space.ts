import { placeFans, radiatorFit, radiatorSizes, radiatorWithFansMm } from "@/domain/mounts";
import type { Category, CheckResult, CheckStatus } from "@/domain/types";
import { compatText as text } from "@/i18n/de/compat";
import { tenths } from "@/i18n/format";
import { lacking, result, type Build } from "./build";

interface Fit {
  id: string;
  /** Zuerst die Kategorie mit dem benötigten, dann die mit dem verfügbaren Mass. */
  categories: Category[];
  label: string;
  usedMm: number | null;
  availableMm: number | null;
  ok: (spare: number) => string;
  over: (over: number) => string;
  overFix: (usedMm: number, availableMm: number) => string;
  overSwap: Category[];
  unknown: string;
  unknownFix: string;
  overStatus?: CheckStatus;
}

function fit({ id, categories, label, usedMm, availableMm, ...check }: Fit): CheckResult {
  if (usedMm === null || availableMm === null) {
    return result(id, "unknown", categories, check.unknown, {
      fix: check.unknownFix,
      swap: lacking({ [categories[0]!]: usedMm, [categories[1]!]: availableMm }),
    });
  }
  const clearance = { label, usedMm, availableMm };
  return usedMm > availableMm
    ? result(id, check.overStatus ?? "incompatible", categories, check.over(tenths(usedMm - availableMm)), {
        clearance,
        fix: check.overFix(usedMm, availableMm),
        swap: check.overSwap,
      })
    : result(id, "compatible", categories, check.ok(tenths(availableMm - usedMm)), { clearance });
}

interface Option {
  /** Kleinerer Platz, den der Hersteller nur für diesen Aufbau des Gehäuses nennt. */
  mm: number | undefined;
  label: (reduced: number, full: number) => string;
  only: (reduced: number, full: number) => string;
  fix: (reduced: number) => string;
}

/** Wie `fit`. Passt das Teil nur ohne diesen Aufbau, ist das eine Warnung, die sagt, was wegbleiben muss. */
function fitWithOption(check: Fit, { mm: reduced, label, only, fix }: Option): CheckResult {
  const { usedMm, availableMm: full } = check;
  if (reduced === undefined || usedMm === null || full === null || usedMm > full) return fit(check);

  const reducedLabel = label(reduced, full);
  if (usedMm <= reduced) return fit({ ...check, label: reducedLabel, availableMm: reduced });
  return result(check.id, "warning", check.categories, only(reduced, full), {
    clearance: { label: reducedLabel, usedMm, availableMm: reduced },
    fix: fix(reduced),
    swap: check.overSwap,
  });
}

function boardForm({ motherboard, case: pcCase }: Build): CheckResult[] {
  if (!motherboard || !pcCase) return [];
  const categories: Category[] = ["motherboard", "case"];
  const form = motherboard.specs.formFactor;
  const supported = pcCase.specs.boardForms;

  if (form === null || supported === null) {
    return [
      result("board-form", "unknown", categories, text.boardFormUnknown, {
        fix: text.boardFormUnknownFix,
        swap: lacking({ motherboard: form, case: supported }),
      }),
    ];
  }
  if (!supported.includes(form)) {
    return [
      result("board-form", "incompatible", categories, text.boardFormMismatch(form, supported), {
        fix: text.boardFormMismatchFix(form, supported),
        swap: ["case", "motherboard"],
      }),
    ];
  }
  // Manche Gehäuse nehmen E-ATX nur bis zu einer Breite auf.
  const limit = form === "E-ATX" ? pcCase.specs.eAtxMaxWidthMm : undefined;
  const width = motherboard.dimensions.widthMm;
  if (limit !== undefined && width === null) {
    return [
      result("board-form", "unknown", categories, text.boardWidthUnknown(limit), {
        fix: text.boardWidthUnknownFix,
        swap: ["motherboard", "case"],
      }),
    ];
  }
  return [
    limit !== undefined && width! > limit
      ? result("board-form", "incompatible", categories, text.boardTooWide(width!, limit), {
          fix: text.boardTooWideFix(limit),
          swap: ["motherboard", "case"],
        })
      : result("board-form", "compatible", categories, text.boardFormOk(form)),
  ];
}

function gpuLength({ gpu, case: pcCase, cooler }: Build): CheckResult[] {
  if (!gpu || !pcCase) return [];
  const usedMm = gpu.dimensions.lengthMm;
  const { maxGpuLengthMm: full, maxGpuLengthWithFrontRadiatorMm: reduced } = pcCase.specs;
  const base = {
    id: "gpu-length",
    categories: ["gpu", "case"] as Category[],
    usedMm,
    unknown: text.gpuLengthUnknown,
    unknownFix: text.gpuLengthUnknownFix,
  };

  // Ohne AIO, mit Radiator anderswo oder ganz ohne Platz dafür und bei Karten, die auch ohne ihn nicht passen,
  // zählt das volle Mass.
  const radiatorAt = cooler?.specs.kind === "aio" ? radiatorFit(pcCase, cooler) : undefined;
  const notInFront =
    radiatorAt !== undefined &&
    radiatorAt.status !== "unknown" &&
    !(radiatorAt.status === "ok" && radiatorAt.position === "front");
  if (cooler?.specs.kind !== "aio" || notInFront || (usedMm !== null && full !== null && usedMm > full)) {
    return [
      fit({
        ...base,
        label: text.labels.gpuLength,
        availableMm: full,
        ok: text.gpuLengthOk,
        over: text.gpuTooLong,
        overFix: text.gpuTooLongFix,
        overSwap: ["case", "gpu"],
      }),
    ];
  }

  const categories: Category[] = ["gpu", "case", "cooler"];
  if (usedMm !== null && full !== null && reduced === null) {
    return [
      result("gpu-length", "unknown", categories, text.gpuLengthRadiatorUnknown, {
        fix: text.gpuLengthRadiatorUnknownFix,
        swap: ["case", "cooler"],
      }),
    ];
  }
  // Der Radiator vorne nimmt Platz weg, das sagen Meldung und Masslinie.
  const shrunk = reduced !== null && full !== null && reduced < full;
  return [
    fit({
      ...base,
      categories,
      label: shrunk ? text.labels.gpuLengthRadiator(reduced, full) : text.labels.gpuLength,
      availableMm: reduced,
      ok: shrunk ? (spare) => text.gpuLengthOkReduced(spare, reduced, full) : text.gpuLengthOkRadiator,
      over: shrunk ? (over) => text.gpuTooLongReduced(over, reduced, full) : text.gpuTooLongRadiator,
      overFix: () => text.gpuTooLongRadiatorFix,
      overSwap: ["case", "cooler", "gpu"],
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
    return [
      result("gpu-slots", "unknown", categories, text.gpuSlotsUnknown, {
        fix: text.gpuSlotsUnknownFix,
        swap: lacking({ gpu: slots, case: max }),
      }),
    ];
  }
  return [
    slots > max
      ? result("gpu-slots", "warning", categories, text.gpuTooThick(slots, max), {
          fix: text.gpuTooThickFix,
          swap: ["case", "gpu"],
        })
      : result("gpu-slots", "compatible", categories, text.gpuSlotsOk(slots, max)),
  ];
}

function coolerSocket({ cpu, cooler }: Build): CheckResult[] {
  if (!cpu || !cooler) return [];
  const categories: Category[] = ["cooler", "cpu"];
  const { socket } = cpu.specs;
  const { sockets } = cooler.specs;

  if (socket === null || sockets === null) {
    return [
      result("cooler-socket", "unknown", categories, text.coolerSocketUnknown, {
        fix: text.coolerSocketUnknownFix,
        swap: lacking({ cooler: sockets, cpu: socket }),
      }),
    ];
  }
  return [
    sockets.includes(socket)
      ? result("cooler-socket", "compatible", categories, text.coolerSocketOk(socket))
      : result("cooler-socket", "incompatible", categories, text.coolerSocketMismatch(socket), {
          fix: text.coolerSocketMismatchFix(socket),
          swap: ["cooler", "cpu"],
        }),
  ];
}

function coolerHeight({ cooler, case: pcCase }: Build): CheckResult[] {
  if (cooler?.specs.kind !== "air" || !pcCase) return [];
  return [
    fitWithOption(
      {
        id: "cooler-height",
        categories: ["cooler", "case"],
        label: text.labels.coolerHeight,
        usedMm: cooler.specs.heightMm,
        availableMm: pcCase.specs.maxCoolerHeightMm,
        ok: text.coolerHeightOk,
        over: text.coolerTooTall,
        overFix: (_, available) => text.coolerTooTallFix(available),
        overSwap: ["cooler", "case"],
        unknown: text.coolerHeightUnknown,
        unknownFix: text.coolerHeightUnknownFix,
      },
      {
        mm: pcCase.specs.coolerHeightWithSideBracketMm,
        label: text.labels.coolerHeightSideBracket,
        only: text.coolerWithoutSideBracket,
        fix: text.coolerWithoutSideBracketFix,
      },
    ),
  ];
}

function ramClearance({ cooler, ram }: Build): CheckResult[] {
  if (!cooler || !ram.length) return [];
  if (cooler.specs.coversRam === false) {
    return [result("ram-clearance", "compatible", ["ram", "cooler"], text.ramNotCovered)];
  }
  // Ein AIO-Pumpenkopf ragt in der Regel nicht über den Speicher; geprüft wird er nur mit Herstellerangabe.
  if (cooler.specs.kind === "aio" && cooler.specs.ramClearanceMm === null) {
    return [result("ram-clearance", "info", ["ram", "cooler"], text.ramNotCheckedAio)];
  }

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
      overFix: (_, available) => text.ramTooTallFix(available),
      overSwap: ["ram", "cooler"],
      unknown: text.ramClearanceUnknown,
      unknownFix: text.ramClearanceUnknownFix,
      overStatus: "warning",
    }),
  ];
}

function radiator({ cooler, case: pcCase }: Build): CheckResult[] {
  if (cooler?.specs.kind !== "aio" || !pcCase) return [];
  const categories: Category[] = ["cooler", "case"];
  const size = cooler.specs.radiatorMm;
  const fit = radiatorFit(pcCase, cooler);

  if (fit.status === "unknown") {
    return [
      result("radiator", "unknown", categories, text.radiatorUnknown, {
        fix: text.radiatorUnknownFix,
        swap: lacking({ cooler: size, case: radiatorSizes(pcCase) }),
      }),
    ];
  }
  if (fit.status === "size") {
    const supported = radiatorSizes(pcCase)!;
    return [
      result("radiator", "incompatible", categories, text.radiatorMismatch(size!, supported), {
        fix: text.radiatorMismatchFix(supported),
        swap: ["cooler", "case"],
      }),
    ];
  }
  if (fit.status === "thick") {
    return [
      result("radiator", "incompatible", categories, text.radiatorTooThick(fit.thicknessMm, fit.maxMm), {
        clearance: { label: text.labels.radiatorTop, usedMm: fit.thicknessMm, availableMm: fit.maxMm },
        fix: text.radiatorTooThickFix,
        swap: ["cooler", "case"],
      }),
    ];
  }
  if (pcCase.specs.radiatorsWithExtraBracketMm?.includes(size!)) {
    return [
      result("radiator", "warning", categories, text.radiatorExtraBracket(size!), {
        fix: text.radiatorExtraBracketFix,
        swap: ["cooler", "case"],
      }),
    ];
  }
  const max = pcCase.specs.topRadiatorMaxMm;
  const thickness = radiatorWithFansMm(cooler);
  return [
    result("radiator", "compatible", categories, text.radiatorOk(size!, fit.position), {
      clearance:
        fit.position === "top" && max !== undefined && thickness !== null
          ? { label: text.labels.radiatorTop, usedMm: thickness, availableMm: max }
          : undefined,
    }),
  ];
}

/** Zusätzliche Gehäuselüfter brauchen freie Plätze neben Radiator und ab Werk eingebauten Lüftern. */
function fanMounts({ fan, cooler, case: pcCase }: Build): CheckResult[] {
  if (!fan.length || !pcCase) return [];
  const categories: Category[] = ["fan", "case"];
  const wanted = fan.flatMap(({ part, quantity }) =>
    part.specs.sizeMm === null ? [] : [{ sizeMm: part.specs.sizeMm, count: quantity }],
  );
  if (wanted.length < fan.length) {
    return [result("fan-mounts", "unknown", categories, text.fanSizeUnknown, { swap: ["fan"] })];
  }
  const unknown = result("fan-mounts", "unknown", categories, text.fanMountsUnknown, {
    fix: text.fanMountsUnknownFix,
    swap: ["case"],
  });
  if (pcCase.specs.fanMounts === null) return [unknown];
  const radiatorAt = cooler?.specs.kind === "aio" ? radiatorFit(pcCase, cooler) : undefined;
  const { left } = placeFans(pcCase, radiatorAt?.status === "ok" ? radiatorAt.position : null, wanted);
  // Finden die Lüfter nicht einmal im leeren Gehäuse Platz, steht das fest, auch ohne Angabe zu den mitgelieferten.
  if (left > 0) {
    const solution = { fix: text.fansTooManyFix, swap: ["case" as const] };
    return [result("fan-mounts", "warning", categories, text.fansTooMany(left), solution)];
  }
  if (pcCase.specs.includedFans === null) return [unknown];
  return [result("fan-mounts", "compatible", categories, text.fanMountsOk)];
}

function verticalGpu({ gpu, case: pcCase, cooler, gpuVertical }: Build): CheckResult[] {
  if (!gpuVertical || !gpu || !pcCase) return [];
  const categories: Category[] = ["gpu", "case"];
  const { verticalGpu: mode, maxVerticalGpuSlots: max } = pcCase.specs;
  const { slots } = gpu.specs;

  if (mode === null) {
    return [
      result("gpu-vertical", "unknown", categories, text.verticalUnknown, { fix: text.verticalUnknownFix }),
    ];
  }
  if (mode === "none") {
    return [result("gpu-vertical", "incompatible", categories, text.verticalMissing, { fix: text.verticalMissingFix })];
  }
  if (max !== undefined && slots !== null && slots > max) {
    return [
      result("gpu-vertical", "warning", categories, text.verticalTooThick(slots, max), { fix: text.verticalMissingFix }),
    ];
  }
  const mount =
    mode === "built-in"
      ? result("gpu-vertical", "compatible", categories, text.verticalOk)
      : result("gpu-vertical", "info", categories, mode === "kit" ? text.verticalNeedsKit : text.verticalHasSlots);
  // Wo die Halterung genau sitzt, nennt kein Datenblatt. Neben einem Turmkühler bleibt darum ein Vorbehalt.
  return cooler?.specs.kind === "air"
    ? [mount, result("gpu-vertical-cooler", "info", ["gpu", "cooler"], text.verticalAirCooler)]
    : [mount];
}

function psuSpace({ psu, case: pcCase }: Build): CheckResult[] {
  if (!psu || !pcCase) return [];
  const categories: Category[] = ["psu", "case"];
  const form = psu.specs.formFactor;
  const supported = pcCase.specs.psuForms;

  const formCheck = () => {
    if (form === null || supported === null) {
      return result("psu-form", "unknown", categories, text.psuFormUnknown, {
        fix: text.psuFormUnknownFix,
        swap: lacking({ psu: form, case: supported }),
      });
    }
    return supported.includes(form)
      ? result("psu-form", "compatible", categories, text.psuFormOk(form))
      : result("psu-form", "incompatible", categories, text.psuFormMismatch(form, supported), {
          fix: text.psuFormMismatchFix(supported),
          swap: ["psu", "case"],
        });
  };

  return [
    formCheck(),
    fitWithOption(
      {
        id: "psu-length",
        categories,
        label: text.labels.psuLength,
        usedMm: psu.dimensions.lengthMm,
        availableMm: pcCase.specs.maxPsuLengthMm,
        ok: text.psuLengthOk,
        over: text.psuTooLong,
        overFix: (_, available) => text.psuTooLongFix(available),
        overSwap: ["psu", "case"],
        unknown: text.psuLengthUnknown,
        unknownFix: text.psuLengthUnknownFix,
      },
      {
        mm: pcCase.specs.psuLengthWithTwoTraysMm,
        label: text.labels.psuLengthTwoTrays,
        only: text.psuWithOneTray,
        fix: text.psuWithOneTrayFix,
      },
    ),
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
  fanMounts,
  verticalGpu,
  psuSpace,
];
