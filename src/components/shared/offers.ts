import type { ListedOffer, Shop } from "@/domain/types";

/** Günstigstes lieferbares Angebot einer bereits sortierten Liste. */
export function bestOffer<T extends ListedOffer>(offers: T[]): T | null {
  return offers.find((offer) => offer.totalRappen !== null && offer.buyable) ?? null;
}

export function shopName(shops: Shop[], id: string): string {
  return shops.find((shop) => shop.id === id)?.name ?? id;
}
