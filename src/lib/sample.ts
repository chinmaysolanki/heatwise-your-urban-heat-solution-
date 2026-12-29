import type { ClimateSummary } from "@/lib/climate/types";
import { buildPlan } from "@/lib/engine/plan";
import type { PlanInput } from "@/lib/engine/types";

/** Typical New Delhi year, rounded. Used only for the example on the home page. */
export const SAMPLE_CLIMATE: ClimateSummary = {
  periodStart: "2025-01-01",
  periodEnd: "2025-12-31",
  hottestMonthMaxC: 40.8,
  hottestMonth: 5,
  coldestMonthMinC: 7.5,
  daysAbove40C: 34,
  daysAbove35C: 118,
  annualRainMm: 780,
  meanHumidityPct: 56,
  meanSunshineHours: 7.6,
  monthlyMaxC: [21, 24, 30, 37, 40.8, 39, 35, 34, 34, 33, 28, 23],
  monthlyRainMm: [18, 22, 15, 10, 25, 75, 210, 230, 120, 18, 5, 8],
  source: "open-meteo-archive",
};

export const SAMPLE_INPUT: PlanInput = {
  spaceType: "rooftop",
  lengthM: 9,
  widthM: 6,
  sunHours: 8,
  floorsAbove: 0,
  hasWaterTap: true,
  budgetInr: 60000,
  preferences: { food: true, flowers: false, lowMaintenance: true, petSafe: false, sunSide: "west" },
};

export const samplePlan = () => buildPlan(SAMPLE_INPUT, SAMPLE_CLIMATE);
