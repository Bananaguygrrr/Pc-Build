# PC-Build

PC zusammenstellen, Passform prüfen und Preise bei Schweizer Shops vergleichen.

**Alle Preise, Filialen, Versandregeln und ergänzten technischen Daten sind Beispiele.** Die Seite sagt das in einem Banner. Vor einem öffentlichen Start müssen sie ersetzt werden.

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

Der Import ist wiederholbar und erzeugt keine Duplikate. Eine leere Datenbank wird auch beim ersten Seitenaufruf befüllt. Nach Änderungen am Schema erzeugt `npm run db:generate` die Migration. Läuft die App während eines `db:seed`, muss sie danach neu starten, weil sie die Daten zwischenspeichert.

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

- **Beispieldaten:** `18-beispielpreise.csv` lag nicht bei, die Daten sind selbst erstellt. Die Ampel rechnet mit dem festen Zeitpunkt aus `DEMO_NOW` (`src/config/pricing.ts`), solange die Quelle `seed` ist.
- **Teilen:** Der Build steht versioniert in der Adresse (`?b=1~slug~slug*2`), höchstens 16 Teile. Es gibt keine Tabelle für Builds und keinen Schreib-Endpunkt.
- **Günstigste Mischung:** Versand zählt einmal pro Shop-Bestellung. Ein Angebot mit unbekanntem Versand wird nur genommen, wenn es kein anderes gibt; die Summe bleibt dann unbekannt. Unbekannte Verfügbarkeit gilt nicht als kaufbar.
- **Lieblingsshop:** Die Regel gilt pro Teil, die Schwelle eingeschlossen. Galaxus und Digitec zählen beim Marktvergleich als zwei Händler.
- **Preisampel:** Die Ausnahmen der Recherche für bestätigte starke Preisstürze und für Hinweise zu Streich- und Listenpreisen sind nicht umgesetzt. Ein Rabatt wird nur geprüft, wenn ein Aktionsbeginn bekannt ist.
- **Netzteil:** Last = Prozessor + Grafikkarte + 150 W für den Rest, plus 20 % Reserve. Fehlt die maximale Leistungsaufnahme des Prozessors, bleibt die Last unbekannt.
- **Nicht geprüft:** Videoausgänge des Mainboards und SATA-Ports, die durch M.2-Steckplätze abgeschaltet werden. Dafür fehlen Felder im Schema.
- **«Nur passende»** ist in der Auswahl anfangs aus. Unpassende Teile stehen mit Begründung am Ende.
- **Länder:** Aktiv ist nur die Schweiz. Deutschland ist inaktiv angelegt, weil Alternate dort sitzt.
- **3D:** `Build3DView` ist vorbereitet und über `enable3D` ausgeschaltet.

## Postleitzahlen

`src/data/postal-codes.json` stammt aus den Daten von [GeoNames](https://www.geonames.org) (CC BY 4.0), bezogen über das npm-Paket `@worldkit/postal-data`. Neu erzeugen:

```bash
node scripts/build-postal-codes.mjs
```

Das amtliche Verzeichnis von swisstopo wäre die erste Wahl. Es war beim Bau nicht erreichbar.

## Vor einem öffentlichen Start

1. Beispieldaten durch erlaubte Quellen ersetzen (Händler-Feeds, Affiliate-Feeds oder Partnerschaften, kein Scraping). Dafür einen `PriceAdapter` schreiben.
2. Technische Daten und Masse der Teile gegen die Datenblätter der Hersteller prüfen.
3. Filialen, Adressen, Koordinaten, Versandregeln und Shop-Links ersetzen. Die Links zeigen heute nur auf die Startseiten.
4. Betreiber in `src/config/site.ts` eintragen.
5. Impressum und Datenschutz rechtlich prüfen lassen. Hoster, Serverstandort und Löschfristen der Protokolle fehlen noch.
6. Den Hinweis «Beispieldaten» aus Banner, Chart und Export entfernen, sobald keine Beispiele mehr drin sind.

`npm audit` meldet vier mittlere Befunde in `drizzle-kit` (altes `esbuild`). Das Paket wird nur beim Entwickeln gebraucht, eine passende Korrektur gibt es noch nicht.

## Namensideen

«PC-Build» ist der Arbeitsname (`src/config/site.ts`). Kandidaten: Fairkora, PCkora, Kitfaro, Viarig, Fairrig. Markenlage und Domains vor einer Wahl prüfen.
