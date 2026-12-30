import { parts } from "./parts";
import { branches, countries, shops } from "./shops";

/** Stammdaten. Die Angebote kommen über den `seedAdapter`. */
export const seed = { countries, parts, shops, branches };
