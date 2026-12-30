// Erzeugt src/data/postal-codes.json aus den GeoNames-Daten (CC BY 4.0) im npm-Paket
// @worldkit/postal-data. Das Paket wird nur als Text gelesen, nicht ausgeführt.
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const source = "https://registry.npmjs.org/@worldkit/postal-data/-/postal-data-2.0.0.tgz";
const integrity =
  "sha512-lA6OLbQ8NXTUeBfP++Q4u/1rPNRFILoxK8gLBydVgDU0lSv1mY3HUFQPm4hUbowmNQGiRQEoL0lJ7/q34XBQjA==";

async function download() {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`Download fehlgeschlagen: ${response.status}`);
  const archive = Buffer.from(await response.arrayBuffer());
  const digest = `sha512-${createHash("sha512").update(archive).digest("base64")}`;
  if (digest !== integrity) throw new Error("Prüfsumme des Pakets stimmt nicht");
  return gunzipSync(archive);
}

/** Liest eine Datei aus einem Tar-Archiv (Blöcke zu 512 Byte, Grösse oktal im Kopf). */
function readEntry(tar, name) {
  const field = (start, end) => tar.toString("utf8", start, end).split("\0")[0].trim();
  for (let offset = 0; offset + 512 <= tar.length; ) {
    const size = parseInt(field(offset + 124, offset + 136) || "0", 8);
    if (field(offset, offset + 100) === name) {
      return tar.toString("utf8", offset + 512, offset + 512 + size);
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  throw new Error(`${name} fehlt im Paket`);
}

const chData = readEntry(await download(), "package/countries/CH.mjs");
const literal = chData.slice(chData.indexOf("JSON.parse(") + 11, chData.lastIndexOf(");"));
const { codes } = JSON.parse(JSON.parse(literal));

const round = (value) => Math.round(value * 10_000) / 10_000;
// Ein Eintrag pro PLZ und Ort; GeoNames wiederholt einzelne PLZ.
const byKey = new Map();
for (const [zip, places, , , lat, lon] of codes) {
  for (const place of places) {
    // Postfach- und Betriebsadressen wie «Bern 65 SBB» oder «Zürich PF» zählen als der Ort.
    const city = place.replace(/ (\d|PF\b|SPI).*$/, "");
    byKey.set(`${zip} ${city}`, { zip, city, lat: round(lat), lon: round(lon) });
  }
}
const entries = [...byKey.values()].sort(
  (a, b) => a.zip.localeCompare(b.zip) || a.city.localeCompare(b.city, "de-CH"),
);

const target = new URL("../src/data/postal-codes.json", import.meta.url);
await writeFile(target, `[\n${entries.map((entry) => JSON.stringify(entry)).join(",\n")}\n]\n`);
console.log(`${entries.length} Einträge geschrieben`);
