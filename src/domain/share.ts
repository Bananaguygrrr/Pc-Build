import type { BuildItem } from "./types";

// Format von Version 1: «1~slug~slug*2». Alle Zeichen bleiben in der URL unkodiert.
export const VERSION = "1";

export function encodeBuild(items: BuildItem[]): string {
  const parts = items.map(({ slug, quantity }) => (quantity === 1 ? slug : `${slug}*${quantity}`));
  return [VERSION, ...parts].join("~");
}
