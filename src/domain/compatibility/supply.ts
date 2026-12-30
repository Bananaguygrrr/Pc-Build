import type { Category, CheckResult, PartOf } from "@/domain/types";
import { compatText as text } from "@/i18n/de/compat";
import { result, type Build } from "./build";
import { powerOf } from "./power";

/** Ab so vielen 8-Pin-Steckern ist ein beigelegter 12V-2x6-Adapter überhaupt denkbar. */
const ADAPTER_MIN_8PIN = 2;

function psuPower(build: Build): CheckResult[] {
  const { psu, gpu, cpu } = build;
  if (!psu || (!cpu && !gpu)) return [];
  const categories: Category[] = ["psu", ...(cpu ? ["cpu" as const] : []), ...(gpu ? ["gpu" as const] : [])];
  const { wattage } = psu.specs;
  const { loadW, reserveW } = powerOf(build);
  const advised = gpu?.specs.recommendedPsuW ?? null;
  const check = (status: CheckResult["status"], message: string) => [
    result("psu-power", status, categories, message),
  ];

  if (wattage === null) return check("unknown", text.powerUnknown);
  if (loadW !== null && wattage < loadW) return check("incompatible", text.powerTooLow(wattage, loadW));
  if (advised !== null && wattage < advised) {
    return check("warning", text.powerBelowGpuAdvice(wattage, advised));
  }
  if (loadW === null || reserveW === null) return check("unknown", text.powerUnknown);
  if (wattage < reserveW) return check("warning", text.powerLittleReserve(wattage, reserveW));
  if (gpu && advised === null) return check("unknown", text.powerGpuAdviceUnknown(wattage, loadW));
  return check("compatible", text.powerOk(wattage, loadW));
}

function psuPlugs({ psu, gpu }: Build): CheckResult[] {
  if (!psu || !gpu) return [];
  const check = (status: CheckResult["status"], message: string) => [
    result("psu-plugs", status, ["psu", "gpu"], message),
  ];
  const plugs = [
    { type: "PCIe 8-Pin", needed: gpu.specs.pcie8Pin, available: psu.specs.pcie8Pin, adapter: false },
    { type: "12V-2x6", needed: gpu.specs.pcie12v2x6, available: psu.specs.pcie12v2x6, adapter: true },
  ];
  let unknown = false;
  let adapter = false;

  for (const plug of plugs) {
    if (plug.needed === 0) continue;
    if (plug.needed === null || plug.available === null) {
      unknown = true;
    } else if (plug.needed > plug.available) {
      if (!plug.adapter || (psu.specs.pcie8Pin ?? 0) < ADAPTER_MIN_8PIN) {
        return check("incompatible", text.plugsMissing(plug.type, plug.needed, plug.available));
      }
      adapter = true;
    }
  }
  if (adapter) return check("warning", text.plugsAdapter);
  return unknown ? check("unknown", text.plugsUnknown) : check("compatible", text.plugsOk);
}

type Drive = PartOf<"ssd">;
type Slot = NonNullable<PartOf<"motherboard">["specs"]["m2Slots"]>[number];

const fitsSlot = (drive: Drive, slot: Slot) =>
  slot.lengthsMm.includes(drive.specs.m2LengthMm!) && slot.protocols.includes(drive.specs.protocol!);

/** Probiert alle Zuordnungen, damit eine flexible SSD nicht den einzigen Platz einer anderen belegt. */
function canPlace([drive, ...rest]: Drive[], slots: Slot[]): boolean {
  if (!drive) return true;
  return slots.some(
    (slot, index) => fitsSlot(drive, slot) && canPlace(rest, slots.toSpliced(index, 1)),
  );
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

  const check = (status: CheckResult["status"], message: string) => [
    result("ssd-m2", status, ["ssd", "motherboard"], message),
  ];
  const slots = motherboard.specs.m2Slots;
  if (slots === null) return check("unknown", text.m2Unknown);
  if (drives.length > slots.length) {
    return check("incompatible", text.m2TooMany(drives.length, slots.length));
  }
  const known = drives.filter(({ specs }) => specs.m2LengthMm !== null && specs.protocol !== null);
  const homeless = known.find((drive) => !slots.some((slot) => fitsSlot(drive, slot)));
  if (homeless) {
    return check("incompatible", text.m2NoSlot(`${homeless.manufacturer} ${homeless.name}`));
  }
  if (!canPlace(known, slots)) return check("incompatible", text.m2Conflict);
  if (formUnknown || known.length < drives.length) return check("unknown", text.m2Unknown);
  return check("compatible", text.m2Ok(drives.length, slots.length));
}

/** 2,5-Zoll-SSDs brauchen je einen SATA-Anschluss und einen Einbauplatz. */
function sataDrives({ motherboard, case: pcCase, ssd }: Build): CheckResult[] {
  const drives = units(ssd, "2.5").length;
  const formUnknown = ssd.some(({ part }) => part.specs.formFactor === null);
  if (!drives && !formUnknown) return [];

  const limit = (
    id: string,
    category: Category,
    available: number | null,
    messages: { ok: typeof text.sataOk; over: typeof text.sataTooMany; unknown: string },
  ) => {
    const categories: Category[] = ["ssd", category];
    if (available !== null && drives > available) {
      return result(id, "incompatible", categories, messages.over(drives, available));
    }
    return formUnknown || available === null
      ? result(id, "unknown", categories, messages.unknown)
      : result(id, "compatible", categories, messages.ok(drives, available));
  };

  return [
    ...(motherboard
      ? [
          limit("ssd-sata", "motherboard", motherboard.specs.sataPorts, {
            ok: text.sataOk,
            over: text.sataTooMany,
            unknown: text.sataUnknown,
          }),
        ]
      : []),
    ...(pcCase
      ? [
          limit("ssd-bays", "case", pcCase.specs.driveBays25, {
            ok: text.baysOk,
            over: text.baysTooMany,
            unknown: text.baysUnknown,
          }),
        ]
      : []),
  ];
}

export const supplyRules = [psuPower, psuPlugs, m2Slots, sataDrives];
