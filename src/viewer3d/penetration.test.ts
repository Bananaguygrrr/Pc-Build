/** Keine Teile stecken im Bild ineinander. Geprüft werden Bauten, bei denen es eng wird. */
import { Box3, InstancedMesh, Matrix4, Mesh, Triangle, TubeGeometry, Vector3, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import type { Category } from "@/domain/types";
import { assemble, type PartData } from "./assemble";

const build = (slugs: string[]) =>
  slugs.map((slug) => ({ part: parts.find((part) => part.slug === slug)!, quantity: 1 }));

function triangles(root: Object3D, withExtras: boolean, into?: Matrix4): Triangle[] {
  const result: Triangle[] = [];
  const visit = (node: Object3D) => {
    if (!withExtras && node !== root && node.userData.extra) return;
    if (node instanceof Mesh) {
      const position = node.geometry.getAttribute("position");
      const { index } = node.geometry;
      for (let copy = 0; copy < (node instanceof InstancedMesh ? node.count : 1); copy++) {
        const world = node.matrixWorld.clone();
        if (node instanceof InstancedMesh) {
          const instance = new Matrix4();
          node.getMatrixAt(copy, instance);
          world.multiply(instance);
        }
        if (into) world.premultiply(into);
        for (let i = 0; i < (index ?? position).count; i += 3) {
          const corner = (k: number) =>
            new Vector3().fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(world);
          result.push(new Triangle(corner(0), corner(1), corner(2)));
        }
      }
    }
    node.children.forEach(visit);
  };
  visit(root);
  return result;
}

interface Piece {
  owner: number;
  category: Category;
  object: Object3D;
  /** Ein Körper, in den nichts ragen darf. Alles andere ist nur Oberfläche (Gehäuse, Schläuche, Turmkühler). */
  solid: boolean;
}

function pieces(scene: Object3D): Piece[] {
  return scene.children.flatMap((wrapper, owner) => {
    const { category, mount } = wrapper.userData as PartData;
    const model = wrapper.children[0]!;
    const piece = (object: Object3D, solid: boolean): Piece => ({ owner, category, object, solid });
    // Prozessor und SSD verschwinden unter Kühler und Abdeckungen, die Riser-Halterung greift in die Karte.
    if (mount || category === "cpu" || category === "ssd") return [];
    if (category === "case") return model.children.map((child) => piece(child, false));
    if (category === "motherboard") {
      const tall = model.children.filter((child) => new Box3().setFromObject(child).getSize(new Vector3()).z > 8);
      return [piece(model, false), ...tall.map((child) => piece(child, true))];
    }
    if (category === "cooler") {
      if (!model.userData.split) return [piece(model, false)];
      const [pump, radiator, ...tubes] = model.children;
      const fans = radiator!.children.filter((child) => child.type === "Group" && child.position.y < 0);
      const bodies = [pump!, radiator!, ...fans].map((object) => piece(object, true));
      return [...bodies, ...tubes.map((tube) => piece(tube, false))];
    }
    return [piece(model, true)];
  });
}

/** Paare, die sich um mehr als 1 mm durchdringen. Steckplätze und Steckkontakte zählen nicht. */
function penetrations(scene: Object3D): string[] {
  scene.updateMatrixWorld(true);
  const all = pieces(scene);
  const surfaces = all.map((piece) => {
    const list = triangles(piece.object, true);
    const bounds = new Box3();
    for (const { a, b, c } of list) bounds.expandByPoint(a).expandByPoint(b).expandByPoint(c);
    return { ...piece, list, bounds };
  });
  const mounted = (body: Category, other: Category) =>
    (body === "motherboard" && ["ram", "gpu", "case"].includes(other)) ||
    (other === "motherboard" && ["ram", "gpu", "psu"].includes(body));
  return all
    .filter((body) => body.solid)
    .flatMap((body) => {
      // Im eigenen Koordinatensystem, damit auch schräg gestellte Lüfter genau passen.
      const inverse = body.object.matrixWorld.clone().invert();
      const box = new Box3();
      for (const { a, b, c } of triangles(body.object, false, inverse))
        box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
      const inner = box.clone().expandByScalar(-1);
      const outer = box.clone().applyMatrix4(body.object.matrixWorld);
      const local = new Triangle();
      return surfaces
        .filter((other) => other.owner !== body.owner && !mounted(body.category, other.category))
        .filter((other) => outer.intersectsBox(other.bounds))
        .filter((other) =>
          other.list.some(({ a, b, c }) => {
            local.set(a, b, c);
            local.a.applyMatrix4(inverse);
            local.b.applyMatrix4(inverse);
            local.c.applyMatrix4(inverse);
            return inner.intersectsTriangle(local);
          }),
        )
        .map((other) => `${other.category} ragt in ${body.category}`);
    });
}

const COMMON = ["gigabyte-b850-aorus-elite-wifi7", "amd-ryzen-7-9800x3d", "be-quiet-pure-power-13-m-850w"];
const TALL_RAM = "kingston-fury-beast-rgb-ddr5-6000-2x16gb";
const SHORT_CARD = "msi-geforce-rtx-5070-ventus-2x-oc-12gb";
const TALL_CARD = "asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb";
const ARCTIC = "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz";
const LOOP = "be-quiet-silent-loop-3-360mm";
const fans = (slug: string) => build([slug]).map((line) => ({ ...line, quantity: 3 }));

describe("Durchdringungen", () => {
  it.each([
    {
      name: "Testbuild",
      lines: [
        ...build([...COMMON, "be-quiet-light-base-500-black", LOOP, "klevv-fit-v-ddr5-6000-2x16gb"]),
        ...build(["sapphire-pulse-radeon-rx-9070-xt-16gb"]),
        ...fans("be-quiet-pure-wings-3-120mm-pwm"),
      ],
      gpuVertical: true,
    },
    {
      name: "North mit Wasserkühlung vorne und Lüftern oben",
      lines: [
        ...build([...COMMON, "fractal-design-north-charcoal-black", ARCTIC, TALL_RAM, SHORT_CARD]),
        ...fans("be-quiet-pure-wings-3-140mm-pwm"),
      ],
      gpuVertical: false,
    },
    {
      name: "H5 hochkant mit Lüftern unten",
      lines: [
        ...build([...COMMON, "nzxt-h5-flow-schwarz", LOOP, TALL_RAM, SHORT_CARD]),
        ...fans("be-quiet-pure-wings-3-140mm-pwm"),
      ],
      gpuVertical: true,
    },
    {
      name: "H5 hochkant mit Turmkühler und hoher Karte",
      lines: build([...COMMON, "nzxt-h5-flow-schwarz", "be-quiet-dark-rock-pro-6", TALL_CARD]),
      gpuVertical: true,
    },
    {
      name: "H5 hochkant mit Turmkühler, hoher Karte und Lüftern unten",
      lines: [
        ...build([...COMMON, "nzxt-h5-flow-schwarz", "be-quiet-dark-rock-pro-6", TALL_CARD]),
        ...fans("be-quiet-pure-wings-3-120mm-pwm"),
      ],
      gpuVertical: true,
    },
    {
      name: "Pure Base mit Turmkühler",
      lines: build([...COMMON, "be-quiet-pure-base-501-airflow-schwarz", "noctua-nh-d15", SHORT_CARD]),
      gpuVertical: false,
    },
    {
      name: "Light Base mit grosser Wasserkühlung und hohem Arbeitsspeicher",
      lines: build([...COMMON, "be-quiet-light-base-500-black", ARCTIC, TALL_RAM, TALL_CARD]),
      gpuVertical: true,
    },
  ])("$name: nichts steckt ineinander", ({ lines, gpuVertical }) => {
    expect(penetrations(assemble(lines, { gpuVertical }))).toEqual([]);
  });
});

describe("Schläuche", () => {
  it("laufen in jedem Gehäuse nebeneinander, nicht ineinander", () => {
    const of = (category: string) => parts.filter((part) => part.category === category);
    const close = of("case").flatMap((pcCase) =>
      of("cooler")
        .filter((cooler) => cooler.category === "cooler" && cooler.specs.kind === "aio")
        .flatMap((cooler) => {
          const scene = assemble(build([...COMMON, pcCase.slug, cooler.slug]));
          scene.updateMatrixWorld(true);
          const axes: Vector3[][] = [];
          scene.traverse((node) => {
            if (!node.userData.tube) return;
            const { geometry, matrixWorld } = node as Mesh<TubeGeometry>;
            axes.push(geometry.parameters.path.getPoints(200).map((point) => point.applyMatrix4(matrixWorld)));
          });
          const gap = Math.min(...axes[0]!.flatMap((a) => axes[1]!.map((b) => a.distanceTo(b))));
          // Zwei Schlauchradien, also ohne Berührung.
          return gap < 12 ? [`${pcCase.slug} ${cooler.slug}: ${gap.toFixed(1)} mm`] : [];
        }),
    );
    expect(close).toEqual([]);
  });
});
