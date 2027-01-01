# PC-Build

PC zusammenstellen, Passform prüfen und Preise bei Schweizer Shops vergleichen, ohne Konto.

**Die Preise sind eine einmalige Momentaufnahme vom 30.12.2026. Der Preisverlauf ist ein Beispiel. Preise und abgeglichene technische Daten gibt es nur für die 41 eigenen Teile (34 davon mit dem Hersteller abgeglichen); rund 19 600 weitere kommen ungeprüft und ohne Preis aus BuildCores OpenDB.** Die Seite sagt das im Banner, beim Teil und auf `/methodik`. Vor einem öffentlichen Start muss der Verlauf ersetzt und müssen die übrigen eigenen Teile geprüft werden.

## Was die Seite kann

- **Builder** (`/`): drei Start-Builds, freie Liste oder «Schritt für Schritt», Ersetzen und Entfernen mit «Rückgängig», Budget, mehrere im Browser gespeicherte Builds, Link, Text- und CSV-Export.
- **Katalog** (`/teile`): Suche, Filter je Kategorie (Preis, Sockel, Kapazität, Farbe, Beleuchtung), Sortierung, Vergleich von bis zu drei Teilen (`/vergleich`).
- **Preise:** Angebote je Teil, Gesamtpreis mit Versand, günstigste Mischung und Kauf bei einem Shop, Preisampel mit Vergleichswert.
- **Kompatibilität:** Jeder Befund sagt, wie man ihn behebt, und bietet, wo es welche gibt, passende Ersatzteile an. Fehlt eine Angabe, lautet er «Nicht geprüft», nie «Passt».
- **3D-Ansicht** (`/3d`): der Build in den Massen der Teile zusammengesetzt, mit Platzprüfung, hochkanter Grafikkarte und, ohne WebGL, als Seitenansicht.

## Voraussetzungen

- Node.js 22.18 oder neuer

## Installation und Start

```bash
npm install
npm run dev
```

Die App läuft auf http://localhost:3000. Sie braucht weder Datenbank noch Konto oder externen Dienst, die Daten liegen im Code.

Produktions-Build:

```bash
npm run build
npm start
```

## Prüfen

```bash
npm run lint
npm run typecheck
npm test
```

## Umgebungsvariablen

| Name | Zweck |
| --- | --- |
| `SITE_URL` | Öffentliche Adresse für Metadaten und Sitemap. Wirkt beim Build. |
| `NOINDEX` | `1` hält die Seiten aus Suchmaschinen heraus (Header `X-Robots-Tag`), etwa für eine Vorschau. Wirkt beim Build. |

## Daten

### Teile aus BuildCores OpenDB

`data/opendb/` enthält rund 19 600 Teile aus [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db) unter ODC-By 1.0, Stand 5. Oktober 2026. Herkunft, Filter und Lizenz stehen in `data/opendb/README.md`. Die Quellenangabe auf `/methodik` und in der Fusszeile muss bleiben. Der Server lädt die Dateien erst beim ersten Bedarf. Die Teileauswahl im Builder holt die Treffer in Schritten über `/api/search`, der Katalog sucht beim Rendern der Seite.

### Beispielpreise

41 Teile sind selbst gepflegt. Neun davon kamen für die 3D-Ansicht dazu und haben keine Preise.

`data/18-beispielpreise.csv` enthält 32 Teile bei Galaxus, Digitec, Brack, MediaMarkt und Interdiscount: Preis, Versand, Lieferbarkeit, Produktlink und Marktplatzhändler. Daraus entstehen 137 Angebote. Zeilen mit «nicht gelistet», «unbekannt» oder «nicht separat» (Microspot leitet auf Interdiscount) ergeben kein Angebot. Nach Änderungen an der CSV:

```bash
node scripts/build-prices.mjs
```

### Herkunft und Prüfstatus

Jedes Angebot nennt seine Quelle, jedes geprüfte Teil Adresse und Datum der Herstellerangaben. Die Teilseite zeigt bei den technischen Daten «Geprüft mit Herstellerangaben» mit Link und Datum oder «Nicht geprüft».

| Daten | Stand |
| --- | --- |
| Preise, Versand, Links | Erhoben am 30.12.2026, werden nicht nachgeführt |
| Preisverlauf | Simuliert um den echten Preis (`src/data/seed/offers.ts`) |
| Technische Daten und Masse | 34 von 41 Teilen am 31.12.2026 oder 1.1.2027 mit Herstellerangaben abgeglichen, 7 sind ungeprüfte Beispiele |

Adresse und offene Felder jedes geprüften Teils stehen in `VERIFIED` in `src/data/seed/parts.ts`. Werte, die beim Hersteller nicht standen, zeigt die Teilseite als «nicht bestätigt»; die Farbe schwarz stammt dort oft nur aus Name und Herstellernummer. Ungeprüft sind:

- Gigabyte B650 Eagle AX und B850 AORUS ELITE WIFI7, Crucial T500, Corsair RM850e und RM850x, Noctua NH-D15: Diese Hersteller lehnen automatische Abrufe ab. Das wurde nicht umgangen.
- Seasonic Focus GX-850 V4: Das Datenblatt der Serie nennt die Revision V4 nicht.

Im Builder steht bei der Kompatibilität, welche gewählten Teile ungeprüft sind. Bei abgeglichenen Teilen nennt er die unbestätigten Werte, auf die sich eine Prüfung stützt, etwa die Leistungsaufnahme der AMD-Prozessoren.

### Echte Preisquellen

Noch ist keine angebunden, und Shops werden nicht ausgelesen. Datenbank und Import gibt es darum bewusst nicht: Sie hätten nur feste Beispieldaten gehalten. Kommt eine erlaubte Quelle dazu (Händler-Feed, Affiliate-Feed, Partnerschaft), braucht es beides wieder. Der Stand mit Drizzle, PostgreSQL und Import-Job liegt in der Git-Geschichte bei Commit `55aed6c`.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/app` | Seiten und API-Routen (`/api/catalog`, `/api/search`) |
| `src/components` | Oberfläche, getrennt nach Builder, Teil, Layout |
| `src/domain` | Preisampel, Build-Summen, Kompatibilität, Katalogsuche, Tauschvorschläge, Teilen und Export |
| `src/viewer3d` | 3D-Modelle, Zusammenbau und Seitenansicht |
| `src/data` | Beispieldaten, Abfragen, Start-Builds |
| `src/i18n` | Alle Texte |
| `src/config` | Name, Betreiberangaben, Schwellenwerte |

## Entscheidungen

Die Regeln für Preisampel, Sortierung, Kompatibilität und Tauschvorschläge stehen für Besucher auf `/methodik`. Darüber hinaus gilt:

**Preise**

- **Lieblingsshop:** Voreingestellt Galaxus und CHF 5. Die Regel gilt pro Teil, die Schwelle eingeschlossen. Galaxus und Digitec zählen beim Marktvergleich als zwei Händler.
- **Günstigste Mischung:** Versand zählt einmal pro Shop-Bestellung. Ein Angebot mit unbekanntem Versand wird nur genommen, wenn es kein anderes gibt; die Summe bleibt dann unbekannt. Unbekannte Verfügbarkeit gilt nicht als kaufbar.
- **Teilsumme:** Fehlen Teile ohne Angebot oder ganze Kategorien, heisst die Summe überall «Teilsumme», auch im Export.
- **Preisampel:** Die Ausnahmen der Recherche für bestätigte starke Preisstürze und für Hinweise zu Streich- und Listenpreisen sind nicht umgesetzt. Ein Rabatt wird nur geprüft, wenn ein Aktionsbeginn bekannt ist. Die Beispieldaten rechnen mit dem festen Zeitpunkt `DEMO_NOW`.
- **Marktplatz:** Der Versand eines Marktplatzhändlers kommt zur Bestellung beim Shop dazu und kennt keine Freigrenze.
- **Demo-Shop:** Den verlangten Fake-Rabatt zeigt der erfundene Shop «Pixelgipfel (Demo)» an einem Netzteil. Keinem echten Shop wird einer angedichtet. Sein Angebot ist teurer als die echten, er lässt sich nicht als Lieblingsshop wählen.

**Teile und Kompatibilität**

- **Netzteil:** Last = Prozessor + Grafikkarte + 150 W für den Rest, plus 20 % Reserve. Fehlt die maximale Leistungsaufnahme des Prozessors, bleibt die Last unbekannt.
- **Ohne Grafikkarte:** Dann braucht das Mainboard einen Bildausgang. Beim Gigabyte B650 Eagle AX ist er nicht erfasst, solche Builds zeigen deshalb «Nicht alles prüfbar».
- **Bedingungen des Gehäuses:** Das Fractal North bietet mit seitlicher Lüfterhalterung 145 statt 170 mm Kühlerhöhe und mit zwei Festplattenschlitten 155 statt 255 mm für das Netzteil. Ein Teil, das nur ohne diesen Aufbau passt, ergibt eine Warnung. NZXT H5 Flow und Lian Li O11 nehmen E-ATX nur bis 277 und 280 mm Breite, das O11 den 420-mm-Radiator nur mit zusätzlicher Halterung.
- **Netzteil-Empfehlung:** Es gilt die Angabe des Kartenherstellers. ASUS rechnet dabei mit übertakteter Karte und übertaktetem Prozessor, die Werte sind deshalb höher als beim Chiphersteller.
- **Start-Builds:** Alle Teile schwarz und ohne Beleuchtung, ausser der Wasserkühlung. Beim unbeleuchteten schwarzen Luftkühler im Katalog (Dark Rock Pro 6) nennt auch die Herstellerseite keine RAM-Höhe, ein Start-Build hätte damit eine offene Prüfung. Bei der Wasserkühlung ragt der Kühlkopf in der Regel nicht über die Module; die Website nennt das als Hinweis.
- **«Nur passende»** ist in der Auswahl anfangs aus. Unpassende Teile stehen mit Begründung am Ende.

**Technik**

- **Teilen:** Der Build steht versioniert in der Adresse (`?b=1~slug~slug*2`), höchstens 16 Teile; `_hochkant` am Ende merkt sich die Lage der Grafikkarte. Es gibt keinen Schreib-Endpunkt.
- **Im Browser:** Build, Budget, Vergleich und bis zu 20 gespeicherte Builds liegen in einem `localStorage`-Eintrag, der beim Lesen geprüft wird.
- **Laden:** Der Browser bekommt nicht den ganzen Katalog, sondern lädt Teile bei Bedarf über `/api/catalog` (höchstens 32 Teile und 8 Kategorien je Abfrage). Der Server bewertet alle Angebote einmal beim Start, die Teilseiten entstehen schon beim Build.
- **Keine Routen-Gerüste:** Ein `loading.tsx` verzögerte den ersten Aufbau der Seite. Ladezustände gibt es dort, wo Daten nachkommen.
- **Schneller Aufbau auf dem Handy:** Im Browser laufen weder Zod noch `Intl`. Gespeicherte Einstellungen, Beträge, Daten und die Sortierung übernimmt eigener, getesteter Code, weil Bibliothek und Sprachdaten beim ersten Aufbau spürbar Zeit kosteten. API-Eingaben und Links mit Build prüft weiterhin Zod auf dem Server. Der Katalog bekommt pro Angebot nur die Felder, die er zeigt. `Suspense`-Grenzen um die Zeilen halfen dabei nicht: Wer schon etwas gespeichert hatte, wartete damit viermal so lange, und ohne JavaScript stand nur eine Zeile da.
- **Länder:** Erfasst sind nur Schweizer Shops. PLZ, Standort und Filialen gibt es nicht mehr, die Filialen waren erfunden.
- **3D:** `src/viewer3d` baut die Teile aus ihren Massen, three.js wird erst auf `/3d` geladen. Modellquelle, Lizenz und Status je Teil stehen in [3D-MODELLE.md](3D-MODELLE.md); eingebaut ist bisher keine fremde Datei.

## Grenzen

- Nicht geprüft werden BIOS-Version, Platz für Kabel, Kühlleistung, Lautstärke und Spieleleistung.
- Ebenfalls nicht geprüft: ob ein Radiator oben flachen Arbeitsspeicher verlangt.
- Tauschvorschläge vergleichen nur erfasste Angaben, nicht etwa SSD-Tempo oder WLAN.
- Der Hinweis «Preise vom 30.12.2026, Verlauf simuliert» in Banner und Export ist fest. Kommt eine echte Quelle dazu, muss er angepasst werden.

## Vor einem öffentlichen Start

1. Die Momentaufnahme und den simulierten Verlauf durch erlaubte Quellen ersetzen (Händler-Feeds, Affiliate-Feeds oder Partnerschaften, kein Scraping).
2. Die 7 ungeprüften Teile von Hand gegen die Datenblätter prüfen, dazu die als «nicht bestätigt» markierten Werte.
3. Versandregeln prüfen.
4. Klären, ob die erhobenen Preise und Links veröffentlicht werden dürfen. Galaxus und Digitec untersagen systematisches automatisiertes Abrufen.
5. Betreiber in `src/config/site.ts` eintragen.
6. Impressum und Datenschutz rechtlich prüfen lassen. Hoster, Serverstandort und Löschfristen der Protokolle fehlen noch.
7. Den Hinweis auf Beispieldaten aus Banner, Chart und Export entfernen, sobald keine Beispiele mehr drin sind, und den Demo-Shop löschen.

## Namensideen

«PC-Build» ist der Arbeitsname (`src/config/site.ts`). Kandidaten: Fairkora, PCkora, Kitfaro, Viarig, Fairrig. Markenlage und Domains vor einer Wahl prüfen.
