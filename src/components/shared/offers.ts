import type { RatedOffer } from "@/domain/types";

export const COUNTRY = "CH";
/** Feld im Kopf der Seite für Standort und Angebotsfilter, per `popoverTarget` zu öffnen. */
export const LOCATION_PANEL_ID = "standort-filter";

/** Günstigstes lieferbares Angebot einer gefilterten, bereits sortierten Liste. */
export function bestOffer(offers: RatedOffer[]): RatedOffer | null {
  return offers.find((offer) => offer.totalRappen !== null && offer.buyable) ?? null;
}
