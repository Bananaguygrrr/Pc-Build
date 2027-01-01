/** Die Liste mit Quelle, Lizenz und Status im Projektordner führt jedes Katalogteil. */
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { partName } from "@/components/shared/specs";
import { parts } from "@/data/seed/parts";

it("3D-MODELLE.md führt jedes Katalogteil", () => {
  const list = readFileSync(new URL("../../3D-MODELLE.md", import.meta.url), "utf8");
  expect(parts.map(partName).filter((name) => !list.includes(`| ${name} |`))).toEqual([]);
});
