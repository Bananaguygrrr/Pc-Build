import type { BuildItem } from "@/domain/types";

/** Vollständiger, kompatibler Spiele-PC als Einstieg für Anfänger. */
export const exampleBuild: BuildItem[] = [
  "amd-ryzen-7-7800x3d",
  "asus-tuf-gaming-b850-plus-wifi",
  "kingston-fury-beast-ddr5-6000-2x16gb",
  "msi-geforce-rtx-5070-ventus-2x-oc-12gb",
  "samsung-990-pro-1tb",
  "corsair-rm850e-2025-850w",
  "fractal-design-north-charcoal-black",
  "arctic-liquid-freezer-iii-pro-360-a-rgb-schwarz",
].map((slug) => ({ slug, quantity: 1 }));
