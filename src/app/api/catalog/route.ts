import { z } from "zod";
import { getEntries } from "@/db/queries";
import { CATEGORIES } from "@/domain/types";

const query = z
  .object({
    categories: z.array(z.enum(CATEGORIES)).max(CATEGORIES.length),
    slugs: z.array(z.string().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)).max(32),
  })
  .refine(({ categories, slugs }) => categories.length + slugs.length > 0);

/** Teile mit bewerteten Angeboten, für Ansichten, die erst im Browser wissen, was sie brauchen. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse({ categories: params.getAll("category"), slugs: params.getAll("slug") });
  if (!parsed.success) return new Response(null, { status: 400 });
  return Response.json(await getEntries(parsed.data), { headers: { "Cache-Control": "public, max-age=60" } });
}
