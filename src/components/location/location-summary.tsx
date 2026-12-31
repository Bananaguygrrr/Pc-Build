"use client";

import { useSettings } from "@/components/settings";
import { LOCATION_PANEL_ID } from "@/components/shared/offers";
import { locationText as text } from "@/i18n/de/location";

/** Die wirksamen Standortfilter in einer Zeile, mit Knopf zum Ändern. */
export function LocationSummary() {
  const { location, filters } = useSettings();
  const place = location && `${location.zip} ${location.city}`;
  const active = [
    place &&
      (filters.pickupWithinKm === null ? text.summaryPlace(place) : text.summaryRadius(filters.pickupWithinKm, place)),
    filters.deliveryOnly && text.summaryDelivery,
  ].filter(Boolean);

  return (
    <p className="flex flex-wrap items-center gap-x-3 text-sm text-ink-2">
      <span>{active.join(" · ") || text.summaryNone}</span>
      <button type="button" popoverTarget={LOCATION_PANEL_ID} className="link min-h-11">
        {location ? text.changeLocation : text.noPlace}
      </button>
    </p>
  );
}
