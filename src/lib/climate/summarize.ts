import type { ClimateSummary, DailyClimateSeries } from "./types";

const round1 = (n: number) => Math.round(n * 10) / 10;

function mean(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : NaN;
}

/** Turns one year of Open-Meteo daily data into the numbers the engine needs. Pure function. */
export function summarizeDaily(daily: DailyClimateSeries): ClimateSummary {
  const n = daily.time.length;
  if (n < 300) throw new Error(`Expected about a year of daily data, got ${n} days`);

  const maxByMonth: number[][] = Array.from({ length: 12 }, () => []);
  const minByMonth: number[][] = Array.from({ length: 12 }, () => []);
  const rainByMonth = new Array<number>(12).fill(0);
  const sunshine: number[] = [];
  const humidity: number[] = [];
  let above40 = 0;
  let above35 = 0;

  for (let i = 0; i < n; i++) {
    const month = Number(daily.time[i]!.slice(5, 7)) - 1;
    const tmax = daily.temperature_2m_max[i];
    const tmin = daily.temperature_2m_min[i];
    const rain = daily.precipitation_sum[i];
    const sun = daily.sunshine_duration[i];
    const rh = daily.relative_humidity_2m_mean?.[i];
    if (tmax != null) {
      maxByMonth[month]!.push(tmax);
      if (tmax >= 40) above40++;
      if (tmax >= 35) above35++;
    }
    if (tmin != null) minByMonth[month]!.push(tmin);
    if (rain != null) rainByMonth[month]! += rain;
    if (sun != null) sunshine.push(sun / 3600);
    if (rh != null) humidity.push(rh);
  }

  const monthlyMax = maxByMonth.map((m) => round1(mean(m)));
  const monthlyMin = minByMonth.map((m) => mean(m));
  if (monthlyMax.some(Number.isNaN)) throw new Error("Climate data is missing whole months of temperature");

  const hottestIdx = monthlyMax.indexOf(Math.max(...monthlyMax));
  const coldestMin = Math.min(...monthlyMin.filter((v) => !Number.isNaN(v)));

  return {
    periodStart: daily.time[0]!,
    periodEnd: daily.time[n - 1]!,
    hottestMonthMaxC: monthlyMax[hottestIdx]!,
    hottestMonth: hottestIdx + 1,
    coldestMonthMinC: round1(coldestMin),
    daysAbove40C: above40,
    daysAbove35C: above35,
    annualRainMm: Math.round(rainByMonth.reduce((a, b) => a + b, 0)),
    meanHumidityPct: humidity.length ? Math.round(mean(humidity)) : null,
    meanSunshineHours: round1(mean(sunshine)),
    monthlyMaxC: monthlyMax,
    monthlyRainMm: rainByMonth.map((v) => Math.round(v)),
    source: "open-meteo-archive",
  };
}

/** Last complete calendar year relative to `now` — archive data lags a few days. */
export function lastFullYear(now: Date): { start: string; end: string } {
  const y = now.getUTCFullYear() - 1;
  return { start: `${y}-01-01`, end: `${y}-12-31` };
}
