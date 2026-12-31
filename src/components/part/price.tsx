import { RatingLabel, RatingReference } from "@/components/shared/rating";
import { shopName } from "@/components/shared/offers";
import type { RatedOffer, Shop } from "@/domain/types";
import { part as t } from "@/i18n/de/part";
import { formatChf } from "@/i18n/format";

/** Günstigster Gesamtpreis mit Shop. `filtered`: Standortfilter haben Angebote ausgeschlossen. */
export function BestPrice({ offer, shops, filtered }: { offer: RatedOffer | null; shops: Shop[]; filtered: boolean }) {
  if (offer?.totalRappen == null) return <p className="text-sm text-ink-3">{filtered ? t.noFilteredOffer : t.noOffer}</p>;
  return (
    <>
      <p className="font-medium">{formatChf(offer.totalRappen)}</p>
      <p className="text-sm text-ink-3">
        {t.at(shopName(shops, offer.shopId))}
        {offer.seller && ` (${t.marketplace})`}
      </p>
    </>
  );
}

/** Preisampel und der übliche Preis, mit dem sie verglichen hat. */
export function PriceRating({ offer }: { offer: RatedOffer }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3">
      <RatingLabel rating={offer.rating} />
      <RatingReference rating={offer.rating} />
    </p>
  );
}
