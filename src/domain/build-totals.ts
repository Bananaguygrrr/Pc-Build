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
  const buyable = offers.filter((offer) => offer.buyable);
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
 * Angebote, die nach der Lieblingsshop-Regel für ein Teil in Frage kommen: der Lieblingsshop, wenn er
 * höchstens um die Schwelle teurer ist als das günstigste Angebot, sonst nur Angebote, die mehr als die
 * Schwelle günstiger sind.
 */
function favoriteOffers({ offers, quantity }: Line, { shopId, thresholdRappen }: FavoriteRule): RatedOffer[] {
  const best = cheapest(offers, quantity);
  const own = cheapest(
    offers.filter((offer) => offer.shopId === shopId),
    quantity,
  );
  if (!best || !own || own.shippingRappen === null) return offers;
  const ownCost = singleCost(own, quantity);
  if (ownCost - singleCost(best, quantity) <= thresholdRappen) return [own];
  return offers.filter((offer) => ownCost - singleCost(offer, quantity) > thresholdRappen);
}

/** Höchster Versand der Positionen. `null`, wenn einer unbekannt ist. */
function highestFee(lines: BasketLine[]): number | null {
  const fees = lines.map((line) => line.offer!.shippingRappen);
  return fees.includes(null) ? null : Math.max(0, ...(fees as number[]));
}

function sumFees(fees: (number | null)[]): number | null {
  return fees.reduce<number | null>((sum, fee) => (sum === null || fee === null ? null : sum + fee), 0);
}

function groupBy(lines: BasketLine[], key: (offer: RatedOffer) => string): Map<string, BasketLine[]> {
  const groups = new Map<string, BasketLine[]>();
  for (const line of lines) {
    const id = key(line.offer!);
    groups.set(id, [...(groups.get(id) ?? []), line]);
  }
  return groups;
}

/**
 * Versand einer Bestellung bei einem Shop. Für dessen eigene Artikel: 0 ab der Freigrenze,
 * sonst der höchste Versand. Jeder Marktplatzhändler verschickt separat.
 */
function orderShipping(lines: BasketLine[], shop: Shop | undefined): number | null {
  const own = lines.filter((line) => !line.offer!.seller);
  const value = own.reduce((sum, l) => sum + l.offer!.priceRappen * l.quantity, 0);
  const freeFrom = shop?.freeShippingFromRappen ?? null;
  const sellers = groupBy(
    lines.filter((line) => line.offer!.seller),
    (offer) => offer.seller!,
  );
  return sumFees([
    freeFrom !== null && value >= freeFrom ? 0 : highestFee(own),
    ...[...sellers.values()].map(highestFee),
  ]);
}

function basket(lines: BasketLine[], shops: Shop[]): Basket {
  const bought = lines.filter((line) => line.offer);
  const itemsRappen = bought.reduce((sum, l) => sum + l.offer!.priceRappen * l.quantity, 0);
  const shippingRappen = sumFees(
    [...groupBy(bought, (offer) => offer.shopId)].map(([shopId, order]) =>
      orderShipping(order, shops.find((shop) => shop.id === shopId)),
    ),
  );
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

/** Warenkorb der Kaufvariante: «preferred», «mix» oder die Kennung eines Shops. Ohne Wahl gilt der Vorzug. */
export function variantBasket({ preferred, cheapestMix, singleShops }: BuildPrices, variantId: string | null): Basket {
  if (variantId === "mix") return cheapestMix;
  return singleShops.find(({ shopId }) => shopId === variantId) ?? preferred ?? cheapestMix;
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

  const preferred =
    favorite &&
    cheapestMix(
      lines.map((line) => ({ ...line, offers: favoriteOffers(line, favorite) })),
      shops,
    );

  return { cheapestMix: mix, singleShops, preferred };
}
