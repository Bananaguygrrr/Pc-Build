import type { BuildItem } from "@/domain/types";

/** Vollständiger, kompatibler Spiele-PC als Einstieg für Anfänger. */
export const exampleBuild: BuildItem[] = [
  "amd-ryzen-5-7600",
  "msi-mag-b650-tomahawk-wifi",
  "corsair-vengeance-ddr5-6000-32gb",
  "msi-rtx-4070-super-ventus-2x",
  "samsung-990-pro-1tb",
  "bequiet-pure-power-12-m-750w",
  "fractal-pop-air",
  "thermalright-peerless-assassin-120-se",
].map((slug) => ({ slug, quantity: 1 }));
