import { SWAP_MIN_SAVING_RAPPEN } from "@/config/pricing";
import { calculateBuild, variantBasket } from "./build-totals";
import { checkCompatibility } from "./compatibility";
import type { BuildOptions } from "./compatibility/build";
import {
  CATEGORIES,
  type Basket,
  type BuildItem,
  type CatalogEntry,
  type Category,
  type CheckResult,
  type CheckStatus,
  type FavoriteRule,
  type Part,
  type PartOf,
  type Shop,
  type SwapSuggestion,
} from "./types";

/** Mehr Wege zur Behebung eines Befunds helfen beim Entscheiden nicht. */
const MAX_FIXES = 3;

const PROBLEMS = new Set<CheckStatus>(["incompatible", "warning", "unknown"]);
/** Beim Sparen zählt auch ein neuer Hinweis, etwa ein unbestätigtes BIOS. */
const ANY_NOTE = new Set<CheckStatus>([...PROBLEMS, "info"]);

const EFFICIENCY = ["80 Plus", "80 Plus Bronze", "80 Plus Silver", "80 Plus Gold", "80 Plus Platinum", "80 Plus Titanium"];

interface Line {
  entry: CatalogEntry;
  quantity: number;
}

// Ein unbekannter Wert ist nie gleichwertig: Was nicht erfasst ist, lässt sich nicht vergleichen.
const same = <T>(current: T | null, other: T | null) => current !== null && current === other;
const atLeast = (current: number | null, other: number | null) => current !== null && other !== null && other >= current;
const atMost = (current: number | null, other: number | null) => current !== null && other !== null && other <= current;
const efficientEnough = (current: string | null, other: string | null) =>
  same(current, other) ||
  (current !== null && other !== null && EFFICIENCY.includes(current) && EFFICIENCY.indexOf(other) > EFFICIENCY.indexOf(current));

/**
 * Ob `other` in allem, was erfasst ist, mindestens so viel bietet wie `current`. Prozessoren, Gehäuse,
 * Kühler und Lüfter nie: Leistung, Verarbeitung, Kühlleistung und Lautstärke stehen nicht in den Daten.
 */
function isEquivalent(current: Part, other: Part): boolean {
  switch (current.category) {
    case "motherboard": {
      const a = current.specs;
      const b = (other as PartOf<"motherboard">).specs;
      return (
        same(a.socket, b.socket) &&
        same(a.chipset, b.chipset) &&
        same(a.formFactor, b.formFactor) &&
        same(a.ramType, b.ramType) &&
        same(a.moduleType, b.moduleType) &&
        atLeast(a.ramSlots, b.ramSlots) &&
        atLeast(a.maxRamGb, b.maxRamGb) &&
        atLeast(a.m2Slots?.length ?? null, b.m2Slots?.length ?? null) &&
        atLeast(a.sataPorts, b.sataPorts)
      );
    }
    case "ram": {
      const a = current.specs;
      const b = (other as PartOf<"ram">).specs;
      return (
        same(a.ramType, b.ramType) &&
        same(a.moduleType, b.moduleType) &&
        same(a.modules, b.modules) &&
        atLeast(a.capacityGb, b.capacityGb) &&
        atLeast(a.speedMts, b.speedMts) &&
        atMost(a.casLatency, b.casLatency) &&
        atMost(a.heightMm, b.heightMm)
      );
    }
    case "gpu": {
      const a = current.specs;
      const b = (other as PartOf<"gpu">).specs;
      return same(a.chip, b.chip) && atLeast(a.vramGb, b.vramGb);
    }
    case "ssd": {
      const a = current.specs;
      const b = (other as PartOf<"ssd">).specs;
      return (
        atLeast(a.capacityGb, b.capacityGb) &&
        same(a.formFactor, b.formFactor) &&
        same(a.protocol, b.protocol) &&
        (a.formFactor === "2.5" || same(a.m2LengthMm, b.m2LengthMm))
      );
    }
    case "psu": {
      const a = current.specs;
      const b = (other as PartOf<"psu">).specs;
      return (
        atLeast(a.wattage, b.wattage) &&
        same(a.formFactor, b.formFactor) &&
        efficientEnough(a.efficiency, b.efficiency) &&
        atLeast(a.pcie8Pin, b.pcie8Pin) &&
        atLeast(a.pcie12v2x6, b.pcie12v2x6)
      );
    }
    case "cpu":
    case "case":
    case "cooler":
    case "fan":
      return false;
  }
}

/** Gleiche Farbe, soweit bekannt, und nie neue Beleuchtung. */
const looksAlike = (current: Part, other: Part) =>
  (current.color === null || other.color === current.color) &&
  (current.lighting === true || other.lighting === false || (current.lighting === null && other.lighting === null));

/** Zeilen des Builds mit ihren Katalogeinträgen; `null`, wenn ein Teil nicht vorliegt. */
function resolve(items: BuildItem[], entries: CatalogEntry[]): Line[] | null {
  const bySlug = new Map(entries.map((entry) => [entry.part.slug, entry]));
  const lines = items.map(({ slug, quantity }) => ({ entry: bySlug.get(slug)!, quantity }));
  return lines.every((line) => line.entry) ? lines : null;
}

/** Der Warenkorb, dessen Summe die Seite zeigt: nach Lieblingsshop und gewählter Kaufvariante. */
const pricing = (shops: Shop[], favorite: FavoriteRule | null, variantId: string | null) => (lines: Line[]) =>
  variantBasket(
    calculateBuild(
      lines.map(({ entry, quantity }) => ({ slug: entry.part.slug, quantity, offers: entry.offers })),
      shops,
      favorite,
    ),
    variantId,
  );

const checksOf = (lines: Line[], options?: BuildOptions) =>
  checkCompatibility(lines.map(({ entry, quantity }) => ({ part: entry.part, quantity })), options);

const overrun = ({ clearance }: CheckResult) => (clearance ? Math.max(0, clearance.usedMm - clearance.availableMm) : 0);

/** Ob `after` einen Befund hat, den es vorher so nicht gab oder der schlimmer geworden ist. */
function isWorse(before: CheckResult[], after: CheckResult[], notable: Set<CheckStatus>): boolean {
  return after.some((result) => {
    if (!notable.has(result.status)) return false;
    const old = before.find((candidate) => candidate.id === result.id);
    return !old || (old.status !== result.status && old.status !== "incompatible") || overrun(result) > overrun(old);
  });
}

/** Alle Builds, in denen genau eine Zeile der Kategorie durch ein anderes Teil ersetzt ist. */
function replacements(lines: Line[], entries: CatalogEntry[], category: Category) {
  const used = new Set(lines.map((line) => line.entry.part.slug));
  return lines.flatMap(({ entry: current, quantity }, index) =>
    current.part.category !== category
      ? []
      : entries
          .filter((entry) => entry.part.category === category && !used.has(entry.part.slug))
          .map((entry) => ({ from: current.part, to: entry.part, lines: lines.with(index, { entry, quantity }) })),
  );
}

/** Günstigere, gleichwertige Teile, die mit dem Rest des Builds zusammenpassen; höchstens eines je Kategorie. */
export function cheaperSwaps(
  items: BuildItem[],
  entries: CatalogEntry[],
  shops: Shop[],
  favorite: FavoriteRule | null = null,
  variantId: string | null = null,
  options?: BuildOptions,
): SwapSuggestion[] {
  const lines = resolve(items, entries);
  if (!lines) return [];
  const basketOf = pricing(shops, favorite, variantId);
  const before = basketOf(lines);
  if (before.totalRappen === null) return [];
  const checks = checksOf(lines, options);
  const best: SwapSuggestion[] = [];

  for (const category of CATEGORIES) {
    let found: SwapSuggestion | null = null;
    for (const swap of replacements(lines, entries, category)) {
      if (before.missingSlugs.includes(swap.from.slug)) continue;
      if (!isEquivalent(swap.from, swap.to) || !looksAlike(swap.from, swap.to)) continue;
      // Die Prüfungen sind billiger als die Preissuche, darum zuerst.
      if (isWorse(checks, checksOf(swap.lines, options), ANY_NOTE)) continue;
      const after = basketOf(swap.lines);
      if (after.totalRappen === null || after.missingSlugs.includes(swap.to.slug)) continue;
      const savingRappen = before.totalRappen - after.totalRappen;
      if (savingRappen < SWAP_MIN_SAVING_RAPPEN || savingRappen <= (found?.savingRappen ?? 0)) continue;
      found = { from: swap.from.slug, to: swap.to.slug, savingRappen };
    }
    if (found) best.push(found);
  }
  return best.sort((a, b) => b.savingRappen - a.savingRappen);
}

/** Günstigste Teile aus `check.swap`, die den Befund beheben, ohne neue Probleme zu schaffen. */
export function fixSwaps(
  check: CheckResult,
  items: BuildItem[],
  entries: CatalogEntry[],
  shops: Shop[],
  favorite: FavoriteRule | null = null,
  variantId: string | null = null,
  options?: BuildOptions,
): SwapSuggestion[] {
  const lines = resolve(items, entries);
  if (!lines || !PROBLEMS.has(check.status)) return [];
  const fixes = fixesWith(check, lines, entries, pricing(shops, favorite, variantId), options);
  // Führt der gewählte Shop kein passendes Teil, hilft ein Vorschlag aus allen Shops mehr als keiner.
  return fixes.length > 0 || variantId === null
    ? fixes
    : fixesWith(check, lines, entries, pricing(shops, favorite, null), options);
}

function fixesWith(
  check: CheckResult,
  lines: Line[],
  entries: CatalogEntry[],
  basketOf: (lines: Line[]) => Basket,
  options?: BuildOptions,
): SwapSuggestion[] {
  const before = basketOf(lines);
  const checks = checksOf(lines, options);
  const fixes: SwapSuggestion[] = [];

  for (const category of check.swap ?? []) {
    let found: { swap: SwapSuggestion; unknownTotal: boolean; cost: number } | null = null;
    for (const swap of replacements(lines, entries, category)) {
      // Ohne Preis des bisherigen Teils gibt es keinen Preisunterschied.
      if (before.missingSlugs.includes(swap.from.slug)) continue;
      const results = checksOf(swap.lines, options);
      const target = results.find((result) => result.id === check.id);
      if ((target && PROBLEMS.has(target.status)) || isWorse(checks, results, PROBLEMS)) continue;
      const after = basketOf(swap.lines);
      if (after.missingSlugs.includes(swap.to.slug)) continue;

      // Bekannte Gesamtpreise gehen vor, sonst zählt der Warenwert.
      const unknownTotal = before.totalRappen === null || after.totalRappen === null;
      const cost = unknownTotal ? after.itemsRappen : after.totalRappen!;
      if (found && !(unknownTotal === found.unknownTotal ? cost < found.cost : found.unknownTotal)) continue;
      const savingRappen = unknownTotal ? before.itemsRappen - cost : before.totalRappen! - cost;
      found = { swap: { from: swap.from.slug, to: swap.to.slug, savingRappen }, unknownTotal, cost };
    }
    if (found) fixes.push(found.swap);
  }
  return fixes.slice(0, MAX_FIXES);
}
