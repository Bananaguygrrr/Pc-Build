import { COUNTRY } from "@/components/shared/offers";
import { getShopData } from "@/db/queries";

/** Ob es Shops ausserhalb der Schweiz gibt, für den Filter «Nur Shops aus der Schweiz». */
export async function GET() {
  const { shops } = await getShopData();
  return Response.json(
    { foreign: shops.some((shop) => shop.country !== COUNTRY) },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
