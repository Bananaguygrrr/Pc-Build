import type { CheckResult, CheckStatus } from "@/domain/types";
import { toBuild, type BuildLine, type BuildOptions } from "./build";
import { platformRules } from "./platform";
import { spaceRules } from "./space";
import { supplyRules } from "./supply";

export { unconfirmedInputs } from "./inputs";
export { estimatePower } from "./power";

const SEVERITY: CheckStatus[] = ["incompatible", "warning", "unknown", "info", "compatible"];
const RULES = [...platformRules, ...spaceRules, ...supplyRules];

/** Schwerste Befunde zuerst, innerhalb einer Stufe in fester Regelreihenfolge. */
export function checkCompatibility(items: BuildLine[], options?: BuildOptions): CheckResult[] {
  const build = toBuild(items, options);
  if (!items.some((item) => item.quantity > 0)) return [];
  return RULES.flatMap((rule) => rule(build)).sort(
    (a, b) => SEVERITY.indexOf(a.status) - SEVERITY.indexOf(b.status),
  );
}

/** Ohne Prüfergebnis ist der Status unbekannt. */
export function overallStatus(results: CheckResult[]): CheckStatus {
  return SEVERITY.find((status) => results.some((result) => result.status === status)) ?? "unknown";
}
