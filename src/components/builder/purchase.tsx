import { ChevronDown } from "lucide-react";
import { useSyncExternalStore } from "react";
import { OfferLink } from "@/components/shared/offer-link";
import { RatingLabel, RatingReference } from "@/components/shared/rating";
import { partName } from "@/components/shared/specs";
import type { Basket, Part, Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { part as partTexts } from "@/i18n/de/part";
import { formatChf, formatDay } from "@/i18n/format";
import { DisclosureSummary } from "./disclosure";
import { ordersOf } from "./orders";
import { basketPrice, surcharge, type Variant } from "./view";

interface ListProps {
  variants: Variant[];
  selected: string;
  /** Günstigste Mischung, gegen die sich Aufpreise messen. */
  mix: Basket;
  parts: Map<string, Part>;
  shops: Shop[];
  /** Im Build fehlen Kategorien, jede Summe ist dann eine Teilsumme. */
  incomplete: boolean;
  onSelect: (id: string) => void;
}

/** Varianten, denen mehr fehlt als der günstigsten Mischung, stehen eingeklappt darunter. */
export function VariantList({ variants, selected, mix, parts, shops, incomplete, onSelect }: ListProps) {
  const short = variants.filter((variant) => variant.basket.missingSlugs.length > mix.missingSlugs.length);
  const full = variants.filter((variant) => !short.includes(variant));
  const row = (variant: Variant) => (
    <VariantRow
      key={variant.id}
      variant={variant}
      checked={variant.id === selected}
      mix={mix}
      parts={parts}
      shops={shops}
      incomplete={incomplete}
      onSelect={onSelect}
    />
  );

  return (
    <fieldset>
      <legend className="text-lg font-medium">{builder.variants}</legend>
      <div className="mt-2 divide-y divide-line border-y border-line">{full.map(row)}</div>
      {short.length > 0 && (
        <details className="group" open={short.some((variant) => variant.id === selected) || undefined}>
          <DisclosureSummary>{builder.partialVariants(short.length)}</DisclosureSummary>
          <div className="divide-y divide-line border-y border-line">{short.map(row)}</div>
        </details>
      )}
    </fieldset>
  );
}

interface RowProps {
  variant: Variant;
  checked: boolean;
  mix: Basket;
  parts: Map<string, Part>;
  shops: Shop[];
  incomplete: boolean;
  onSelect: (id: string) => void;
}

function VariantRow({ variant: { id, label, basket }, checked, mix, parts, shops, incomplete, onSelect }: RowProps) {
  const price = basketPrice(basket, incomplete);
  const missing = basket.missingSlugs.length;
  const extra = surcharge(basket, mix);
  return (
    <label className="flex min-h-11 items-start gap-3 py-2 text-sm has-checked:bg-raised">
      <input
        type="radio"
        name="variant"
        className="mt-0.5 ml-1 size-4 shrink-0 accent-accent"
        checked={checked}
        onChange={() => onSelect(id)}
      />
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        <span className="block text-ink-3">
          {missing
            ? `${builder.partsOf(basket.lines.length - missing, basket.lines.length)} · ${builder.without(
                basket.missingSlugs.map((slug) => categoryNames[parts.get(slug)!.category]).join(", "),
              )}`
            : builder.shopCount(ordersOf(basket, shops).length)}
        </span>
      </span>
      <span className="shrink-0 pr-1 text-right">
        {/* Eine Teilsumme darf nie wie ein Gesamtpreis aussehen. */}
        {price?.partial && <span className="block text-xs text-fair">{builder.priceLabels.partial}</span>}
        <span className={`block ${missing || !price ? "text-ink-3" : "font-medium"}`}>
          {price ? formatChf(price.rappen) : builder.noAmount}
        </span>
        {price && !price.withShipping && <span className="block text-xs text-ink-3">{partTexts.withoutShipping}</span>}
        {extra !== null && extra > 0 && (
          <span className="block text-xs text-ink-3">{builder.costs(formatChf(extra))}</span>
        )}
      </span>
    </label>
  );
}

const WIDE = "(min-width: 64rem)";

/** Ob die Seite zweispaltig ist. */
function useWide(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", listener);
      return () => query.removeEventListener("change", listener);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
}

/** Die Bestellungen der gewählten Variante, je Shop eine. Auf dem Handy zugeklappt. */
export function OrderList({ basket, shops, parts }: { basket: Basket; shops: Shop[]; parts: Map<string, Part> }) {
  const wide = useWide();
  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="text-lg font-medium">
        {builder.whereToBuy}
      </h2>
      <div className="mt-2 divide-y divide-line border-y border-line">
        {ordersOf(basket, shops).map(({ shop, lines, shippingRappen }) => {
          const days = [...new Set(lines.map(({ offer }) => formatDay(offer.observedAt)))];
          const goods = lines.reduce((sum, { offer, quantity }) => sum + offer.priceRappen * quantity, 0);
          return (
            <details key={shop.id} open={wide || undefined} className="group">
              <summary className="flex list-none gap-3 py-2 [&::-webkit-details-marker]:hidden">
                <ChevronDown
                  aria-hidden
                  size={16}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-ink-3 transition-transform group-open:rotate-180"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-4 text-sm font-medium">
                    <span>{shop.name}</span>
                    <span>{formatChf(goods + (shippingRappen ?? 0))}</span>
                  </span>
                  <span className="block text-xs text-ink-3">
                    {lines.map(({ slug }) => categoryNames[parts.get(slug)!.category]).join(", ")}
                  </span>
                  <span className="block text-xs text-ink-3">
                    {shippingRappen === null
                      ? partTexts.shippingUnknown
                      : shippingRappen === 0
                        ? partTexts.freeShipping
                        : partTexts.shipping(formatChf(shippingRappen))}
                    {days.length === 1 && ` · ${partTexts.asOf(days[0]!)}`}
                  </span>
                </span>
              </summary>
              <ul className="divide-y divide-line border-t border-line pl-7">
                {lines.map(({ slug, quantity, offer }) => {
                  const name = partName(parts.get(slug)!);
                  const note = [
                    offer.seller && partTexts.seller(offer.seller),
                    days.length > 1 && partTexts.asOf(formatDay(offer.observedAt)),
                  ].filter(Boolean);
                  return (
                    <li key={slug} className="py-2 text-sm">
                      <div className="flex justify-between gap-4">
                        <span className="min-w-0">{name}</span>
                        <span className="shrink-0 text-right">
                          {formatChf(offer.priceRappen * quantity)}
                          {quantity > 1 && (
                            <span className="block text-xs text-ink-3">
                              {builder.unitPrice(quantity, formatChf(offer.priceRappen))}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3">
                        <RatingLabel rating={offer.rating} />
                        <RatingReference rating={offer.rating} />
                        <span className="ml-auto">
                          <OfferLink
                            offer={offer}
                            shop={shop.name}
                            name={name}
                            className="link inline-flex min-h-11 items-center gap-1"
                          />
                        </span>
                      </div>
                      {note.length > 0 && <p className="text-xs text-ink-3">{note.join(" · ")}</p>}
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>
      {basket.missingSlugs.length > 0 && (
        <p className="mt-2 text-sm text-fair">
          {builder.without(basket.missingSlugs.map((slug) => partName(parts.get(slug)!)).join(", "))}
        </p>
      )}
    </section>
  );
}
