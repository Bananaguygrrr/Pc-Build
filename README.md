# PC-Build

PC zusammenstellen, Passform prüfen und Preise bei Schweizer Shops vergleichen.

**Die Preise sind eine einmalige Momentaufnahme vom 30.12.2026. Preisverlauf, technische Daten und Filialen sind Beispiele.** Die Seite sagt das in einem Banner und auf `/methodik`. Vor einem öffentlichen Start muss beides ersetzt werden.

## Daten

`data/18-beispielpreise.csv` enthält 32 Teile bei Galaxus, Digitec, Brack, MediaMarkt und Interdiscount: Preis, Versand, Lieferbarkeit, Produktlink und Marktplatzhändler. Daraus entstehen 137 Angebote. Zeilen mit «nicht gelistet», «unbekannt» oder «nicht separat» (Microspot leitet auf Interdiscount) ergeben kein Angebot. Nach Änderungen an der CSV:

```bash
node scripts/build-prices.mjs
```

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

## PostgreSQL und Seeding

```bash
cp .env.example .env      # DATABASE_URL darin aktivieren
docker compose up -d
npm run db:seed
```

`db:seed` lädt Stammdaten, Postleitzahlen und Beispielpreise, ist wiederholbar und markiert Angebote, die in der Preisliste fehlen, als entfernt. Eine leere Datenbank wird beim ersten Seitenaufruf befüllt. Echte Quellen stehen in `liveAdapters` (`src/db/import.ts`, zurzeit leer) und laufen über `POST /api/cron/import`. Nach Schemaänderungen erzeugt `npm run db:generate` die Migration. Eine laufende App übernimmt neue Preise nach spätestens fünf Minuten, neue Teile oder Shops erst nach einem Neustart.

## Umgebungsvariablen

| Name | Zweck |
| --- | --- |
| `DATABASE_URL` | PostgreSQL. Fehlt sie, läuft PGlite im Speicher. |
| `CRON_SECRET` | Schützt `POST /api/cron/import` (Header `Authorization: Bearer …`). Ohne Wert antwortet der Endpunkt mit 404. |
| `SITE_URL` | Öffentliche Adresse für Metadaten und Sitemap. |

## Prüfen

```bash
npm run lint
npm run typecheck
npm test
```

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/app` | Seiten und API-Routen |
| `src/components` | Oberfläche |
| `src/domain` | Preisampel, Build-Summen, Kompatibilität, Standort, Teilen und Export |
| `src/data` | Beispieldaten und Seed-Adapter |
| `src/db` | Schema, Import, Abfragen |
| `src/i18n` | Texte |
| `src/config` | Name, Betreiberangaben, Schwellenwerte |

## Entscheidungen

Die Regeln für Preisampel, Sortierung und Kompatibilität stehen für Besucher auf `/methodik`. Darüber hinaus gilt:

- **Preisverlauf:** Die Preisliste hat keinen, er wird um den echten Preis simuliert (`src/data/seed/adapter.ts`). Einzelne Teile haben dort gezielt gesunkene Preise oder kurzen Verlauf, damit alle Ampelfarben vorkommen. Die Ampel rechnet mit dem festen Zeitpunkt aus `DEMO_NOW`, solange die Quelle `seed` ist.
- **Demo-Shop:** Den verlangten Fake-Rabatt zeigt der erfundene Shop «Pixelgipfel (Demo)» an einem Netzteil. Keinem echten Shop wird einer angedichtet. Sein Angebot ist teurer als die echten.
- **Abholung:** Die Preisliste sagt nichts dazu. Überall steht «nicht bestätigt», der Umkreisfilter rechnet mit den Beispiel-Filialen der Shops.
- **Marktplatz:** Der Versand eines Marktplatzhändlers kommt zur Bestellung beim Shop dazu und kennt keine Freigrenze.
- **Shops:** Alternate hat keine Preise in der Liste und fehlt deshalb. Damit wirkt «nur Shops aus der Schweiz» zurzeit nicht.
- **Teilen:** Der Build steht versioniert in der Adresse (`?b=1~slug~slug*2`), höchstens 16 Teile. Es gibt keine Tabelle für Builds und keinen Schreib-Endpunkt.
- **Günstigste Mischung:** Versand zählt einmal pro Shop-Bestellung. Ein Angebot mit unbekanntem Versand wird nur genommen, wenn es kein anderes gibt; die Summe bleibt dann unbekannt. Unbekannte Verfügbarkeit gilt nicht als kaufbar.
- **Lieblingsshop:** Die Regel gilt pro Teil, die Schwelle eingeschlossen. Galaxus und Digitec zählen beim Marktvergleich als zwei Händler.
- **Preisampel:** Die Ausnahmen der Recherche für bestätigte starke Preisstürze und für Hinweise zu Streich- und Listenpreisen sind nicht umgesetzt. Ein Rabatt wird nur geprüft, wenn ein Aktionsbeginn bekannt ist.
- **Netzteil:** Last = Prozessor + Grafikkarte + 150 W für den Rest, plus 20 % Reserve. Fehlt die maximale Leistungsaufnahme des Prozessors, bleibt die Last unbekannt.
- **Bildausgänge und SATA-Abschaltungen:** werden geprüft, sobald sie zum Mainboard erfasst sind. Sonst lautet das Ergebnis «Nicht geprüft».
- **«Nur passende»** ist in der Auswahl anfangs aus. Unpassende Teile stehen mit Begründung am Ende.
- **Länder:** Angelegt und aktiv ist nur die Schweiz.
- **3D:** `Build3DView` ist vorbereitet und über `enable3D` ausgeschaltet.

## Postleitzahlen

`src/data/postal-codes.json` stammt aus den Daten von [GeoNames](https://www.geonames.org) (CC BY 4.0), bezogen über das npm-Paket `@worldkit/postal-data`. Neu erzeugen:

```bash
node scripts/build-postal-codes.mjs
```

Das amtliche Verzeichnis von swisstopo wäre die erste Wahl. Es war beim Bau nicht erreichbar.

## Vor einem öffentlichen Start

1. Die Momentaufnahme und den simulierten Verlauf durch erlaubte Quellen ersetzen (Händler-Feeds, Affiliate-Feeds oder Partnerschaften, kein Scraping). Dafür einen `PriceAdapter` schreiben.
2. Technische Daten und Masse der Teile gegen die Datenblätter der Hersteller prüfen.
3. Filialen, Adressen und Koordinaten ersetzen, Versandregeln prüfen.
4. Klären, ob die erhobenen Preise und Links veröffentlicht werden dürfen. Galaxus und Digitec untersagen systematisches automatisiertes Abrufen.
5. Betreiber in `src/config/site.ts` eintragen.
6. Impressum und Datenschutz rechtlich prüfen lassen. Hoster, Serverstandort und Löschfristen der Protokolle fehlen noch.
7. Den Hinweis «Beispieldaten» aus Banner, Chart und Export entfernen, sobald keine Beispiele mehr drin sind, und den Demo-Shop löschen.

`npm audit` meldet vier mittlere Befunde in `drizzle-kit` (altes `esbuild`). Das Paket wird nur beim Entwickeln gebraucht, eine passende Korrektur gibt es noch nicht.

## Namensideen

«PC-Build» ist der Arbeitsname (`src/config/site.ts`). Kandidaten: Fairkora, PCkora, Kitfaro, Viarig, Fairrig. Markenlage und Domains vor einer Wahl prüfen.
