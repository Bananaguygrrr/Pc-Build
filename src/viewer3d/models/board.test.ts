import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { parts } from "@/data/seed/parts";
import { expectDatasheetSize, MAX_TRIANGLES, triangles } from "../testing";
import { CPU_TOP_MM } from "../types";
import { boardModel, cpuModel } from "./board";

const boards = parts.filter((part) => part.category === "motherboard");
const cpus = parts.filter((part) => part.category === "cpu");

describe("Mainboard", () => {
  it.each(boards)("$slug hat die Masse aus dem Datenblatt", (part) => {
    const model = boardModel(part);
    expectDatasheetSize(model, part);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
  });

  it.each(boards)("$slug bleibt am Ursprung und unter 45 mm Höhe", (part) => {
    const { min, max } = new Box3().setFromObject(boardModel(part));
    expect(min.x).toBeGreaterThan(-1);
    expect(max.y).toBeCloseTo(0);
    expect(min.z).toBeCloseTo(0);
    expect(max.z).toBeLessThan(45);
  });
});

describe("Prozessor", () => {
  it.each(cpus)("$slug füllt den Sockel mittig bis zur Kühlerauflage", (part) => {
    const model = cpuModel(part);
    const bounds = new Box3().setFromObject(model);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    expect(size.x).toBeLessThanOrEqual(45);
    expect(size.y).toBeLessThanOrEqual(45);
    expect(bounds.min.z).toBeCloseTo(0);
    expect(bounds.max.z).toBeCloseTo(CPU_TOP_MM);
    expect(center.x).toBeCloseTo(0);
    expect(center.y).toBeCloseTo(0);
    expect(triangles(model)).toBeLessThan(MAX_TRIANGLES);
    expectDatasheetSize(model, part);
  });
});
