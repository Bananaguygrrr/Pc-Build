import { DEMO_SHOP } from "@/config/pricing";
import type { Shop } from "@/domain/types";

function shop(
  id: string,
  name: string,
  website: string,
  shippingRappen: number,
  freeShippingFromRappen: number | null,
): Shop {
  return {
    id,
    name,
    country: "CH",
    deliversTo: ["CH"],
    website,
    shippingRappen,
    freeShippingFromRappen,
    dataSource: "Preisliste vom 30.12.2026",
  };
}

export const shops: Shop[] = [
  shop("galaxus", "Galaxus", "https://www.galaxus.ch", 490, 5000),
  shop("digitec", "Digitec", "https://www.digitec.ch", 490, 5000),
  shop("brack", "Brack", "https://www.brack.ch", 590, 5000),
  shop("interdiscount", "Interdiscount", "https://www.interdiscount.ch", 795, 4900),
  shop("mediamarkt", "MediaMarkt", "https://www.mediamarkt.ch", 600, 5000),
  // Erfundener Shop, nur um die Erkennung auffälliger Rabatte zu zeigen.
  shop(DEMO_SHOP, "Pixelgipfel (Demo)", "https://pixelgipfel.example", 900, null),
];
