import { updateSettings, useSettings } from "@/components/settings";
import { DEFAULT_FAVORITE_THRESHOLD } from "@/config/pricing";
import type { Shop } from "@/domain/types";
import { builder } from "@/i18n/de/builder";
import { formatChf } from "@/i18n/format";

export function FavoriteForm({ shops }: { shops: Shop[] }) {
  const { favorite } = useSettings();
  const shop = shops.find((candidate) => candidate.id === favorite?.shopId);
  const threshold = favorite?.thresholdRappen ?? DEFAULT_FAVORITE_THRESHOLD;

  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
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
            {shops.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-ink-2">
          {builder.threshold}
          <input
            type="number"
            inputMode="decimal"
            min={0}
            max={1000}
            step={1}
            className="field mt-1"
            disabled={!favorite}
            value={threshold / 100}
            onChange={(event) => {
              const thresholdRappen = Math.round(Math.min(1000, Math.max(0, Number(event.target.value))) * 100);
              updateSettings((current) => ({
                favorite: current.favorite && { ...current.favorite, thresholdRappen },
              }));
            }}
          />
        </label>
      </div>
      {shop && <p className="mt-2 text-xs text-ink-3">{builder.favoriteHint(shop.name, formatChf(threshold))}</p>}
    </div>
  );
}
