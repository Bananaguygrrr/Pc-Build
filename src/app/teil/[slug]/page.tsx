import { ArrowLeft, ExternalLink, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionBar } from "@/components/part/action-bar";
import { Offers } from "@/components/part/offers";
import { PartSummary } from "@/components/part/part-summary";
import { PriceChart } from "@/components/part/price-chart";
import { keySpecs, partName, specRows } from "@/components/shared/specs";
import { OPENDB } from "@/config/opendb";
import { getCatalog, getPartDetail, getShops } from "@/data/queries";
import type { Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { catalog } from "@/i18n/de/catalog";
import { part as t } from "@/i18n/de/part";
import { formatDay } from "@/i18n/format";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getCatalog().entries.map(({ part }) => ({ slug: part.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const detail = getPartDetail(slug);
  if (!detail) return { title: t.notFoundTitle };
  const name = partName(detail.entry.part);
  return { title: name, description: t.description(name), alternates: { canonical: `/teil/${slug}` } };
}

/** Technische Daten mit ihrem Prüfstand. Ungeprüftes steht deutlich als solches da. */
function Specs({ part }: { part: Part }) {
  const source = part.specsSource;
  return (
    <section aria-labelledby="specs-title">
      <h2 id="specs-title" className="text-lg font-medium">
        {t.specs}
      </h2>
      {source ? (
        <div className="mt-2 text-sm text-ink-2">
          <p>{part.specsCheckedOn ? t.verified(formatDay(part.specsCheckedOn)) : t.verifiedUndated}</p>
          <a href={source} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center gap-2">
            {t.verifiedSource}
            <ExternalLink aria-hidden size={16} strokeWidth={1.5} />
          </a>
          {part.specsUnverified.length > 0 && <p className="text-ink-3">{t.unconfirmedHint}</p>}
        </div>
      ) : (
        <div className="mt-2 flex gap-3 rounded-panel border border-line-strong p-3 text-sm">
          <TriangleAlert aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-fair" />
          <div>
            <p>
              <span className="font-medium">{t.unverified}.</span> <span className="text-ink-2">{t.unverifiedText}</span>
            </p>
            {part.license === OPENDB.license && (
              <>
                <p className="mt-2 text-ink-2">{t.importedFrom(OPENDB.name, formatDay(OPENDB.date))}</p>
                <a href={part.source} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center gap-2">
                  {t.importedRecord}
                  <ExternalLink aria-hidden size={16} strokeWidth={1.5} />
                </a>
              </>
            )}
          </div>
        </div>
      )}
      <dl className="mt-2 divide-y divide-line text-sm">
        {specRows(part).map(({ key, label, value }) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-ink-3">{label}</dt>
            <dd className="min-w-0 text-right">
              {value}
              {source && part.specsUnverified.includes(key) && (
                <span className="block text-xs text-ink-3">{t.unconfirmed}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function PartPage({ params }: Props) {
  const { slug } = await params;
  const detail = getPartDetail(slug);
  if (!detail) notFound();
  const { entry, history } = detail;
  const shops = getShops();
  const { part } = entry;
  const name = partName(part);

  return (
    <>
      <div className="flex flex-wrap gap-x-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 hover:text-ink">
          <ArrowLeft aria-hidden size={16} strokeWidth={1.5} />
          {t.back}
        </Link>
        <Link href={`/teile?kategorie=${part.category}`} className="inline-flex min-h-11 items-center text-sm text-ink-2 hover:text-ink">
          {t.allOf(catalog.categoryPlurals[part.category])}
        </Link>
      </div>
      <header className="mt-2 mb-10">
        <p className="text-sm text-ink-3">{categoryNames[part.category]}</p>
        <h1 className="text-[28px] leading-tight font-medium text-balance sm:text-4xl">{name}</h1>
        <p className="mt-1 text-sm text-ink-2">{keySpecs(part)}</p>
        <PartSummary entry={entry} shops={shops} />
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-10">
          <Offers entry={entry} name={name} shops={shops} />
          <PriceChart history={history} />
        </div>
        <Specs part={part} />
      </div>
      <ActionBar />
    </>
  );
}
