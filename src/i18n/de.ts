import type { Category } from "@/domain/types";

/** Gemeinsame Texte. Modulspezifische Texte liegen in `src/i18n/de/`. */
export const categoryNames: Record<Category, string> = {
  cpu: "Prozessor",
  motherboard: "Mainboard",
  ram: "Arbeitsspeicher",
  gpu: "Grafikkarte",
  ssd: "SSD",
  psu: "Netzteil",
  case: "Gehäuse",
  cooler: "CPU-Kühler",
};

export const common = {
  demoBanner: "Beispieldaten – keine aktuellen Shoppreise",
  skipToContent: "Zum Inhalt springen",
  close: "Schliessen",
};
