import type { Metadata } from "next";
import Link from "next/link";
import { layout } from "@/i18n/de/layout";

export const metadata: Metadata = { title: layout.notFound.title };

export default function NotFound() {
  return (
    <div className="flex max-w-md flex-col items-start gap-4 py-8">
      <h1 className="text-[28px] leading-tight font-medium">{layout.notFound.title}</h1>
      <p className="text-ink-2">{layout.notFound.text}</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/" className="btn btn-primary">
          {layout.notFound.action}
        </Link>
        <Link href="/teile" className="btn">
          {layout.notFound.catalog}
        </Link>
      </div>
    </div>
  );
}
