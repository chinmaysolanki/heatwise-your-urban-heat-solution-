import type { ClimateSummary } from "@/lib/climate/types";
import { CATALOG, CATALOG_BY_ID } from "./catalog";
import { estimateCooling } from "./cooling";
import { layoutGarden, type LayoutRequest } from "./layout";
import { isRejection, scoreSpecies, type ScoredSpecies } from "./score";
import type { CostLine, GardenPlan, PlanInput, PlanItem, Role, Species } from "./types";

export const ENGINE_VERSION = "2.0.0";

/** Below this score a species is not worth recommending even if it passes the filters. */
const MIN_SCORE = 55;
/** Fraction of plantable area we try to cover with canopy. */
const TARGET_COVER = 0.85;
/** Average distributed load we are comfortable recommending without a structural check. */
const SAFE_LOAD_KG_M2 = 100;

const PICKS: Record<Role, (i: PlanInput) => number> = {
  shade: (i) => (i.spaceType === "balcony" ? 2 : 3),
  cover: () => 2,
  edible: (i) => (i.preferences.food ? 4 : 1),
  accent: () => 1,
};

/** A garden of 30 tulsi pots is not a garden. Caps per species; leftover space goes to cover. */
const MAX_PER_SPECIES: Record<Role, (i: PlanInput) => number> = {
  shade: () => 40,
  cover: () => 60,
  edible: (i) => (i.preferences.food ? 12 : 6),
  accent: () => 6,
};

const SHARE: Record<Role, (i: PlanInput) => number> = {
  shade: () => 0.4,
  cover: (i) => (i.preferences.food ? 0.2 : 0.4),
  edible: (i) => (i.preferences.food ? 0.35 : 0.1),
  accent: () => 0.05,
};

export function potWeightKg(s: Species): number {
  // Saturated potting mix ≈ 1.1 kg/L, plus plant and pot.
  return s.potLitres * 1.1 + s.heightM * 3 + 2;
}

function costLines(items: PlanItem[], input: PlanInput): CostLine[] {
  const pots = items.reduce((n, it) => n + it.count, 0);
  const plants = items.reduce((n, it) => n + it.count * it.unitCostInr, 0);
  const climbers = items
    .filter((it) => CATALOG_BY_ID.get(it.speciesId)?.category === "climber")
    .reduce((n, it) => n + it.count, 0);

  const lines: CostLine[] = [{ label: "Plants, pots and potting mix", amountInr: plants }];
  lines.push({ label: "Pot feet and drainage layer", amountInr: pots * 60 });
  if (climbers) lines.push({ label: `Trellis for ${climbers} climber${climbers > 1 ? "s" : ""}`, amountInr: climbers * 1200 });
  if (input.hasWaterTap) lines.push({ label: "Drip irrigation kit with timer", amountInr: 2500 + pots * 70 });
  const materials = lines.reduce((n, l) => n + l.amountInr, 0);
  lines.push({ label: "Delivery and setup (estimate)", amountInr: Math.max(1500, Math.round(materials * 0.12)) });
  return lines.map((l) => ({ ...l, amountInr: Math.round(l.amountInr / 10) * 10 }));
}

const total = (lines: CostLine[]) => lines.reduce((n, l) => n + l.amountInr, 0);

export function buildPlan(input: PlanInput, climate: ClimateSummary): GardenPlan {
  if (input.lengthM < 1 || input.widthM < 1) throw new RangeError("Space must be at least 1 m × 1 m");
  const areaM2 = input.lengthM * input.widthM;

  const scored: ScoredSpecies[] = [];
  const rejected: GardenPlan["rejected"] = [];
  for (const s of CATALOG) {
    const r = scoreSpecies(s, input, climate);
    if (isRejection(r)) rejected.push({ speciesId: s.id, name: s.name, reason: r.reason });
    else if (r.score < MIN_SCORE) rejected.push({ speciesId: s.id, name: s.name, reason: `Weak fit (score ${r.score})` });
    else scored.push(r);
  }

  // Pick the best species per role.
  const chosen = new Map<Role, ScoredSpecies[]>();
  for (const role of ["shade", "cover", "edible", "accent"] as Role[]) {
    const pool = scored.filter((x) => x.species.role === role).sort((a, b) => b.score - a.score);
    chosen.set(role, pool.slice(0, PICKS[role](input)));
  }

  // If a role is empty, its share goes to the others.
  const roles = [...chosen.entries()].filter(([, list]) => list.length > 0).map(([r]) => r);
  const shareSum = roles.reduce((n, r) => n + SHARE[r](input), 0);

  // Size requests from the real plantable area (edge, strip and walkway already removed).
  const plantableM2 = layoutGarden(input.spaceType, input.lengthM, input.widthM, input.preferences.sunSide, []).plantableM2;
  const requests: LayoutRequest[] = [];
  let leftoverM2 = 0;
  for (const role of roles) {
    const list = chosen.get(role)!;
    const roleArea = (plantableM2 * TARGET_COVER * SHARE[role](input)) / shareSum;
    const scoreSum = list.reduce((n, x) => n + x.score, 0);
    for (const x of list) {
      const area = (roleArea * x.score) / scoreSum;
      const wanted = Math.max(1, Math.round(area / x.species.spreadM2));
      const count = Math.min(MAX_PER_SPECIES[role](input), wanted);
      leftoverM2 += (wanted - count) * x.species.spreadM2;
      requests.push({ speciesId: x.species.id, role, spreadM2: x.species.spreadM2, count });
    }
  }
  // Space freed by per-species caps goes to ground cover, then shade, so the floor is not left bare.
  for (const role of ["cover", "shade"] as Role[]) {
    for (const r of requests.filter((q) => q.role === role)) {
      if (leftoverM2 <= 0) break;
      const room = MAX_PER_SPECIES[role](input) - r.count;
      const add = Math.min(room, Math.floor(leftoverM2 / r.spreadM2));
      r.count += add;
      leftoverM2 -= add * r.spreadM2;
    }
  }

  const layout = layoutGarden(input.spaceType, input.lengthM, input.widthM, input.preferences.sunSide, requests);
  let placements = layout.placements;

  const byId = new Map(scored.map((x) => [x.species.id, x]));
  const countOf = (id: string) => placements.filter((p) => p.speciesId === id).length;
  const itemsFrom = (): PlanItem[] =>
    requests
      .map((r) => {
        const x = byId.get(r.speciesId)!;
        return {
          speciesId: r.speciesId,
          name: x.species.name,
          scientificName: x.species.scientificName,
          role: r.role,
          count: countOf(r.speciesId),
          unitCostInr: x.species.costInr,
          score: x.score,
          reasons: x.reasons,
          care: x.species.care,
        };
      })
      .filter((it) => it.count > 0);

  // Trim to budget: drop one pot at a time, cheapest-to-lose roles first, never below one pot per species
  // until nothing else is left; then drop the weakest species.
  const trimOrder: Role[] = ["cover", "accent", "edible", "shade"];
  let items = itemsFrom();
  let costs = costLines(items, input);
  let guard = 0;
  while (total(costs) > input.budgetInr && items.length > 0 && guard++ < 2000) {
    const candidate =
      trimOrder
        .flatMap((role) => items.filter((it) => it.role === role && it.count > 1).sort((a, b) => b.count - a.count))
        .at(0) ?? [...items].sort((a, b) => a.score - b.score).at(0)!;
    const idx = placements.map((p) => p.speciesId).lastIndexOf(candidate.speciesId);
    placements = placements.filter((_, i) => i !== idx);
    items = itemsFrom();
    costs = costLines(items, input);
  }

  const species = (id: string) => CATALOG_BY_ID.get(id)!;
  const canopyM2 = items.reduce((n, it) => n + it.count * species(it.speciesId).spreadM2, 0);
  const waterLPerDay = Math.round(items.reduce((n, it) => n + it.count * species(it.speciesId).waterLPerDay, 0));
  const loadKgPerM2 = Math.round(items.reduce((n, it) => n + it.count * potWeightKg(species(it.speciesId)), 0) / areaM2);
  const totalCostInr = total(costs);

  const warnings: string[] = [];
  if (items.length === 0)
    warnings.push("Your budget does not cover even one pot after setup costs. Raise the budget to see a plan.");
  else if (totalCostInr > input.budgetInr)
    warnings.push(`The smallest useful plan costs ₹${totalCostInr.toLocaleString("en-IN")}, above your budget.`);
  if (loadKgPerM2 > SAFE_LOAD_KG_M2)
    warnings.push(
      `Pots add about ${loadKgPerM2} kg/m². Above ${SAFE_LOAD_KG_M2} kg/m², ask a structural engineer before installing.`,
    );
  if (!input.hasWaterTap && waterLPerDay > 30)
    warnings.push(`No tap nearby: expect to carry about ${Math.ceil(waterLPerDay / 15)} buckets a day in summer.`);
  if (layout.placements.length < requests.reduce((n, r) => n + r.count, 0) * 0.6)
    warnings.push("The space is tight, so the plan uses fewer pots than ideal.");

  return {
    engineVersion: ENGINE_VERSION,
    items,
    placements,
    zones: layout.zones,
    costs,
    totalCostInr,
    withinBudget: totalCostInr <= input.budgetInr,
    waterLPerDay,
    loadKgPerM2,
    cooling: estimateCooling({
      spaceType: input.spaceType,
      floorsAbove: input.floorsAbove,
      areaM2,
      canopyM2,
      sunHours: input.sunHours,
      climate,
    }),
    warnings,
    rejected,
  };
}
