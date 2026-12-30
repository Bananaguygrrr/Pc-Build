import { isBuyable } from "./pricing";
import type { Basket, BasketLine, BuildPrices, FavoriteRule, RatedOffer, Shop } from "./types";

interface Line {
  slug: string;
  quantity: number;
  offers: RatedOffer[];
}

/** Obergrenze der Suche, damit sie auch bei lauter gleichen Preisen sofort endet. */
const SEARCH_LIMIT = 200_000;

/** Kaufbare Angebote; solche ohne bekannten Versand nur, wenn es keine anderen gibt. */
function candidates(offers: RatedOffer[]): RatedOffer[] {
  const buyable = offers.filter(isBuyable);
  const known = buyable.filter((offer) => offer.shippingRappen !== null);
  return known.length > 0 ? known : buyable;
}

/** Kosten eines Teils, wenn man es einzeln bestellt. */
function singleCost(offer: RatedOffer, quantity: number): number {
  return offer.priceRappen * quantity + (offer.shippingRappen ?? 0);
}

function cheapest(offers: RatedOffer[], quantity: number): RatedOffer | null {
  return (
    [...candidates(offers)].sort((a, b) => singleCost(a, quantity) - singleCost(b, quantity))[0] ??
    null
  );
}

/**
 * Versand einer Bestellung bei einem Shop: 0 ab der Freigrenze, sonst der höchste
 * Versand der enthaltenen Teile. `null`, wenn einer davon unbekannt ist.
 */
function orderShipping(lines: BasketLine[], shop: Shop | undefined): number | null {
  const value = lines.reduce((sum, l) => sum + l.offer!.priceRappen * l.quantity, 0);
  const freeFrom = shop?.freeShippingFromRappen ?? null;
  if (freeFrom !== null && value >= freeFrom) return 0;
  const fees = lines.map((line) => line.offer!.shippingRappen);
  return fees.includes(null) ? null : Math.max(...(fees as number[]));
}

function basket(lines: BasketLine[], shops: Shop[]): Basket {
  const orders = new Map<string, BasketLine[]>();
  let itemsRappen = 0;
  for (const line of lines) {
    if (!line.offer) continue;
    itemsRappen += line.offer.priceRappen * line.quantity;
    orders.set(line.offer.shopId, [...(orders.get(line.offer.shopId) ?? []), line]);
  }
  let shippingRappen: number | null = 0;
  for (const [shopId, order] of orders) {
    const fee = orderShipping(order, shops.find((shop) => shop.id === shopId));
    shippingRappen = fee === null || shippingRappen === null ? null : shippingRappen + fee;
  }
  return {
    lines,
    itemsRappen,
    shippingRappen,
    totalRappen: shippingRappen === null ? null : itemsRappen + shippingRappen,
    missingSlugs: lines.filter((line) => !line.offer).map((line) => line.slug),
  };
}

/**
 * Günstigste Mischung inklusive Bündelung: probiert die Angebote aller Teile durch,
 * günstigste zuerst, und bricht Zweige ab, deren Warenwert allein schon zu hoch ist.
 */
function cheapestMix(lines: Line[], shops: Shop[]): Basket {
  const options = lines.map((line) =>
    candidates(line.offers).sort((a, b) => a.priceRappen - b.priceRappen),
  );
  // Mindestwarenwert ab Position i.
  const rest = new Array<number>(lines.length + 1).fill(0);
  for (let i = lines.length - 1; i >= 0; i--) {
    rest[i] = rest[i + 1]! + (options[i]![0]?.priceRappen ?? 0) * lines[i]!.quantity;
  }

  // Unbekannter Versand zählt nur bei der Suche nicht, die Summe bleibt unbekannt.
  const score = (b: Basket) => b.totalRappen ?? b.itemsRappen;
  let best = basket(
    lines.map(({ slug, quantity, offers }) => ({ slug, quantity, offer: cheapest(offers, quantity) })),
    shops,
  );
  let visited = 0;
  const chosen: BasketLine[] = [];

  const search = (i: number, items: number) => {
    if (++visited > SEARCH_LIMIT || items + rest[i]! >= score(best)) return;
    const line = lines[i];
    if (!line) {
      const found = basket([...chosen], shops);
      if (score(found) < score(best)) best = found;
      return;
    }
    const { slug, quantity } = line;
    for (const offer of options[i]!.length > 0 ? options[i]! : [null]) {
      chosen[i] = { slug, quantity, offer };
      search(i + 1, items + (offer?.priceRappen ?? 0) * quantity);
    }
  };
  search(0, 0);
  return best;
}

/** Rechnet die Summen eines Builds. Die Angebote sind bereits nach Filtern ausgewählt. */
export function calculateBuild(
  lines: Line[],
  shops: Shop[],
  favorite: FavoriteRule | null,
): BuildPrices {
  const mix = cheapestMix(lines, shops);

  const singleShops = shops
    .map((shop) => ({
      shopId: shop.id,
      ...basket(
        lines.map(({ slug, quantity, offers }) => ({
          slug,
          quantity,
          offer: cheapest(
            offers.filter((offer) => offer.shopId === shop.id),
            quantity,
          ),
        })),
        shops,
      ),
    }))
    .filter((b) => b.lines.some((line) => line.offer))
    .sort(
      (a, b) =>
        a.missingSlugs.length - b.missingSlugs.length ||
        (a.totalRappen ?? Infinity) - (b.totalRappen ?? Infinity),
    );

  // Lieblingsshop je Teil, wenn er höchstens um die Schwelle teurer ist als das günstigste Angebot.
  const preferred =
    favorite &&
    basket(
      lines.map(({ slug, quantity, offers }, i) => {
        const best = cheapest(offers, quantity);
        const own = cheapest(
          offers.filter((offer) => offer.shopId === favorite.shopId),
          quantity,
        );
        const takeOwn =
          best &&
          own &&
          own.shippingRappen !== null &&
          singleCost(own, quantity) - singleCost(best, quantity) <= favorite.thresholdRappen;
        return { slug, quantity, offer: takeOwn ? own : mix.lines[i]!.offer };
      }),
      shops,
    );

  return { cheapestMix: mix, singleShops, preferred };
}
