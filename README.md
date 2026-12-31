# PC-Build

PC zusammenstellen, Passform prüfen und Preise bei Schweizer Shops vergleichen, ohne Konto.

**Die Preise sind eine einmalige Momentaufnahme vom 30.12.2026. Preisverlauf und Filialen sind Beispiele, technische Daten erst bei 21 von 32 Teilen mit dem Hersteller abgeglichen.** Die Seite sagt das im Banner, beim Teil und auf `/methodik`. Vor einem öffentlichen Start müssen Verlauf und Filialen ersetzt und die übrigen Teile geprüft werden.

## Was die Seite kann

- **Builder** (`/`): drei Start-Builds, freie Liste oder «Schritt für Schritt», Ersetzen und Entfernen mit «Rückgängig», Budget, mehrere im Browser gespeicherte Builds, Link, Text- und CSV-Export.
- **Katalog** (`/teile`): Suche, Filter je Kategorie (Preis, Sockel, Kapazität, Farbe, Beleuchtung), Sortierung, Vergleich von bis zu drei Teilen (`/vergleich`).
- **Preise:** Angebote je Teil, Gesamtpreis mit Versand, günstigste Mischung und Kauf bei einem Shop, Preisampel mit Vergleichswert, Standort und Umkreisfilter.
- **Kompatibilität:** Jeder Befund sagt, wie man ihn behebt, und bietet, wo es welche gibt, passende Ersatzteile an. Fehlt eine Angabe, lautet er «Nicht geprüft», nie «Passt».

## Voraussetzungen

- Node.js 22.18 oder neuer
- optional Docker, falls du PostgreSQL statt der eingebetteten Datenbank willst

## Installation und Start

```bash
npm install
npm run dev
```

Die App läuft auf http://localhost:3000. Ohne `DATABASE_URL` nutzt sie PGlite im Speicher, legt die Tabellen an und lädt die Beispieldaten selbst. Ein Konto oder externer Dienst ist nicht nötig.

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

## PostgreSQL und Seeding

```bash
cp .env.example .env      # DATABASE_URL darin aktivieren
docker compose up -d
npm run db:seed
```

`db:seed` lädt Stammdaten, Postleitzahlen und Beispielpreise, ist wiederholbar und markiert Angebote, die in der Preisliste fehlen, als entfernt. Eine leere Datenbank wird beim ersten Seitenaufruf befüllt. Nach Schemaänderungen erzeugt `npm run db:generate` die Migration. Eine laufende App übernimmt neue Preise nach spätestens fünf Minuten, neue Teile oder Shops erst nach einem Neustart.

## Umgebungsvariablen

| Name | Zweck |
| --- | --- |
| `DATABASE_URL` | PostgreSQL. Fehlt sie, läuft PGlite im Speicher. |
| `CRON_SECRET` | Schützt `POST /api/cron/import` (Header `Authorization: Bearer …`). Ohne Wert antwortet der Endpunkt mit 404. |
| `SITE_URL` | Öffentliche Adresse für Metadaten und Sitemap. |

## Daten

### Beispielpreise

`data/18-beispielpreise.csv` enthält 32 Teile bei Galaxus, Digitec, Brack, MediaMarkt und Interdiscount: Preis, Versand, Lieferbarkeit, Produktlink und Marktplatzhändler. Daraus entstehen 137 Angebote. Zeilen mit «nicht gelistet», «unbekannt» oder «nicht separat» (Microspot leitet auf Interdiscount) ergeben kein Angebot. Nach Änderungen an der CSV:

```bash
node scripts/build-prices.mjs
```

### Herkunft und Prüfstatus

Jedes Angebot, jeder Verlaufswert und jede technische Angabe hat eine eigene Herkunft in der Datenbank. Die Teilseite zeigt bei den technischen Daten «Geprüft mit Herstellerangaben» mit Link und Datum oder «Nicht geprüft».

| Daten | Stand |
| --- | --- |
| Preise, Versand, Links | Erhoben am 30.12.2026, werden nicht nachgeführt |
| Preisverlauf | Simuliert um den echten Preis (`src/data/seed/adapter.ts`) |
| Technische Daten und Masse | 21 von 32 Teilen am 31.12.2026 mit Herstellerangaben abgeglichen, 11 sind ungeprüfte Beispiele |
| Filialen | Beispiele, Abholung überall «nicht bestätigt» |

Adresse und offene Felder jedes geprüften Teils stehen in `VERIFIED` in `src/data/seed/parts.ts`. Werte, die beim Hersteller nicht standen, zeigt die Teilseite als «nicht bestätigt»; die Farbe schwarz stammt dort oft nur aus Name und Herstellernummer. Ungeprüft sind:

- Intel Core Ultra 7 265K, Gigabyte B650 Eagle AX, die vier Kingston-Kits, Crucial T500, Corsair RM850e und RM850x, Noctua NH-D15: Diese Hersteller lehnen automatische Abrufe ab. Das wurde nicht umgangen.
- Seasonic Focus GX-850 V4: Das Datenblatt der Serie nennt die Revision V4 nicht.

Im Builder steht bei der Kompatibilität, welche gewählten Teile ungeprüft sind. Bei abgeglichenen Teilen nennt er die unbestätigten Werte, auf die sich eine Prüfung stützt, etwa die Leistungsaufnahme der AMD-Prozessoren.

### Echte Preisquellen

Eine Quelle ist ein `PriceAdapter` (`src/domain/price-adapter.ts`), eingetragen in `liveAdapters` (`src/db/import.ts`, zurzeit leer). Abgerufen wird nur mit `permission: "granted"`, über `POST /api/cron/import`. Jede Lieferung wird geprüft, Fehlerhaftes übersprungen. Fehlt ein Angebot in der nächsten Lieferung, verschwindet es aus den Listen. `cacheLimitHours` begrenzt, wie lange Daten gespeichert und gezeigt werden. Ein Verlauf zählt nur für die Quelle, die ihn geliefert hat. Sobald eine echte Quelle ein Teil führt, zeigt die Seite dafür keine Beispielangebote mehr.

Shops werden nicht ausgelesen.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/app` | Seiten und API-Routen (`/api/catalog`, `/api/shops`, `/api/postal-codes`, `/api/cron/import`) |
| `src/components` | Oberfläche, getrennt nach Builder, Teil, Standort, Layout |
| `src/domain` | Preisampel, Build-Summen, Kompatibilität, Katalogsuche, Tauschvorschläge, Teilen und Export |
| `src/data` | Beispieldaten, Seed-Adapter, Start-Builds |
| `src/db` | Schema, Import, Abfragen |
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

- **Teilen:** Der Build steht versioniert in der Adresse (`?b=1~slug~slug*2`), höchstens 16 Teile. Es gibt keine Tabelle für Builds und keinen Schreib-Endpunkt.
- **Im Browser:** Build, Standort, Filter, Budget, Vergleich und bis zu 20 gespeicherte Builds liegen in einem `localStorage`-Eintrag, der beim Lesen geprüft wird.
- **Laden:** Der Browser bekommt nicht den ganzen Katalog, sondern lädt Teile bei Bedarf über `/api/catalog` (höchstens 32 Teile und 8 Kategorien je Abfrage). Bewertungen rechnet der Server je Teil und behält sie höchstens fünf Minuten.
- **Keine Routen-Gerüste:** Ein `loading.tsx` verzögerte den ersten Aufbau der Seite. Ladezustände gibt es dort, wo Daten nachkommen.
- **Schneller Aufbau auf dem Handy:** Im Browser laufen weder Zod noch `Intl`. Gespeicherte Einstellungen, Beträge, Daten und die Sortierung übernimmt eigener, getesteter Code, weil Bibliothek und Sprachdaten beim ersten Aufbau spürbar Zeit kosteten. API-Eingaben und Links mit Build prüft weiterhin Zod auf dem Server. Der Katalog bekommt pro Angebot nur die Felder, die er zeigt. `Suspense`-Grenzen um die Zeilen halfen dabei nicht: Wer schon etwas gespeichert hatte, wartete damit viermal so lange, und ohne JavaScript stand nur eine Zeile da.
- **Länder:** Angelegt und aktiv ist nur die Schweiz. «Nur Shops aus der Schweiz» erscheint erst, wenn es ausländische Shops gibt, «Nur Lieferung» erst, wenn ein Shop nicht liefert.
- **3D:** `Build3DView` ist vorbereitet und über `enable3D` ausgeschaltet.

## Grenzen

- Nicht geprüft werden BIOS-Version, Platz für Kabel, Kühlleistung, Lautstärke und Spieleleistung.
- Ebenfalls nicht geprüft: ob ein Radiator oben flachen Arbeitsspeicher verlangt.
- Tauschvorschläge vergleichen nur erfasste Angaben, nicht etwa SSD-Tempo oder WLAN.
- Der Hinweis «Preise vom 30.12.2026, Verlauf simuliert» in Banner und Export ist fest. Kommt eine echte Quelle dazu, muss er angepasst werden, und Teile ohne echte Quelle zeigen weiter Beispielangebote.
- `npm audit` meldet vier mittlere Befunde in `drizzle-kit` (altes `esbuild`). Das Paket wird nur beim Entwickeln gebraucht, eine passende Korrektur gibt es noch nicht.

## Postleitzahlen

`src/data/postal-codes.json` stammt aus den Daten von [GeoNames](https://www.geonames.org) (CC BY 4.0), bezogen über das npm-Paket `@worldkit/postal-data`. Neu erzeugen:

```bash
node scripts/build-postal-codes.mjs
```

Das amtliche Verzeichnis von swisstopo wäre die erste Wahl. Es war beim Bau nicht erreichbar.

## Vor einem öffentlichen Start

1. Die Momentaufnahme und den simulierten Verlauf durch erlaubte Quellen ersetzen (Händler-Feeds, Affiliate-Feeds oder Partnerschaften, kein Scraping).
2. Die 11 ungeprüften Teile von Hand gegen die Datenblätter prüfen, dazu die als «nicht bestätigt» markierten Werte.
3. Filialen, Adressen und Koordinaten ersetzen, Versandregeln prüfen.
4. Klären, ob die erhobenen Preise und Links veröffentlicht werden dürfen. Galaxus und Digitec untersagen systematisches automatisiertes Abrufen.
5. Betreiber in `src/config/site.ts` eintragen.
6. Impressum und Datenschutz rechtlich prüfen lassen. Hoster, Serverstandort und Löschfristen der Protokolle fehlen noch.
7. Den Hinweis auf Beispieldaten aus Banner, Chart und Export entfernen, sobald keine Beispiele mehr drin sind, und den Demo-Shop löschen.

## Namensideen

«PC-Build» ist der Arbeitsname (`src/config/site.ts`). Kandidaten: Fairkora, PCkora, Kitfaro, Viarig, Fairrig. Markenlage und Domains vor einer Wahl prüfen.
