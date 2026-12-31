import type { HistoryPoint, Offer } from "./types";

export interface NormalizedOffer {
  offer: Offer;
  history: HistoryPoint[];
}

export interface PriceSource {
  id: string;
  permission: "granted" | "pending" | "denied";
  termsUrl: string | null;
  /** Wie lange Daten dieser Quelle gespeichert und gezeigt werden dürfen. `null` = unbeschränkt. */
  cacheLimitHours: number | null;
}

export interface PriceAdapter<Raw> {
  source: PriceSource;
  fetch(country: string): Promise<Raw[]>;
  normalize(raw: Raw): NormalizedOffer;
}
