/**
 * Zeichnet eine zusammengesetzte Szene. Gerendert wird nur, wenn sich etwas ändert, damit das Handy
 * im Stillstand nichts rechnet.
 */
import {
  Box3,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Sphere,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Category } from "@/domain/types";
import type { PartData } from "./assemble";
import type { Vec3 } from "./types";

export type ViewName = "angle" | "side" | "front" | "top";

const DIRECTIONS: Record<ViewName, Vec3> = {
  angle: [0.55, 0.3, 1],
  side: [0, 0, 1],
  front: [1, 0, 0],
  top: [0, 1, 0.001],
};

/** Entspricht `--color-surface` und, gedämpft, `--color-high`. */
const BACKGROUND = 0x191a1c;
const PROBLEM = 0x7a2a22;

export interface Viewer {
  show(scene: Group, problems: ReadonlySet<Category>): void;
  view(name: ViewName): void;
  showCase(visible: boolean): void;
  dispose(): void;
}

interface Events {
  onPick: (label: string | null) => void;
  onLost: () => void;
}

export function createViewer(canvas: HTMLCanvasElement, { onPick, onLost }: Events): Viewer {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // Mehr Pixel sieht man auf dem Handy kaum, sie kosten aber viel Leistung.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  scene.background = new Color(BACKGROUND);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  // Genug Licht, damit sich schwarze Teile vom dunklen Grund und voneinander abheben.
  scene.environmentIntensity = 1.1;
  // Hauptlicht von vorne oben, ein schwächeres von hinten, damit sich die Kanten abheben.
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(0.5, 1, 0.9);
  const back = new DirectionalLight(0xffffff, 1.2);
  back.position.set(-1, 0.3, -0.4);
  scene.add(sun, back);

  const camera = new PerspectiveCamera(28, 1, 10, 30_000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;

  const listeners = new AbortController();
  const { signal } = listeners;
  let frame = 0;
  let content: Group | null = null;
  let created: (BufferGeometry | InstancedMesh)[] = [];
  let caseVisible = true;
  let framed: Vector3 | null = null;
  let last = 0;
  let slow = 0;

  const request = () => {
    frame ||= requestAnimationFrame(render);
  };
  function render(time: number) {
    frame = 0;
    // Schafft das Gerät beim Drehen keine 30 Bilder pro Sekunde, wird mit weniger Pixeln gerechnet.
    // Einzelbilder nach einer Pause zählen nicht mit.
    if (time - last < 200) slow = time - last > 34 ? slow + 1 : 0;
    last = time;
    if (slow > 10 && renderer.getPixelRatio() > 1) renderer.setPixelRatio(1);
    // Nach dem Loslassen läuft die Drehung kurz aus.
    if (controls.update()) request();
    renderer.render(scene, camera);
  }
  controls.addEventListener("change", request);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    request();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function frameContent(name: ViewName) {
    if (!content) return;
    const sphere = new Box3().setFromObject(content).getBoundingSphere(new Sphere());
    const vertical = MathUtils.degToRad(camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * camera.aspect);
    const distance = (sphere.radius / Math.sin(Math.min(vertical, horizontal) / 2)) * 0.92;
    controls.target.copy(sphere.center);
    camera.position.copy(sphere.center).addScaledVector(new Vector3(...DIRECTIONS[name]).normalize(), distance);
    controls.minDistance = sphere.radius * 0.5;
    controls.maxDistance = distance * 2.5;
    controls.update();
    request();
  }

  const tinted = new Map<Material, MeshStandardMaterial>();
  const tint = (material: Material) => {
    let found = tinted.get(material);
    if (!found) {
      found = (material as MeshStandardMaterial).clone();
      found.emissive.set(PROBLEM);
      found.emissiveIntensity = 1;
      tinted.set(material, found);
    }
    return found;
  };

  /** Fasst je Teil alle Formen mit gleichem Material zusammen: weniger Zeichenaufrufe. */
  function compact(part: Object3D, look: (material: Material) => Material): Group {
    part.updateMatrixWorld(true);
    const result = new Group();
    result.userData = part.userData;
    const byMaterial = new Map<Material, BufferGeometry[]>();
    part.traverse((node) => {
      if (node instanceof InstancedMesh) {
        // Eine Kopie, damit die übergebene Szene unverändert bleibt.
        const copy = node.clone();
        copy.material = look(node.material as Material);
        node.matrixWorld.decompose(copy.position, copy.quaternion, copy.scale);
        created.push(copy);
        result.add(copy);
      } else if (node instanceof Mesh) {
        const geometry: BufferGeometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        geometry.deleteAttribute("uv");
        geometry.applyMatrix4(node.matrixWorld);
        const list = byMaterial.get(node.material as Material);
        if (list) list.push(geometry);
        else byMaterial.set(node.material as Material, [geometry]);
      }
    });
    for (const [material, geometries] of byMaterial) {
      const merged = mergeGeometries(geometries)!;
      geometries.forEach((geometry) => geometry.dispose());
      created.push(merged);
      result.add(new Mesh(merged, look(material)));
    }
    return result;
  }

  function clear() {
    if (content) scene.remove(content);
    content = null;
    for (const resource of created) resource.dispose();
    created = [];
  }

  function applyCaseVisibility() {
    for (const part of content?.children ?? []) {
      const { category, mount } = part.userData as PartData;
      if (category === "case" && !mount) part.visible = caseVisible;
    }
    request();
  }

  const raycaster = new Raycaster();
  let pressed: [number, number] | null = null;
  canvas.addEventListener("pointerdown", (event) => (pressed = [event.clientX, event.clientY]), { signal });
  canvas.addEventListener(
    "pointerup",
    (event) => {
      // Wer gezogen hat, wollte drehen, nicht wählen.
      if (!content || !pressed || Math.hypot(event.clientX - pressed[0], event.clientY - pressed[1]) > 6) return;
      const box = canvas.getBoundingClientRect();
      const pointer = new Vector2(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      // Durch Glas hindurch und an ausgeblendeten Teilen vorbei.
      const hit = raycaster
        .intersectObjects(content.children.filter((part) => part.visible), true)
        .find(({ object }) => object instanceof Mesh && !(object.material as Material).transparent);
      let node: Object3D | null = hit?.object ?? null;
      while (node && node.parent !== content) node = node.parent;
      onPick(node ? (node.userData as PartData).label : null);
    },
    { signal },
  );
  canvas.addEventListener("webglcontextlost", onLost, { signal });

  return {
    show(next, problems) {
      clear();
      const group = new Group();
      for (const part of next.children) {
        const { category } = part.userData as PartData;
        group.add(compact(part, problems.has(category) ? tint : (material) => material));
      }
      content = group;
      scene.add(group);
      applyCaseVisibility();
      // Neu einpassen nur, wenn sich die Grösse merklich ändert, etwa durch ein anderes Gehäuse.
      const size = new Box3().setFromObject(group).getSize(new Vector3());
      if (!framed || framed.distanceTo(size) > 80) {
        framed = size;
        frameContent("angle");
      }
    },
    view: frameContent,
    showCase(visible) {
      caseVisible = visible;
      applyCaseVisibility();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      listeners.abort();
      controls.dispose();
      clear();
      tinted.forEach((material) => material.dispose());
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
