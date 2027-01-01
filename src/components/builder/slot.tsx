import { Check, ChevronDown, Circle, Minus, Plus } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RatingLabel } from "@/components/shared/rating";
import { keySpecs, partName } from "@/components/shared/specs";
import { StatusIcon } from "@/components/shared/status";
import { MULTI_CATEGORIES, type Category, type Part, type RatedOffer, type Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { formatChf } from "@/i18n/format";
import { MAX_QUANTITY } from "./items";
import type { SlotState } from "./view";

interface ChosenPart {
  part: Part;
  quantity: number;
  /** Angebot aus der gewählten Kaufvariante. */
  offer: RatedOffer | null;
  /** Warum ein Angebot fehlt. */
  missing: string;
}

interface Props {
  category: Category;
  chosen: ChosenPart[];
  state: SlotState;
  shops: Shop[];
  guided: boolean;
  /** Auf dem Handy aufgeklappt, in «Schritt für Schritt» der aktuelle Schritt. */
  open: boolean;
  notice: ReactNode;
  problems: ReactNode;
  /** Einstellung, die nur zu dieser Kategorie gehört. */
  option: ReactNode;
  stepNav: ReactNode;
  onToggle: () => void;
  onPick: (replaces?: string) => void;
  onRemove: (slug: string) => void;
  onQuantity: (slug: string, quantity: number) => void;
}

const stateColors = { incompatible: "text-high", warning: "text-fair", unknown: "text-none" };

export function Slot(props: Props) {
  const {
    category,
    chosen,
    state,
    shops,
    guided,
    open,
    notice,
    problems,
    option,
    stepNav,
    onToggle,
    onPick,
    onRemove,
    onQuantity,
  } = props;
  const name = categoryNames[category];
  const filled = chosen.length > 0;
  const [first] = chosen;
  // Eine leere Zeile mit «Wählen» ist eine Zeile hoch.
  const bare = !filled && !guided;
  const summary = !first
    ? builder.notChosen
    : chosen.length > 1
      ? `${partName(first.part)} ${builder.andMore(chosen.length - 1)}`
      : `${first.quantity > 1 ? `${first.quantity} × ` : ""}${partName(first.part)}`;
  const total = chosen.every((line) => line.offer)
    ? chosen.reduce((sum, line) => sum + line.offer!.priceRappen * line.quantity, 0)
    : null;
  const problemState = state === "selected" || state === "missing" ? null : state;
  const detailsId = `slot-${category}-details`;

  // Auf dem Desktop sind alle Zeilen offen, ausser «Schritt für Schritt» zeigt nur den aktuellen.
  const details = open ? "" : guided ? "hidden" : "hidden lg:block";
  // Name und Preis stehen im Zeilenkopf nur, wo die Details sie nicht zeigen.
  const headName = !filled ? "" : open ? "hidden" : guided ? "" : "lg:hidden";
  const headPrice = open || !guided ? "lg:hidden" : "";

  return (
    <div>
      <div className={`relative flex items-center gap-2 ${bare ? "min-h-11" : "min-h-13"} ${filled ? "lg:min-h-8" : "lg:min-h-11"}`}>
        {problemState ? (
          <StatusIcon status={problemState} />
        ) : filled ? (
          <Check aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-ink-2" />
        ) : (
          <Circle aria-hidden size={16} strokeWidth={1.5} className="shrink-0 text-ink-3" />
        )}
        <div className="min-w-0 flex-1">
          {/* Preis und Pfeil stehen neben der Kategorie, damit der Name die ganze Breite hat. */}
          <div className="flex items-center gap-2">
            <h3
              id={`slot-${category}`}
              tabIndex={-1}
              className={`mr-auto scroll-mt-4 ${bare ? "text-sm text-ink-2" : "text-[13px] text-ink-3 lg:text-sm lg:text-ink-2"}`}
            >
              {name}
              {problemState && <span className={stateColors[problemState]}> · {builder.status[problemState]}</span>}
            </h3>
            {filled && (
              <p className={`shrink-0 text-sm font-medium ${headPrice}`}>
                {total === null ? builder.noAmount : formatChf(total)}
              </p>
            )}
            {(filled || guided) && (
              <ChevronDown
                aria-hidden
                size={16}
                strokeWidth={1.5}
                className={`shrink-0 text-ink-3 transition-transform ${guided ? "" : "lg:hidden"} ${open ? "rotate-180" : ""}`}
              />
            )}
          </div>
          {!bare && <p className={`truncate text-sm ${filled ? "" : "text-ink-3"} ${headName}`}>{summary}</p>}
        </div>
        {bare && (
          <span aria-hidden className="flex shrink-0 items-center gap-1 text-sm font-medium">
            <Plus size={16} strokeWidth={1.5} />
            {builder.select}
          </span>
        )}
        {/* Die ganze Zeile ist der Knopf. Gefüllte Zeilen sind auf dem Desktop ohnehin offen. */}
        <button
          type="button"
          className={`absolute inset-0 rounded-control hover:bg-ink/5 ${filled && !guided ? "lg:hidden" : ""}`}
          aria-label={guided ? name : filled ? builder.detailsFor(name) : builder.choose(name)}
          aria-current={guided && open ? "step" : undefined}
          aria-expanded={filled && !guided ? open : undefined}
          aria-controls={filled || guided ? detailsId : undefined}
          aria-haspopup={filled || guided ? undefined : "dialog"}
          onClick={() => (filled || guided ? onToggle() : onPick())}
        />
      </div>

      {notice}
      {!filled && problems && <div className="pb-2 pl-6">{problems}</div>}

      <div id={detailsId} className={`space-y-3 pl-6 ${filled || guided ? "pb-2" : ""} ${details}`}>
        {guided && <p className="max-w-prose text-sm text-ink-2">{builder.explanations[category]}</p>}

        {filled && (
          <ul className="space-y-4">
            {chosen.map(({ part, quantity, offer, missing }) => {
              const title = partName(part);
              const at = offer && builder.at(shops.find((shop) => shop.id === offer.shopId)?.name ?? offer.shopId);
              // Auf dem Handy steht der Preis eines einzelnen Teils schon im Zeilenkopf.
              const inHead = offer !== null && chosen.length === 1;
              return (
                <li key={part.slug} className="xl:flex xl:items-start xl:gap-4">
                  <div className="flex items-start justify-between gap-4 xl:min-w-0 xl:flex-1">
                    <div className="min-w-0">
                      <Link href={`/teil/${part.slug}`} prefetch={false} className="font-medium underline-offset-4 hover:underline">
                        {title}
                      </Link>
                      <p className="text-sm text-ink-3">{keySpecs(part)}</p>
                      {offer && (
                        <p className="flex flex-wrap items-center gap-x-3">
                          <RatingLabel rating={offer.rating} />
                          {inHead && <span className="text-sm text-ink-3 lg:hidden">{at}</span>}
                        </p>
                      )}
                    </div>
                    <div className={`shrink-0 text-right ${inHead ? "hidden lg:block" : ""}`}>
                      {offer ? (
                        <>
                          <p className="font-medium">{formatChf(offer.priceRappen * quantity)}</p>
                          <p className="text-sm text-ink-3">{at}</p>
                        </>
                      ) : (
                        <p className="max-w-36 text-sm text-fair">{missing}</p>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-end gap-2 xl:mt-0 xl:max-w-52 xl:shrink-0">
                    {MULTI_CATEGORIES.has(category) && (
                      <div
                        role="group"
                        aria-label={`${builder.quantity}: ${title}`}
                        className="flex items-center gap-1"
                      >
                        <button
                          type="button"
                          className="btn w-11 px-0!"
                          aria-label={builder.less}
                          disabled={quantity <= 1}
                          onClick={() => onQuantity(part.slug, quantity - 1)}
                        >
                          <Minus aria-hidden size={16} strokeWidth={1.5} />
                        </button>
                        <output className="w-6 text-center text-sm">{quantity}</output>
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
                    {/* Zusammen, damit beim Umbrechen nicht ein Knopf allein steht. */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className="btn px-2!"
                        onClick={() => onPick(part.slug)}
                        aria-label={`${builder.replace}: ${title}`}
                      >
                        {builder.replace}
                      </button>
                      <button
                        type="button"
                        className="btn px-2!"
                        onClick={() => onRemove(part.slug)}
                        aria-label={`${builder.remove}: ${title}`}
                      >
                        {builder.remove}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {option}
        {filled && problems}

        {filled && MULTI_CATEGORIES.has(category) && (
          <button type="button" className="btn w-full border-dashed sm:w-auto" onClick={() => onPick()}>
            <Plus aria-hidden size={16} strokeWidth={1.5} />
            {builder.addAnother[category as keyof typeof builder.addAnother]}
          </button>
        )}
        {guided && !filled && (
          <button type="button" className="btn btn-primary w-full sm:w-auto" onClick={() => onPick()}>
            <Plus aria-hidden size={16} strokeWidth={1.5} />
            {builder.choose(name)}
          </button>
        )}
        {stepNav}
      </div>
    </div>
  );
}
