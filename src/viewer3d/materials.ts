/** Gemeinsame Materialien ohne Texturen. Gleiche Eingaben teilen sich ein Material. */
import { DoubleSide, MeshStandardMaterial, type ColorRepresentation, type MeshStandardMaterialParameters } from "three";
import type { Color } from "@/domain/types";

/** Grundton der sichtbaren Teile nach der Farbe im Katalog. */
const BODY: Record<Color, ColorRepresentation> = {
  black: 0x1d1f23,
  white: 0xd9dbdd,
  silver: 0xaeb2b7,
  other: 0x8d7d6b,
};

const FINISHES = {
  /** Lackiertes Blech und Gehäuseteile, Farbe aus dem Katalog. */
  body: { roughness: 0.55, metalness: 0.35 },
  plastic: { roughness: 0.7, metalness: 0.05 },
  /** Aluminium-Kühlrippen. */
  fins: { color: 0x9aa0a6, roughness: 0.4, metalness: 0.75 },
  darkMetal: { color: 0x33363b, roughness: 0.45, metalness: 0.7 },
  steel: { color: 0xc4c7cb, roughness: 0.3, metalness: 0.9 },
  copper: { color: 0xb87748, roughness: 0.35, metalness: 0.85 },
  gold: { color: 0xc9a456, roughness: 0.3, metalness: 0.9 },
  pcb: { color: 0x17191c, roughness: 0.8, metalness: 0.1 },
  chip: { color: 0x1d1f22, roughness: 0.35, metalness: 0.3 },
  slot: { color: 0x3a3d42, roughness: 0.6, metalness: 0.1 },
  rubber: { color: 0x141517, roughness: 0.95, metalness: 0 },
  wood: { color: 0x6b4a31, roughness: 0.75, metalness: 0 },
  /** Zurückhaltend leuchtende Flächen bei Teilen mit Beleuchtung. */
  light: { color: 0xdfe6ee, roughness: 0.4, metalness: 0, emissive: 0x8fa6c4, emissiveIntensity: 0.55 },
  /** Mesh-Seitenwand: aus Abstand wie ein dunkler Schleier, man sieht hinein. */
  screen: { color: 0x0c0d0e, roughness: 0.9, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false, side: DoubleSide },
  glass: { color: 0xaab4bf, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.05, depthWrite: false, side: DoubleSide },
} satisfies Record<string, MeshStandardMaterialParameters>;

export type Finish = keyof typeof FINISHES;

const cache = new Map<string, MeshStandardMaterial>();

export function material(finish: Finish, color?: Color | null): MeshStandardMaterial {
  const key = `${finish}:${color ?? ""}`;
  let found = cache.get(key);
  if (!found) {
    const base: MeshStandardMaterialParameters = FINISHES[finish];
    // Ohne eigenen Ton nimmt die Oberfläche die Farbe des Teils an, unbekannt gilt als schwarz.
    found = new MeshStandardMaterial({ ...base, color: base.color ?? BODY[color ?? "black"] });
    cache.set(key, found);
  }
  return found;
}
