import { describe, expect, it } from "vitest";
import { encodeBuild } from "./share";
import { decodeBuild, isVertical } from "./share-decode";

describe("Share-Link", () => {
  it("stellt Teile und Mengen wieder her", () => {
    const items = [
      { slug: "amd-ryzen-5-7600", quantity: 1 },
      { slug: "kingston-fury-32gb", quantity: 2 },
    ];
    const param = encodeBuild(items);
    expect(encodeURIComponent(param).replaceAll("%2A", "*")).toBe(param);
    expect(decodeBuild(param)).toEqual(items);
  });

  it("fasst 16 Teile mit den längsten Slugs", () => {
    const items = Array.from({ length: 16 }, (_, i) => ({ slug: `${"a".repeat(77)}-${i + 10}`, quantity: 16 }));
    expect(decodeBuild(encodeBuild(items, true))).toEqual(items);
  });

  it("merkt sich, dass die Grafikkarte hochkant steht", () => {
    const items = [{ slug: "amd-ryzen-5-7600", quantity: 1 }];
    const param = encodeBuild(items, true);
    expect(encodeURIComponent(param)).toBe(param);
    expect(isVertical(param)).toBe(true);
    expect(decodeBuild(param)).toEqual(items);
    expect(isVertical(encodeBuild(items))).toBe(false);
  });

  it.each([
    ["leer", ""],
    ["ohne Teile", "1"],
    ["nur die Marke", "1~_hochkant"],
    ["fremde Version", "2~cpu"],
    ["ungültiger Slug", "1~<script>"],
    ["Menge 0", "1~cpu*0"],
    ["Menge zu hoch", "1~cpu*17"],
    ["Menge keine Zahl", "1~cpu*1e1"],
    ["doppeltes Teil", "1~cpu~cpu"],
    ["zu viele Teile", `1~${Array.from({ length: 17 }, (_, i) => `teil-${i}`).join("~")}`],
    // Die Marke zählt nicht als Teil, der Link scheitert allein an seiner Länge.
    ["zu lang", `1~cpu${"~_hochkant".repeat(150)}`],
  ])("lehnt ab: %s", (_, param) => {
    expect(decodeBuild(param)).toBeNull();
  });
});
