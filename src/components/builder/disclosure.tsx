import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

/** Zeile zum Aufklappen. Das Elternelement ist ein `details` mit der Klasse `group`. */
export function DisclosureSummary({ children }: { children: ReactNode }) {
  return (
    <summary className="flex min-h-11 list-none items-center gap-2 text-sm text-ink-2 [&::-webkit-details-marker]:hidden">
      <ChevronDown
        aria-hidden
        size={16}
        strokeWidth={1.5}
        className="shrink-0 text-ink-3 transition-transform group-open:rotate-180"
      />
      {children}
    </summary>
  );
}
