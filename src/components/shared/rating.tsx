import { CircleDashed, Minus, TrendingDown, TrendingUp } from "lucide-react";
import type { Rating, RatingColor } from "@/domain/types";
import { part } from "@/i18n/de/part";

const styles = {
  green: { Icon: TrendingDown, color: "text-good" },
  yellow: { Icon: Minus, color: "text-fair" },
  red: { Icon: TrendingUp, color: "text-high" },
  gray: { Icon: CircleDashed, color: "text-none" },
} satisfies Record<RatingColor, unknown>;

export function RatingLabel({ rating }: { rating: Rating }) {
  const { Icon, color } = styles[rating.color];
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <Icon aria-hidden size={16} strokeWidth={1.5} className={color} />
      {part.rating[rating.color]}
      {rating.provisional && <span className="font-normal text-ink-3">({part.provisional})</span>}
    </span>
  );
}
