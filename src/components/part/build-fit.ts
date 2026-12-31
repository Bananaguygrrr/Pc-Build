import { putPart, withParts } from "@/components/builder/items";
import { checkCompatibility } from "@/domain/compatibility";
import { MULTI_CATEGORIES, type BuildItem, type CheckStatus, type Part } from "@/domain/types";

const PROBLEMS: CheckStatus[] = ["incompatible", "warning", "unknown"];

/** Prüfungen zur Kategorie des Teils, wenn es so in den Build käme. */
export function fitChecks(items: BuildItem[], parts: Map<string, Part>, part: Part, replaces?: string) {
  const known = new Map(parts).set(part.slug, part);
  const build = withParts(putPart(items, known, part, replaces), known);
  const checks = checkCompatibility(build).filter((check) => check.categories.includes(part.category));
  const problems = checks.filter((check) => PROBLEMS.includes(check.status));
  return {
    problems,
    /** Nur wahr, wenn wirklich etwas mit einem anderen Teil geprüft wurde. */
    fits: problems.length === 0 && checks.some((check) => check.status === "compatible" && check.categories.length > 1),
  };
}

/** Das Teil, das beim Hinzufügen wegfällt. Bei RAM und SSD kommt das neue dazu. */
export function replacedPart(items: BuildItem[], parts: Map<string, Part>, part: Part): Part | undefined {
  if (MULTI_CATEGORIES.has(part.category) || items.some((item) => item.slug === part.slug)) return undefined;
  return items.map((item) => parts.get(item.slug)).find((other) => other?.category === part.category);
}
