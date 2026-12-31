import { COUNTRY } from "@/components/shared/offers";
import { getShopData } from "@/data/queries";

/** Welche Shop-Filter überhaupt etwas ausblenden. Ohne Wirkung zeigt die Website sie nicht. */
export function GET() {
  const { shops } = getShopData();
  return Response.json(
    {
      foreign: shops.some((shop) => shop.country !== COUNTRY),
      pickupOnly: shops.some((shop) => !shop.deliversTo.includes(COUNTRY)),
    },
    { headers: { "Cache-Control": "public, max-age=3600" } },
  );
}
