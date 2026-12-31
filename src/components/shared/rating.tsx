import { CircleDashed, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { Rating, RatingColor } from "@/domain/types";
import { part } from "@/i18n/de/part";
import { formatChf } from "@/i18n/format";

const styles = {
  green: { Icon: TrendingDown, color: "text-good" },
  yellow: { Icon: Minus, color: "text-fair" },
  red: { Icon: TrendingUp, color: "text-high" },
  gray: { Icon: CircleDashed, color: "text-none" },
} satisfies Record<RatingColor, unknown>;

export function RatingLabel({ rating }: { rating: Pick<Rating, "color" | "provisional"> }) {
  const { Icon, color } = styles[rating.color];
  return (
    <span className="inline-flex items-start gap-2 text-sm font-medium">
      <Icon aria-hidden size={16} strokeWidth={1.5} className={`mt-0.5 shrink-0 ${color}`} />
      <span>
        {part.rating[rating.color]}
        {rating.provisional && <span className="font-normal text-ink-3"> ({part.provisional})</span>}
      </span>
    </span>
  );
}

/** Der übliche Preis, mit dem die Ampel verglichen hat. */
export function RatingReference({ rating }: { rating: Pick<Rating, "reference"> }) {
  if (!rating.reference) return null;
  return (
    <span className="text-xs text-ink-3">
      {part.reference(formatChf(rating.reference.rappen), rating.reference.days)}
    </span>
  );
}
