"use client";

import { RotateCw } from "lucide-react";
import Link from "next/link";
import { layout } from "@/i18n/de/layout";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="flex max-w-md flex-col items-start gap-4 py-8">
      <h1 className="text-[28px] leading-tight font-medium">{layout.error.title}</h1>
      <p className="text-ink-2">{layout.error.text}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>
          <RotateCw size={16} strokeWidth={1.5} aria-hidden="true" />
          {layout.error.action}
        </button>
        <Link href="/" className="btn">
          {layout.error.home}
        </Link>
      </div>
    </div>
  );
}
