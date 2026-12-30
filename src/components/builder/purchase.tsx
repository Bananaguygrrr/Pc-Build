import { OfferLink } from "@/components/shared/offer-link";
import { RatingLabel } from "@/components/shared/rating";
import { partName } from "@/components/shared/specs";
import type { Basket, BuildPrices, FavoriteRule, Part, Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { part as partTexts } from "@/i18n/de/part";
import { formatChf, formatDay } from "@/i18n/format";
import { ordersOf } from "./orders";

interface Variant {
  id: string;
  label: string;
  basket: Basket;
}

export function variantsOf(prices: BuildPrices, shops: Shop[], favorite: FavoriteRule | null): Variant[] {
  const shopName = (id: string) => shops.find((shop) => shop.id === id)?.name ?? id;
  return [
    ...(favorite && prices.preferred
      ? [{ id: "preferred", label: builder.preferred(shopName(favorite.shopId)), basket: prices.preferred }]
      : []),
    { id: "mix", label: builder.cheapestMix, basket: prices.cheapestMix },
    ...prices.singleShops.map((basket) => ({
      id: basket.shopId,
      label: builder.onlyShop(shopName(basket.shopId)),
      basket,
    })),
  ];
}

export const isPriced = (basket: Basket) => basket.lines.some((line) => line.offer);

/** Gesamtpreis, oder der Warenwert, solange der Versand unbekannt ist. */
export const basketAmount = (basket: Basket) =>
  isPriced(basket) ? formatChf(basket.totalRappen ?? basket.itemsRappen) : builder.noAmount;

export function VariantList({
  variants,
  selected,
  parts,
  shops,
  onSelect,
}: {
  variants: Variant[];
  selected: string;
  parts: Map<string, Part>;
  shops: Shop[];
  onSelect: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{builder.variants}</legend>
      <div className="mt-2 divide-y divide-line border-y border-line">
        {variants.map(({ id, label, basket }) => (
          <label key={id} className="flex min-h-11 items-start gap-3 py-2 text-sm has-checked:bg-raised">
            <input
              type="radio"
              name="variant"
              className="mt-0.5 ml-1 size-4 shrink-0 accent-accent"
              checked={id === selected}
              onChange={() => onSelect(id)}
            />
            <span className="min-w-0 flex-1">
              <span className="block">{label}</span>
              {basket.missingSlugs.length > 0 ? (
                <span className="block text-ink-3">
                  {builder.missing(
                    basket.missingSlugs.map((slug) => categoryNames[parts.get(slug)!.category]).join(", "),
                  )}
                </span>
              ) : (
                <span className="block text-ink-3">{builder.shopCount(ordersOf(basket, shops).length)}</span>
              )}
            </span>
            <span className={`pr-1 text-right ${basket.missingSlugs.length > 0 ? "text-ink-3" : "font-medium"}`}>
              {basketAmount(basket)}
              {basket.totalRappen === null && <span className="block text-xs">{partTexts.withoutShipping}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function OrderList({ basket, shops, parts }: { basket: Basket; shops: Shop[]; parts: Map<string, Part> }) {
  return (
    <section aria-labelledby="orders-title" className="space-y-4">
      <h3 id="orders-title" className="text-sm font-medium">
        {builder.whereToBuy}
      </h3>
      {ordersOf(basket, shops).map(({ shop, lines, shippingRappen }) => (
        <div key={shop.id}>
          <h4 className="flex justify-between gap-4 text-sm font-medium">
            <span>{shop.name}</span>
            <span className="font-normal text-ink-3">
              {shippingRappen === null
                ? partTexts.shippingUnknown
                : shippingRappen === 0
                  ? partTexts.freeShipping
                  : partTexts.shipping(formatChf(shippingRappen))}
            </span>
          </h4>
          <ul className="mt-1 divide-y divide-line">
            {lines.map(({ slug, quantity, offer }) => {
              const name = partName(parts.get(slug)!);
              return (
                <li key={slug} className="py-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span>
                      {quantity > 1 && `${quantity} × `}
                      {name}
                    </span>
                    <span className="shrink-0">{formatChf(offer.priceRappen * quantity)}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-4">
                    <RatingLabel rating={offer.rating} />
                    <OfferLink offer={offer} shop={shop.name} name={name} className="link inline-flex min-h-11 items-center gap-1" />
                  </div>
                  <p className="text-xs text-ink-3">
                    {offer.seller && `${partTexts.seller(offer.seller)} · `}
                    {partTexts.asOf(formatDay(offer.observedAt))}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
