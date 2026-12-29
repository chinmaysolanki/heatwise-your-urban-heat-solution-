import { describe, expect, it } from "vitest";
import { measureFromPhoto, polygonArea, selfIntersects } from "@/lib/measure/geometry";

describe("polygonArea", () => {
  it("computes a rectangle in either winding", () => {
    const sq = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }];
    expect(polygonArea(sq)).toBe(12);
    expect(polygonArea([...sq].reverse())).toBe(12);
  });
  it("computes an L shape", () => {
    const l = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 3 }, { x: 0, y: 3 }];
    expect(polygonArea(l)).toBe(6);
  });
});

describe("selfIntersects", () => {
  it("flags a bow-tie", () => {
    expect(selfIntersects([{ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 2, y: 0 }, { x: 0, y: 2 }])).toBe(true);
  });
  it("accepts a square", () => {
    expect(selfIntersects([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }])).toBe(false);
  });
});

describe("measureFromPhoto", () => {
  // 100 px reference = 0.297 m (A4 long side). Outline 1000 × 600 px.
  const ref: [{ x: number; y: number }, { x: number; y: number }] = [{ x: 10, y: 10 }, { x: 110, y: 10 }];
  const outline = [{ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 1000, y: 600 }, { x: 0, y: 600 }];

  it("scales pixel area to square metres", () => {
    const r = measureFromPhoto(ref, 0.297, outline);
    expect(r.areaM2).toBeCloseTo(2.97 * 1.782, 1);
    expect(r.lengthM).toBeCloseTo(2.97, 1);
    expect(r.widthM).toBeCloseTo(1.78, 1);
  });

  it("rejects bad input", () => {
    expect(() => measureFromPhoto([{ x: 0, y: 0 }, { x: 2, y: 0 }], 1, outline)).toThrow(/too short/);
    expect(() => measureFromPhoto(ref, 1, outline.slice(0, 2))).toThrow(/3 corners/);
  });
});
