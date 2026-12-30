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

/** `null`, sobald ein Preis oder Versand fehlt. */
function total(rows: ExportRow[]): number | null {
  let sum = 0;
  for (const row of rows) {
    if (row.priceRappen === null || row.shippingRappen === null) return null;
    sum += row.priceRappen * row.quantity + row.shippingRappen;
  }
  return rows.length > 0 ? sum : null;
}

export function buildTextExport(rows: ExportRow[]): string {
  const blocks = rows.map((row) => {
    const price =
      row.priceRappen === null
        ? t.priceUnknown
        : `${formatChf(row.priceRappen)}${row.quantity > 1 ? ` ${t.each}` : ""}`;
    const shipping =
      row.shippingRappen === null ? t.shippingUnknown : `${t.shipping} ${formatChf(row.shippingRappen)}`;
    return [
      `${row.category}: ${row.quantity} × ${row.name}`,
      [row.shop, price, shipping].filter(Boolean).join(", "),
      row.url,
      row.observedAt && `${t.asOf}: ${formatDateTime(row.observedAt)}`,
    ]
      .filter(Boolean)
      .join("\n");
  });
  const sum = total(rows);
  if (sum !== null) blocks.push(`${t.totalWithShipping}: ${formatChf(sum)}`);
  return [`${site.name}\n${common.demoBanner}`, ...blocks].join("\n\n") + "\n";
}

const decimal = (rappen: number | null) => (rappen === null ? "" : (rappen / 100).toFixed(2));

/** Entschärft Werte, die Tabellenprogramme als Formel lesen, und setzt sie in Anführungszeichen. */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

/** UTF-8 mit BOM, damit Excel Umlaute richtig liest. */
export function buildCsvExport(rows: ExportRow[]): string {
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
  const sum = total(rows);
  if (sum !== null) lines.push([t.totalWithShipping, "", "", "", decimal(sum), "", "", ""]);
  lines.push([common.demoBanner]);
  return "\uFEFF" + lines.map((line) => line.map(cell).join(";")).join("\r\n") + "\r\n";
}
