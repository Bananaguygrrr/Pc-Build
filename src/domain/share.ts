import type { BuildItem } from "./types";

// Format von Version 1: «1~slug~slug*2», bei hochkanter Grafikkarte mit «_hochkant» am Ende.
// Alle Zeichen bleiben in der URL unkodiert.
export const VERSION = "1";
/** Kein Slug enthält «_», die Marke lässt sich also nicht mit einem Teil verwechseln. */
export const VERTICAL = "_hochkant";

export function encodeBuild(items: BuildItem[], gpuVertical = false): string {
  const parts = items.map(({ slug, quantity }) => (quantity === 1 ? slug : `${slug}*${quantity}`));
  return [VERSION, ...parts, ...(gpuVertical ? [VERTICAL] : [])].join("~");
}
