import { Minus, Plus } from "lucide-react";
import Link from "next/link";
import { RatingLabel } from "@/components/shared/rating";
import { keySpecs, partName } from "@/components/shared/specs";
import { CheckMessage } from "@/components/shared/status";
import { MULTI_CATEGORIES, type Category, type CheckResult, type Part, type RatedOffer, type Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { formatChf } from "@/i18n/format";
import { MAX_QUANTITY } from "./items";

interface Props {
  category: Category;
  /** Gewählte Teile dieser Kategorie mit dem Angebot aus der gewählten Kaufvariante. */
  chosen: { part: Part; quantity: number; offer: RatedOffer | null }[];
  problems: CheckResult[];
  shops: Shop[];
  explain: boolean;
  onPick: (replaces?: string) => void;
  onRemove: (slug: string) => void;
  onQuantity: (slug: string, quantity: number) => void;
}

export function Slot({ category, chosen, problems, shops, explain, onPick, onRemove, onQuantity }: Props) {
  const name = categoryNames[category];
  const multi = MULTI_CATEGORIES.has(category);
  return (
    <div>
      <h3 id={`slot-${category}`} tabIndex={-1} className="text-sm font-medium text-ink-2">
        {name}
      </h3>
      {explain && <p className="mt-1 max-w-prose text-sm text-ink-2">{builder.explanations[category]}</p>}

      <ul>
        {chosen.map(({ part, quantity, offer }) => {
          const title = partName(part);
          return (
            <li key={part.slug} className="mt-2">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                <div className="min-w-0">
                  <Link href={`/teil/${part.slug}`} className="font-medium underline-offset-4 hover:underline">
                    {title}
                  </Link>
                  <p className="text-sm text-ink-3">{keySpecs(part)}</p>
                </div>
                <div className="text-right">
                  {offer ? (
                    <>
                      <p className="text-lg font-medium">{formatChf(offer.priceRappen * quantity)}</p>
                      <p className="text-sm text-ink-3">
                        {builder.at(shops.find((shop) => shop.id === offer.shopId)?.name ?? offer.shopId)}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-ink-3">{builder.noOffer}</p>
                  )}
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {offer && <RatingLabel rating={offer.rating} />}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  {multi && (
                    <div role="group" aria-label={`${builder.quantity}: ${title}`} className="flex items-center gap-1">
                      <button
                        type="button"
                        className="btn w-11 px-0!"
                        aria-label={builder.less}
                        disabled={quantity <= 1}
                        onClick={() => onQuantity(part.slug, quantity - 1)}
                      >
                        <Minus aria-hidden size={16} strokeWidth={1.5} />
                      </button>
                      <output className="w-8 text-center text-sm">{quantity}</output>
                      <button
                        type="button"
                        className="btn w-11 px-0!"
                        aria-label={builder.more}
                        disabled={quantity >= MAX_QUANTITY}
                        onClick={() => onQuantity(part.slug, quantity + 1)}
                      >
                        <Plus aria-hidden size={16} strokeWidth={1.5} />
                      </button>
                    </div>
                  )}
                  <button type="button" className="btn" onClick={() => onPick(part.slug)} aria-label={`${builder.replace}: ${title}`}>
                    {builder.replace}
                  </button>
                  <button type="button" className="btn" onClick={() => onRemove(part.slug)} aria-label={`${builder.remove}: ${title}`}>
                    {builder.remove}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {problems.length > 0 && (
        <div className="mt-3 space-y-2">
          {problems.map((problem) => (
            <CheckMessage key={problem.id} status={problem.status} message={problem.message} />
          ))}
        </div>
      )}

      {(multi || chosen.length === 0) && (
        <button type="button" className="btn mt-3 w-full border-dashed sm:w-auto" onClick={() => onPick()}>
          <Plus aria-hidden size={16} strokeWidth={1.5} />
          {chosen.length === 0 ? builder.choose(name) : builder.addAnother[category as keyof typeof builder.addAnother]}
        </button>
      )}
    </div>
  );
}
