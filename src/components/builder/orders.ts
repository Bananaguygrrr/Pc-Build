import { calculateBuild } from "@/domain/build-totals";
import type { Basket, BasketLine, Shop } from "@/domain/types";

interface Order {
  shop: Shop;
  lines: (BasketLine & { offer: NonNullable<BasketLine["offer"]> })[];
  /** Versand dieser Bestellung. `null` = unbekannt. */
  shippingRappen: number | null;
}

/** Teilt einen Warenkorb in eine Bestellung pro Shop auf. */
export function ordersOf(basket: Basket, shops: Shop[]): Order[] {
  return shops.flatMap((shop) => {
    const lines = basket.lines.flatMap((line) =>
      line.offer?.shopId === shop.id ? [{ ...line, offer: line.offer }] : [],
    );
    if (lines.length === 0) return [];
    const single = lines.map(({ slug, quantity, offer }) => ({ slug, quantity, offers: [offer] }));
    return [{ shop, lines, shippingRappen: calculateBuild(single, shops, null).cheapestMix.shippingRappen }];
  });
}
