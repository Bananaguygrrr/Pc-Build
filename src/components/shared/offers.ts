import { isBuyable } from "@/domain/pricing";
import type { RatedOffer } from "@/domain/types";

export const COUNTRY = "CH";

/** Günstigstes lieferbares Angebot einer gefilterten, bereits sortierten Liste. */
export function bestOffer(offers: RatedOffer[]): RatedOffer | null {
  return offers.find((offer) => offer.totalRappen !== null && isBuyable(offer)) ?? null;
}
