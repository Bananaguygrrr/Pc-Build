import { OPENDB } from "@/config/opendb";
import { site } from "@/config/site";

export const layout = {
  title: `${site.name} – PC zusammenstellen und Preise prüfen`,
  description:
    "PC-Teile für die Schweiz zusammenstellen, Kompatibilität und Platz im Gehäuse prüfen und Preise mehrerer Shops in CHF vergleichen.",
  homeLabel: `${site.name}, Startseite`,
  mainNavLabel: "Hauptnavigation",
  footerNavLabel: "Rechtliches und Methodik",
  parts: "Teile",
  search: "Suchen",
  searchParts: "Teile suchen",
  methodology: "Methodik",
  imprint: "Impressum",
  privacy: "Datenschutz",
  affiliateNotice:
    "Zurzeit gibt es hier keine Affiliate-Links. Kommen später welche dazu, sind sie direkt am Link gekennzeichnet. Eine Provision ändert weder Sortierung noch Preisampel.",
  priceNotice: "Preise in CHF inkl. 8,1 % MWST, Versand separat. Gekauft wird beim jeweiligen Shop.",
  dataNotice: `Teiledaten zum grossen Teil aus ${OPENDB.name} (${OPENDB.license}), Details unter Methodik.`,
  notFound: {
    title: "Seite nicht gefunden",
    text: "Unter dieser Adresse gibt es nichts. Vielleicht wurde der Link beim Kopieren abgeschnitten.",
    action: "Zum PC-Builder",
    catalog: "Alle Teile ansehen",
  },
  error: {
    title: "Die Seite konnte nicht geladen werden",
    text: "Dabei ist ein Fehler aufgetreten. Deine Zusammenstellung bleibt in diesem Browser gespeichert.",
    action: "Erneut versuchen",
    home: "Zur Startseite",
  },
};
