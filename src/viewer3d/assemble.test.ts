import { Box3, Vector3, type Mesh, type Object3D } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { viewer } from "@/i18n/de/viewer";
import { assemble, type PartData } from "./assemble";
import { sideView } from "./side-view";
import { TOLERANCE_MM } from "./testing";

const line = (slug: string, quantity = 1) => ({ part: parts.find((part) => part.slug === slug)!, quantity });

const TESTBUILD = [
  line("be-quiet-light-base-500-black"),
  line("gigabyte-b850-aorus-elite-wifi7"),
  line("amd-ryzen-7-9800x3d"),
  line("be-quiet-silent-loop-3-360mm"),
  line("klevv-fit-v-ddr5-6000-2x16gb"),
  line("sapphire-pulse-radeon-rx-9070-xt-16gb"),
  line("be-quiet-pure-power-13-m-850w"),
  line("be-quiet-pure-wings-3-120mm-pwm", 3),
  line("samsung-990-pro-2tb"),
];

const bounds = (object: Object3D) => new Box3().setFromObject(object);

describe("Testbuild in 3D", () => {
  const scene = assemble(TESTBUILD, { gpuVertical: true });
  scene.updateMatrixWorld(true);
  const all = scene.children.map((object) => ({ ...(object.userData as PartData), box: bounds(object) }));
  const of = (category: PartData["category"]) => all.filter((part) => part.category === category);
  const [pcCase] = of("case");
  const center = (box: Box3) => box.getCenter(new Vector3());
  const size = (box: Box3) => box.getSize(new Vector3());

  it("enthält jedes Teil so oft, wie es eingebaut wird", () => {
    const counts = Object.fromEntries(["motherboard", "cpu", "cooler", "ram", "ssd", "gpu", "psu", "fan"].map((c) => [c, of(c as PartData["category"]).length]));
    // Drei Lüfter an der Seite und einer hinten liegen dem Gehäuse bei, drei unten sind gewählt.
    expect(counts).toEqual({ motherboard: 1, cpu: 1, cooler: 1, ram: 2, ssd: 1, gpu: 1, psu: 1, fan: 7 });
  });

  it("setzt Prozessor, Speicher und SSD auf das Mainboard", () => {
    const [board] = of("motherboard");
    for (const part of [...of("cpu"), ...of("ram"), ...of("ssd")]) {
      const at = center(part.box);
      expect([part.label, board!.box.containsPoint(at.clone().setZ(board!.box.min.z))]).toEqual([part.label, true]);
      expect(part.box.min.z).toBeGreaterThan(board!.box.min.z);
    }
  });

  it("lässt nichts aus dem Gehäuse ragen", () => {
    const outside = pcCase!.box.clone().expandByScalar(TOLERANCE_MM);
    expect(all.filter((part) => !outside.containsBox(part.box)).map((part) => part.label)).toEqual([]);
  });

  it("zeichnet in der Seitenansicht das Gehäuse zuerst, damit es nichts verdeckt", () => {
    const outlines = sideView(scene);
    expect(outlines[0]!.category).toBe("case");
    // Pumpe und Radiator sind zwei Umrisse, die Schläuche fehlen: Der Kühler verdeckt keinen Riegel.
    expect(outlines).toHaveLength(all.length + 1);
    const of2d = (category: string) => outlines.filter((outline) => outline.category === category);
    expect(of2d("cooler")).toHaveLength(2);
    for (const cooler of of2d("cooler"))
      for (const stick of of2d("ram"))
        expect(
          cooler.x < stick.x + stick.width &&
            stick.x < cooler.x + cooler.width &&
            cooler.y < stick.y + stick.height &&
            stick.y < cooler.y + cooler.height,
        ).toBe(false);
  });

  it("setzt Radiator nach oben, Lüfter unten, an die Seite und hinten", () => {
    const [cooler] = of("cooler");
    expect(cooler!.box.max.y).toBeGreaterThan(pcCase!.box.max.y - 30);
    const fans = of("fan").map((fan) => center(fan.box));
    const height = pcCase!.box.max.y;
    expect(fans.filter((at) => at.y < height * 0.15)).toHaveLength(3);
    expect(fans.filter((at) => at.x < pcCase!.box.min.x + 40 && at.y > height * 0.4)).toHaveLength(1);
    expect(fans.filter((at) => at.x > 60 && at.y > height * 0.15)).toHaveLength(3);
  });

  it("stellt die Grafikkarte hochkant vor das Fenster", () => {
    const [upright] = of("gpu");
    const flat = bounds(assemble(TESTBUILD, { gpuVertical: false }).children.find((o) => o.userData.category === "gpu")!);
    // Hochkant liegt die Höhe der Karte senkrecht und ihre Dicke zum Fenster hin.
    expect(size(upright!.box).y).toBeCloseTo(size(flat).z, 0);
    expect(size(upright!.box).z).toBeCloseTo(size(flat).y, 0);
    expect(center(upright!.box).z).toBeGreaterThan(center(flat).z);
    // Nah am Mainboard: 40 mm vom Platz, wo sie liegend auf der Platine sitzt.
    expect(upright!.box.min.z - flat.min.z).toBeCloseTo(40, 0);
  });

  it.each([
    ["oben", "be-quiet-light-base-500-black"],
    ["vorne", "fractal-design-north-charcoal-black"],
  ])("führt die Schläuche am höchsten Arbeitsspeicher und an den Lüftern vorbei, Radiator %s", (_, pcCase) => {
    const tall = assemble(
      TESTBUILD.map(({ part, quantity }) => {
        if (part.category === "case") return line(pcCase);
        return part.category === "ram" ? line("kingston-fury-beast-rgb-ddr5-6000-2x16gb") : { part, quantity };
      }),
    );
    tall.updateMatrixWorld(true);
    const solid = tall.children.filter((child) => child.userData.category === "ram").map(bounds);
    const [pumpAndRadiator] = tall.children.find((child) => child.userData.category === "cooler")!.children;
    // Die Lüfter sind die grossen Anbauten am Radiator, die Anschlüsse die kleinen.
    for (const extra of pumpAndRadiator!.children[1]!.children.filter((child) => child.userData.extra)) {
      const box = bounds(extra);
      if (Math.max(...size(box).toArray()) > 100) solid.push(box);
    }
    expect(solid).toHaveLength(2 + 3);

    const tubes = pumpAndRadiator!.children.filter((child) => child.userData.tube) as Mesh[];
    expect(tubes).toHaveLength(2);
    const point = new Vector3();
    for (const tube of tubes) {
      const positions = tube.geometry.getAttribute("position");
      const inside = Array.from({ length: positions.count }, (_, i) =>
        solid.some((box) => box.containsPoint(point.fromBufferAttribute(positions, i).applyMatrix4(tube.matrixWorld))),
      );
      expect(inside.filter(Boolean)).toHaveLength(0);
    }
  });

  it("zeigt gewählte Lüfter auch dort, wo die mitgelieferten nicht erfasst sind", () => {
    const o11 = assemble([line("lian-li-o11-dynamic-evo-rgb-schwarz"), line("be-quiet-pure-wings-3-120mm-pwm", 3)]);
    expect(o11.children.filter((child) => child.userData.category === "fan")).toHaveLength(3);
  });

  it("lässt vorne nicht mehr Platz für die Karte, als das Datenblatt nennt", () => {
    const build = [line("fractal-design-north-charcoal-black"), line("sapphire-pulse-radeon-rx-9070-xt-16gb")];
    const child = (scene: Object3D, category: PartData["category"]) =>
      scene.children.find((object) => object.userData.category === category)!;

    // Ohne Radiator reicht die Karte 355 mm weit bis zu den Lüftern vorne.
    const open = assemble(build);
    const fans = open.children.filter((object) => object.userData.label === viewer.includedFan).map(bounds);
    expect(Math.min(...fans.map((fan) => fan.min.x)) - bounds(child(open, "gpu")).min.x).toBeCloseTo(355, 0);

    // Mit Radiator vorne sind es 300 mm, samt seinen Lüftern.
    const aio = assemble([...build, line("be-quiet-silent-loop-3-360mm")]);
    const radiator = child(aio, "cooler").children[0]!.children[1]!;
    expect(bounds(radiator).min.x - bounds(child(aio, "gpu")).min.x).toBeCloseTo(300, 0);
  });

  it("zeigt die Karte hochkant und sagt, dass beim Gehäuse nichts dazu erfasst ist", () => {
    const build = [line("fractal-design-north-charcoal-black"), line("sapphire-pulse-radeon-rx-9070-xt-16gb")];
    const built = assemble(build, { gpuVertical: true });
    expect(built.userData.stillFlat).toBeUndefined();
    expect(built.userData.notes).toEqual(["uprightGuess"]);
    expect(built.children.some((child) => child.userData.label === viewer.riser)).toBe(true);
  });

  it("legt die Karte hin, wenn das Gehäuse keinen Einbau hochkant vorsieht", () => {
    const north = line("fractal-design-north-charcoal-black");
    const closed = { ...north, part: { ...north.part, specs: { ...north.part.specs, verticalGpu: "none" as const } } };
    const built = assemble([closed as typeof north, line("sapphire-pulse-radeon-rx-9070-xt-16gb")], { gpuVertical: true });
    expect(built.userData.stillFlat).toBe("noMount");
  });

  it.each([
    ["nzxt-h5-flow-schwarz", "be-quiet-dark-rock-pro-6", "noRoom"],
    ["nzxt-h5-flow-schwarz", "be-quiet-silent-loop-3-360mm", undefined],
    [null, "be-quiet-silent-loop-3-360mm", "noCase"],
  ])("sagt, warum die Karte trotz «hochkant» liegt: %s mit %s", (pcCase, cooler, reason) => {
    const built = assemble(
      [
        ...(pcCase ? [line(pcCase)] : []),
        line(cooler),
        line("asus-tuf-gaming-radeon-rx-9070-xt-oc-16gb"),
        line("be-quiet-pure-wings-3-120mm-pwm", 3),
      ],
      { gpuVertical: true },
    );
    expect(built.userData.stillFlat).toBe(reason);
    const riser = built.children.some((child) => child.userData.label === viewer.riser);
    expect(riser).toBe(reason === undefined);
  });

  it("hält die hochkante Karte mit einer Riser-Halterung, liegend braucht es keine", () => {
    const riser = all.find((part) => part.label === viewer.riser);
    const [card] = of("gpu");
    // Die Kontakte der Karte stecken in der Halterung, darunter bleibt sie über dem Boden.
    expect(riser!.box.max.y).toBeGreaterThan(card!.box.min.y + 5);
    expect(riser!.box.min.y).toBeGreaterThan(pcCase!.box.min.y);
    const flat = assemble(TESTBUILD, { gpuVertical: false });
    expect(flat.children.some((child) => child.userData.label === viewer.riser)).toBe(false);
  });
});
