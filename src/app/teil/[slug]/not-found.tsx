import Link from "next/link";
import { layout } from "@/i18n/de/layout";
import { part as t } from "@/i18n/de/part";

export default function PartNotFound() {
  return (
    <div className="flex max-w-md flex-col items-start gap-4 py-8">
      <h1 className="text-[28px] leading-tight font-medium">{t.notFoundTitle}</h1>
      <p className="text-ink-2">{t.notFoundText}</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/teile" className="btn btn-primary">
          {layout.notFound.catalog}
        </Link>
        <Link href="/" className="btn">
          {t.back}
        </Link>
      </div>
    </div>
  );
}
