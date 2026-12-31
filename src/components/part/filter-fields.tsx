"use client";

import { useState } from "react";
import { capacityLabel, parsePrice, type Facets, type PartFilters } from "@/domain/catalog";
import type { Category, Color } from "@/domain/types";
import { catalog as t } from "@/i18n/de/catalog";

interface SelectProps {
  label: string;
  value: string;
  options: [value: string, label: string][];
  onChange: (value: string) => void;
}

function Select({ label, value, options, onChange }: SelectProps) {
  return (
    <label className="block min-w-0 text-sm text-ink-2">
      {label}
      <select className="field mt-1" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t.any}</option>
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Werte zur Auswahl. Der gewählte bleibt stehen, auch wenn ihn gerade kein Teil hat. */
function options<T extends string | number>(available: T[], chosen: T | null, label: (value: T) => string) {
  const values = chosen === null || available.includes(chosen) ? available : [...available, chosen];
  return values.map((value): [string, string] => [String(value), label(value)]);
}

interface Props {
  category: Category | null;
  facets: Facets;
  filters: PartFilters;
  onChange: (filters: PartFilters) => void;
}

/** Filterfelder für Katalog und Teileauswahl, die Anordnung bestimmt der Aufrufer. */
export function FilterFields({ category, facets, filters, onChange }: Props) {
  const set = (change: Partial<PartFilters>) => onChange({ ...filters, ...change });
  const number = (value: string) => (value ? Number(value) : null);
  const { maxRappen, manufacturer, socket, capacityGb, minWattage, color, lighting } = filters;
  /** Beim Tippen bleibt die Eingabe stehen, wie sie ist, etwa «99.» vor den Rappen. */
  const [price, setPrice] = useState<string | null>(null);

  return (
    <>
      <label className="block min-w-0 text-sm text-ink-2">
        {t.maxPrice}
        <input
          type="text"
          inputMode="decimal"
          className="field mt-1"
          value={price ?? (maxRappen === null ? "" : String(maxRappen / 100))}
          onChange={(event) => {
            setPrice(event.target.value);
            const rappen = parsePrice(event.target.value);
            if (rappen !== undefined) set({ maxRappen: rappen });
          }}
          onBlur={() => setPrice(null)}
        />
      </label>
      <Select
        label={t.manufacturer}
        value={manufacturer ?? ""}
        options={options(facets.manufacturers, manufacturer, String)}
        onChange={(value) => set({ manufacturer: value || null })}
      />
      {(facets.sockets.length > 0 || socket) && (
        <Select
          label={t.socket}
          value={socket ?? ""}
          options={options(facets.sockets, socket, String)}
          onChange={(value) => set({ socket: value || null })}
        />
      )}
      {(facets.capacities.length > 0 || capacityGb !== null) && (
        <Select
          label={category === "gpu" ? t.vram : t.capacity}
          value={capacityGb === null ? "" : String(capacityGb)}
          options={options(facets.capacities, capacityGb, capacityLabel)}
          onChange={(value) => set({ capacityGb: number(value) })}
        />
      )}
      {(facets.wattages.length > 0 || minWattage !== null) && (
        <Select
          label={t.minWattage}
          value={minWattage === null ? "" : String(minWattage)}
          options={options(facets.wattages, minWattage, (watt) => `${watt} W`)}
          onChange={(value) => set({ minWattage: number(value) })}
        />
      )}
      {(facets.colors.length > 0 || color) && (
        <Select
          label={t.color}
          value={color ?? ""}
          options={options<Color>(facets.colors, color, (value) => t.colors[value])}
          onChange={(value) => set({ color: (value as Color) || null })}
        />
      )}
      {(facets.lighting || lighting !== null) && (
        <Select
          label={t.lighting}
          value={lighting === null ? "" : lighting ? "yes" : "no"}
          options={[
            ["yes", t.withLighting],
            ["no", t.withoutLighting],
          ]}
          onChange={(value) => set({ lighting: value === "" ? null : value === "yes" })}
        />
      )}
      <p className="col-span-full text-xs text-ink-3">{t.unknownExcluded}</p>
    </>
  );
}
