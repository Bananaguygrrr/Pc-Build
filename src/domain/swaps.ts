import type { BuildItem, CatalogEntry, CheckResult, Shop, SwapSuggestion } from "./types";

/** Günstigere, gleichwertige Teile, die mit dem Rest des Builds zusammenpassen. */
export function cheaperSwaps(_items: BuildItem[], _entries: CatalogEntry[], _shops: Shop[]): SwapSuggestion[] {
  return [];
}

/** Günstigste Teile aus `check.swap`, die den Befund beheben, ohne neue Probleme zu schaffen. */
export function fixSwaps(
  _check: CheckResult,
  _items: BuildItem[],
  _entries: CatalogEntry[],
  _shops: Shop[],
): SwapSuggestion[] {
  return [];
}
