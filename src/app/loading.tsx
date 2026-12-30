import { layout } from "@/i18n/de/layout";

export default function Loading() {
  return (
    <div role="status" className="flex min-h-[60vh] flex-col gap-3">
      <p className="text-sm text-ink-3">{layout.loading}</p>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} aria-hidden="true" className="h-16 rounded-panel border border-line bg-surface" />
      ))}
    </div>
  );
}
