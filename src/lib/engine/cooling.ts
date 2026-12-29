import type { ClimateSummary } from "@/lib/climate/types";
import type { CoolingEstimate, SpaceType } from "./types";

/**
 * Deliberately simple, documented model. Every constant is listed here and shown on the
 * "How we estimate" page so users and reviewers can challenge it.
 *
 * Surface: a bare concrete roof in full sun peaks ~20 °C above air temperature; a surface under
 * dense leaves sits ~3 °C above air. Scaled by sun hours (8 h = full) and by green cover.
 * Indoor: top-floor rooms under a fully shaded slab run 1.5–3.5 °C cooler at peak.
 * Energy: heat flux through an uninsulated RCC slab, U ≈ 2.0 W/m²K, day-mean ΔT ≈ 40 % of peak,
 * removed by an AC with COP ≈ 3, counted on days ≥ 35 °C.
 */
export const COOLING_CONSTANTS = {
  bareSurfaceExcessC: 20,
  shadedSurfaceExcessC: 3,
  fullSunHours: 8,
  maxCover: 0.9,
  indoorDropAtFullCoverC: [1.5, 3.5] as const,
  slabUValue: 2.0,
  dayMeanFactor: 0.4,
  acCop: 3,
  minCoolingDays: 30,
  band: [0.75, 1.25] as const,
};

export interface CoolingInput {
  spaceType: SpaceType;
  floorsAbove: number;
  areaM2: number;
  canopyM2: number;
  sunHours: number;
  climate: ClimateSummary;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function estimateCooling(i: CoolingInput): CoolingEstimate {
  const k = COOLING_CONSTANTS;
  const cover = Math.min(k.maxCover, i.areaM2 > 0 ? i.canopyM2 / i.areaM2 : 0);
  const sunFactor = Math.min(i.sunHours, k.fullSunHours) / k.fullSunHours;
  const fullDrop = Math.max(0, k.bareSurfaceExcessC * sunFactor - k.shadedSurfaceExcessC);
  const surface = fullDrop * cover;

  const hotDays = i.climate.daysAbove35C > 0 ? Math.max(i.climate.daysAbove35C, k.minCoolingDays) : 0;
  const coversRoom = i.spaceType !== "balcony" && i.floorsAbove === 0;

  let indoor: [number, number] | null = null;
  let kwh: [number, number] | null = null;
  if (coversRoom) {
    indoor = [r1(k.indoorDropAtFullCoverC[0] * cover), r1(k.indoorDropAtFullCoverC[1] * cover)];
    const thermalKwhPerDay = (i.areaM2 * k.slabUValue * k.dayMeanFactor * surface * 24) / 1000;
    const mid = (thermalKwhPerDay / k.acCop) * hotDays;
    kwh = [Math.round(mid * k.band[0]), Math.round(mid * k.band[1])];
  }

  return {
    greenCoverPct: Math.round(cover * 100),
    surfaceDropC: [r1(surface * k.band[0]), r1(surface * k.band[1])],
    indoorDropC: indoor,
    acKwhSavedPerYear: kwh,
    hotDaysCounted: hotDays,
  };
}
