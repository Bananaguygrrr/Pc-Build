import Link from "next/link";
import { part as t } from "@/i18n/de/part";

export default function PartNotFound() {
  return (
    <div className="flex max-w-md flex-col items-start gap-4 py-8">
      <h1 className="text-[28px] leading-tight font-medium">{t.notFoundTitle}</h1>
      <p className="text-ink-2">{t.notFoundText}</p>
      <Link href="/" className="btn btn-primary">
        {t.back}
      </Link>
    </div>
  );
}
