import { capacityLabel } from "@/domain/catalog";
import type { MountPosition } from "@/domain/specs";
import type { Category, Dimensions, Part } from "@/domain/types";
import { mountNames } from "@/i18n/de";
import { catalog } from "@/i18n/de/catalog";
import { part as t } from "@/i18n/de/part";

export function partName(part: Pick<Part, "manufacturer" | "name">): string {
  return `${part.manufacturer} ${part.name}`;
}

/** Die wichtigsten Kennwerte in einer Zeile. Unbekannte Werte fehlen hier. */
export function keySpecs(part: Part): string {
  const unit = (value: number | null, suffix: string) => (value === null ? null : `${value} ${suffix}`);
  const capacity = (value: number | null) => (value === null ? null : capacityLabel(value));
  const values: (string | null)[] = (() => {
    switch (part.category) {
      case "cpu":
        return [part.specs.socket, unit(part.specs.cores, t.labels.cores)];
      case "motherboard":
        return [part.specs.socket, part.specs.formFactor, part.specs.ramType];
      case "ram":
        return [capacity(part.specs.capacityGb), part.specs.ramType, unit(part.specs.speedMts, "MT/s")];
      case "gpu":
        return [capacity(part.specs.vramGb), unit(part.dimensions.lengthMm, t.long)];
      case "ssd":
        return [capacity(part.specs.capacityGb), part.specs.protocol, part.specs.formFactor];
      case "psu":
        return [unit(part.specs.wattage, "W"), part.specs.formFactor, part.specs.efficiency];
      case "fan":
        return [unit(part.specs.sizeMm, "mm"), unit(part.specs.maxRpm, t.units.maxRpm!)];
      case "case":
        return [part.specs.boardForms?.join(", ") ?? null, unit(part.specs.maxGpuLengthMm, t.forGpu)];
      case "cooler":
        return [
          part.specs.kind === "aio" ? t.aio : t.air,
          part.specs.kind === "aio" ? unit(part.specs.radiatorMm, "mm") : unit(part.specs.heightMm, t.high),
        ];
    }
  })();
  return values.filter(Boolean).join(" · ");
}

/** Einbauplätze je Position: «oben 3 × 120 oder 2 × 140 mm; hinten 1 × 120 mm». */
function mounts(value: object, text: (entry: unknown) => string): string {
  return Object.entries(value)
    .map(([position, entry]) => `${mountNames[position as MountPosition]} ${text(entry)} mm`)
    .join("; ");
}

function format(key: string, value: unknown): string {
  if (value === null || value === undefined) return t.unknown;
  if (key === "radiatorMounts") return mounts(value as object, (sizes) => (sizes as number[]).join(", "));
  if (key === "fanMounts") {
    return mounts(value as object, (sizes) =>
      Object.entries(sizes as Record<string, number>)
        .map(([size, count]) => `${count} × ${size}`)
        .join(t.or),
    );
  }
  if (key === "includedFans") {
    const fans = value as { position: MountPosition; sizeMm: number; count: number }[];
    return fans.length
      ? fans.map(({ position, sizeMm, count }) => `${mountNames[position]} ${count} × ${sizeMm} mm`).join("; ")
      : t.none;
  }
  if (key === "verticalGpu") return t.verticalModes[value as keyof typeof t.verticalModes];
  if (typeof value === "boolean") return value ? t.yes : t.no;
  if (key === "kind") return value === "aio" ? t.aio : t.air;
  if (key === "capacityGb" || key === "vramGb") return capacityLabel(value as number);
  const suffix = t.units[key] ? ` ${t.units[key]}` : "";
  if (Array.isArray(value)) {
    if (key === "m2Slots") return String(value.length);
    // Eine leere Liste ist bekannt: Es gibt keine.
    if (value.length === 0) return t.none;
    if (key === "m2SataSharing") {
      return (value as { slot: number; disables: number; mode: "any" | "sata" }[])
        .map(({ slot, disables, mode }) => t.sataSharing(slot + 1, disables, mode === "sata"))
        .join("; ");
    }
    return `${value.join(", ")}${suffix}`;
  }
  return `${String(value)}${suffix}`;
}

interface SpecRow {
  /** Feldname im Schema, wie in `specsUnverified`. */
  key: string;
  label: string;
  value: string;
}

/** Masse, ohne die sich die Passform nicht prüfen lässt. Fehlen sie, steht «unbekannt». */
const RELEVANT_DIMENSIONS: Partial<Record<Category, (keyof Dimensions)[]>> = { gpu: ["lengthMm"], psu: ["lengthMm"] };

const DIMENSION_LABELS = [
  ["lengthMm", t.labels.length],
  ["widthMm", t.labels.width],
  ["heightMm", t.labels.height],
] as const;

/** Bedingungen, die der Hersteller zu einem Mass nennt. Sie stehen beim Mass, nicht in eigener Zeile. */
function conditions(part: Part): Record<string, string | undefined> {
  if (part.category === "cooler") {
    const { radiatorWithFansMm: stack } = part.specs;
    return { radiatorMm: stack === undefined ? undefined : t.radiatorWithFans(stack) };
  }
  if (part.category !== "case") return {};
  const {
    eAtxMaxWidthMm: eAtx,
    radiatorsWithExtraBracketMm: bracket,
    topRadiatorMaxMm: top,
    maxVerticalGpuSlots: slots,
    coolerHeightWithSideBracketMm: cooler,
    psuLengthWithTwoTraysMm: psu,
  } = part.specs;
  const radiators = [
    bracket === undefined ? undefined : t.radiatorsWithExtraBracket(bracket),
    top === undefined ? undefined : t.topRadiatorMax(top),
  ].filter(Boolean);
  return {
    boardForms: eAtx === undefined ? undefined : t.eAtxUpTo(eAtx),
    radiatorMounts: radiators.length ? radiators.join(", ") : undefined,
    verticalGpu: slots === undefined ? undefined : t.verticalGpuSlots(slots),
    maxCoolerHeightMm: cooler === undefined ? undefined : t.coolerWithSideBracket(cooler),
    maxPsuLengthMm: psu === undefined ? undefined : t.psuWithTwoTrays(psu),
  };
}

/** Interne Teilekennungen, bei Luftkühlern der Radiator und die Bedingungen haben keine eigene Zeile. */
const hidden = (part: Part, key: string) =>
  key === "biosConfirmedCpus" ||
  key === "eAtxMaxWidthMm" ||
  key === "radiatorsWithExtraBracketMm" ||
  key === "topRadiatorMaxMm" ||
  key === "radiatorWithFansMm" ||
  key === "maxVerticalGpuSlots" ||
  key === "coolerHeightWithSideBracketMm" ||
  key === "psuLengthWithTwoTraysMm" ||
  (key === "radiatorMm" && part.category === "cooler" && part.specs.kind === "air");

/** Alle technischen Daten, Masse, Farbe und Beleuchtung. */
export function specRows(part: Part): SpecRow[] {
  const condition = conditions(part);
  const rows: SpecRow[] = Object.entries(part.specs)
    .filter(([key]) => !hidden(part, key))
    .map(([key, value]) => ({
      key,
      label: t.labels[key as keyof typeof t.labels],
      value: condition[key] ? `${format(key, value)} (${condition[key]})` : format(key, value),
    }));
  for (const [key, name] of DIMENSION_LABELS) {
    const mm = part.dimensions[key];
    // Bei Grafikkarten ist die Breite die Dicke im Gehäuse.
    const label = key === "widthMm" && part.category === "gpu" ? t.labels.thickness : name;
    if ((mm !== null || RELEVANT_DIMENSIONS[part.category]?.includes(key)) && !rows.some((row) => row.label === label)) {
      rows.push({ key, label, value: mm === null ? t.unknown : `${mm} mm` });
    }
  }
  rows.push(
    { key: "color", label: t.labels.color, value: part.color ? catalog.colors[part.color] : t.unknown },
    { key: "lighting", label: t.labels.lighting, value: format("lighting", part.lighting) },
  );
  return rows;
}
