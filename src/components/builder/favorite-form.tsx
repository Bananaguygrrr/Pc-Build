import { updateSettings, useSettings } from "@/components/settings";
import { DEFAULT_FAVORITE_THRESHOLD, DEMO_SHOP } from "@/config/pricing";
import type { Shop } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { formatChf } from "@/i18n/format";
import { AmountInput } from "./amount-input";

export function FavoriteForm({ shops }: { shops: Shop[] }) {
  const { favorite } = useSettings();
  const shop = shops.find((candidate) => candidate.id === favorite?.shopId);
  const threshold = favorite?.thresholdRappen ?? DEFAULT_FAVORITE_THRESHOLD;
  // Der erfundene Demo-Shop ist keine Wahl, ausser er ist schon eingestellt.
  const choices = shops.filter(({ id }) => id !== DEMO_SHOP || id === favorite?.shopId);

  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <label className="text-sm text-ink-2">
          {builder.favorite}
          <select
            className="field mt-1"
            value={favorite?.shopId ?? ""}
            onChange={(event) => {
              const shopId = event.target.value;
              updateSettings(() => ({ favorite: shopId ? { shopId, thresholdRappen: threshold } : null }));
            }}
          >
            <option value="">{builder.noFavorite}</option>
            {choices.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-ink-2">
          {builder.threshold}
          <AmountInput
            rappen={threshold}
            max={1000}
            className="mt-1"
            disabled={!favorite}
            onValue={(value) => {
              if (value === null) return;
              updateSettings((current) => ({
                favorite: current.favorite && { ...current.favorite, thresholdRappen: Math.min(value, 100_000) },
              }));
            }}
          />
        </label>
      </div>
      {shop && <p className="mt-2 text-xs text-ink-3">{builder.favoriteHint(shop.name, formatChf(threshold))}</p>}
    </div>
  );
}
