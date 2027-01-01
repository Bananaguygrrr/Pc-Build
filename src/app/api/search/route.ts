import { z } from "zod";
import { searchParts } from "@/data/queries";
import { readCatalogState } from "@/domain/catalog";
import { decodeBuild } from "@/domain/share-decode";

/** Höchstzahl an Teilen in einer Antwort, die Teileauswahl lädt in Schritten nach. */
const MAX_RESULTS = 400;

const slug = z.string().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const options = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_RESULTS),
  replaces: slug.optional(),
  compatibleOnly: z.enum(["1"]).optional(),
});

/** Suche und Filter wie in der Adresse des Katalogs, dazu für «passt zum Build» dessen Teilen-Code. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const parsed = options.safeParse({
    limit: params.get("n"),
    replaces: params.get("ersetzt") ?? undefined,
    compatibleOnly: params.get("passend") ?? undefined,
  });
  const build = params.get("build");
  const items = build ? decodeBuild(build) : null;
  if (!parsed.success || (build && !items)) return new Response(null, { status: 400 });

  const { limit, replaces, compatibleOnly } = parsed.data;
  const state = readCatalogState(params);
  const result = searchParts({
    ...state,
    fit: items ? { items, replaces, only: compatibleOnly === "1" } : undefined,
    offset: 0,
    limit,
  });
  return Response.json(result, { headers: { "Cache-Control": "public, max-age=60" } });
}
