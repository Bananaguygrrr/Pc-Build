import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { OPENDB } from "@/config/opendb";
import { CATEGORIES, type Category, type Part } from "@/domain/types";

/** Ordner der Kategorie in der Datenbank. */
const FOLDERS: Record<Category, string> = {
  cpu: "CPU",
  motherboard: "Motherboard",
  ram: "RAM",
  gpu: "GPU",
  ssd: "Storage",
  psu: "PSU",
  case: "PCCase",
  cooler: "CPUCooler",
  fan: "CaseFan",
};

/** So stehen die Teile in data/opendb/, geprüft gegen die Schemas von scripts/import-opendb.mjs. */
type Stored = Pick<Part, "slug" | "manufacturer" | "name" | "mpn" | "gtin" | "specs" | "color" | "lighting"> & {
  dimensions: [lengthMm: number | null, widthMm: number | null, heightMm: number | null];
  id: string;
};

/** Alle übernommenen Teile. Sie haben weder Preise noch geprüfte Herstellerangaben. */
export function importedParts(): Part[] {
  return CATEGORIES.flatMap((category) => {
    const file = join(process.cwd(), "data", "opendb", `${category}.json`);
    return (JSON.parse(readFileSync(file, "utf8")) as Stored[]).map(
      ({ dimensions: [lengthMm, widthMm, heightMm], id, ...stored }) =>
        ({
          ...stored,
          category,
          dimensions: { lengthMm, widthMm, heightMm },
          specsSource: null,
          specsCheckedOn: null,
          specsUnverified: [],
          source: `${OPENDB.repository}/blob/${OPENDB.commit}/open-db/${FOLDERS[category]}/${id}.json`,
          license: OPENDB.license,
          modelUrl: null,
          imageUrl: null,
        }) as Part,
    );
  });
}
