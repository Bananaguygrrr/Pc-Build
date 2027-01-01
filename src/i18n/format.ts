// Alles von Hand: Der erste Aufruf von `Intl` lädt die Sprachdaten und hält ein Handy spürbar auf.

const HOUR = 3_600_000;
const grouped = (digits: string) => digits.replace(/\B(?=(\d{3})+$)/g, "’");

/** Auf Zehntel Millimeter. Differenzen von Massen ergeben sonst Zahlen wie 2.8999999999999986. */
export const tenths = (mm: number) => Math.round(mm * 10) / 10;

/** Rappen als «CHF 1’009.00». */
export function formatChf(rappen: number): string {
  const [francs, cents] = (Math.abs(rappen) / 100).toFixed(2).split(".") as [string, string];
  return `CHF${rappen < 0 ? "-" : " "}${grouped(francs)}.${cents}`;
}

/** Anzahl als «19’707». */
export const formatCount = (count: number) => grouped(String(count));

/** Rappen als ganze Franken, «1’009», für die Achse des Preisverlaufs. */
export const formatFrancs = (rappen: number) => grouped(String(Math.round(rappen / 100)));

/** Letzter Sonntag des Monats um 01:00 UTC, dann wechselt die Schweiz zwischen Sommer- und Winterzeit. */
function changeover(year: number, month: number): number {
  const last = new Date(Date.UTC(year, month + 1, 0, 1));
  return last.getTime() - last.getUTCDay() * 24 * HOUR;
}

/** Tag und Uhrzeit in der Schweiz. */
function swiss(iso: string): { day: string; time: string } {
  const instant = Date.parse(iso);
  const year = new Date(instant).getUTCFullYear();
  const summer = instant >= changeover(year, 2) && instant < changeover(year, 9);
  const local = new Date(instant + (summer ? 2 : 1) * HOUR).toISOString();
  return { day: `${local.slice(8, 10)}.${local.slice(5, 7)}.${local.slice(0, 4)}`, time: local.slice(11, 16) };
}

export function formatDay(iso: string): string {
  return swiss(iso).day;
}

export function formatDateTime(iso: string): string {
  const { day, time } = swiss(iso);
  return `${day}, ${time} Uhr`;
}
