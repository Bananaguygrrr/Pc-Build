/** Teile mit Lücken in den Angaben, wie sie aus der übernommenen Datenbank kommen. */
import { Box3, Mesh, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import type { Category, PartOf } from "@/domain/types";
import { assemble, type PartData } from "./assemble";
import { bodySize } from "./body";
import { boardModel } from "./models/board";
import { aioModel, airCoolerModel } from "./models/cooler";
import { psuModel } from "./models/psu";

const own = <C extends Category>(slug: string) => parts.find((part) => part.slug === slug) as PartOf<C>;
const NO_SIZE = { lengthMm: null, widthMm: null, heightMm: null };

function finite(model: Object3D) {
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const values = [...node.geometry.getAttribute("position").array, ...node.matrixWorld.elements];
    expect(values.every(Number.isFinite)).toBe(true);
  });
}

describe("Teile mit Lücken", () => {
  it.each([37, 60, 92])("baut einen flachen Kühler mit %i mm Höhe nach unten offen", (heightMm) => {
    const cooler = own<"cooler">("arctic-freezer-36");
    const model = airCoolerModel({ ...cooler, dimensions: { ...NO_SIZE, heightMm }, specs: { ...cooler.specs, heightMm } });
    finite(model);
    expect(bodySize(model).z).toBeCloseTo(heightMm, 0);
  });

  it("baut eine Wasserkühlung mit nur einem Lüfter", () => {
    const cooler = own<"cooler">("be-quiet-silent-loop-3-360mm");
    const small = { ...cooler, slug: "klein", dimensions: NO_SIZE, specs: { ...cooler.specs, radiatorMm: 120 } };
    const { pump, radiator } = aioModel(small);
    finite(pump);
    finite(radiator);
  });

  it("zeichnet Mainboard und Netzteil ohne Masse in ihrer Bauform", () => {
    const board = own<"motherboard">("gigabyte-b850-aorus-elite-wifi7");
    const itx = bodySize(boardModel({ ...board, dimensions: NO_SIZE, specs: { ...board.specs, formFactor: "ITX" } }));
    // Buchsen und Abdeckungen stehen am Rand etwas über.
    expect(itx.x).toBeCloseTo(170, -1);
    expect(itx.y).toBeCloseTo(170, -1);

    const psu = own<"psu">("be-quiet-pure-power-13-m-850w");
    const sfx = bodySize(psuModel({ ...psu, dimensions: NO_SIZE, specs: { ...psu.specs, formFactor: "SFX" } }));
    expect(sfx.y).toBeCloseTo(63.5, 0);
    expect(sfx.z).toBeCloseTo(125, 0);
  });
});

describe("Gehäuse mit Lücken", () => {
  const pcCase = own<"case">("nzxt-h5-flow-schwarz");
  const build = (dimensions: PartOf<"case">["dimensions"], cooler = "arctic-freezer-36") => {
    const shell = { ...pcCase, slug: "anderes", dimensions, specs: { ...pcCase.specs, radiatorMounts: null, fanMounts: null, includedFans: null } };
    const chosen = [shell, own("gigabyte-b850-aorus-elite-wifi7"), own("amd-ryzen-7-9800x3d"), own(cooler), own("sapphire-pulse-radeon-rx-9070-xt-16gb")];
    return assemble(chosen.map((part) => ({ part, quantity: 1 })), { gpuVertical: true });
  };
  const has = (scene: Object3D, category: Category) => scene.children.some((child) => (child.userData as PartData).category === category);

  it("zeigt die Teile offen, wenn es das Gehäuse nicht darstellen kann", () => {
    const scene = build({ lengthMm: 240, widthMm: 135, heightMm: 295 });
    expect(has(scene, "case")).toBe(false);
    expect(scene.userData.notes).toEqual(["caseNotShown"]);
    expect(scene.userData.stillFlat).toBe("noPreview");
  });

  it("sagt, dass Aussenmasse fehlen und der Radiator geschätzt sitzt, und hält ihn im Gehäuse", () => {
    const scene = build(NO_SIZE, "be-quiet-silent-loop-3-360mm");
    expect(scene.userData.notes).toEqual(["caseNoSize", "radiatorGuess"]);
    scene.updateMatrixWorld(true);
    const outer = new Box3().setFromObject(scene.children.find((child) => (child.userData as PartData).category === "case")!);
    const cooler = new Box3().setFromObject(scene.children.find((child) => (child.userData as PartData).category === "cooler")!);
    expect(outer.expandByScalar(2).containsBox(cooler)).toBe(true);
  });
});
