import { site } from "@/config/site";
import { common } from "@/i18n/de";
import { exportTexts as t } from "@/i18n/de/export";
import { formatChf, formatDateTime } from "@/i18n/format";

export interface ExportRow {
  category: string;
  name: string;
  quantity: number;
  shop: string | null;
  /** Preis pro Stück. */
  priceRappen: number | null;
  /** Anteil dieser Zeile am Versand. Versand pro Shop-Bestellung steht nur in einer Zeile, sonst 0. */
  shippingRappen: number | null;
  url: string | null;
  observedAt: string | null;
}

/**
 * Summe mit Versand. Fehlen Teile ohne Angebot oder ganze Kategorien (`incomplete`), heisst sie
 * Teilsumme. `null`, wenn ein Versand unbekannt ist oder gar nichts angeboten wird.
 */
function sum(rows: ExportRow[], incomplete: boolean): { label: string; rappen: number } | null {
  const priced = rows.filter((row) => row.priceRappen !== null);
  if (priced.length === 0 || priced.some((row) => row.shippingRappen === null)) return null;
  const rappen = priced.reduce((all, row) => all + row.priceRappen! * row.quantity + row.shippingRappen!, 0);
  const missing = rows.length - priced.length;
  const label = missing ? t.partialWithShipping(missing) : incomplete ? t.partialIncomplete : t.totalWithShipping;
  return { label, rappen };
}

export function buildTextExport(rows: ExportRow[], incomplete = false): string {
  const blocks = rows.map((row) => {
    const price =
      row.priceRappen === null
        ? t.priceUnknown
        : `${formatChf(row.priceRappen)}${row.quantity > 1 ? ` ${t.each}` : ""}`;
    const shipping =
      row.shippingRappen === null ? t.shippingUnknown : `${t.shipping} ${formatChf(row.shippingRappen)}`;
    const offered = row.shop !== null || row.priceRappen !== null;
    return [
      `${row.category}: ${row.quantity} × ${row.name}`,
      offered ? [row.shop, price, shipping].filter(Boolean).join(", ") : t.noOffer,
      row.url,
      row.observedAt && `${t.asOf}: ${formatDateTime(row.observedAt)}`,
    ]
      .filter(Boolean)
      .join("\n");
  });
  const total = sum(rows, incomplete);
  if (total) blocks.push(`${total.label}: ${formatChf(total.rappen)}`);
  return [`${site.name}\n${common.demoBanner}`, ...blocks].join("\n\n") + "\n";
}

const decimal = (rappen: number | null) => (rappen === null ? "" : (rappen / 100).toFixed(2));

/** Entschärft Werte, die Tabellenprogramme als Formel lesen, und setzt sie in Anführungszeichen. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** UTF-8 mit BOM, damit Excel Umlaute richtig liest. */
export function buildCsvExport(rows: ExportRow[], incomplete = false): string {
  const lines = [
    t.columns,
    ...rows.map((row) => [
      row.category,
      row.name,
      String(row.quantity),
      row.shop ?? "",
      decimal(row.priceRappen),
      decimal(row.shippingRappen),
      row.url ?? "",
      row.observedAt ? formatDateTime(row.observedAt) : "",
    ]),
  ];
  const total = sum(rows, incomplete);
  if (total) lines.push([total.label, "", "", "", decimal(total.rappen), "", "", ""]);
  lines.push([common.demoBanner]);
  return "\uFEFF" + lines.map((line) => line.map(cell).join(";")).join("\r\n") + "\r\n";
}
