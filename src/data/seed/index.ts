import { seedAdapter } from "./adapter";
import { seedRows } from "./offers";
import { parts } from "./parts";
import { branches, countries, shops } from "./shops";

export const seed = {
  countries,
  parts,
  shops,
  branches,
  offers: seedRows.map(seedAdapter.normalize),
};
