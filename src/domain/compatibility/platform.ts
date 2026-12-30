import type { Category, CheckResult } from "@/domain/types";
import { compatText as text } from "@/i18n/de/compat";
import { result, type Build } from "./build";

function socket({ cpu, motherboard }: Build): CheckResult[] {
  if (!cpu || !motherboard) return [];
  const categories: Category[] = ["cpu", "motherboard"];
  const needed = cpu.specs.socket;
  const offered = motherboard.specs.socket;

  if (needed === null || offered === null) {
    return [result("cpu-socket", "unknown", categories, text.socketUnknown)];
  }
  if (needed !== offered) {
    return [result("cpu-socket", "incompatible", categories, text.socketMismatch(needed, offered))];
  }
  const confirmed = motherboard.specs.biosConfirmedCpus.includes(cpu.slug);
  return [
    result("cpu-socket", "compatible", categories, text.socketOk(needed)),
    result(
      "cpu-bios",
      confirmed ? "compatible" : "info",
      categories,
      confirmed ? text.biosOk : text.biosUnconfirmed,
    ),
  ];
}

function ramType({ cpu, motherboard, ram }: Build): CheckResult[] {
  if (!ram.length || (!cpu && !motherboard)) return [];
  const categories: Category[] = ["ram", ...(motherboard ? ["motherboard" as const] : []), ...(cpu ? ["cpu" as const] : [])];
  const boardType = motherboard?.specs.ramType;
  const cpuTypes = cpu?.specs.memoryTypes;
  let unknown = boardType === null || cpuTypes === null;

  for (const { part } of ram) {
    const type = part.specs.ramType;
    if (type === null) {
      unknown = true;
    } else if (boardType && type !== boardType) {
      return [result("ram-type", "incompatible", categories, text.ramTypeBoard(type, boardType))];
    } else if (cpuTypes && !cpuTypes.includes(type)) {
      return [result("ram-type", "incompatible", categories, text.ramTypeCpu(type, cpuTypes))];
    }
  }
  return [
    unknown
      ? result("ram-type", "unknown", categories, text.ramTypeUnknown)
      : result("ram-type", "compatible", categories, text.ramTypeOk(ram[0]!.part.specs.ramType!)),
  ];
}

function moduleType({ motherboard, ram }: Build): CheckResult[] {
  if (!motherboard || !ram.length) return [];
  const categories: Category[] = ["ram", "motherboard"];
  const board = motherboard.specs.moduleType;
  const types = ram.map(({ part }) => part.specs.moduleType);
  const wrong = board && types.find((type) => type !== null && type !== board);

  if (wrong) return [result("ram-module", "incompatible", categories, text.moduleMismatch(wrong, board))];
  if (board === null || types.includes(null)) {
    return [result("ram-module", "unknown", categories, text.moduleUnknown)];
  }
  return [result("ram-module", "compatible", categories, text.moduleOk(board))];
}

/** Summe über alle Kits, `null`, sobald ein Wert fehlt. */
function sumKits(ram: Build["ram"], field: "modules" | "capacityGb"): number | null {
  return ram.reduce<number | null>((sum, { part, quantity }) => {
    const value = part.specs[field];
    return sum === null || value === null ? null : sum + value * quantity;
  }, 0);
}

function ramLimits({ motherboard, ram }: Build): CheckResult[] {
  if (!motherboard || !ram.length) return [];
  const categories: Category[] = ["ram", "motherboard"];
  const { ramSlots, maxRamGb } = motherboard.specs;
  const modules = sumKits(ram, "modules");
  const total = sumKits(ram, "capacityGb");

  return [
    modules === null || ramSlots === null
      ? result("ram-slots", "unknown", categories, text.ramSlotsUnknown)
      : modules > ramSlots
        ? result("ram-slots", "incompatible", categories, text.ramSlotsTooMany(modules, ramSlots))
        : result("ram-slots", "compatible", categories, text.ramSlotsOk(modules, ramSlots)),
    total === null || maxRamGb === null
      ? result("ram-capacity", "unknown", categories, text.ramSizeUnknown)
      : total > maxRamGb
        ? result("ram-capacity", "incompatible", categories, text.ramSizeTooBig(total, maxRamGb))
        : result("ram-capacity", "compatible", categories, text.ramSizeOk(total, maxRamGb)),
  ];
}

function missingCategories(build: Build): Category[] {
  const required: [Category, boolean][] = [
    ["cpu", !build.cpu],
    ["motherboard", !build.motherboard],
    ["ram", !build.ram.length],
    ["ssd", !build.ssd.length],
    ["psu", !build.psu],
    ["case", !build.case],
    ["cooler", !build.cooler && (!build.cpu || build.cpu.specs.coolerIncluded === false)],
  ];
  return required.filter(([, missing]) => missing).map(([category]) => category);
}

function completeness(build: Build): CheckResult[] {
  const missing = missingCategories(build);
  const results = missing.length
    ? [result("missing-parts", "info", missing, text.missingParts(missing))]
    : [];

  if (!build.cooler && build.cpu?.specs.coolerIncluded === null) {
    results.push(result("cooler-included", "unknown", ["cpu", "cooler"], text.coolerIncludedUnknown));
  }
  return results;
}

function graphics(build: Build): CheckResult[] {
  const { cpu, gpu } = build;
  if (!cpu || gpu) return [];
  const categories: Category[] = ["cpu", "gpu"];

  switch (cpu.specs.integratedGraphics) {
    case null:
      return [result("graphics", "unknown", categories, text.graphicsUnknown)];
    case true:
      return [result("graphics", "compatible", categories, text.graphicsIntegrated)];
    case false:
      // Solange noch andere Teile fehlen, ist die Grafikkarte vielleicht einfach noch nicht gewählt.
      return [
        result(
          "graphics",
          missingCategories(build).length ? "warning" : "incompatible",
          categories,
          text.graphicsMissing,
        ),
      ];
  }
}

export const platformRules = [socket, ramType, moduleType, ramLimits, graphics, completeness];
