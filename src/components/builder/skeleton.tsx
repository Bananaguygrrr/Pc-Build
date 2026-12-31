import { CATEGORIES } from "@/domain/types";
import { categoryNames } from "@/i18n/de";

/** Platzhalter für die Teileliste, so hoch wie die Zeilen selbst. */
export function PartsSkeleton() {
  return (
    <ul aria-hidden className="divide-y divide-line">
      {CATEGORIES.map((category) => (
        <li key={category} className="flex min-h-13 items-center gap-2 lg:min-h-11">
          <span className="size-4 shrink-0 rounded-full border border-line-strong" />
          <span className="text-sm text-ink-3">{categoryNames[category]}</span>
          <span className="ml-auto h-3 w-20 rounded-control bg-raised" />
        </li>
      ))}
    </ul>
  );
}
