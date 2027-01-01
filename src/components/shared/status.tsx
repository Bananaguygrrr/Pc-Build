import { Check, CircleHelp, Info, OctagonX, TriangleAlert } from "lucide-react";
import type { CheckResult, CheckStatus } from "@/domain/types";
import { builder } from "@/i18n/de/builder";

const styles = {
  compatible: { Icon: Check, color: "text-good" },
  incompatible: { Icon: OctagonX, color: "text-high" },
  warning: { Icon: TriangleAlert, color: "text-fair" },
  info: { Icon: Info, color: "text-ink-2" },
  unknown: { Icon: CircleHelp, color: "text-none" },
} satisfies Record<CheckStatus, unknown>;

export function StatusIcon({ status }: { status: CheckStatus }) {
  const { Icon, color } = styles[status];
  return <Icon aria-hidden size={16} strokeWidth={1.5} className={`shrink-0 ${color}`} />;
}

/** In Listen stehen Fehler und Warnungen im Wortlaut, mehrere offene Prüfungen zusammen in einer Zeile. */
export function RowChecks({ problems, withFix = false }: { problems: CheckResult[]; withFix?: boolean }) {
  const open = problems.filter((check) => check.status === "unknown").length;
  const shown = open > 1 ? problems.filter((check) => check.status !== "unknown") : problems;
  return (
    <>
      {shown.map(({ id, status, message, fix }) => (
        <CheckMessage key={id} status={status} message={message} fix={withFix ? fix : undefined} />
      ))}
      {open > 1 && <CheckMessage status="unknown" message={builder.openChecks(open)} />}
    </>
  );
}

export function CheckMessage({ status, message, fix }: { status: CheckStatus; message: string; fix?: string }) {
  return (
    <p className="flex gap-2 text-sm leading-5">
      <span className="flex h-5 items-center">
        <StatusIcon status={status} />
      </span>
      <span>
        <span className="font-medium">{builder.status[status]}:</span> {message}
        {fix && <span className="block text-ink-2">{fix}</span>}
      </span>
    </p>
  );
}
