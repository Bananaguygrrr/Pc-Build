"use client";

import { Download, Link2, Save } from "lucide-react";
import { useState } from "react";
import { partName } from "@/components/shared/specs";
import { buildCsvExport, buildTextExport, type ExportRow } from "@/domain/export";
import { encodeBuild } from "@/domain/share";
import type { Basket, BuildItem, Part, Shop } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { ordersOf } from "./orders";

function rows(basket: Basket, shops: Shop[], parts: Map<string, Part>): ExportRow[] {
  const orders = ordersOf(basket, shops);
  return basket.lines.map(({ slug, quantity, offer }) => {
    const part = parts.get(slug)!;
    const order = orders.find((candidate) => candidate.shop.id === offer?.shopId);
    return {
      category: categoryNames[part.category],
      name: partName(part),
      quantity,
      shop: order?.shop.name ?? null,
      priceRappen: offer?.priceRappen ?? null,
      // Der Versand einer Bestellung steht in ihrer ersten Zeile.
      shippingRappen: order ? (order.lines[0]?.slug === slug ? order.shippingRappen : 0) : null,
      url: offer?.url ?? null,
      observedAt: offer?.observedAt ?? null,
    };
  });
}

function download(fileName: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

interface Props {
  items: BuildItem[];
  basket: Basket;
  shops: Shop[];
  parts: Map<string, Part>;
  /** Im Build fehlen noch Kategorien, die Summe im Export ist dann eine Teilsumme. */
  incomplete: boolean;
  incompatible: boolean;
}

export function ShareExport({ items, basket, shops, parts, incomplete, incompatible }: Props) {
  const [shared, setShared] = useState<{ link: string; copied: boolean } | null>(null);

  async function copy() {
    const link = `${window.location.origin}/?b=${encodeBuild(items)}`;
    const copied = await navigator.clipboard?.writeText(link).then(
      () => true,
      () => false,
    );
    setShared({ link, copied: copied ?? false });
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-primary px-2!" onClick={copy}>
          <Link2 aria-hidden size={16} strokeWidth={1.5} className="max-[374px]:hidden" />
          {builder.share}
        </button>
        <button type="button" className="btn px-2!" onClick={() => document.getElementById("build-name")?.focus()}>
          <Save aria-hidden size={16} strokeWidth={1.5} className="max-[374px]:hidden" />
          {builder.saveBuild}
        </button>
        <button
          type="button"
          className="btn px-2!"
          onClick={() => download("pc-build.txt", "text/plain", buildTextExport(rows(basket, shops, parts), incomplete))}
        >
          <Download aria-hidden size={16} strokeWidth={1.5} className="max-[374px]:hidden" />
          {builder.exportText}
        </button>
        <button
          type="button"
          className="btn px-2!"
          onClick={() => download("pc-build.csv", "text/csv", buildCsvExport(rows(basket, shops, parts), incomplete))}
        >
          <Download aria-hidden size={16} strokeWidth={1.5} className="max-[374px]:hidden" />
          {builder.exportCsv}
        </button>
      </div>
      <p role="status" className="text-sm text-ink-2 empty:hidden">
        {shared && (shared.copied ? builder.copied : builder.copyFailed)}
      </p>
      {shared && !shared.copied && (
        <input
          className="field"
          readOnly
          aria-label={builder.shareLink}
          value={shared.link}
          onFocus={(event) => event.target.select()}
        />
      )}
      {shared && incompatible && <p className="text-sm text-fair">{builder.shareIncompatible}</p>}
    </div>
  );
}
