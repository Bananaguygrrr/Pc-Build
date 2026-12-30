/** Begründungen der Preisampel. */
export const ratingTexts = {
  invalid: "Kein gültiger Preis.",
  unavailable: "Nicht lieferbar, darum keine Bewertung.",
  stale: "Der Preis ist älter als 48 Stunden.",
  priceError: "Ungewöhnlich tief, bitte im Shop prüfen.",
  shortHistory: "Noch zu wenig Preisverlauf.",
  fakeDiscount: "Möglicher Fake-Rabatt: Vor der Aktion wurde der Preis erhöht.",
  smallerDiscount: "Vor der Aktion wurde der Preis erhöht, der Rabatt ist kleiner als er wirkt.",
  below: (percent: number) => `${percent} % unter dem üblichen Preis.`,
  above: (percent: number) => `Lieber warten: ${percent} % über dem üblichen Preis.`,
  usual: "Nahe am üblichen Preis.",
  cheaperElsewhere: (difference: string) => `Bei einem anderen Händler ${difference} günstiger.`,
  itemPriceOnly: "Versand unbekannt, ohne Versand bewertet.",
};
