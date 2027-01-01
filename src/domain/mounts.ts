/**
 * Wo Radiator und Lüfter im Gehäuse hinkommen. Die Prüfungen und die 3D-Ansicht rechnen mit derselben
 * Verteilung, damit sie dasselbe zeigen.
 */
import type { MountPosition } from "./specs";
import type { PartOf } from "./types";

/** Alle gängigen Lüfter von Wasserkühlungen sind 25 mm dick. */
export const RADIATOR_FAN_MM = 25;

/** Vorne zuletzt: Dort nimmt der Radiator der Grafikkarte Platz weg. */
const RADIATOR_ORDER: MountPosition[] = ["top", "side", "rear", "bottom", "front"];
const SMALL_RADIATOR_ORDER: MountPosition[] = ["rear", "top", "side", "bottom", "front"];
/** Zuerst hinten hinaus, dann von unten an die Grafikkarte. */
const FAN_ORDER: MountPosition[] = ["rear", "bottom", "side", "front", "top"];

export interface FanGroup {
  position: MountPosition;
  sizeMm: number;
  count: number;
}

export type RadiatorFit =
  /** Grösse oder Plätze sind nicht erfasst, oder oben ist die Dicke begrenzt, aber unbekannt. */
  | { status: "unknown" }
  /** Kein Platz nimmt diese Grösse auf. */
  | { status: "size" }
  /** Nur oben vorgesehen, dort aber zu dick. */
  | { status: "thick"; thicknessMm: number; maxMm: number }
  | { status: "ok"; position: MountPosition; positions: MountPosition[] };

/** Radiator samt Lüftern, wie ihn der Hersteller nennt, sonst mit 25 mm Lüftern. `null`, wenn die Dicke fehlt. */
export function radiatorWithFansMm({ specs, dimensions }: PartOf<"cooler">): number | null {
  return specs.radiatorWithFansMm ?? (dimensions.heightMm === null ? null : dimensions.heightMm + RADIATOR_FAN_MM);
}

export function radiatorSizes(pcCase: PartOf<"case">): number[] | null {
  const mounts = pcCase.specs.radiatorMounts;
  if (mounts === null) return null;
  return [...new Set(Object.values(mounts).flat())].sort((a, b) => a - b);
}

export function radiatorFit(pcCase: PartOf<"case">, cooler: PartOf<"cooler">): RadiatorFit {
  const size = cooler.specs.radiatorMm;
  const mounts = pcCase.specs.radiatorMounts;
  if (size === null || mounts === null) return { status: "unknown" };

  const supporting = RADIATOR_ORDER.filter((position) => mounts[position]?.includes(size));
  if (supporting.length === 0) return { status: "size" };

  const max = pcCase.specs.topRadiatorMaxMm;
  const thickness = radiatorWithFansMm(cooler);
  const tooThick = max !== undefined && thickness !== null && thickness > max;
  const usable = supporting.filter(
    (position) => position !== "top" || max === undefined || (thickness !== null && !tooThick),
  );
  if (usable.length === 0) {
    return tooThick ? { status: "thick", thicknessMm: thickness!, maxMm: max! } : { status: "unknown" };
  }
  const order = size <= 140 ? SMALL_RADIATOR_ORDER : RADIATOR_ORDER;
  return { status: "ok", position: order.find((position) => usable.includes(position))!, positions: usable };
}

/** Freie Lüfterplätze je Einbauplatz und Grösse, ohne Radiator und ab Werk eingebaute Lüfter. */
function freeMounts(pcCase: PartOf<"case">, radiator: MountPosition | null) {
  const free = new Map<MountPosition, Map<number, number>>();
  for (const [position, sizes] of Object.entries(pcCase.specs.fanMounts ?? {})) {
    if (position === radiator) continue;
    free.set(position as MountPosition, new Map(Object.entries(sizes).map(([size, count]) => [Number(size), count])));
  }
  for (const included of pcCase.specs.includedFans ?? []) {
    const sizes = free.get(included.position);
    if (!sizes) continue;
    // Ein Platz nimmt nur eine Grösse auf: Was eingebaut ist, legt sie fest.
    const left = (sizes.get(included.sizeMm) ?? included.count) - included.count;
    free.set(included.position, new Map(left > 0 ? [[included.sizeMm, left]] : []));
  }
  return free;
}

/**
 * Verteilt die gewählten Lüfter auf freie Plätze, grosse zuerst. `left` sind Lüfter, für die kein Platz bleibt.
 * Voraussetzung: `fanMounts` ist erfasst. Sind die mitgelieferten Lüfter unbekannt, zählt jeder Platz als frei.
 */
export function placeFans(
  pcCase: PartOf<"case">,
  radiator: MountPosition | null,
  wanted: { sizeMm: number; count: number }[],
): { placed: (FanGroup & { wanted: number })[]; left: number } {
  const free = freeMounts(pcCase, radiator);
  const placed: (FanGroup & { wanted: number })[] = [];
  let left = 0;

  const bySize = wanted.map((fan, index) => ({ ...fan, index })).sort((a, b) => b.sizeMm - a.sizeMm);
  for (const { sizeMm, count, index } of bySize) {
    let open = count;
    for (const position of FAN_ORDER) {
      const sizes = free.get(position);
      const room = sizes?.get(sizeMm) ?? 0;
      if (open === 0 || room === 0) continue;
      const taken = Math.min(open, room);
      placed.push({ position, sizeMm, count: taken, wanted: index });
      // Danach nimmt der Platz nur noch dieselbe Grösse auf.
      free.set(position, new Map([[sizeMm, room - taken]]));
      open -= taken;
    }
    left += open;
  }
  return { placed, left };
}
