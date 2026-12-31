import Link from "next/link";
import { Fragment } from "react";
import { MassLine } from "@/components/shared/mass-line";
import { partName } from "@/components/shared/specs";
import { CheckMessage, StatusIcon } from "@/components/shared/status";
import { estimatePower, overallStatus } from "@/domain/compatibility";
import type { Category, CheckResult, Part } from "@/domain/types";
import { categoryNames } from "@/i18n/de";
import { builder } from "@/i18n/de/builder";
import { DisclosureSummary } from "./disclosure";

/** Status in einer Zeile, für Prüfung, Zusammenfassung und untere Leiste. */
export function OverallStatus({ checks, className = "text-sm" }: { checks: CheckResult[]; className?: string }) {
  const status = overallStatus(checks);
  const count = checks.filter((check) => check.status === status).length;
  return (
    <span className={`inline-flex items-center gap-2 font-medium ${className}`}>
      <StatusIcon status={status} />
      {builder.overall[status](count)}
    </span>
  );
}

interface Props {
  checks: CheckResult[];
  parts: { part: Part; quantity: number }[];
  problems: { check: CheckResult; solveIn: Category }[];
  onShow: (category: Category) => void;
}

export function CompatPanel({ checks, parts, problems, onShow }: Props) {
  const notes = checks.filter((check) => check.status === "info");
  const clearances = checks.filter((check) => check.clearance);
  // «Passt» ist nur so verlässlich wie die Angaben dahinter.
  const unverified = parts.filter(({ part }) => !part.specsSource);
  const { loadW, recommendedW } = estimatePower(parts);

  return (
    <section id="kompatibilitaet" tabIndex={-1} aria-labelledby="compat-title" className="scroll-mt-4 space-y-4">
      <div>
        <h2 id="compat-title" className="text-lg font-medium">
          {builder.compatibility}
        </h2>
        <p role="status" className="mt-1">
          <OverallStatus checks={checks} />
        </p>
        {unverified.length > 0 && (
          <p className="mt-1 text-sm text-ink-3">
            {builder.unverifiedParts}{" "}
            {unverified.map(({ part }, index) => (
              <Fragment key={part.slug}>
                {index > 0 && ", "}
                <Link href={`/teil/${part.slug}`} className="link" aria-label={`${categoryNames[part.category]}: ${partName(part)}`}>
                  {categoryNames[part.category]}
                </Link>
              </Fragment>
            ))}
          </p>
        )}
      </div>
      {problems.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {problems.map(({ check, solveIn }) => (
            <li key={check.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2">
              <div className="min-w-0 flex-[1_1_16rem]">
                <CheckMessage status={check.status} message={check.message} />
              </div>
              <button
                type="button"
                className="btn ml-auto"
                aria-label={(check.status === "unknown" ? builder.lookAt : builder.solveAt)(categoryNames[solveIn])}
                onClick={() => onShow(solveIn)}
              >
                {check.status === "unknown" ? builder.look : builder.solve}
              </button>
            </li>
          ))}
        </ul>
      )}
      {clearances.length > 0 && (
        <div>
          <h3 className="text-sm text-ink-3">{builder.clearances}</h3>
          <div className="mt-2 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {clearances.map((check) => (
              <MassLine key={check.id} {...check.clearance!} />
            ))}
          </div>
        </div>
      )}
      {loadW !== null && recommendedW !== null && (
        <p className="text-sm text-ink-2">{builder.power(loadW, recommendedW)}</p>
      )}
      {notes.length > 0 && (
        <details className="group">
          <DisclosureSummary>{builder.notes(notes.length)}</DisclosureSummary>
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
