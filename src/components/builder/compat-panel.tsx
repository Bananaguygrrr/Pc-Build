import { MassLine } from "@/components/shared/mass-line";
import { CheckMessage, StatusIcon } from "@/components/shared/status";
import { estimatePower, overallStatus } from "@/domain/compatibility";
import type { CheckResult, Part } from "@/domain/types";
import { builder } from "@/i18n/de/builder";

/** Status in einer Zeile, für Zusammenfassung und untere Leiste. */
export function OverallStatus({ checks, empty }: { checks: CheckResult[]; empty: boolean }) {
  if (empty) return <span className="text-sm text-ink-3">{builder.noParts}</span>;
  const status = overallStatus(checks);
  const count = checks.filter((check) => check.status === status).length;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium">
      <StatusIcon status={status} />
      {builder.overall[status](count)}
    </span>
  );
}

export function CompatPanel({ checks, parts }: { checks: CheckResult[]; parts: { part: Part; quantity: number }[] }) {
  const problems = checks.filter((check) => check.status !== "compatible" && check.status !== "info");
  const notes = checks.filter((check) => check.status === "info");
  const clearances = checks.filter((check) => check.clearance);
  const { loadW, recommendedW } = estimatePower(parts);

  return (
    <section aria-labelledby="compat-title" className="space-y-3">
      <h3 id="compat-title" className="text-sm font-medium">
        {builder.compatibility}
      </h3>
      <p role="status">
        <OverallStatus checks={checks} empty={parts.length === 0} />
      </p>
      {problems.map((check) => (
        <CheckMessage key={check.id} status={check.status} message={check.message} />
      ))}
      {clearances.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm text-ink-3">{builder.clearances}</h4>
          {clearances.map((check) => (
            <MassLine key={check.id} {...check.clearance!} />
          ))}
        </div>
      )}
      {loadW !== null && recommendedW !== null && (
        <p className="text-sm text-ink-2">{builder.power(loadW, recommendedW)}</p>
      )}
      {notes.length > 0 && (
        <details>
          <summary className="flex min-h-11 items-center text-sm text-ink-2">{builder.notes(notes.length)}</summary>
          <div className="space-y-2">
            {notes.map((check) => (
              <CheckMessage key={check.id} status={check.status} message={check.message} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
