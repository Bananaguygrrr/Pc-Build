import { MULTI_CATEGORIES, type BuildItem, type Category, type Part } from "@/domain/types";

export const MAX_QUANTITY = 8;

/**
 * Legt `part` in den Build. `replaces` nennt das Teil, das es ablöst. Ohne Angabe ersetzt
 * ein Teil das vorhandene seiner Kategorie, ausser die Kategorie erlaubt mehrere.
 */
export function putPart(items: BuildItem[], parts: Map<string, Part>, part: Part, replaces?: string): BuildItem[] {
  if (items.some((item) => item.slug === part.slug)) {
    return replaces && replaces !== part.slug ? items.filter((item) => item.slug !== replaces) : items;
  }
  const outgoing =
    replaces ??
    (MULTI_CATEGORIES.has(part.category)
      ? undefined
      : items.find((item) => parts.get(item.slug)?.category === part.category)?.slug);
  if (outgoing === undefined) return [...items, { slug: part.slug, quantity: 1 }];
  return items.map((item) =>
    item.slug === outgoing
      ? { slug: part.slug, quantity: MULTI_CATEGORIES.has(part.category) ? item.quantity : 1 }
      : item,
  );
}

export function removePart(items: BuildItem[], slug: string): BuildItem[] {
  return items.filter((item) => item.slug !== slug);
}

export function setQuantity(items: BuildItem[], slug: string, quantity: number): BuildItem[] {
  const clamped = Math.min(MAX_QUANTITY, Math.max(1, quantity));
  return items.map((item) => (item.slug === slug ? { slug, quantity: clamped } : item));
}

export function sameBuild(a: BuildItem[], b: BuildItem[]): boolean {
  const key = (items: BuildItem[]) =>
    items
      .map((item) => `${item.slug}:${item.quantity}`)
      .sort()
      .join();
  return key(a) === key(b);
}

export function withParts(items: BuildItem[], parts: Map<string, Part>): { part: Part; quantity: number }[] {
  return items.flatMap((item) => {
    const part = parts.get(item.slug);
    return part ? [{ part, quantity: item.quantity }] : [];
  });
}

/** Ein Build von aussen (Link): nur bekannte Teile, je Einzel-Kategorie das erste, Mengen begrenzt. */
export function normalizeBuild(items: BuildItem[], parts: Map<string, Part>): BuildItem[] {
  const single = new Set<Category>();
  return items.flatMap(({ slug, quantity }) => {
    const part = parts.get(slug);
    if (!part) return [];
    if (MULTI_CATEGORIES.has(part.category)) return [{ slug, quantity: Math.min(quantity, MAX_QUANTITY) }];
    if (single.has(part.category)) return [];
    single.add(part.category);
    return [{ slug, quantity: 1 }];
  });
}
