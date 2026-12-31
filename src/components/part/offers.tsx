"use client";

import { LocationSummary } from "@/components/location/location-summary";
import { useSettings } from "@/components/settings";
import { OfferLink } from "@/components/shared/offer-link";
import { COUNTRY, bestOffer, shopName } from "@/components/shared/offers";
import { RatingLabel, RatingReference } from "@/components/shared/rating";
import { filterOffers, nearestBranch } from "@/domain/location";
import type { Branch, CatalogEntry, RatedOffer, Shop, UserLocation } from "@/domain/types";
import { DEMO_SHOP } from "@/config/pricing";
import { part as t } from "@/i18n/de/part";
import { ratingTexts } from "@/i18n/de/pricing";
import { formatChf, formatDateTime } from "@/i18n/format";

const kilometres = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 1 });

function pickupText(offer: RatedOffer, branches: Branch[], location: UserLocation | null): string {
  if (offer.pickup === false) return t.deliveryOnly;
  const nearest = location && nearestBranch(branches.filter((b) => b.pickup), offer.shopId, location);
  const confirmed = offer.pickup === true;
  if (!nearest) return confirmed ? t.pickupPossible : t.pickupUnconfirmed;
  const text = confirmed ? t.pickupAt : t.pickupUnconfirmedAt;
  return text(nearest.branch.name, kilometres.format(nearest.km));
}

interface Props {
  entry: CatalogEntry;
  name: string;
  shops: Shop[];
  branches: Branch[];
}

export function Offers({ entry, name, shops, branches }: Props) {
  const { filters, location } = useSettings();
  const offers = filterOffers(entry.offers, filters, { shops, branches, location, country: COUNTRY });
  const best = bestOffer(offers);
  const notListed = shops.filter(
    (shop) => shop.id !== DEMO_SHOP && !entry.offers.some((offer) => offer.shopId === shop.id),
  );
  const empty =
    entry.offers.length === 0 ? t.noOffers : offers.length === 0 ? t.noFilteredOffers : null;
  // Gilt ein Stand für alle Angebote, steht er einmal oben.
  const times = new Set(offers.map((offer) => formatDateTime(offer.rating.asOf)));
  const sharedTime = times.size === 1 ? [...times][0] : undefined;

  return (
    <section aria-labelledby="offers-title">
      <h2 id="offers-title" className="text-lg font-medium">
        {t.offers}
      </h2>
      {sharedTime && <p className="text-sm text-ink-3">{t.asOf(sharedTime)}</p>}
      <div className="border-b border-line pb-1">
        <LocationSummary />
      </div>
      {empty && <p className="mt-4 text-sm text-ink-2">{empty}</p>}
      {!empty && !best && <p className="mt-4 text-sm text-fair">{t.noneDeliverable}</p>}

      <ul className="divide-y divide-line">
        {offers.map((offer) => {
          const shop = shopName(shops, offer.shopId);
          const isBest = offer.id === best?.id;
          return (
            <li key={offer.id} className={`py-4 ${isBest ? "-mx-3 rounded-panel bg-surface px-3" : ""}`}>
              {isBest && (
                <p className="mb-1 text-xs font-medium text-ink-2">
                  {offer.id === entry.cheapestOfferId ? t.cheapest : t.cheapestFiltered}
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
                  <p className="text-sm text-ink-3">{pickupText(offer, branches, location)}</p>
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
                      <p className="text-sm text-ink-3">{t.itemPrice(formatChf(offer.priceRappen))}</p>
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
                    <RatingReference rating={offer.rating} />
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
