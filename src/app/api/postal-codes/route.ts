import { getPostalCodes } from "@/db/queries";

// Liefert immer die ganze Liste, damit nie eine PLZ an den Server geht.
export async function GET() {
  return Response.json(await getPostalCodes(), {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
