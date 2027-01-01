# Teiledaten aus BuildCores OpenDB

Enthält Informationen aus [BuildCores OpenDB](https://github.com/buildcores/buildcores-open-db), die unter der
ODC Attribution License (ODC-By 1.0) bereitgestellt werden. Der Lizenztext liegt daneben in `LICENSE.txt`.

- Stand: Commit `ef7e601b78875a931a4ad9fa1ccce7000f3e5ecf` vom 5. Oktober 2026. Das ist der letzte Stand unter
  ODC-By. Neuere Stände stehen unter CC BY-NC-SA 4.0 und dürfen hier nicht hinein.
- Erzeugt mit `node scripts/import-opendb.mjs <Ordner eines Klons auf diesem Commit>`. Das Skript prüft Commit
  und Arbeitsverzeichnis. Von Hand wird hier nichts geändert.
- Ein Teil je Zeile, je Kategorie eine Datei. `id` ist der Dateiname im Ordner `open-db/<Kategorie>/` der Quelle.

Übernommen sind nur Teile, die zum Katalog passen und deren wichtigste Angaben da sind:

- Prozessoren, Mainboards und Kühler für AM4, AM5, LGA1200, LGA1700 und LGA1851.
- Arbeitsspeicher DDR4 und DDR5.
- Grafikkarten GeForce RTX 30, 40 und 50, Radeon RX 6000, 7000 und 9000 sowie Intel Arc.
- SSDs ab 200 GB, Netzteile ab 300 W.
- Gehäuse mit angegebenen Aussenmassen, unterstützten Mainboards und maximaler Grafikkartenlänge. Wo die Achsen
  widersprüchlich sind, bleiben die Aussenmasse leer.
- Einzelne Lüfter mit 120 oder 140 mm.

Bei mehreren Farben steht die Hauptfarbe.

Teile, die schon selbst gepflegt sind (`src/data/seed/parts.ts`), fehlen hier. Preise enthält die Quelle nicht.
