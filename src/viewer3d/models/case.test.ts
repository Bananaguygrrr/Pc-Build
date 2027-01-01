import { Euler, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import type { PartOf } from "@/domain/types";
import { expectDatasheetSize, MAX_TRIANGLES, triangles } from "../testing";
import { ATX, CPU_TOP_MM, PCB_MM, type Mount, type Vec3 } from "../types";
import { caseLayout, caseModel } from "./case";

const cases = parts.filter((part): part is PartOf<"case"> => part.category === "case");
/** Ein künftiges Gehäuse ohne eigene Form und ohne erfasste Plätze. */
const unknown: PartOf<"case"> = {
  ...cases[0]!,
  slug: "anderes-gehaeuse",
  dimensions: { lengthMm: 460, widthMm: 230, heightMm: 480 },
  specs: { ...cases[0]!.specs, fanMounts: null, radiatorMounts: null },
};

const at = (position: Vec3, rotation: Vec3 = [0, 0, 0]): Mount => ({ position, rotation });

/** Prüft, dass der Quader zwischen den lokalen Ecken `a` und `b` ganz im Gehäuse liegt. */
function expectInside(part: PartOf<"case">, what: string, { position, rotation }: Mount, a: Vec3, b: Vec3) {
  const { lengthMm, widthMm, heightMm } = part.dimensions;
  const outside: string[] = [];
  for (const x of [a[0], b[0]])
    for (const y of [a[1], b[1]])
      for (const z of [a[2], b[2]]) {
        const corner = new Vector3(x, y, z).applyEuler(new Euler(...rotation)).add(new Vector3(...position));
        const inside =
          Math.abs(corner.x) <= lengthMm! / 2 && Math.abs(corner.z) <= widthMm! / 2 && corner.y >= 0 && corner.y <= heightMm!;
        if (!inside) outside.push(`${what}: ${corner.toArray().map(Math.round).join(", ")}`);
      }
  expect(outside).toEqual([]);
}

describe.each([...cases, unknown].map((part) => [part.slug, part] as const))("%s", (_, part) => {
  const layout = caseLayout(part);
  const { fanMounts, radiatorMounts, maxGpuLengthMm, maxCoolerHeightMm, maxPsuLengthMm } = part.specs;

  it("hat die Masse aus dem Datenblatt und wenige Dreiecke", () => {
    const model = caseModel(part);
    expectDatasheetSize(model, part);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES / 5);
  });

  it("bietet genau die erfassten Plätze an", () => {
    const counts = Object.fromEntries(
      Object.entries(layout.fans).map(([position, sizes]) => [
        position,
        Object.fromEntries(Object.entries(sizes).map(([size, mounts]) => [size, mounts.length])),
      ]),
    );
    expect(counts).toEqual(fanMounts ?? {});
    expect(Object.keys(layout.radiators).sort()).toEqual(Object.keys(radiatorMounts ?? {}).sort());
  });

  it("hält Lüfter und Radiatoren im Gehäuse", () => {
    for (const [position, sizes] of Object.entries(layout.fans))
      for (const [size, mounts] of Object.entries(sizes)) {
        const half = Number(size) / 2;
        for (const mount of mounts) expectInside(part, `Lüfter ${position}`, mount, [-half, -12.5, -half], [half, 12.5, half]);
      }
    for (const [position, mount] of Object.entries(layout.radiators))
      for (const size of radiatorMounts?.[position as keyof typeof layout.radiators] ?? []) {
        const [length, width] = [(size + 40) / 2, size % 140 === 0 ? 70 : 60];
        expectInside(part, `Radiator ${position} ${size}`, mount, [-length, -63, -width], [length, 0, width]);
      }
  });

  it("hat Platz für die grössten erlaubten Teile", () => {
    const [x, y, z] = layout.board;
    const add = (local: Vec3) => at([x + local[0], y + local[1], z + local[2]]);
    expectInside(part, "Mainboard", at(layout.board), [0, -305, 0], [244, 0, PCB_MM]);
    expectInside(part, "Grafikkarte", add(ATX.gpu), [0, -62.5, 0], [maxGpuLengthMm!, 0, 140]);
    expectInside(part, "Kühler", add(ATX.cpu), [-75, -75, 0], [75, 75, CPU_TOP_MM + maxCoolerHeightMm!]);
    expectInside(part, "Netzteil", layout.psu, [0, 0, -75], [maxPsuLengthMm!, 86, 75]);
    if (layout.verticalGpu) {
      expectInside(part, "Karte hochkant", at(layout.verticalGpu), [0, 0, 0], [maxGpuLengthMm!, 140, 62.5]);
    }
  });

  it("sieht die hochkante Karte nur vor, wenn das Gehäuse sie nimmt", () => {
    // Ohne Angabe gibt es die Lage trotzdem: Das Bild zeigt sie und sagt, dass es offen ist.
    expect(layout.verticalGpu !== null).toBe(part.specs.verticalGpu !== "none");
  });

  it("bläst hinten und oben hinaus, sonst hinein", () => {
    const flow = (position: keyof typeof layout.fans) => {
      const mount = layout.fans[position]?.[120]?.[0];
      return mount && new Vector3(0, 1, 0).applyEuler(new Euler(...mount.rotation));
    };
    expect(flow("rear")?.x ?? -1).toBeCloseTo(-1);
    expect(flow("top")?.y ?? 1).toBeCloseTo(1);
    expect(flow("front")?.x ?? -1).toBeCloseTo(-1);
    expect(flow("bottom")?.y ?? 1).toBeCloseTo(1);
  });
});
