import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToBuild } from "@/components/part/add-to-build";
import { Offers } from "@/components/part/offers";
import { PriceChart } from "@/components/part/price-chart";
import { bestOffer } from "@/components/shared/offers";
import { RatingLabel } from "@/components/shared/rating";
import { partName, specRows } from "@/components/shared/specs";
import { getCatalog, getPartDetail } from "@/db/queries";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { part as t } from "@/i18n/de/part";
import { formatChf, formatDateTime } from "@/i18n/format";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getPartDetail(slug);
  if (!detail) return { title: t.notFoundTitle };
  const name = partName(detail.entry.part);
  return { title: name, description: t.description(name), alternates: { canonical: `/teil/${slug}` } };
}

export default async function PartPage({ params }: Props) {
  const { slug } = await params;
  const [detail, catalog] = await Promise.all([getPartDetail(slug), getCatalog()]);
  if (!detail) notFound();
  const { entry, history, shops, branches } = detail;
  const name = partName(entry.part);
  const best = bestOffer(entry.offers);

  return (
    <>
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 hover:text-ink">
        <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
        {t.back}
      </Link>
      <header className="mt-2 mb-8">
        <p className="text-sm text-ink-3">{categoryNames[entry.part.category]}</p>
        <h1 className="text-[28px] leading-tight font-medium text-balance sm:text-4xl">{name}</h1>
        {best?.totalRappen != null && (
          <div className="mt-3">
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-ink-2">
                {t.from} <span className="text-2xl font-medium text-ink">{formatChf(best.totalRappen)}</span>{" "}
                {builder.at(shops.find((shop) => shop.id === best.shopId)!.name)}
              </span>
              <RatingLabel rating={best.rating} />
            </p>
            <p className="text-xs text-ink-3">{t.asOf(formatDateTime(best.rating.asOf))}</p>
          </div>
        )}
        <div className="mt-4">
          <AddToBuild part={entry.part} allParts={catalog.entries.map((other) => other.part)} />
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-10">
          <PriceChart history={history} />
          <Offers entry={entry} name={name} shops={shops} branches={branches} />
        </div>
        <section aria-labelledby="specs-title">
          <h2 id="specs-title" className="text-lg font-medium">
            {t.specs}
          </h2>
          <dl className="mt-2 divide-y divide-line text-sm">
            {specRows(entry.part).map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2">
                <dt className="text-ink-3">{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
