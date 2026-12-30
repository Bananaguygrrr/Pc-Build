import type { Part } from "@/domain/types";
import { part as t } from "@/i18n/de/part";

export function partName(part: Pick<Part, "manufacturer" | "name">): string {
  return `${part.manufacturer} ${part.name}`;
}

/** Die wichtigsten Kennwerte in einer Zeile. Unbekannte Werte fehlen hier. */
export function keySpecs(part: Part): string {
  const unit = (value: number | null, suffix: string) => (value === null ? null : `${value} ${suffix}`);
  const values: (string | null)[] = (() => {
    switch (part.category) {
      case "cpu":
        return [part.specs.socket, unit(part.specs.cores, t.labels.cores)];
      case "motherboard":
        return [part.specs.socket, part.specs.formFactor, part.specs.ramType];
      case "ram":
        return [unit(part.specs.capacityGb, "GB"), part.specs.ramType, unit(part.specs.speedMts, "MT/s")];
      case "gpu":
        return [unit(part.specs.vramGb, "GB"), unit(part.dimensions.lengthMm, t.long)];
      case "ssd":
        return [unit(part.specs.capacityGb, "GB"), part.specs.protocol, part.specs.formFactor];
      case "psu":
        return [unit(part.specs.wattage, "W"), part.specs.formFactor, part.specs.efficiency];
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

function format(key: string, value: unknown): string {
  if (value === null || value === undefined) return t.unknown;
  if (typeof value === "boolean") return value ? t.yes : t.no;
  if (key === "kind") return value === "aio" ? t.aio : t.air;
  const suffix = t.units[key] ? ` ${t.units[key]}` : "";
  if (Array.isArray(value)) {
    if (key === "m2Slots") return String(value.length);
    return value.length ? `${value.join(", ")}${suffix}` : t.unknown;
  }
  return `${String(value)}${suffix}`;
}

/** Alle technischen Daten als Bezeichnung und Wert. */
export function specRows(part: Part): [string, string][] {
  const specs: [string, string][] = Object.entries(part.specs)
    // Interne Teilekennungen und bei Luftkühlern der Radiator sagen Lesern nichts.
    .filter(([key]) => key !== "biosConfirmedCpus" && !(key === "radiatorMm" && part.category === "cooler" && part.specs.kind === "air"))
    .map(([key, value]) => [t.labels[key as keyof typeof t.labels], format(key, value)]);
  const { lengthMm, widthMm, heightMm } = part.dimensions;
  for (const [label, mm] of [
    [t.labels.length, lengthMm],
    [t.labels.width, widthMm],
    [t.labels.height, heightMm],
  ] as const) {
    if (mm !== null && !specs.some(([existing]) => existing === label)) specs.push([label, `${mm} mm`]);
  }
  return specs;
}
