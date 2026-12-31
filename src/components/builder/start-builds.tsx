import { DEFAULT_FAVORITE_SHOP } from "@/config/pricing";
import type { Shop } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { part as partTexts } from "@/i18n/de/part";
import { formatChf, formatDay } from "@/i18n/format";
import type { StarterSummary } from "./view";

interface Props {
  builds: StarterSummary[];
  shops: Shop[];
  budgetRappen: number | null;
  onLoad: (build: StarterSummary) => void;
}

export function StartBuilds({ builds, shops, budgetRappen, onLoad }: Props) {
  const shop = shops.find((candidate) => candidate.id === DEFAULT_FAVORITE_SHOP)?.name ?? DEFAULT_FAVORITE_SHOP;
  const asOf = builds.flatMap((build) => build.observedAt ?? []).sort()[0];

  return (
    <section aria-labelledby="starters-title">
      <h2 id="starters-title" className="text-lg font-medium">
        {builder.startersHeading}
      </h2>
      {asOf && <p className="text-sm text-ink-3">{builder.startersPrices(shop, formatDay(asOf))}</p>}
      <ul className="mt-2 divide-y divide-line border-y border-line">
        {builds.map((build) => {
          const { price } = build;
          const over = price && !price.partial && budgetRappen !== null ? price.rappen - budgetRappen : 0;
          return (
            <li key={build.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3">
              <h3 className="font-medium">{build.name}</h3>
              <p className="text-right font-medium">
                {!price ? (
                  <span className="text-sm font-normal text-ink-3">{builder.noAmount}</span>
                ) : (
                  <>
                    {price.partial && (
                      <span className="mr-2 text-xs font-normal text-fair">{builder.priceLabels.partial}</span>
                    )}
                    {formatChf(price.rappen)}
                  </>
                )}
                {price && !price.withShipping && (
                  <span className="block text-xs font-normal text-ink-3">{partTexts.withoutShipping}</span>
                )}
              </p>
              <p className="text-sm text-ink-3">
                {build.purpose}
                {over > 0 && <span className="block text-fair">{builder.budgetOver(formatChf(over))}</span>}
              </p>
              <button
                type="button"
                className="btn justify-self-end"
                aria-label={builder.loadNamed(build.name)}
                onClick={() => onLoad(build)}
              >
                {builder.load}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
