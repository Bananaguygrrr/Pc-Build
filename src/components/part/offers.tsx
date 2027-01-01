"use client";

import { OfferLink } from "@/components/shared/offer-link";
import { bestOffer, shopName } from "@/components/shared/offers";
import { RatingLabel, RatingReference } from "@/components/shared/rating";
import type { CatalogEntry, Shop } from "@/domain/types";
import { DEMO_SHOP } from "@/config/pricing";
import { part as t } from "@/i18n/de/part";
import { ratingTexts } from "@/i18n/de/pricing";
import { formatChf, formatDateTime } from "@/i18n/format";

interface Props {
  entry: CatalogEntry;
  name: string;
  shops: Shop[];
}

export function Offers({ entry, name, shops }: Props) {
  const { offers } = entry;
  const best = bestOffer(offers);
  const notListed = shops.filter(
    (shop) => shop.id !== DEMO_SHOP && !entry.offers.some((offer) => offer.shopId === shop.id),
  );
  // Gilt ein Stand für alle Angebote, steht er einmal oben.
  const times = new Set(offers.map((offer) => formatDateTime(offer.rating.asOf)));
  const sharedTime = times.size === 1 ? [...times][0] : undefined;
  // Den üblichen Preis des besten Angebots zeigt schon der Seitenkopf, hier steht er nur, wo er abweicht.
  const shownAbove = JSON.stringify(best?.rating.reference);

  return (
    <section aria-labelledby="offers-title">
      <h2 id="offers-title" className="text-lg font-medium">
        {t.offers}
      </h2>
      {sharedTime && <p className="text-sm text-ink-3">{t.asOf(sharedTime)}</p>}
      {offers.length === 0 && <p className="mt-4 text-sm text-ink-2">{t.noOffers}</p>}
      {offers.length > 0 && !best && <p className="mt-4 text-sm text-fair">{t.noneDeliverable}</p>}

      <ul className="mt-2 divide-y divide-line border-t border-line">
        {offers.map((offer) => {
          const shop = shopName(shops, offer.shopId);
          const isBest = offer.id === best?.id;
          return (
            <li key={offer.id} className={`py-4 ${isBest ? "-mx-3 rounded-panel bg-surface px-3" : ""}`}>
              {isBest && (
                <p className="mb-1 text-xs font-medium text-ink-2">
                  {t.cheapest}
                </p>
              )}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-medium">{shop}</h3>
                  {offer.seller && <p className="text-sm text-ink-2">{t.seller(offer.seller)}</p>}
                  <p className="text-sm text-ink-2">
                    {offer.availability === "unavailable"
                      ? t.availability.unavailable
                      : (offer.deliveryNote ?? t.availability[offer.availability])}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-xl font-medium">{formatChf(offer.totalRappen ?? offer.priceRappen)}</p>
                  {offer.shippingRappen === null ? (
                    <>
                      <p className="text-sm text-fair">{t.shippingUnknown}</p>
                      <p className="text-xs text-ink-3">{t.withoutShipping}</p>
                    </>
                  ) : (
                    <>
                      {/* Ohne Versandkosten ist der Gesamtpreis schon der Artikelpreis. */}
                      {offer.shippingRappen > 0 && <p className="text-sm text-ink-3">{t.itemPrice(formatChf(offer.priceRappen))}</p>}
                      <p className="text-sm text-ink-3">
                        {offer.shippingRappen === 0 ? t.freeShipping : t.shipping(formatChf(offer.shippingRappen))}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div>
                  <p className="flex flex-wrap items-center gap-x-3">
                    <RatingLabel rating={offer.rating} />
                    {JSON.stringify(offer.rating.reference) !== shownAbove && <RatingReference rating={offer.rating} />}
                  </p>
                  {/* «Nahe am üblichen Preis» wiederholt nur die Ampel und den üblichen Preis. */}
                  {offer.rating.reason !== ratingTexts.usual && (
                    <p className="max-w-md text-sm text-ink-2">{offer.rating.reason}</p>
                  )}
                  {!sharedTime && <p className="text-xs text-ink-3">{t.asOf(formatDateTime(offer.rating.asOf))}</p>}
                </div>
                <OfferLink offer={offer} shop={shop} name={name} className="btn" />
              </div>
            </li>
          );
        })}
      </ul>
      {notListed.length > 0 && (
        <p className="border-t border-line pt-3 text-sm text-ink-3">
          {t.notListed(notListed.map((shop) => shop.name).join(", "))}
        </p>
      )}
    </section>
  );
}
