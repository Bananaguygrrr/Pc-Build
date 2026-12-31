import { partName } from "@/components/shared/specs";
import { calculateBuild } from "@/domain/build-totals";
import type { ExportRow } from "@/domain/export";
import type { Basket, BasketLine, Part, Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";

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

/** Zeilen für Text- und CSV-Export. Der Versand einer Bestellung steht in ihrer ersten Zeile. */
export function exportRows(basket: Basket, shops: Shop[], parts: Map<string, Part>): ExportRow[] {
  const orders = ordersOf(basket, shops);
  return basket.lines.map(({ slug, quantity, offer }) => {
    const part = parts.get(slug)!;
    const order = orders.find((candidate) => candidate.shop.id === offer?.shopId);
    // Ist der Versand der Bestellung unbekannt, ist er es in jeder Zeile: 0 hiesse gratis.
    const rest = order?.shippingRappen === null ? null : 0;
    return {
      category: categoryNames[part.category],
      name: partName(part),
      quantity,
      shop: order?.shop.name ?? null,
      priceRappen: offer?.priceRappen ?? null,
      shippingRappen: order ? (order.lines[0]?.slug === slug ? order.shippingRappen : rest) : null,
      url: offer?.url ?? null,
      observedAt: offer?.observedAt ?? null,
    };
  });
}
