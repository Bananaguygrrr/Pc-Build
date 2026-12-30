import { PSU_HEADROOM } from "@/config/pricing";
import { toBuild, type Build, type BuildLine } from "./build";

/** Pauschale für Mainboard, RAM, Laufwerke, Lüfter und Peripherie (Annahme nach Corsair). */
const PLATFORM_W = 150;

export function powerOf(build: Build): { loadW: number | null; reserveW: number | null } {
  const cpuW = build.cpu?.specs.maxPowerW ?? null;
  const gpuW = build.gpu ? build.gpu.specs.tdpW : 0;
  if (cpuW === null || gpuW === null) return { loadW: null, reserveW: null };

  const loadW = cpuW + gpuW + PLATFORM_W;
  return { loadW, reserveW: Math.ceil(loadW * (1 + PSU_HEADROOM)) };
}

/** `recommendedW` enthält die Reserve und unterschreitet die Empfehlung zur Grafikkarte nicht. */
export function estimatePower(items: BuildLine[]): { loadW: number | null; recommendedW: number | null } {
  const build = toBuild(items);
  const { loadW, reserveW } = powerOf(build);
  return {
    loadW,
    recommendedW: reserveW === null ? null : Math.max(reserveW, build.gpu?.specs.recommendedPsuW ?? 0),
  };
}
