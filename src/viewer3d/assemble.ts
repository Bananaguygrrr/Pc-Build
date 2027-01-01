/**
 * Setzt die gewählten Teile zu einem PC zusammen. Jedes Kind der Szene ist ein Teil mit `userData`.
 * Radiator und Lüfter landen dort, wo auch die Platzprüfung sie hinlegt.
 */
import { Box3, CatmullRomCurve3, Euler, Group, Mesh, Quaternion, TubeGeometry, Vector3, type Object3D } from "three";
import { partName } from "@/components/shared/specs";
import { toBuild, type BuildLine, type BuildOptions } from "@/domain/compatibility/build";
import { placeFans, radiatorFit } from "@/domain/mounts";
import type { MountPosition } from "@/domain/specs";
import type { Category, Part, PartOf } from "@/domain/types";
import { viewer } from "@/i18n/de/viewer";
import { material } from "./materials";
import { boardModel, cpuModel } from "./models/board";
import { caseLayout, caseModel } from "./models/case";
import { aioModel, airCoolerModel } from "./models/cooler";
import { FAN_DEPTH_MM, fanModel, genericFan } from "./models/fan";
import { gpuModel, riserModel } from "./models/gpu";
import { ramModel, ssdModel } from "./models/memory";
import { psuModel } from "./models/psu";
import { bodySize, datasheetExtent } from "./body";
import { ATX, BOARDS, CPU_TOP_MM, type CaseLayout, type Mount, type Vec3 } from "./types";

/** Warum die Karte trotz «hochkant» liegend gezeigt wird, abgelegt in `userData.stillFlat` der Szene. */
export type StillFlat = keyof typeof viewer.stillFlat;
/** Was am Bild nicht den Daten entspricht, abgelegt in `userData.notes` der Szene. */
export type SceneNote = keyof typeof viewer.notes;

/** Kleine und ungewöhnliche Gehäuse stellt das Modell nicht nach: Dann lieber keines als ein falsches. */
function showable(pcCase: PartOf<"case">, model: Object3D): boolean {
  const size = bodySize(model);
  return Object.entries(datasheetExtent(pcCase)).every(
    ([axis, mm]) => mm === undefined || Math.abs(size[axis as "x" | "y" | "z"] - mm) <= 2,
  );
}

/** Was an einem Teil der Szene hängt. */
export interface PartData {
  category: Category;
  label: string;
  /** Halterung: bleibt sichtbar, wenn das Gehäuse ausgeblendet ist. */
  mount?: boolean;
}

/** Ohne Gehäuse steht alles offen nebeneinander, wie auf einem Teststand. */
const NO_CASE: CaseLayout = {
  board: [-122, 420, 0],
  psu: { position: [-122, 0, 0], rotation: [0, 0, 0] },
  fans: {},
  radiators: {},
  spare: { position: [0, 520, 40], rotation: [0, 0, 0] },
  verticalGpu: null,
  floor: 0,
  cardEnd: null,
};

/** Mit `withCase: false` liegen die Teile offen, als wäre kein Gehäuse gewählt. */
export function assemble(items: BuildLine[], options?: BuildOptions, withCase = true): Group {
  const { case: chosen, motherboard, cpu, cooler, gpu, psu, ram, ssd, fan, gpuVertical } = toBuild(items, options);
  const model = chosen && withCase ? caseModel(chosen) : null;
  const pcCase = chosen && model && showable(chosen, model) ? chosen : undefined;
  const casing = pcCase ? model : null;
  const layout = pcCase ? caseLayout(pcCase) : NO_CASE;
  const anchors = BOARDS[motherboard?.specs.formFactor ?? "ATX"].anchors;
  const scene = new Group();
  const notes: SceneNote[] = [];
  scene.userData.notes = notes;
  if (chosen && !pcCase) notes.push("caseNotShown");
  else if (pcCase && Object.values(pcCase.dimensions).includes(null)) notes.push("caseNoSize");
  if (pcCase && fan.length > 0 && !pcCase.specs.fanMounts) notes.push("noFanMounts");
  if (pcCase && cooler?.specs.kind === "aio" && pcCase.specs.radiatorMounts === null) notes.push("radiatorGuess");

  const add = (category: Category, label: string, object: Object3D, at: Mount | Vec3 = [0, 0, 0], mount = false) => {
    const wrapper = new Group();
    wrapper.add(object);
    const { position, rotation } = Array.isArray(at) ? { position: at, rotation: [0, 0, 0] as Vec3 } : at;
    wrapper.position.set(...position);
    wrapper.rotation.set(...rotation);
    wrapper.userData = { category, label, mount } satisfies PartData;
    scene.add(wrapper);
    return wrapper;
  };
  const addPart = (part: Part, object: Object3D, at?: Mount | Vec3) => add(part.category, partName(part), object, at);
  const onBoard = ([x, y, z]: Vec3, lift = 0): Vec3 => [layout.board[0] + x, layout.board[1] + y, layout.board[2] + z + lift];

  if (pcCase && casing) addPart(pcCase, casing);
  // Innerhalb der Aussenmasse, abzüglich Blech und Schlauchradius.
  const limit = casing ? new Box3().setFromObject(casing).max.subScalar(TUBE_RADIUS + 4) : null;
  if (motherboard) addPart(motherboard, boardModel(motherboard), layout.board);
  if (cpu) addPart(cpu, cpuModel(cpu), onBoard(ATX.cpu));

  const fit = pcCase && cooler?.specs.kind === "aio" ? radiatorFit(pcCase, cooler) : undefined;
  const radiatorAt = fit?.status === "ok" ? fit.position : null;
  let tower: Object3D | undefined;
  if (cooler) {
    const socket = onBoard(ATX.cpu, CPU_TOP_MM);
    if (cooler.specs.kind === "aio") {
      const cardEnd = radiatorAt === "front" ? layout.cardEnd : null;
      add("cooler", partName(cooler), aio(cooler, socket, radiatorMount(layout, radiatorAt), limit, cardEnd));
    } else {
      tower = addPart(cooler, airCoolerModel(cooler), socket);
    }
  }

  const sticks = ram.flatMap(({ part, quantity }) => Array<PartOf<"ram">>(quantity * (part.specs.modules ?? 2)).fill(part));
  sticks.slice(0, anchors.ram.length).forEach((part, i) => addPart(part, ramModel(part), onBoard(anchors.ram[i]!)));

  // 2,5-Zoll-Laufwerke sitzen hinter dem Mainboard-Träger und bleiben unsichtbar.
  const drives = ssd.flatMap(({ part, quantity }) =>
    part.specs.formFactor === "M.2" ? Array<PartOf<"ssd">>(quantity).fill(part) : [],
  );
  drives.slice(0, anchors.m2.length).forEach((part, i) => addPart(part, ssdModel(part), onBoard(anchors.m2[i]!)));

  if (psu) addPart(psu, psuModel(psu), layout.psu);

  // Je Platz und Grösse belegt jede Gruppe die nächsten freien Positionen.
  const used = new Map<string, number>();
  const rearFans: Object3D[] = [];
  if (pcCase) {
    const place = (position: MountPosition, sizeMm: number, count: number, put: (at: Mount) => Object3D) => {
      const key = `${position}:${sizeMm}`;
      const start = used.get(key) ?? 0;
      const placed = layout.fans[position]?.[sizeMm as 120 | 140]?.slice(start, start + count).map(put) ?? [];
      if (position === "rear") rearFans.push(...placed);
      used.set(key, start + count);
    };
    for (const { position, sizeMm, count } of pcCase.specs.includedFans ?? []) {
      // Wo der Radiator sitzt, weichen die mitgelieferten Lüfter.
      if (position === radiatorAt) continue;
      place(position, sizeMm, count, (at) =>
        add("fan", viewer.includedFan, genericFan(sizeMm, { lit: pcCase.lighting === true }), at),
      );
    }
    if (pcCase.specs.fanMounts) {
      const wanted = fan.map(({ part, quantity }) => ({ sizeMm: part.specs.sizeMm ?? 120, count: quantity }));
      for (const group of placeFans(pcCase, radiatorAt, wanted).placed) {
        const { part } = fan[group.wanted]!;
        place(group.position, group.sizeMm, group.count, (at) => addPart(part, fanModel(part), at));
      }
    }
  } else {
    const loose = fan.flatMap(({ part, quantity }) => Array<PartOf<"fan">>(quantity).fill(part));
    loose.forEach((part, i) =>
      addPart(part, fanModel(part), { position: [220, 80 + i * 150, 0], rotation: [0, 0, -Math.PI / 2] }),
    );
  }

  const card = gpu ? addPart(gpu, gpuModel(gpu), onBoard(anchors.gpu)) : null;

  // Ragt heraus, was laut Daten passt, taugt das Modell nicht für dieses Gehäuse. Was laut Daten nicht passt,
  // soll man dagegen herausragen sehen. Unbekannte Grenzen zählen als passend.
  if (pcCase && casing) {
    const { boardForms, maxGpuLengthMm, maxCoolerHeightMm, maxPsuLengthMm, psuForms, radiatorMounts } = pcCase.specs;
    const within = (value: number | null | undefined, max: number | null) => max === null || (value ?? 0) <= max;
    const fits: Partial<Record<Category, boolean>> = {
      motherboard: !motherboard?.specs.formFactor || (boardForms?.includes(motherboard.specs.formFactor) ?? true),
      gpu: within(gpu?.dimensions.lengthMm, maxGpuLengthMm),
      cooler:
        cooler?.specs.kind === "aio"
          ? radiatorMounts === null || radiatorAt !== null
          : within(cooler?.specs.heightMm, maxCoolerHeightMm),
      psu:
        within(psu?.dimensions.lengthMm, maxPsuLengthMm) &&
        (!psu?.specs.formFactor || (psuForms?.includes(psu.specs.formFactor) ?? true)),
    };
    const room = new Box3().setFromObject(casing).expandByScalar(MISDRAWN_MM);
    const misdrawn = scene.children.some((child) => {
      const category = (child.userData as PartData).category;
      return fits[category] === true && !room.containsBox(new Box3().setFromObject(child));
    });
    if (misdrawn) return assemble(items, options, false);
  }

  // Nach den Lüftern: Hochkant steht die Karte über denen am Boden, falls dort welche sitzen.
  if (card) {
    const mount = gpuVertical ? layout.verticalGpu : null;
    if (mount) {
      const lift = used.has("bottom:120") || used.has("bottom:140") ? FAN_DEPTH_MM : 0;
      card.position.set(mount[0], Math.max(mount[1], layout.floor + lift + 1), mount[2]);
      card.rotation.set(-Math.PI / 2, 0, 0);
      const bounds = new Box3().setFromObject(card);
      const cooled = tower && new Box3().setFromObject(tower);
      // Reicht ein flacher Kühler bis zur Karte, rückt sie vom Mainboard weg, bis sie vor ihm steht.
      if (cooled && bounds.intersectsBox(cooled)) {
        card.position.z += cooled.max.z + 1 - bounds.min.z;
        bounds.setFromObject(card);
      }
      const outside = casing && !new Box3().setFromObject(casing).expandByScalar(1).containsBox(bounds);
      // Vor einem hohen Turmkühler passt die Karte nicht mehr ins Gehäuse.
      if (outside) {
        // Lieber liegend zeigen als in den Kühler oder durch die Wand gezeichnet.
        card.position.set(...onBoard(anchors.gpu));
        card.rotation.set(0, 0, 0);
        scene.userData.stillFlat = "noRoom" satisfies StillFlat;
      } else {
        if (pcCase && pcCase.specs.verticalGpu === null) notes.push("uprightGuess");
        add("case", viewer.riser, riserModel(card.position.toArray(), onBoard(anchors.gpu)), undefined, true);
        // Lüfter hinten sitzen in Langlöchern: Ragt die Karte in einen, rückt er darüber.
        for (const fan of rearFans)
          fan.position.y += Math.max(0, bounds.max.y + 1 - new Box3().setFromObject(fan).min.y);
      }
    } else if (gpuVertical) {
      scene.userData.stillFlat = (pcCase ? "noMount" : chosen ? "noPreview" : "noCase") satisfies StillFlat;
    }
  }
  return scene;
}

/** Passt der Radiator nirgends, steht er oben, damit man das Problem sieht. */
function radiatorMount(layout: CaseLayout, position: MountPosition | null): Mount {
  return (position && layout.radiators[position]) ?? layout.radiators.top ?? Object.values(layout.radiators)[0] ?? layout.spare;
}

const TUBE_RADIUS = 6;
/** So weit darf etwas über das Gehäuse ragen, bevor das Bild als falsch gilt. */
const MISDRAWN_MM = 4;

/**
 * Pumpe auf dem Prozessor, Radiator am Gehäuse und die beiden Schläuche dazwischen. Sitzt er vorne, reicht er samt
 * Lüftern nur bis `cardEnd`, so viel Platz lässt das Datenblatt der Grafikkarte.
 */
function aio(cooler: PartOf<"cooler">, socket: Vec3, mount: Mount, limit: Vector3 | null, cardEnd: number | null): Group {
  const { pump, radiator, pumpPorts, radiatorPorts } = aioModel(cooler);
  pump.position.set(...socket);
  const origin = new Vector3(...mount.position);
  // Die Lüfter hängen in der negativen y-Richtung des Radiators, vorne also nach hinten ins Gehäuse.
  if (cardEnd !== null) origin.x = Math.min(origin.x, cardEnd - new Box3().setFromObject(radiator).min.y);
  const ends = (turn: Quaternion) =>
    pumpPorts.map((port, i) => ({
      from: new Vector3(...port).add(new Vector3(...socket)),
      to: new Vector3(...radiatorPorts[i]!).applyQuaternion(turn).add(origin),
    }));
  // Die Anschlüsse der Pumpe zeigen nach vorne.
  const fromPump = new Vector3(1, 0, 0);
  const reach = (turn: Quaternion) =>
    ends(turn).reduce((sum, { from, to }) => sum + from.clone().addScaledVector(fromPump, 150).distanceTo(to), 0);
  // Der Radiator lässt sich um seine Achse drehen: Seine Anschlüsse kommen dorthin, wohin die der Pumpe zeigen.
  const turned = new Quaternion().setFromEuler(new Euler(...mount.rotation));
  const flipped = turned.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI));
  const turn = reach(flipped) < reach(turned) ? flipped : turned;
  radiator.position.copy(origin);
  radiator.quaternion.copy(turn);

  // Die Anschlüsse des Radiators zeigen zur Lüfterseite.
  const fromRadiator = new Vector3(0, -1, 0).applyQuaternion(turn);
  const paired = ends(turn);
  const between = paired[0]!.from.clone().lerp(paired[1]!.from, 0.5);
  const tubes = paired.map(({ from, to }) => {
    // Ab der Pumpe leicht ansteigend, so taucht der Schlauch nie unter den Anschluss in den Arbeitsspeicher.
    const a = from.clone().addScaledVector(fromPump, 40);
    a.z += 12;
    // Erst jenseits der Lüfter abbiegen, sonst liefe der Schlauch durch den letzten hindurch.
    const b = to.clone().addScaledVector(fromRadiator, 30);
    // Den Abstand der Anschlüsse bis zur Mitte halten, sonst laufen die beiden Schläuche ineinander.
    const middle = a.clone().lerp(b, 0.5).add(from.clone().sub(between).multiplyScalar(0.5));
    middle.z += 35;
    let curve = new CatmullRomCurve3([from, a, middle, b, to]);
    // Braucht der Radiator fast die ganze Länge, biegen die Schläuche vor der Gehäusewand ab.
    if (limit) curve = new CatmullRomCurve3(curve.getPoints(32).map((point) => point.min(limit)));
    const tube = new Mesh(new TubeGeometry(curve, 48, TUBE_RADIUS, 10), material("rubber"));
    tube.userData.tube = true;
    return tube;
  });
  const result = new Group();
  result.add(pump, radiator, ...tubes);
  // In der Seitenansicht sind Pumpe und Radiator zwei Umrisse.
  result.userData.split = true;
  return result;
}
