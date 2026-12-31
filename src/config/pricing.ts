/** Startwerte der Preisampel (Recherche 06). Beträge in Rappen. */
export const ratingThresholds = {
  greenFactor: 0.95,
  greenMinDifference: 200,
  redFactor: 1.1,
  redMinDifference: 200,
  marketRedFactor: 1.15,
  marketRedMinDifference: 1000,
  marketYellowFactor: 0.95,
  marketYellowMinDifference: 500,
  errorPriceFactor: 0.5,
  minValidDays: 14,
  provisionalBelowDays: 24,
  minValidDaysLongWindow: 60,
  maxAgeHours: 48,
  fakeRiseFactor: 0.05,
  fakeRiseMinDifference: 200,
  fakeTolerance: 0.02,
  fakeMinBaseDays: 7,
} as const;

/** Ein günstigeres Teil wird erst vorgeschlagen, wenn es so viel auf den Gesamtpreis spart. */
export const SWAP_MIN_SAVING_RAPPEN = 500;

/** Erfundener Shop der Beispieldaten, an dem die Rabatterkennung gezeigt wird. */
export const DEMO_SHOP = "pixelgipfel";

/** Zeitpunkt, auf den sich die Beispieldaten beziehen. */
export const DEMO_NOW = new Date("2026-12-30T22:30:00Z");

export const DEFAULT_FAVORITE_SHOP = "galaxus";
export const DEFAULT_FAVORITE_THRESHOLD = 500;

/** Reserve auf die geschätzte Leistungsaufnahme beim Netzteil. */
export const PSU_HEADROOM = 0.2;
