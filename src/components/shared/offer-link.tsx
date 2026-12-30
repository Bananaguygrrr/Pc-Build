import { ExternalLink } from "lucide-react";
import type { Offer } from "@/domain/types";
import { part } from "@/i18n/de/part";

/** Link zum Shop, bei Affiliate-Links direkt gekennzeichnet. */
export function OfferLink({ offer, shop, name, className }: { offer: Offer; shop: string; name: string; className: string }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <a
        href={offer.url}
        target="_blank"
        rel={offer.affiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
        aria-label={part.toShopLabel(shop, name)}
        className={className}
      >
        {part.toShop}
        <ExternalLink aria-hidden size={16} strokeWidth={1.5} />
      </a>
      {offer.affiliate && <span className="text-xs text-ink-3">{part.affiliate}</span>}
    </span>
  );
}
