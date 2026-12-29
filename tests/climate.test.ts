import { describe, expect, it } from "vitest";
import { lastFullYear, summarizeDaily } from "@/lib/climate/summarize";
import { delhiLikeDaily } from "./fixtures";

describe("summarizeDaily", () => {
  const s = summarizeDaily(delhiLikeDaily());

  it("finds the hottest month and its mean high", () => {
    expect(s.hottestMonth).toBe(5);
    expect(s.hottestMonthMaxC).toBeGreaterThan(40);
    expect(s.hottestMonthMaxC).toBeLessThan(42);
  });

  it("counts hot days and totals rain", () => {
    expect(s.daysAbove40C).toBeGreaterThan(10);
    expect(s.daysAbove35C).toBeGreaterThan(s.daysAbove40C);
    expect(s.annualRainMm).toBeGreaterThan(750);
    expect(s.annualRainMm).toBeLessThan(850);
  });

  it("returns 12 monthly values and sunshine in hours", () => {
    expect(s.monthlyMaxC).toHaveLength(12);
    expect(s.meanSunshineHours).toBeGreaterThan(6);
    expect(s.meanSunshineHours).toBeLessThan(9);
    expect(s.meanHumidityPct).toBe(53); // 92 monsoon days at 75 %, 273 at 45 %
  });

  it("rejects short series", () => {
    const d = delhiLikeDaily();
    expect(() => summarizeDaily({ ...d, time: d.time.slice(0, 100) })).toThrow(/year/);
  });

  it("tolerates missing values and missing humidity", () => {
    const d = delhiLikeDaily();
    d.temperature_2m_max[3] = null;
    delete d.relative_humidity_2m_mean;
    const r = summarizeDaily(d);
    expect(r.meanHumidityPct).toBeNull();
  });
});

describe("lastFullYear", () => {
  it("returns the previous calendar year", () => {
    expect(lastFullYear(new Date("2026-12-18"))).toEqual({ start: "2025-01-01", end: "2025-12-31" });
  });
});
