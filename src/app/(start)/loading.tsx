import { PartsSkeleton } from "@/components/builder/skeleton";
import { builder } from "@/i18n/de/builder";
import { layout } from "@/i18n/de/layout";

export default function Loading() {
  return (
    <div role="status" className="min-h-screen">
      <h1 className="text-2xl leading-tight font-medium sm:text-3xl lg:text-4xl">{builder.title}</h1>
      <p className="mt-1 mb-4 text-sm text-ink-3">{layout.loading}</p>
      <PartsSkeleton />
    </div>
  );
}
