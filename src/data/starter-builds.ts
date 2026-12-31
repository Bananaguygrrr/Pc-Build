import type { BuildItem } from "@/domain/types";

export interface StarterBuild {
  id: string;
  name: string;
  /** Wofür der Build gedacht ist, ein kurzer Satz. */
  purpose: string;
  items: BuildItem[];
}

const items = (slugs: string[]): BuildItem[] => slugs.map((slug) => ({ slug, quantity: 1 }));

export const starterBuilds: StarterBuild[] = [
  {
    id: "spiele-1440p",
    name: "Spiele in 1440p",
    purpose: "Ryzen 7 mit grossem Cache und RTX 5070",
    items: items([
      "amd-ryzen-7-7800x3d",
      "asus-tuf-gaming-b850-plus-wifi",
      "kingston-fury-beast-ddr5-6000-2x16gb",
      "msi-geforce-rtx-5070-ventus-2x-oc-12gb",
      "samsung-990-pro-1tb",
      "corsair-rm850e-2025-850w",
      "fractal-design-north-charcoal-black",
      "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz",
    ]),
  },
];
