import { z } from "zod";
import { VERSION, VERTICAL } from "./share";
import type { BuildItem } from "./types";

// Eigenes Modul, damit die Prüfbibliothek nur auf dem Server liegt.
/** Reicht für 16 Teile mit den längsten Slugs (80 Zeichen) samt Mengen. */
const MAX_LENGTH = 1500;
const MAX_ITEMS = 16;
const MAX_QUANTITY = 16;

const itemsSchema = z
  .array(
    z.strictObject({
      slug: z
        .string()
        .max(80)
        .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      quantity: z.int().min(1).max(MAX_QUANTITY),
    }),
  )
  .min(1)
  .max(MAX_ITEMS)
  .refine((items) => new Set(items.map((item) => item.slug)).size === items.length);

export function decodeBuild(param: string): BuildItem[] | null {
  if (param.length > MAX_LENGTH) return null;
  const [version, ...parts] = param.split("~");
  if (version !== VERSION) return null;
  const items = parts.filter((part) => part !== VERTICAL).map((part) => {
    const [slug, quantity, ...rest] = part.split("*");
    if (rest.length > 0) return null;
    return { slug, quantity: quantity === undefined ? 1 : /^\d+$/.test(quantity) ? Number(quantity) : null };
  });
  const result = itemsSchema.safeParse(items);
  return result.success ? result.data : null;
}

/** Steht die Grafikkarte im geteilten Build hochkant? */
export const isVertical = (param: string): boolean => param.split("~").includes(VERTICAL);
