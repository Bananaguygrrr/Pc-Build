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

const intersects = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** `inner` liegt in `outer`, mit mindestens `margin` Abstand zum Rand. */
const contains = (outer: Rect, inner: Rect, margin: number) =>
  inner.x - outer.x >= margin &&
  inner.y - outer.y >= margin &&
  outer.x + outer.width - inner.x - inner.width >= margin &&
  outer.y + outer.height - inner.y - inner.height >= margin;

/** Werte von `from` bis `to`, beide dabei, mit Abständen von höchstens `step`. */
function steps(from: number, to: number, step: number): number[] {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / step));
  return Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);
}

/**
 * Je Kategorie eine Beschriftung am grössten Umriss. `outlines` steht in der Reihenfolge, in der gezeichnet wird:
 * Gesucht ist eine Stelle, durch die keine sichtbare Kante läuft, möglichst im eigenen Umriss und unten links.
 * Das Gehäuse hat keine Fläche, seine Kanten zählen mit.
 */
export function labelSpots(
  outlines: (Rect & { category: Category })[],
  names: Partial<Record<Category, string>>,
  size: number,
): LabelSpot[] {
  const taken: Rect[] = [];
  // Auch die Riser-Halterung zählt zum Gehäuse, der Rahmen ist der grösste Umriss davon.
  const [frame] = outlines.filter((outline) => outline.category === "case").sort((a, b) => b.width - a.width);
  return (Object.entries(names) as [Category, string][]).flatMap(([category, text]) => {
    const [own] = outlines
      .filter((outline) => outline.category === category)
      .sort((a, b) => b.width * b.height - a.width * a.height);
    if (!own) return [];
    const width = text.length * size * CHAR_WIDTH;
    const inset = size / 2;
    const ownAt = outlines.indexOf(own);
    const filled = (outline: Rect & { category: Category }) => outline.category !== "case";

    /** Wie viele sichtbare Kanten und frühere Beschriftungen in `area` liegen. */
    const edges = (area: Rect) =>
      outlines.filter(
        (outline, i) =>
          intersects(outline, area) &&
          !contains(outline, area, 0) &&
          !outlines.some((above, j) => j > i && filled(above) && contains(above, area, 0)),
      ).length + taken.filter((other) => intersects(other, area)).length;
    const gap = size / 4;
    const around = ({ x, y, width, height }: Rect) => ({
      x: x - gap,
      y: y - gap,
      width: width + 2 * gap,
      height: height + 2 * gap,
    });
    /** Liegt die Schrift auf einem anderen Teil, liest sie sich als dessen Name. */
    const foreign = (box: Rect) =>
      outlines.some(
        (other, i) =>
          other !== own && filled(other) && intersects(other, box) && (i > ownAt || !contains(own, box, 0)),
      );

    const over = (columns: number[], rows: number[]) =>
      rows.flatMap((y) => columns.map((x): Rect => ({ x, y, width, height: size })));
    const rows = steps(own.y + own.height - inset - size, own.y + inset, size / 2);
    const pad = Math.min(inset, (own.width - width) / 2);
    const inside = pad >= 0 ? over(steps(own.x + pad, own.x + own.width - pad - width, width / 4), rows) : [];
    // Daneben, darüber oder darunter nur innerhalb des Gehäuses, sonst wäre die Schrift abgeschnitten.
    const outside = [
      ...over([own.x - inset - width, own.x + own.width + inset], rows),
      ...over(steps(own.x, own.x + own.width - width, width / 4), [own.y - inset - size, own.y + own.height + inset]),
    ].filter((box) => !frame || contains(frame, box, 0));
    const candidates = [inside, outside].flatMap((boxes, isOutside) => boxes.map((box) => ({ box, isOutside })));
    // Ist nirgends Platz, steht sie unten links im Umriss.
    let spot: Rect = { x: own.x + inset, y: rows[0]!, width, height: size };
    let best = [Infinity, 0, 0, 0];
    for (const { box, isOutside } of candidates) {
      // Der Reihe nach: nicht auf einem fremden Teil, nichts durch die Schrift, im Umriss, Abstand zu Kanten.
      const score = [Number(foreign(box)), edges(box), isOutside, edges(around(box))];
      const better = score.findIndex((value, i) => value !== best[i]);
      if (better >= 0 && score[better]! < best[better]!) [spot, best] = [box, score];
    }
    taken.push(spot);
    return [{ category, text, x: spot.x, y: spot.y + size * 0.8 }];
  });
}
