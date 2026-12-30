const chf = new Intl.NumberFormat("de-CH", { style: "currency", currency: "CHF" });
const dayFormat = new Intl.DateTimeFormat("de-CH", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Europe/Zurich",
});
const timeFormat = new Intl.DateTimeFormat("de-CH", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Zurich",
});

/** Rappen als «CHF 1’009.00». */
export function formatChf(rappen: number): string {
  return chf.format(rappen / 100).replace(/\s/g, " ").replace("'", "’");
}

export function formatDay(iso: string): string {
  return dayFormat.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return `${dayFormat.format(date)}, ${timeFormat.format(date)} Uhr`;
}
