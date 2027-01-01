import type { Category } from "@/domain/types";

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LabelSpot {
  category: Category;
  text: string;
  x: number;
  /** Grundlinie der Schrift. */
  y: number;
}

/** Mittlere Zeichenbreite im Verhältnis zur Schriftgrösse, eher zu gross. */
const CHAR_WIDTH = 0.6;

/** Gemeinsame Fläche zweier Rechtecke. */
const overlap = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

/**
 * Je Kategorie eine Beschriftung am grössten Umriss, dort, wo sie andere Teile und frühere Beschriftungen am
 * wenigsten verdeckt, am liebsten unten links. Ist der Umriss zu schmal, steht sie daneben. Das Gehäuse ist nur
 * Rahmen und zählt nicht.
 */
export function labelSpots(
  outlines: (Rect & { category: Category })[],
  names: Partial<Record<Category, string>>,
  size: number,
): LabelSpot[] {
  const parts = outlines.filter((outline) => outline.category !== "case");
  const taken: Rect[] = [];
  return (Object.entries(names) as [Category, string][]).flatMap(([category, text]) => {
    const [own] = parts.filter((part) => part.category === category).sort((a, b) => b.width * b.height - a.width * a.height);
    if (!own) return [];
    const width = text.length * size * CHAR_WIDTH;
    const inset = size / 2;
    const rows = [own.y + own.height - inset - size, own.y + inset, own.y + (own.height - size) / 2];
    const columns =
      width + size <= own.width
        ? [own.x + inset, own.x + own.width - inset - width, own.x + (own.width - width) / 2]
        : [own.x - inset - width, own.x + own.width + inset];
    const busy = [...parts.filter((part) => part !== own), ...taken];
    const covered = (candidate: Rect) => busy.reduce((sum, other) => sum + overlap(candidate, other), 0);
    const spot = rows
      .flatMap((y) => columns.map((x): Rect => ({ x, y, width, height: size })))
      .reduce((best, candidate) => (covered(candidate) < covered(best) ? candidate : best));
    taken.push(spot);
    return [{ category, text, x: spot.x, y: spot.y + size * 0.8 }];
  });
}
