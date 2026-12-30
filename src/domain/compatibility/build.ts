import type { Category, CheckResult, CheckStatus, Part, PartOf } from "@/domain/types";

export type BuildLine = { part: Part; quantity: number };

type Line<C extends Category> = { part: PartOf<C>; quantity: number };

export interface Build {
  cpu?: PartOf<"cpu">;
  motherboard?: PartOf<"motherboard">;
  gpu?: PartOf<"gpu">;
  psu?: PartOf<"psu">;
  case?: PartOf<"case">;
  cooler?: PartOf<"cooler">;
  ram: Line<"ram">[];
  ssd: Line<"ssd">[];
}

export function toBuild(items: BuildLine[]): Build {
  const lines = <C extends Category>(category: C) =>
    items.filter((item) => item.part.category === category && item.quantity > 0) as Line<C>[];
  const one = <C extends Category>(category: C) => lines(category)[0]?.part;

  return {
    cpu: one("cpu"),
    motherboard: one("motherboard"),
    gpu: one("gpu"),
    psu: one("psu"),
    case: one("case"),
    cooler: one("cooler"),
    ram: lines("ram"),
    ssd: lines("ssd"),
  };
}

export function result(
  id: string,
  status: CheckStatus,
  categories: Category[],
  message: string,
  clearance?: CheckResult["clearance"],
): CheckResult {
  return { id, status, categories, message, ...(clearance && { clearance }) };
}
