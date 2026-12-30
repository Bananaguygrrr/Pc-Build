import { features } from "@/config/site";
import type { CheckResult, Part } from "@/domain/types";

export interface Build3DViewProps {
  parts: { part: Part; quantity: number }[];
  checks: CheckResult[];
}

/** Einhängepunkt für den späteren 3D-Viewer. Ohne das Flag `enable3D` entsteht nichts. */
export function Build3DView({ parts, checks }: Build3DViewProps) {
  if (!features.enable3D) return null;
  return (
    <div
      hidden
      data-build-3d
      data-parts={parts.map(({ part }) => part.slug).join(" ")}
      data-checks={checks.map((check) => `${check.id}:${check.status}`).join(" ")}
    />
  );
}
