import type { Category, CheckResult, PartOf } from "@/domain/types";
import { compatText as text } from "@/i18n/de/compat";
import { lacking, result, type Build } from "./build";
import { powerOf } from "./power";

/** Ab so vielen 8-Pin-Steckern ist ein beigelegter 12V-2x6-Adapter überhaupt denkbar. */
const ADAPTER_MIN_8PIN = 2;

type Details = Parameters<typeof result>[4];

function psuPower(build: Build): CheckResult[] {
  const { psu, gpu, cpu } = build;
  if (!psu || (!cpu && !gpu)) return [];
  const categories: Category[] = ["psu", ...(cpu ? ["cpu" as const] : []), ...(gpu ? ["gpu" as const] : [])];
  const { wattage } = psu.specs;
  const { loadW, reserveW } = powerOf(build);
  const advised = gpu?.specs.recommendedPsuW ?? null;
  const check = (status: CheckResult["status"], message: string, details?: Details) => [
    result("psu-power", status, categories, message, details),
  ];
  // Ein stärkeres Netzteil muss die Reserve und die Herstellerempfehlung zur Karte erfüllen.
  const stronger: Details = {
    fix: text.powerNeeded(Math.max(reserveW ?? loadW ?? 0, advised ?? 0)),
    swap: ["psu", gpu ? "gpu" : "cpu"],
  };

  if (wattage === null) return check("unknown", text.powerUnknown, { fix: text.powerUnknownFix, swap: ["psu"] });
  if (loadW !== null && wattage < loadW) {
    return check("incompatible", text.powerTooLow(wattage, loadW), stronger);
  }
  if (advised !== null && wattage < advised) {
    return check("warning", text.powerBelowGpuAdvice(wattage, advised), stronger);
  }
  if (loadW === null || reserveW === null) {
    return check("unknown", text.powerUnknown, {
      fix: cpu ? text.powerUnknownFix : text.powerNoCpuFix,
      swap: cpu ? lacking({ cpu: cpu.specs.maxPowerW, gpu: gpu?.specs.tdpW }) : ["cpu"],
    });
  }
  if (wattage < reserveW) return check("warning", text.powerLittleReserve(wattage, reserveW), stronger);
  if (gpu && advised === null) {
    return check("unknown", text.powerGpuAdviceUnknown(wattage, loadW), {
      fix: text.powerGpuAdviceUnknownFix,
      swap: ["gpu"],
    });
  }
  return check("compatible", text.powerOk(wattage, loadW));
}

function psuPlugs({ psu, gpu }: Build): CheckResult[] {
  if (!psu || !gpu) return [];
  const check = (status: CheckResult["status"], message: string, details?: Details) => [
    result("psu-plugs", status, ["psu", "gpu"], message, details),
  ];
  const plugs = [
    { type: "PCIe 8-Pin", needed: gpu.specs.pcie8Pin, available: psu.specs.pcie8Pin, adapter: false },
    { type: "12V-2x6", needed: gpu.specs.pcie12v2x6, available: psu.specs.pcie12v2x6, adapter: true },
  ];
  const unknown = new Set<Category>();
  let adapter = false;

  for (const plug of plugs) {
    if (plug.needed === 0) continue;
    if (plug.needed === null) unknown.add("gpu");
    if (plug.available === null) unknown.add("psu");
    if (plug.needed === null || plug.available === null || plug.needed <= plug.available) continue;
    if (!plug.adapter || (psu.specs.pcie8Pin ?? 0) < ADAPTER_MIN_8PIN) {
      return check("incompatible", text.plugsMissing(plug.type, plug.needed, plug.available), {
        fix: text.plugsMissingFix(plug.type, plug.needed),
        swap: ["psu", "gpu"],
      });
    }
    adapter = true;
  }
  if (adapter) return check("warning", text.plugsAdapter, { fix: text.plugsAdapterFix, swap: ["psu", "gpu"] });
  return unknown.size
    ? check("unknown", text.plugsUnknown, { fix: text.plugsUnknownFix, swap: [...unknown] })
    : check("compatible", text.plugsOk);
}

type Drive = PartOf<"ssd">;
type Board = PartOf<"motherboard">;
type Slot = NonNullable<Board["specs"]["m2Slots"]>[number];
type Sharing = NonNullable<Board["specs"]["m2SataSharing"]>;

const fitsSlot = (drive: Drive, slot: Slot) =>
  slot.lengthsMm.includes(drive.specs.m2LengthMm!) && slot.protocols.includes(drive.specs.protocol!);
const isPlaceable = ({ specs }: Drive) => specs.m2LengthMm !== null && specs.protocol !== null;

/**
 * Probiert alle Verteilungen der SSDs auf die M.2-Plätze, damit eine flexible SSD nicht den einzigen
 * Platz einer anderen belegt. Liefert die kleinste Zahl abgeschalteter SATA-Anschlüsse, `null`, wenn
 * keine Verteilung aufgeht.
 */
function bestPlacement(drives: Drive[], slots: Slot[], sharing: Sharing): number | null {
  const place = ([drive, ...rest]: Drive[], free: number[]): number | null => {
    if (!drive) return 0;
    let best: number | null = null;
    for (const index of free) {
      if (!fitsSlot(drive, slots[index]!)) continue;
      const others = place(rest, free.filter((other) => other !== index));
      if (others === null) continue;
      const lost = sharing
        .filter((s) => s.slot === index && (s.mode === "any" || drive.specs.protocol === "SATA"))
        .reduce((sum, s) => sum + s.disables, others);
      best = best === null ? lost : Math.min(best, lost);
    }
    return best;
  };
  return place(drives, slots.map((_, index) => index));
}

const units = (ssd: Build["ssd"], formFactor: "M.2" | "2.5") =>
  ssd
    .filter(({ part }) => part.specs.formFactor === formFactor)
    .flatMap(({ part, quantity }) => Array<Drive>(quantity).fill(part));

function m2Slots({ motherboard, ssd }: Build): CheckResult[] {
  if (!motherboard) return [];
  const drives = units(ssd, "M.2");
  const formUnknown = ssd.some(({ part }) => part.specs.formFactor === null);
  if (!drives.length && !formUnknown) return [];

  const check = (status: CheckResult["status"], message: string, details?: Details) => [
    result("ssd-m2", status, ["ssd", "motherboard"], message, details),
  ];
  const over = (message: string, fix: string) =>
    check("incompatible", message, { fix, swap: ["ssd", "motherboard"] });

  const slots = motherboard.specs.m2Slots;
  const known = drives.filter(isPlaceable);
  const driveUnknown = formUnknown || known.length < drives.length;
  const open = () =>
    check("unknown", text.m2Unknown, {
      fix: text.m2UnknownFix,
      swap: lacking({ ssd: driveUnknown ? null : true, motherboard: slots }),
    });

  if (slots === null) return open();
  if (drives.length > slots.length) {
    return over(text.m2TooMany(drives.length, slots.length), text.m2TooManyFix(slots.length));
  }
  const homeless = known.find((drive) => !slots.some((slot) => fitsSlot(drive, slot)));
  if (homeless) return over(text.m2NoSlot(`${homeless.manufacturer} ${homeless.name}`), text.m2NoSlotFix);
  if (bestPlacement(known, slots, []) === null) return over(text.m2Conflict, text.m2ConflictFix);
  return driveUnknown ? open() : check("compatible", text.m2Ok(drives.length, slots.length));
}

/** SATA-Anschlüsse, auch solche, die belegte M.2-Plätze abschalten. */
function sataPortCheck(board: Board, ssd: Build["ssd"]): CheckResult {
  const drives = units(ssd, "2.5").length;
  const m2 = units(ssd, "M.2");
  const formUnknown = ssd.some(({ part }) => part.specs.formFactor === null);
  const { sataPorts, m2Slots: slots, m2SataSharing: sharing } = board.specs;

  const check = (status: CheckResult["status"], message: string, details?: Details) =>
    result("ssd-sata", status, ["ssd", "motherboard"], message, details);
  const over = (message: string, fix: string) =>
    check("incompatible", message, { fix, swap: ["ssd", "motherboard"] });

  if (sataPorts !== null && drives > sataPorts) {
    return over(text.sataTooMany(drives, sataPorts), text.sataTooManyFix);
  }
  if (formUnknown || sataPorts === null) {
    return check("unknown", text.sataUnknown, {
      fix: text.sataUnknownFix,
      swap: lacking({ ssd: formUnknown ? null : true, motherboard: sataPorts }),
    });
  }
  if (!m2.length || sharing?.length === 0) return check("compatible", text.sataOk(drives, sataPorts));
  if (sharing === null) {
    return check("unknown", text.sataSharingUnknown, { fix: text.sataSharingUnknownFix, swap: ["motherboard"] });
  }
  const lost = slots && m2.every(isPlaceable) ? bestPlacement(m2, slots, sharing) : null;
  if (lost === null) {
    return check("unknown", text.sataSharingOpen, { fix: text.sataSharingOpenFix, swap: ["ssd", "motherboard"] });
  }
  const free = Math.max(sataPorts - lost, 0);
  if (drives > free) return over(text.sataBlocked(drives, free, lost), text.sataBlockedFix);
  return check("compatible", lost ? text.sataOkShared(drives, free, lost) : text.sataOk(drives, sataPorts));
}

function driveBayCheck(pcCase: PartOf<"case">, ssd: Build["ssd"]): CheckResult {
  const drives = units(ssd, "2.5").length;
  const formUnknown = ssd.some(({ part }) => part.specs.formFactor === null);
  const bays = pcCase.specs.driveBays25;
  const check = (status: CheckResult["status"], message: string, details?: Details) =>
    result("ssd-bays", status, ["ssd", "case"], message, details);

  if (bays !== null && drives > bays) {
    return check("incompatible", text.baysTooMany(drives, bays), { fix: text.baysTooManyFix, swap: ["ssd", "case"] });
  }
  if (formUnknown || bays === null) {
    return check("unknown", text.baysUnknown, {
      fix: text.baysUnknownFix,
      swap: lacking({ ssd: formUnknown ? null : true, case: bays }),
    });
  }
  return check("compatible", text.baysOk(drives, bays));
}

/** 2,5-Zoll-SSDs brauchen je einen SATA-Anschluss und einen Einbauplatz. */
function sataDrives({ motherboard, case: pcCase, ssd }: Build): CheckResult[] {
  if (!ssd.some(({ part }) => part.specs.formFactor === "2.5" || part.specs.formFactor === null)) return [];
  return [
    ...(motherboard ? [sataPortCheck(motherboard, ssd)] : []),
    ...(pcCase ? [driveBayCheck(pcCase, ssd)] : []),
  ];
}

export const supplyRules = [psuPower, psuPlugs, m2Slots, sataDrives];
