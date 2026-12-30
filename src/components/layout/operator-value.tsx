import { CircleDashed } from "lucide-react";
import { operator } from "@/config/site";
import { legal } from "@/i18n/de/legal";

/** Eine Betreiberangabe aus der Konfiguration; Fehlendes wird sichtbar markiert, nicht erfunden. */
export function OperatorValue({ field }: { field: keyof typeof operator }) {
  const value = operator[field];
  if (value === null) {
    return (
      <span className="inline-flex items-center gap-2 rounded-control border border-dashed border-line-strong px-2 text-ink">
        <CircleDashed size={16} strokeWidth={1.5} aria-hidden="true" />
        {legal.operator.missing}
      </span>
    );
  }
  if (field === "email") {
    return (
      <a href={`mailto:${value}`} className="link">
        {value}
      </a>
    );
  }
  return <span className="whitespace-pre-line text-ink">{value}</span>;
}
