export const exportTexts = {
  columns: ["Kategorie", "Teil", "Menge", "Shop", "Stückpreis CHF", "Versand CHF", "Link", "Stand"],
  totalWithShipping: "Total inklusive Versand",
  partialWithShipping: (missing: number) =>
    `Teilsumme inklusive Versand, es ${missing === 1 ? "fehlt 1 Teil" : `fehlen ${missing} Teile`} ohne Angebot`,
  partialIncomplete: "Teilsumme inklusive Versand, der Build ist unvollständig",
  noOffer: "kein Angebot",
  priceUnknown: "Preis unbekannt",
  shippingUnknown: "Versand unbekannt",
  shipping: "Versand",
  each: "pro Stück",
  asOf: "Stand",
};
