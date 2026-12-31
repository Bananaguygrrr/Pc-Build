import type { MountPosition } from "@/domain/specs";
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
  fan: "Gehäuselüfter",
};

/** Einbauplatz im Gehäuse, so wie er im Satz steht: «den Radiator oben». */
export const mountNames: Record<MountPosition, string> = {
  rear: "hinten",
  top: "oben",
  front: "vorne",
  side: "an der Seite",
  bottom: "unten",
};

export const common = {
  demoBanner: "Preise vom 30.12.2026, Verlauf simuliert",
  skipToContent: "Zum Inhalt springen",
  close: "Schliessen",
};
