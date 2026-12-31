import {
  DEFAULT_FAVORITE_THRESHOLD,
  DEMO_NOW,
  PSU_HEADROOM,
  ratingThresholds as t,
  SWAP_MIN_SAVING_RAPPEN,
} from "@/config/pricing";
import { site } from "@/config/site";
import { formatChf, formatDay } from "@/i18n/format";

/** Abweichung eines Faktors von 1 als Prozentzahl, z. B. 0.95 → «5 %». */
const percent = (factor: number) => `${Math.round(Math.abs(factor - 1) * 100)} %`;
const share = (value: number) => `${Math.round(value * 100)} %`;

export const legal = {
  operator: {
    name: "Name",
    address: "Adresse",
    email: "E-Mail",
    missing: "noch nicht eingetragen",
  },

  imprint: {
    title: "Impressum",
    description: `Wer ${site.name} betreibt und wie man den Betreiber erreicht.`,
    operatorTitle: "Betreiber",
    roleTitle: "Was diese Website ist",
    role: [
      `${site.name} verkauft nichts und nimmt keine Bestellungen an. Der Kaufvertrag kommt mit dem jeweiligen Shop zustande.`,
      "Zu den genannten Shops und Herstellern besteht keine Partnerschaft. Ihre Namen und Marken gehören ihnen und dienen nur dazu, Angebote und Produkte zu bezeichnen.",
    ],
    liabilityTitle: "Haftung",
    liability:
      "Preise, technische Daten und Prüfergebnisse können unvollständig, veraltet oder falsch sein. Massgebend sind die Angaben von Shop und Hersteller beim Kauf. Die zwingende gesetzliche Haftung bleibt unberührt.",
  },

  privacy: {
    title: "Datenschutz",
    description: `Welche Daten ${site.name} bearbeitet: lokale Einstellungen, Standort, geteilte Links und Server-Protokolle.`,
    intro: "Kurz gesagt: kein Konto, keine Cookies, kein Tracking, keine externen Schriften.",
    updated: "Stand: 31. Dezember 2026",
    controllerTitle: "Verantwortlich",
    storageTitle: "Speicherung im Browser",
    storage:
      "Die Website legt im lokalen Speicher des Browsers (localStorage) einen einzigen Eintrag mit dem Schlüssel «pc-build» an. Er bleibt auf dem Gerät, bis er gelöscht wird, und enthält:",
    storageItems: [
      "die Zusammenstellung (Teile und Mengen)",
      "PLZ, Ort und die Koordinaten des PLZ-Mittelpunkts, falls ein Standort angegeben wurde",
      "die gewählten Filter",
      "den Lieblingsshop und den dazugehörigen Schwellenwert",
      "gespeicherte Builds mit Name, Teilen und Zeitpunkt",
      "das Budget und die Teile im Vergleich",
    ],
    storagePurpose:
      "Die Einträge sind nötig, damit diese Funktionen beim nächsten Besuch noch eingestellt sind. Sie werden nicht zur Wiedererkennung von Personen verwendet.",
    delete: "Gespeicherte Daten löschen",
    deleted: "Die gespeicherten Daten wurden gelöscht",
    locationTitle: "Standort",
    location: [
      "Du musst keinen Standort angeben. Ohne PLZ werden alle Angebote für die Schweiz angezeigt.",
      "Die PLZ-Liste wird als Ganzes geladen und im Browser durchsucht. Die eingegebene PLZ geht deshalb nicht an den Server.",
      "Den Gerätestandort fragt die Website erst nach einem Klick auf «Meinen Standort verwenden» ab, und der Browser verlangt dafür eine Erlaubnis. Die Position wird nur im Browser ausgewertet und in die nächste PLZ umgewandelt. Die genauen Koordinaten werden weder gespeichert noch übertragen.",
      "Entfernungen zu Filialen berechnet der Browser selbst, als Luftlinie.",
    ],
    sharingTitle: "Geteilte Links und Exporte",
    sharing: [
      "Ein geteilter Link enthält nur die Teile und ihre Mengen, keinen Standort und keine Einstellungen. Wird er geöffnet, erhält der Server diese Teileliste als Teil der Adresse.",
      "Text- und CSV-Exporte entstehen im Browser.",
    ],
    logsTitle: "Server-Protokolle",
    logs: "Beim Aufruf einer Website erhält der Server technisch bedingt Angaben wie IP-Adresse, Zeitpunkt, aufgerufene Adresse und Browser-Kennung. Dazu gehört, welche Kategorien oder Teile die Website nachlädt. Im Teilekatalog stehen Suchbegriff, Filter und Sortierung in der Adresse und gehen mit ihr an den Server. PLZ, Standortfilter und Budget werden nicht übertragen. Hosting-Anbieter protokollieren solche Angaben, um den Betrieb und die Sicherheit zu gewährleisten. Die Website wertet sie nicht zu Profilen aus. Für Besucher aus der EU stützt sich diese Bearbeitung auf das berechtigte Interesse an einem sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).",
    linksTitle: "Links zu Shops",
    links:
      "Folgst du einem Link zu einem Shop, verlässt du diese Website. Der Shop erfährt dabei höchstens die Adresse dieser Website, nicht die aufgerufene Seite. Dort gilt seine eigene Datenschutzerklärung.",
    rightsTitle: "Rechte",
    rights: [
      "Nach dem Schweizer Datenschutzgesetz (DSG) und, soweit anwendbar, der DSGVO können betroffene Personen Auskunft über ihre Daten verlangen, sie berichtigen oder löschen lassen und einer Bearbeitung widersprechen. Schreib dazu an die oben genannte Adresse.",
      "Beschwerden nimmt in der Schweiz der Eidgenössische Datenschutz- und Öffentlichkeitsbeauftragte (EDÖB) entgegen, in der EU die zuständige Aufsichtsbehörde.",
    ],
  },

  methodology: {
    title: "Methodik",
    description:
      "Wie Preisampel, Gesamtpreis, Kompatibilitätsprüfung und Tauschvorschläge funktionieren, woher die Daten stammen und wo die Grenzen liegen.",
    intro: "So entstehen die Bewertungen auf dieser Website, und das können sie nicht.",
    ratingTitle: "Preisampel",
    rating: [
      "Für jeden Tag zählt der günstigste lieferbare Gesamtpreis eines Teils in der Schweiz. Fehlende Tage werden nicht aufgefüllt, und der heutige Preis fliesst nicht in den Vergleich ein.",
      `Verglichen wird mit dem üblichen Preis, dem Median der letzten 30 Tage. Liegen aus 90 Tagen mindestens ${t.minValidDaysLongWindow} gültige Tage vor und ist deren Median tiefer, gilt dieser. Beim Angebot steht, welcher Wert es war. Ist der Versand eines Angebots unbekannt, wird nur der Artikelpreis verglichen und das vermerkt.`,
    ],
    ratings: {
      green: `Mindestens ${percent(t.greenFactor)} und ${formatChf(t.greenMinDifference)} unter dem Vergleichswert.`,
      yellow: `Im üblichen Bereich. Gelb statt Grün gilt auch, wenn ein anderer Händler mindestens ${percent(t.marketYellowFactor)} und ${formatChf(t.marketYellowMinDifference)} günstiger ist.`,
      red: `Mindestens ${percent(t.redFactor)} und ${formatChf(t.redMinDifference)} über dem Vergleichswert, oder mindestens ${percent(t.marketRedFactor)} und ${formatChf(t.marketRedMinDifference)} teurer als bei einem anderen Händler, oder ein auffälliger Rabatt.`,
      gray: `Weniger als ${t.minValidDays} gültige Tage in den letzten 30 Tagen, Preis älter als ${t.maxAgeHours} Stunden, nicht lieferbar, ungültig oder unter ${share(t.errorPriceFactor)} des Vergleichswerts (möglicher Preisfehler).`,
    },
    provisional: `Mit ${t.minValidDays} bis ${t.provisionalBelowDays - 1} gültigen Tagen oder bei unbekannter Verfügbarkeit ist die Bewertung vorläufig.`,
    discountTitle: "Auffällige Rabatte",
    discount: `Geprüft wird der Artikelpreis desselben Händlers. Hat er den Preis in den 30 Tagen vor der Aktion um mindestens ${share(t.fakeRiseFactor)} und ${formatChf(t.fakeRiseMinDifference)} angehoben, verglichen mit dem Median der 14 Tage davor, und liegt der Aktionspreis höchstens ${share(t.fakeTolerance)} unter dem Preis vor der Erhöhung oder darüber, steht die Ampel auf Rot. Senkt die Aktion den Preis stärker, ist höchstens Gelb möglich. Das beschreibt beobachtete Preise, nicht die Absicht eines Händlers.`,
    sortingTitle: "Sortierung und Gesamtpreis",
    sorting: [
      "Der Gesamtpreis eines Angebots ist Artikelpreis plus Versand. Zuerst stehen lieferbare und bestellbare Angebote, aufsteigend nach Gesamtpreis, danach Angebote mit unbekannter Verfügbarkeit oder unbekanntem Versand, zuunterst die nicht lieferbaren.",
      "Als günstigstes wird nur ein lieferbares, aktuelles Angebot mit bekanntem Gesamtpreis markiert. Das gilt für die erfassten Shops, nicht für den ganzen Markt, und ist unabhängig von der Preisampel.",
      "Beim ganzen PC sucht die günstigste Mischung über die Shops die tiefste Gesamtsumme. Der Versand zählt einmal pro Bestellung und entfällt ab der Freigrenze des Shops. Marktplatzhändler verschicken separat, ihr Versand kommt dazu. Daneben steht der Kauf bei einem einzigen Shop, fehlende Teile werden genannt.",
      `Mit der Lieblingsshop-Regel wird ein Teil bei diesem Shop gekauft, wenn es dort einzeln höchstens um den gewählten Betrag teurer ist als beim günstigsten Angebot. Sonst kommen nur Angebote in Frage, die mehr als diesen Betrag günstiger sind als beim Lieblingsshop. Voreingestellt sind Galaxus und ${formatChf(DEFAULT_FAVORITE_THRESHOLD)}.`,
    ],
    compatibilityTitle: "Kompatibilität",
    compatibility: "Geprüft werden:",
    checks: [
      "Sockel von Prozessor, Mainboard und Kühler",
      "Typ, Bauform, Anzahl und Kapazität des Arbeitsspeichers",
      "Formfaktor von Mainboard und Netzteil zum Gehäuse",
      "Länge und Dicke der Grafikkarte, bei einer Wasserkühlung auch mit Radiator vorne",
      "Höhe und Radiator des Kühlers, Länge des Netzteils, auch unter Bedingungen des Gehäuses wie Lüfterhalterung oder Festplattenschlitten",
      "Höhe des Arbeitsspeichers, wenn der Kühler über die Steckplätze ragt. Bei einer Wasserkühlung nur mit Angabe des Herstellers",
      "Leistung und Stromstecker des Netzteils",
      "M.2-Steckplätze und Einbauplätze für 2,5-Zoll-Laufwerke",
      "SATA-Anschlüsse, auch solche, die belegte M.2-Steckplätze abschalten",
      "Ohne Grafikkarte: Grafikeinheit im Prozessor und Bildausgang am Mainboard",
      "Fehlende Teile",
    ],
    power: `Die Leistungsaufnahme ist eine Schätzung. Für das Netzteil werden ${share(PSU_HEADROOM)} Reserve dazugerechnet und die Empfehlung des Grafikkartenherstellers berücksichtigt.`,
    limits:
      "Bei jedem Problem und jeder fehlenden Angabe steht, was du tun kannst. Nicht abgedeckt sind zum Beispiel die installierte BIOS-Version, der Platz für Kabel, Kühlleistung, Lautstärke und Spieleleistung. Fehlt eine Angabe, lautet das Ergebnis «Nicht geprüft», nie «Passt». Prüfe vor dem Kauf die Datenblätter der Hersteller.",
    swapTitle: "Tauschvorschläge",
    swap: "Als günstigere Variante wird nur ein Teil vorgeschlagen, das in allem Erfassten mindestens gleich viel bietet:",
    swapRules: [
      "Mainboard: gleicher Sockel, Chipsatz, Formfaktor und Speichertyp, nicht weniger Steckplätze, SATA-Anschlüsse und möglicher Arbeitsspeicher",
      "Arbeitsspeicher: gleicher Typ, gleiche Bauform und Modulzahl, nicht weniger Kapazität und Takt, keine höhere Latenz, nicht höher",
      "Grafikkarte: gleicher Grafikchip, nicht weniger Videospeicher",
      "SSD: nicht weniger Speicherplatz, gleiche Bauform und gleiches Protokoll",
      "Netzteil: nicht weniger Watt und Stecker, gleiche Bauform, mindestens gleiche Effizienzklasse",
    ],
    swapNotes: [
      "Prozessoren, Gehäuse und Kühler werden nicht getauscht, weil Leistung, Verarbeitung und Kühlleistung nicht erfasst sind. Auch Lese- und Schreibgeschwindigkeit, WLAN und USB-Anschlüsse werden nicht verglichen.",
      `Die Farbe bleibt, soweit sie bekannt ist, Beleuchtung kommt nie dazu und kein Vorschlag bringt neue Warnungen, Lücken oder Hinweise. Er muss den Gesamtpreis inklusive Versand in der gewählten Kaufvariante um mindestens ${formatChf(SWAP_MIN_SAVING_RAPPEN)} senken. Pro Kategorie wird nur der beste gezeigt.`,
      "Um ein Problem zu beheben, wird je betroffener Kategorie das günstigste Teil vorgeschlagen, das es löst, ohne ein neues zu schaffen. Es kann mehr kosten oder weniger bieten als das bisherige, etwa weniger Speicher oder Rechenleistung.",
    ],
    dataTitle: "Woher die Daten stammen",
    data: [
      "Preise, Versandkosten, Lieferbarkeit und Produktlinks sind eine Momentaufnahme: eine einmalige Erhebung auf den Produktseiten der Shops vom 30.12.2026. Sie werden nicht nachgeführt, ein Preis kann inzwischen anders sein.",
      `Der Preisverlauf ist simuliert, denn die Erhebung enthält keinen. Preisampel und Verlaufswerte zeigen deshalb nur, wie die Bewertung funktioniert. Sie beziehen sich auf den ${formatDay(DEMO_NOW.toISOString())} als festen Zeitpunkt.`,
      "Bei Teilen mit «Geprüft mit Herstellerangaben» stammen Masse und technische Daten aus Datenblättern und Produktseiten der Hersteller, abgeglichen am 31.12.2026. Der Link steht beim Teil, und was dort nicht zu finden war, ist als «nicht bestätigt» markiert. Alle anderen Angaben sind ungeprüfte Beispiele.",
      "Die Filialen sind ungeprüfte Beispielangaben. Ob ein Artikel in einer Filiale abholbar ist, wurde nicht erhoben.",
      "«Pixelgipfel (Demo)» ist ein erfundener Shop. An ihm ist gezeigt, wie ein auffälliger Rabatt erkannt wird.",
    ],
    sourcesTitle: "Neue Preisquellen",
    sources: [
      "Weitere Preise kommen nur aus Quellen, die das erlauben, etwa aus einem Händler-Feed oder einer Partnerschaft. Shops werden nicht ausgelesen. Zurzeit ist keine solche Quelle angebunden.",
      "Jede Lieferung wird geprüft. Angebote ohne gültigen Preis in Franken, ohne https-Link oder zu unbekannten Teilen und Shops werden übersprungen.",
      "Ein Verlauf gehört immer zu seiner Quelle, und jeder Abruf hält den Preis als Tageswert fest. Führt eine echte Quelle ein Teil, werden dessen Beispielangebote samt simuliertem Verlauf nicht mehr gezeigt.",
      "Liefert eine Quelle ein Angebot nicht mehr, verschwindet es aus den Listen, sein Verlauf zählt für vergangene Tage weiter. Kommt gar nichts Brauchbares an, bleibt der bisherige Stand stehen und veraltet.",
      "Erlaubt eine Quelle das Speichern nur befristet, werden ältere Daten gelöscht, auch wenn ein Abruf scheitert.",
    ],
    purchaseTitle: "Kauf und Affiliate-Links",
    purchase: [
      "Gekauft wird beim jeweiligen Shop. Preise und Verfügbarkeit können sich jederzeit ändern. Alle Preise gelten in CHF inkl. 8,1 % MWST, der Versand kommt separat dazu.",
      "Zurzeit gibt es keine Affiliate-Links. Kommen welche dazu, sind sie direkt am Link gekennzeichnet. Eine Provision beeinflusst weder Sortierung noch Preisampel oder Kompatibilität.",
    ],
    sourceTitle: "Quellen",
    source: {
      before: "Postleitzahlen: ",
      between: " (www.geonames.org), Lizenz ",
      after: ", Stand Dezember 2026. Postfachzusätze in Ortsnamen entfernt, Koordinaten auf vier Stellen gerundet.",
    },
  },
};
