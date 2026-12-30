// Erzeugt src/data/seed/prices.json aus data/18-beispielpreise.csv. Zeilen ohne Preis
// («nicht gelistet», «unbekannt», «nicht separat») ergeben kein Angebot.
import { readFile, writeFile } from "node:fs/promises";

const shopIds = { Galaxus: "galaxus", Digitec: "digitec", Brack: "brack", MediaMarkt: "mediamarkt", Interdiscount: "interdiscount" };

function parseCsv(text) {
  const rows = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1).push(quoted?.replaceAll('""', '"') ?? plain);
    if (end !== ",") rows.push([]);
  }
  const [header, ...body] = rows.filter((row) => row.length > 1);
  return body.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]])));
}

const slug = (text) =>
  text.toLowerCase().replaceAll("!", "").replace(/\(mesh\)/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const rappen = (chf) => (/^\d+(\.\d+)?$/.test(chf) ? Math.round(Number(chf) * 100) : null);

/** Marktplatzhändler, falls nicht der Shop selbst verkauft. */
function seller(note) {
  const name =
    note.match(/Angezeigtes Angebot von (.+?)(?: \(Marktplatz|\. )/)?.[1] ??
    note.match(/Verkäufer: (\S+?)\. /)?.[1];
  return name && name !== "keiner" && name !== "MediaMarkt" ? name : null;
}

const source = new URL("../data/18-beispielpreise.csv", import.meta.url);
const prices = parseCsv((await readFile(source, "utf8")).replace(/^\uFEFF/, ""))
  .filter((row) => shopIds[row.shop] && rappen(row.preis_chf) !== null)
  .map((row) => ({
    partSlug: slug(`${row.hersteller} ${row.modell}`),
    shopId: shopIds[row.shop],
    priceRappen: rappen(row.preis_chf),
    shippingRappen: rappen(row.versand_chf),
    status: row.lieferbarkeit,
    url: row.produkt_link,
    seller: seller(row.quelle_notiz),
  }));

await writeFile(new URL("../src/data/seed/prices.json", import.meta.url), JSON.stringify(prices, null, 1) + "\n");
console.log(`${prices.length} Preise geschrieben`);
