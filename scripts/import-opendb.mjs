/**
 * Übernimmt Teile aus BuildCores OpenDB nach data/opendb/.
 *
 *   node scripts/import-opendb.mjs <Klon von github.com/buildcores/buildcores-open-db am Commit COMMIT>
 *
 * Nur der Stand vom 5. Oktober 2026 darf hinein: Er steht unter ODC-By, neuere Stände unter CC BY-NC-SA.
 * Preise, Shop-Verweise und geschätzte Werte übernimmt das Skript nicht. Fehlt eine Angabe, bleibt sie `null`.
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join } from "node:path";

const COMMIT = "ef7e601b78875a931a4ad9fa1ccce7000f3e5ecf";
const OUT = new URL("../data/opendb/", import.meta.url);

// Damit die Schemas und die eigenen Teile aus src/ ohne Build ladbar sind.
registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier.startsWith("@/") ? new URL(`../src/${specifier.slice(2)}.ts`, import.meta.url).href : specifier, context),
});
const { specSchemas } = await import("../src/domain/specs.ts");
const { parts: ownParts } = await import("../src/data/seed/parts.ts");

const source = process.argv[2];
const git = (...args) => execFileSync("git", ["-C", source, ...args], { encoding: "utf8" }).trim();
if (!source || git("rev-parse", "HEAD") !== COMMIT || git("status", "--porcelain", "--", "open-db")) {
  throw new Error(`Erwartet wird ein unveränderter Klon am Commit ${COMMIT}.`);
}

/** Sockel, für die man heute noch baut. */
const PLATFORMS = new Set(["AM4", "AM5", "LGA1200", "LGA1700", "LGA1851"]);
const RAM_TYPES = new Set(["DDR4", "DDR5"]);
const CHIPS = /GeForce RTX (30|40|50)\d\d|Radeon RX (6|7|9)\d{3}|\bArc (A|B)\d{3}/i;
const BOARD_FORMS = { ATX: "ATX", "Micro ATX": "mATX", "Mini-ITX": "ITX", EATX: "E-ATX" };
const PSU_FORMS = { ATX: "ATX", "ATX/EPS": "ATX", SFX: "SFX", "SFX-L": "SFX-L" };
const RADIATORS = new Set([120, 140, 240, 280, 360, 420]);
const VIDEO = [["HDMI", /HDMI/i], ["DisplayPort", /display ?port|\bDP\b/i], ["VGA", /\bVGA\b|D-?Sub/i], ["DVI", /\bDVI/i]];
const COLORS = { BLACK: "black", WHITE: "white", SILVER: "silver", GRAY: "silver", GREY: "silver" };

/** Ein Wert im sinnvollen Bereich, sonst `null`: In den Daten stehen auch Nullen und Tippfehler. */
const within = (value, min, max) => (typeof value === "number" && value >= min && value <= max ? value : null);
const count = (value) => (Number.isInteger(value) && value > 0 ? value : null);
const floor = (value) => (value === null ? null : Math.floor(value));
const sum = (...values) => (values.every((v) => v === null || v === undefined) ? null : values.reduce((a, v) => a + (v ?? 0), 0));
const unique = (values) => [...new Set(values)];
const orNull = (list) => (list.length ? list : null);
const socketName = (name) => name?.replace(/^sTR/, "TR").replace(/\s+/g, "") ?? null;

/** Fehlt bei einem Steckplatz Länge oder Anschlussart, gilt die ganze Liste als unbekannt. */
function m2Slots(slots = []) {
  const result = (slots ?? [])
    .filter((slot) => slot.key !== "E")
    .map(({ size, interface: bus = "" }) => ({
      lengthsMm: unique([...String(size).matchAll(/(?:22|25)(\d{2,3})/g)].map((match) => Number(match[1]))).sort((a, b) => a - b),
      protocols: [...(/pcie|nvme/i.test(bus) ? ["NVMe"] : []), ...(/sata/i.test(bus) ? ["SATA"] : [])],
    }));
  return result.length && result.every((slot) => slot.lengthsMm.length && slot.protocols.length) ? result : null;
}

/** Je Kategorie: Daten im Schema der Website, oder `null`, wenn das Teil nicht hineingehört. Masse: [Länge, Breite, Höhe]. */
const CATEGORIES = {
  cpu: {
    folder: "CPU",
    map(d) {
      const socket = socketName(d.socket);
      if (!PLATFORMS.has(socket)) return null;
      const s = d.specifications ?? {};
      const graphics = s.integratedGraphics?.model;
      const specs = {
        socket,
        cores: count(d.cores?.total),
        threads: count(d.cores?.threads),
        tdpW: count(s.tdp),
        maxPowerW: count(s.ppt),
        integratedGraphics: graphics ? graphics !== "None" : null,
        memoryTypes: orNull((s.memory?.types ?? []).filter((type) => RAM_TYPES.has(type))),
        coolerIncluded: typeof s.includesCooler === "boolean" ? s.includesCooler : null,
      };
      return { specs };
    },
  },
  motherboard: {
    folder: "Motherboard",
    map(d) {
      const socket = socketName(d.socket);
      const formFactor = BOARD_FORMS[d.form_factor];
      const ramType = d.memory?.ram_type;
      if (!PLATFORMS.has(socket) || !formFactor || !RAM_TYPES.has(ramType)) return null;
      const sata = sum(d.storage_devices?.sata_6_gb_s, d.storage_devices?.sata_3_gb_s);
      const video = VIDEO.filter(([, port]) => d.back_panel_ports?.some((name) => port.test(name))).map(([name]) => name);
      const specs = {
        socket,
        chipset: d.chipset?.replace(/^(AMD|Intel) /, "") || null,
        formFactor,
        ramType,
        // Alle Boards dieser Grössen nehmen normale Riegel, bei Mini-ITX gibt es Ausnahmen.
        moduleType: formFactor === "ITX" ? null : "DIMM",
        ramSlots: count(d.memory.slots),
        maxRamGb: count(d.memory.max),
        m2Slots: m2Slots(d.m2_slots),
        // 0 steht auch bei Boards, die nachweislich Anschlüsse haben, und heisst darum unbekannt.
        sataPorts: sata || null,
        videoOutputs: orNull(video),
        m2SataSharing: null,
        biosConfirmedCpus: [],
      };
      return { specs };
    },
  },
  ram: {
    folder: "RAM",
    map(d) {
      if (!RAM_TYPES.has(d.ram_type) || d.form_factor !== "288-pin DIMM" || d.registered === "Registered") return null;
      const modules = count(d.modules?.quantity);
      const capacityGb = count(d.capacity);
      if (!modules || !capacityGb) return null;
      const heightMm = within(d.height, 15, 70);
      const specs = {
        ramType: d.ram_type,
        moduleType: "DIMM",
        modules,
        capacityGb,
        speedMts: count(d.speed),
        casLatency: count(d.cas_latency),
        heightMm,
      };
      return { specs, dimensions: [null, null, heightMm] };
    },
  },
  gpu: {
    folder: "GPU",
    map(d) {
      const length = within(d.length, 100, 450);
      if (!CHIPS.test(d.chipset ?? "") || !length) return null;
      const plugs = d.power_connectors ?? {};
      const pcie8Pin = sum(plugs.pcie_6_pin, plugs.pcie_8_pin);
      const pcie12v2x6 = sum(plugs.pcie_12VHPWR, plugs.pcie_12V_2x6);
      // Über 75 W ohne einen einzigen Stecker ist eine Lücke in den Daten.
      const known = pcie8Pin !== null && pcie12v2x6 !== null && (pcie8Pin + pcie12v2x6 > 0 || !(d.tdp > 75));
      const specs = {
        chip: d.chipset,
        vramGb: count(d.memory),
        tdpW: count(d.tdp),
        recommendedPsuW: null,
        slots: within(d.total_slot_width, 1, 5),
        pcie8Pin: known ? pcie8Pin : null,
        pcie12v2x6: known ? pcie12v2x6 : null,
      };
      return { specs, dimensions: [length, null, null] };
    },
  },
  ssd: {
    folder: "Storage",
    map(d) {
      const m2 = /^M\.2-(?:22|25)(\d{2,3})$/.exec(d.form_factor ?? "");
      const formFactor = m2 ? "M.2" : d.form_factor === '2.5"' ? "2.5" : null;
      const bus = d.interface ?? "";
      const protocol = /PCIe/i.test(bus) ? "NVMe" : /SATA/i.test(bus) ? "SATA" : null;
      if (d.storage_type !== "SSD" || !formFactor || !protocol || (formFactor === "2.5" && protocol === "NVMe")) return null;
      if (!(d.capacity >= 200)) return null;
      const m2LengthMm = m2 ? Number(m2[1]) : null;
      const specs = { capacityGb: Math.round(d.capacity), formFactor, protocol, m2LengthMm };
      // Länge und Breite stehen im Namen der Bauform.
      return { specs, dimensions: [m2LengthMm, m2 ? 22 : null, null] };
    },
  },
  psu: {
    folder: "PSU",
    map(d) {
      const formFactor = PSU_FORMS[d.form_factor];
      if (!formFactor || !(d.wattage >= 300)) return null;
      const rating = d.efficiency_rating;
      const pcie8Pin = d.connectors?.pcie_6_plus_2_pin ?? null;
      const pcie12v2x6 = d.connectors?.pcie_12vhpwr ?? null;
      // Ab 450 W ohne einen einzigen PCIe-Stecker ist eine Lücke in den Daten.
      const known = !(d.wattage >= 450) || (pcie8Pin ?? 0) + (pcie12v2x6 ?? 0) > 0;
      const specs = {
        wattage: Math.round(d.wattage),
        formFactor,
        efficiency: rating && rating !== "None" ? rating.replace("80+", "80 Plus").replace(/ (Standard|White)$/, "") : null,
        pcie8Pin: known ? pcie8Pin : null,
        pcie12v2x6: known ? pcie12v2x6 : null,
      };
      return { specs, dimensions: [within(d.length, 100, 250), null, null] };
    },
  },
  case: {
    folder: "PCCase",
    map(d) {
      const boardForms = unique((d.supported_motherboard_form_factors ?? []).map((form) => BOARD_FORMS[form]).filter(Boolean));
      const { width, depth, height } = d.dimensions_mm ?? {};
      const gpu = floor(within(d.max_video_card_length, 100, 600));
      // Nur benannte Aussenmasse: Im Freitext ist die Reihenfolge von Höhe und Tiefe nicht verlässlich.
      if (!boardForms.length || !gpu || ![width, depth, height].every((mm) => within(mm, 80, 900))) return null;
      const psuForms = unique((d.supported_power_supply_form_factors ?? []).map((form) => PSU_FORMS[form]).filter(Boolean));
      const specs = {
        boardForms,
        psuForms: orNull(psuForms),
        maxGpuLengthMm: gpu,
        maxGpuLengthWithFrontRadiatorMm: null,
        maxGpuSlots: null,
        maxCoolerHeightMm: floor(within(d.max_cpu_cooler_height, 30, 220)),
        maxPsuLengthMm: floor(within(d.max_psu_length, 100, 450)),
        radiatorMounts: null,
        fanMounts: null,
        includedFans: null,
        // Plätze für eine hochkante Karte. Ob eine Halterung beiliegt, steht nicht in den Daten.
        verticalGpu: d.riser_expansion_slots > 0 ? "slots" : null,
        driveBays25: Number.isInteger(d.internal_2_5_bays) ? d.internal_2_5_bays : null,
      };
      // Ein Tower ist schmaler als tief und hoch. Sonst sind die Achsen vertauscht oder das Gehäuse liegt quer,
      // beides lässt sich nicht unterscheiden: dann lieber keine Aussenmasse als falsche.
      const upright = width <= depth && width <= height;
      return { specs, dimensions: upright ? [depth, width, height] : [null, null, null] };
    },
  },
  cooler: {
    folder: "CPUCooler",
    map(d) {
      const sockets = unique((d.cpu_sockets ?? []).map(socketName));
      if (!sockets.some((socket) => PLATFORMS.has(socket))) return null;
      const aio = d.water_cooled === true;
      const radiatorMm = aio && RADIATORS.has(d.radiator_size) ? d.radiator_size : null;
      // Aufgerundet, damit die Platzprüfung nie zu grosszügig ist.
      const heightMm = aio || within(d.height, 20, 200) === null ? null : Math.ceil(d.height);
      if (aio ? !radiatorMm : !heightMm) return null;
      const specs = { kind: aio ? "aio" : "air", sockets, heightMm, radiatorMm, ramClearanceMm: null, coversRam: null };
      return { specs, dimensions: [null, null, heightMm] };
    },
  },
  fan: {
    folder: "CaseFan",
    map(d) {
      // Nur einzelne Lüfter: Bei Paketen stimmte die Menge im Build nicht mit den Einbauplätzen überein.
      if (![120, 140].includes(d.size) || d.quantity !== 1 || d.isOEM) return null;
      const cfm = within(d.max_airflow, 1, 300) ?? within(d.min_airflow, 1, 300);
      const airflowM3h = cfm === null ? null : Math.round(cfm * 16.99) / 10;
      return { specs: { sizeMm: d.size, maxRpm: null, airflowM3h }, dimensions: [d.size, d.size, null] };
    },
  },
};

const norm = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const compact = (text) => norm(text).replaceAll(" ", "");
/** Eigene Teile haben geprüfte Daten und Preise, ihr Doppel aus der Datenbank bleibt draussen. */
const own = new Set(ownParts.flatMap((part) => [part.gtin, part.mpn && compact(part.mpn), compact(part.manufacturer + part.name)]).filter(Boolean));

/** Ohne den Herstellernamen am Anfang, den die Website selbst davorsetzt. */
function title(maker, name, category) {
  const words = name.trim().split(/\s+/);
  const prefix = words.findIndex((_, i) => compact(words.slice(0, i + 1).join(" ")) === compact(maker));
  let text = words.slice(prefix + 1).join(" ");
  // Gehäusenamen zählen in den Daten auch Anschlüsse und Seitenteil auf.
  if (category === "case") {
    text = text.replace(/,? (and |with )?(USB \d|Type-C).*$/i, "").replace(/ with (a )?(Tempered Glass|Solid|Mesh|Acrylic|Tinted)[^,]*$/i, "");
  }
  return text.trim();
}

/** Lange Händlertexte auf das Wesentliche kürzen. */
function shorten(name) {
  // Ohne offene Klammer, wie sie abgeschnittene Texte hinterlassen.
  const closed = (text) => text.replace(/\s*\([^)]*$/, "");
  if (name.length <= 90) return closed(name);
  const head = name.replace(/\s*\([^)]{16,}\)/g, "").split(/, | - | \| /)[0];
  const text = head.length < 20 ? name : head;
  return closed(text.length <= 90 ? text : text.slice(0, 91).replace(/\s+\S*$/, ""));
}

/** Hauptfarbe: die erste genannte. Grau und Silber weichen Schwarz oder Weiss, RGB ist Beleuchtung und keine Farbe. */
function color(values) {
  const names = (values ?? []).map((value) => value.toUpperCase()).filter((value) => value !== "RGB");
  if (!names.length) return null;
  const main = COLORS[names[0]] === "silver" ? (names.find((name) => name === "BLACK" || name === "WHITE") ?? names[0]) : names[0];
  return COLORS[main] ?? "other";
}

function lighting(d) {
  if (d.lighting?.length) return !d.lighting.every((kind) => kind === "None");
  return typeof d.rgb === "boolean" ? d.rgb : null;
}

const found = Object.entries(CATEGORIES).flatMap(([category, { folder, map }]) => {
  const directory = join(source, "open-db", folder);
  return readdirSync(directory)
    .sort()
    .flatMap((file) => {
      const d = JSON.parse(readFileSync(join(directory, file), "utf8"));
      const mapped = map(d);
      const maker = d.metadata?.manufacturer?.trim();
      return mapped && maker && d.metadata.name ? [{ category, d, mapped, maker }] : [];
    });
});

// Je Hersteller die häufigste Schreibweise, bei eigenen Teilen deren Schreibweise.
const spellings = new Map();
for (const { maker } of found) {
  const counts = spellings.get(compact(maker)) ?? new Map();
  spellings.set(compact(maker), counts.set(maker, (counts.get(maker) ?? 0) + 1));
}
const makers = new Map([...spellings].map(([key, counts]) => [key, [...counts].sort((a, b) => b[1] - a[1])[0][0]]));
for (const part of ownParts) makers.set(compact(part.manufacturer), part.manufacturer);

const filled = (value) => Object.values(value).filter((entry) => entry !== null).length;
const slugs = new Set(ownParts.map((part) => part.slug));
const COLOR_WORDS = { black: "Black", white: "White", silver: "Silver" };
mkdirSync(OUT, { recursive: true });

for (const category of Object.keys(CATEGORIES)) {
  /** Je Name ein Teil, das mit den meisten Angaben. */
  const byName = new Map();
  for (const { d, mapped, maker } of found.filter((entry) => entry.category === category)) {
    const manufacturer = makers.get(compact(maker));
    const name = title(maker, d.metadata.name, category);
    const ids = d.identifiers?.identifiers ?? [];
    const numbers = [...(d.metadata.part_numbers ?? []), ...ids.filter((id) => id.type === "mpn").map((id) => id.value)];
    const codes = ids.filter((id) => ["ean", "upc", "gtin"].includes(id.type)).map((id) => String(id.value).replace(/\D/g, "").replace(/^0+/, ""));
    if ([...codes, ...numbers.map(compact), compact(manufacturer + name)].some((key) => key && own.has(key))) continue;

    const record = {
      manufacturer,
      name,
      mpn: numbers[0]?.trim() || null,
      gtin: codes.find((code) => code.length >= 11) ?? null,
      specs: specSchemas[category].parse(mapped.specs),
      dimensions: mapped.dimensions ?? [null, null, null],
      color: color(d.color),
      lighting: lighting(d),
      id: d.opendb_id,
    };
    const key = compact(manufacturer + name);
    const other = byName.get(key);
    if (!other || filled(record.specs) > filled(other.specs)) byName.set(key, record);
  }

  // Werden Namen erst durch das Kürzen gleich, kommt die Farbe oder die Artikelnummer dazu.
  const byShort = Map.groupBy([...byName.values()], (record) => compact(record.manufacturer + shorten(record.name)));
  const records = [...byShort.values()].flatMap((group) => {
    const colored = new Set(group.map((record) => record.color)).size === group.length;
    return group.map((record) => {
      const mark = group.length > 1 ? ((colored && COLOR_WORDS[record.color]) || record.mpn) : null;
      const short = shorten(record.name);
      const name = mark && !short.includes(mark) ? `${short} ${mark}` : short;
      let slug = norm(`${record.manufacturer} ${name}`).replaceAll(" ", "-").slice(0, 72).replace(/-$/, "");
      if (slugs.has(slug)) slug = `${slug}-${record.id.slice(0, 6)}`;
      slugs.add(slug);
      return { slug, ...record, name };
    });
  });
  records.sort((a, b) => (a.slug < b.slug ? -1 : 1));
  writeFileSync(new URL(`${category}.json`, OUT), `[\n${records.map((record) => JSON.stringify(record)).join(",\n")}\n]\n`);
  console.log(category, records.length);
}
copyFileSync(join(source, "LICENSE.txt"), new URL("LICENSE.txt", OUT));
