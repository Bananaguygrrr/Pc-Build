import { getPostalCodes } from "@/data/queries";

// Liefert immer die ganze Liste, damit nie eine PLZ an den Server geht.
export function GET() {
  return Response.json(getPostalCodes(), {
    headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
  });
}
