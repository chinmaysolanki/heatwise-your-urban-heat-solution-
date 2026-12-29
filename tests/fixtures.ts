import type { ClimateSummary, DailyClimateSeries } from "@/lib/climate/types";
import type { PlanInput } from "@/lib/engine/types";

/** Synthetic year shaped like Delhi: hot dry May, monsoon Jul–Sep, cool January. */
export function delhiLikeDaily(year = 2025): DailyClimateSeries {
  const monthlyMax = [21, 25, 31, 37, 41, 39, 35, 34, 34, 33, 28, 23];
  const monthlyMin = [7, 10, 15, 21, 26, 28, 27, 26, 25, 19, 13, 8];
  const monthlyRain = [20, 20, 15, 10, 30, 80, 220, 250, 120, 15, 5, 10];
  const days: DailyClimateSeries = {
    time: [],
    temperature_2m_max: [],
    temperature_2m_min: [],
    precipitation_sum: [],
    sunshine_duration: [],
    relative_humidity_2m_mean: [],
  };
  const d = new Date(Date.UTC(year, 0, 1));
  while (d.getUTCFullYear() === year) {
    const m = d.getUTCMonth();
    const dayOfMonth = d.getUTCDate();
    const wobble = Math.sin(dayOfMonth) * 2.5;
    days.time.push(d.toISOString().slice(0, 10));
    days.temperature_2m_max.push(monthlyMax[m]! + wobble);
    days.temperature_2m_min.push(monthlyMin[m]! + wobble / 2);
    days.precipitation_sum.push(monthlyRain[m]! / 30);
    days.sunshine_duration.push((m >= 6 && m <= 8 ? 5 : 8.5) * 3600);
    days.relative_humidity_2m_mean!.push(m >= 6 && m <= 8 ? 75 : 45);
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days;
}

export const delhiClimate = (): ClimateSummary => ({
  periodStart: "2025-01-01",
  periodEnd: "2025-12-31",
  hottestMonthMaxC: 41.2,
  hottestMonth: 5,
  coldestMonthMinC: 7.1,
  daysAbove40C: 38,
  daysAbove35C: 120,
  annualRainMm: 795,
  meanHumidityPct: 55,
  meanSunshineHours: 7.7,
  monthlyMaxC: [21, 25, 31, 37, 41, 39, 35, 34, 34, 33, 28, 23],
  monthlyRainMm: [20, 20, 15, 10, 30, 80, 220, 250, 120, 15, 5, 10],
  source: "open-meteo-archive",
});

export const mumbaiClimate = (): ClimateSummary => ({
  ...delhiClimate(),
  hottestMonthMaxC: 33.5,
  coldestMonthMinC: 17,
  daysAbove40C: 0,
  daysAbove35C: 12,
  annualRainMm: 2400,
  meanHumidityPct: 75,
});

export const rooftopInput = (over: Partial<PlanInput> = {}): PlanInput => ({
  spaceType: "rooftop",
  lengthM: 10,
  widthM: 8,
  sunHours: 8,
  floorsAbove: 0,
  hasWaterTap: true,
  budgetInr: 80000,
  preferences: { food: false, flowers: true, lowMaintenance: false, petSafe: false, sunSide: "west" },
  ...over,
});
