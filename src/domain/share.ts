import { z } from "zod";
import type { BuildItem } from "./types";

// Format von Version 1: «1~slug~slug*2». Alle Zeichen bleiben in der URL unkodiert.
const VERSION = "1";
const MAX_LENGTH = 1000;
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

export function encodeBuild(items: BuildItem[]): string {
  const parts = items.map(({ slug, quantity }) => (quantity === 1 ? slug : `${slug}*${quantity}`));
  return [VERSION, ...parts].join("~");
}

export function decodeBuild(param: string): BuildItem[] | null {
  if (param.length > MAX_LENGTH) return null;
  const [version, ...parts] = param.split("~");
  if (version !== VERSION) return null;
  const items = parts.map((part) => {
    const [slug, quantity, ...rest] = part.split("*");
    if (rest.length > 0) return null;
    return { slug, quantity: quantity === undefined ? 1 : /^\d+$/.test(quantity) ? Number(quantity) : null };
  });
  const result = itemsSchema.safeParse(items);
  return result.success ? result.data : null;
}
