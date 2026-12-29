import type { ClimateSummary } from "@/lib/climate/types";
import type { FitReason, PlanInput, Species } from "./types";

export interface ScoredSpecies {
  species: Species;
  score: number;
  reasons: FitReason[];
}

export interface Rejection {
  species: Species;
  reason: string;
}

const HEIGHT_LIMIT_M = { rooftop: 3, terrace: 3, balcony: 2 } as const;
const HEAVY_RAIN_MM = 1800;

/**
 * Hard filters first (things that would kill the plant or break a stated rule),
 * then a weighted 0–100 score. Every point of the score has a reason the user can read.
 */
export function scoreSpecies(
  s: Species,
  input: PlanInput,
  climate: ClimateSummary,
): ScoredSpecies | Rejection {
  const p = input.preferences;
  const sun = input.sunHours;

  if (p.petSafe && !s.petSafe) return { species: s, reason: "Not on the ASPCA pet-safe list" };
  if (sun < s.sunMin - 1) return { species: s, reason: `Needs at least ${s.sunMin} h of sun; you have ${sun} h` };
  if (sun > s.sunMax + 2) return { species: s, reason: `Scorches above ${s.sunMax} h of sun; you have ${sun} h` };
  if (climate.hottestMonthMaxC > s.heatMaxC + 2)
    return { species: s, reason: `Summer highs of ${climate.hottestMonthMaxC} °C are too hot for it` };
  if (s.heightM > HEIGHT_LIMIT_M[input.spaceType])
    return { species: s, reason: `Grows to ${s.heightM} m, too tall for a ${input.spaceType}` };
  if (p.lowMaintenance && s.maintenance === 3) return { species: s, reason: "Needs weekly care" };

  const reasons: FitReason[] = [];

  // Sun: 1 inside the range, 0.6 at the soft edge.
  const sunFit = sun >= s.sunMin && sun <= s.sunMax ? 1 : 0.6;
  reasons.push({
    ok: sunFit === 1,
    text: sunFit === 1 ? `Suits ${sun} h of direct sun` : `Copes with ${sun} h of sun, prefers ${s.sunMin}–${s.sunMax} h`,
  });

  // Heat headroom.
  const headroom = s.heatMaxC - climate.hottestMonthMaxC;
  const heatFit = headroom >= 2 ? 1 : headroom >= 0 ? 0.8 : 0.5;
  reasons.push({
    ok: headroom >= 0,
    text:
      headroom >= 0
        ? `Handles your ${climate.hottestMonthMaxC} °C summer highs`
        : `Stressed at ${climate.hottestMonthMaxC} °C; give it afternoon shade`,
  });

  // Winter.
  const coldFit = climate.coldestMonthMinC >= s.coldMinC ? 1 : 0.6;
  if (coldFit < 1)
    reasons.push({ ok: false, text: `Winter lows of ${climate.coldestMonthMinC} °C slow it down; treat as seasonal` });

  // Water: without a tap, drought tolerance matters a lot.
  const waterFit = input.hasWaterTap ? 0.7 + 0.15 * s.drought : [0.3, 0.7, 1][s.drought]!;
  if (!input.hasWaterTap)
    reasons.push({
      ok: s.drought >= 1,
      text: s.drought === 2 ? "Goes days without water" : s.drought === 1 ? "Can skip a day of watering" : "Needs water every day",
    });

  // Monsoon.
  const wet = climate.annualRainMm >= HEAVY_RAIN_MM;
  const rainFit = wet && !s.monsoonOk ? 0.5 : 1;
  if (wet && !s.monsoonOk) reasons.push({ ok: false, text: `Rots easily in ${climate.annualRainMm} mm of yearly rain` });

  const coolingFit = s.cooling / 5;
  const careFit = p.lowMaintenance ? [1, 0.6, 0][s.maintenance - 1]! : 1 - (s.maintenance - 1) * 0.15;
  const goalFit =
    0.5 + (p.food && s.edible ? 0.5 : 0) + (p.flowers && s.flowering ? 0.4 : 0) - (p.food && !s.edible && s.role === "edible" ? 0.2 : 0);

  if (s.cooling >= 4) reasons.push({ ok: true, text: "Dense leaves: strong shade and cooling" });
  if (p.food && s.edible) reasons.push({ ok: true, text: "Edible harvest" });
  if (p.flowers && s.flowering) reasons.push({ ok: true, text: "Flowers" });

  const weighted =
    sunFit * 20 + heatFit * 20 + coldFit * 5 + waterFit * 15 + rainFit * 5 + coolingFit * 20 + careFit * 5 + Math.min(goalFit, 1) * 10;

  return { species: s, score: Math.round(weighted), reasons };
}

export const isRejection = (r: ScoredSpecies | Rejection): r is Rejection => "reason" in r;
