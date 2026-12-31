"use client";

import { useEffect, useState } from "react";
import { LocationForm } from "@/components/location/location-form";
import { updateSettings, useSettings } from "@/components/settings";
import type { OfferFilters } from "@/domain/types";
import { locationText as text } from "@/i18n/de/location";

const DISTANCES_KM = [5, 10, 25, 50];

function change(filters: Partial<OfferFilters>) {
  updateSettings((current) => ({ filters: { ...current.filters, ...filters } }));
}

/** Kästchen, die etwas ausblenden: Shops ausserhalb der Schweiz bzw. Shops ohne Lieferung. */
function useShopFilters(): { foreign: boolean; pickupOnly: boolean } {
  const [shops, setShops] = useState({ foreign: false, pickupOnly: false });
  useEffect(() => {
    fetch("/api/shops")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { foreign: boolean; pickupOnly: boolean } | null) => {
        if (!data) return;
        setShops(data);
        // Ein Filter ohne Kästchen soll nirgends als aktiv erscheinen.
        if (!data.foreign) change({ domesticOnly: false });
        if (!data.pickupOnly) change({ deliveryOnly: false });
      })
      // Ohne Antwort bleiben die Kästchen weg.
      .catch(() => {});
  }, []);
  return shops;
}

/** Standort und Angebotsfilter. Gelten im Builder, im Katalog und auf den Teilseiten. */
export function LocationFilters() {
  const { filters, location } = useSettings();
  const { foreign, pickupOnly } = useShopFilters();
  return (
    <div className="space-y-3">
      <LocationForm />
      <label className="block text-sm">
        <span className="text-ink-2">{text.pickupWithin}</span>
        <select
          className="field mt-1"
          value={filters.pickupWithinKm ?? ""}
          disabled={!location}
          onChange={(event) => {
            const km = event.target.value ? Number(event.target.value) : null;
            change({ pickupWithinKm: km, ...(km && { deliveryOnly: false }) });
          }}
        >
          <option value="">{text.anyDistance}</option>
          {DISTANCES_KM.map((km) => (
            <option key={km} value={km}>
              {text.km(km)}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-ink-3">{location ? text.pickupNotChecked : text.pickupNeedsLocation}</p>
      {pickupOnly && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={filters.deliveryOnly}
            onChange={(event) =>
              change({ deliveryOnly: event.target.checked, ...(event.target.checked && { pickupWithinKm: null }) })
            }
          />
          {text.filterDeliveryOnly}
        </label>
      )}
      {foreign && (
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-accent"
            checked={filters.domesticOnly}
            onChange={(event) => change({ domesticOnly: event.target.checked })}
          />
          {text.filterDomestic}
        </label>
      )}
    </div>
  );
}
