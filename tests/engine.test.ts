import { describe, expect, it } from "vitest";
import { CATALOG } from "@/lib/engine/catalog";
import { buildPlan } from "@/lib/engine/plan";
import { estimateCooling } from "@/lib/engine/cooling";
import { delhiClimate, mumbaiClimate, rooftopInput } from "./fixtures";

const placedInside = (plan: ReturnType<typeof buildPlan>, L: number, W: number) =>
  plan.placements.every((p) => p.x - p.rx >= 0 && p.y - p.ry >= 0 && p.x + p.rx <= L + 1e-9 && p.y + p.ry <= W + 1e-9);

describe("catalog", () => {
  it("has unique ids and sane ranges", () => {
    expect(new Set(CATALOG.map((s) => s.id)).size).toBe(CATALOG.length);
    for (const s of CATALOG) {
      expect(s.sunMin).toBeLessThanOrEqual(s.sunMax);
      expect(s.spreadM2).toBeGreaterThan(0);
      expect(s.costInr).toBeGreaterThan(0);
    }
  });
});

describe("buildPlan", () => {
  it("returns a full plan for a Delhi rooftop", () => {
    const plan = buildPlan(rooftopInput(), delhiClimate());
    expect(plan.items.length).toBeGreaterThanOrEqual(4);
    expect(plan.items.some((i) => i.role === "shade")).toBe(true);
    expect(plan.withinBudget).toBe(true);
    expect(plan.totalCostInr).toBeLessThanOrEqual(80000);
    expect(plan.cooling.surfaceDropC[0]).toBeGreaterThan(0);
    expect(plan.cooling.indoorDropC).not.toBeNull();
    expect(placedInside(plan, 10, 8)).toBe(true);
  });

  it("matches item counts to what was actually placed", () => {
    const plan = buildPlan(rooftopInput(), delhiClimate());
    for (const it of plan.items) {
      expect(plan.placements.filter((p) => p.speciesId === it.speciesId)).toHaveLength(it.count);
    }
  });

  it("never places pots on the walkway", () => {
    const plan = buildPlan(rooftopInput(), delhiClimate());
    const walk = plan.zones.find((z) => z.kind === "walkway")!;
    for (const p of plan.placements) {
      const overlaps = p.x + p.rx > walk.x + 0.05 && p.x - p.rx < walk.x + walk.w - 0.05 && p.y + p.ry > walk.y + 0.05 && p.y - p.ry < walk.y + walk.h - 0.05;
      expect(overlaps).toBe(false);
    }
  });

  it("drops heat-sensitive species in a 41 °C summer", () => {
    const plan = buildPlan(rooftopInput(), delhiClimate());
    const ids = plan.items.map((i) => i.speciesId);
    expect(ids).not.toContain("spinach");
    expect(plan.rejected.find((r) => r.speciesId === "spinach")?.reason).toMatch(/too hot/);
  });

  it("enforces the pet-safe filter", () => {
    const plan = buildPlan(rooftopInput({ preferences: { ...rooftopInput().preferences, petSafe: true } }), delhiClimate());
    const petSafeIds = new Set(CATALOG.filter((s) => s.petSafe).map((s) => s.id));
    for (const it of plan.items) expect(petSafeIds.has(it.speciesId)).toBe(true);
  });

  it("leans on edibles when food is a goal", () => {
    const plan = buildPlan(rooftopInput({ preferences: { ...rooftopInput().preferences, food: true } }), delhiClimate());
    expect(plan.items.filter((i) => i.role === "edible").length).toBeGreaterThanOrEqual(3);
  });

  it("trims to a small budget", () => {
    const plan = buildPlan(rooftopInput({ budgetInr: 12000 }), delhiClimate());
    expect(plan.totalCostInr).toBeLessThanOrEqual(12000);
    expect(plan.items.length).toBeGreaterThan(0);
  });

  it("warns when the budget is impossibly low", () => {
    const plan = buildPlan(rooftopInput({ budgetInr: 500 }), delhiClimate());
    expect(plan.withinBudget).toBe(false);
    expect(plan.warnings.join(" ")).toMatch(/budget/);
  });

  it("penalises rot-prone succulents in heavy-rain cities", () => {
    const plan = buildPlan(rooftopInput(), mumbaiClimate());
    const sedum = plan.items.find((i) => i.speciesId === "sedum");
    if (sedum) expect(sedum.reasons.some((r) => /rain/.test(r.text))).toBe(true);
  });

  it("caps plant height on balconies and gives no indoor estimate", () => {
    const plan = buildPlan(rooftopInput({ spaceType: "balcony", lengthM: 3, widthM: 1.5, budgetInr: 20000, sunHours: 4 }), delhiClimate());
    for (const it of plan.items) expect(CATALOG.find((s) => s.id === it.speciesId)!.heightM).toBeLessThanOrEqual(2);
    expect(plan.cooling.indoorDropC).toBeNull();
    expect(placedInside(plan, 3, 1.5)).toBe(true);
  });

  it("prefers drought-tolerant plants with no tap", () => {
    const plan = buildPlan(rooftopInput({ hasWaterTap: false }), delhiClimate());
    expect(plan.costs.some((c) => /Drip/.test(c.label))).toBe(false);
    const avgDrought = plan.items.reduce((n, i) => n + CATALOG.find((s) => s.id === i.speciesId)!.drought * i.count, 0) / plan.items.reduce((n, i) => n + i.count, 0);
    expect(avgDrought).toBeGreaterThan(1);
  });

  it("handles a large roof quickly", () => {
    const t = performance.now();
    buildPlan(rooftopInput({ lengthM: 30, widthM: 20, budgetInr: 1_000_000 }), delhiClimate());
    expect(performance.now() - t).toBeLessThan(2000);
  });

  it("rejects degenerate spaces", () => {
    expect(() => buildPlan(rooftopInput({ lengthM: 0.5 }), delhiClimate())).toThrow(RangeError);
  });

  it("puts shade plants in the strip on the afternoon-sun side", () => {
    for (const side of ["west", "east", "north", "south"] as const) {
      const plan = buildPlan(rooftopInput({ preferences: { ...rooftopInput().preferences, sunSide: side } }), delhiClimate());
      const strip = plan.zones.find((z) => z.kind === "shade-strip")!;
      const shadeIds = new Set(plan.items.filter((i) => i.role === "shade").map((i) => i.speciesId));
      const inStrip = plan.placements.filter(
        (p) => shadeIds.has(p.speciesId) && p.x >= strip.x && p.x <= strip.x + strip.w && p.y >= strip.y && p.y <= strip.y + strip.h,
      );
      expect(inStrip.length).toBeGreaterThan(0);
    }
  });

  it("is deterministic", () => {
    expect(buildPlan(rooftopInput(), delhiClimate())).toEqual(buildPlan(rooftopInput(), delhiClimate()));
  });
});

describe("estimateCooling", () => {
  it("scales with cover and is zero with no plants", () => {
    const base = { spaceType: "rooftop" as const, floorsAbove: 0, areaM2: 80, sunHours: 8, climate: delhiClimate() };
    const none = estimateCooling({ ...base, canopyM2: 0 });
    const half = estimateCooling({ ...base, canopyM2: 40 });
    expect(none.surfaceDropC).toEqual([0, 0]);
    expect(half.surfaceDropC[1]).toBeGreaterThan(5);
    expect(half.acKwhSavedPerYear![0]).toBeGreaterThan(0);
  });
  it("gives no indoor estimate when floors are above", () => {
    const r = estimateCooling({ spaceType: "terrace", floorsAbove: 2, areaM2: 40, canopyM2: 20, sunHours: 6, climate: delhiClimate() });
    expect(r.indoorDropC).toBeNull();
  });
});
