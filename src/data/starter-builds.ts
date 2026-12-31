import type { BuildItem } from "@/domain/types";

export interface StarterBuild {
  id: string;
  name: string;
  /** Wofür der Build gedacht ist, ein kurzer Satz. */
  purpose: string;
  items: BuildItem[];
}

const items = (slugs: string[]): BuildItem[] => slugs.map((slug) => ({ slug, quantity: 1 }));

/**
 * Alle Teile schwarz und ohne Beleuchtung, ausser der Wasserkühlung. Beim unbeleuchteten schwarzen Luftkühler
 * ist nicht erfasst, wie hoch der Arbeitsspeicher sein darf, ein Start-Build hätte damit eine offene Prüfung.
 */
const shared = [
  "msi-geforce-rtx-5070-ventus-2x-oc-12gb",
  "corsair-rm850e-2025-850w",
  "fractal-design-north-charcoal-black",
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz",
];

export const starterBuilds: StarterBuild[] = [
  {
    id: "spiele-1440p",
    name: "Spiele in 1440p",
    purpose: "Ryzen 7 mit grossem Cache und RTX 5070",
    items: items([
      "amd-ryzen-7-7800x3d",
      "asus-tuf-gaming-b850-plus-wifi",
      "kingston-fury-beast-ddr5-6000-2x16gb",
      "samsung-990-pro-1tb",
      ...shared,
    ]),
  },
  {
    id: "spiele-sparsam",
    name: "Spiele, weniger Geld",
    purpose: "Ryzen 5 statt Ryzen 7, die Grafikkarte bleibt gleich",
    items: items([
      "amd-ryzen-5-9600x",
      "asus-tuf-gaming-b850-plus-wifi",
      "kingston-fury-beast-ddr5-5600-2x16gb",
      "samsung-990-pro-1tb",
      ...shared,
    ]),
  },
  {
    id: "spiele-und-schnitt",
    name: "Spiele und Videoschnitt",
    purpose: "Ryzen 7 9800X3D, 64 GB Arbeitsspeicher und 2 TB SSD",
    items: items([
      "amd-ryzen-7-9800x3d",
      "msi-mag-b850-tomahawk-max-wifi",
      "kingston-fury-beast-ddr5-6000-2x32gb",
      "samsung-990-evo-plus-2tb",
      ...shared,
    ]),
  },
];
