import { describe, expect, it } from "vitest";
import { aimPoint, closeLoop, floorDistance, levelHit, multiply, project, projectSegment, steadyPoint } from "@/lib/measure/ar";
import { measureOutline } from "@/lib/measure/geometry";
import { measurementSchema } from "@/lib/validation";

const at = (x: number, y: number, z: number, upY = 1) => [1, 0, 0, 0, 0, upY, 0, 0, 0, 0, 1, 0, x, y, z, 1];
/** Camera at a position, pitched down by `deg` from looking along −z. */
const camera = (x: number, y: number, z: number, deg: number) => {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, x, y, z, 1];
};

describe("levelHit", () => {
  it("accepts a floor below the phone and rejects walls and tables", () => {
    const cam = camera(0, 0, 0, 45);
    expect(levelHit(at(1, -1.4, -2), cam)).toEqual({ x: 1, y: -1.4, z: -2 });
    expect(levelHit(at(1, -1.4, -2, 0), cam)).toBeNull();
    expect(levelHit(at(1, -0.3, -2), cam)).toBeNull();
  });
});

describe("aimPoint", () => {
  it("needs a detected floor for the first corner", () => {
    expect(aimPoint(null, camera(0, 0, 0, 45), null)).toBeNull();
  });
  it("falls back to the known floor level when the hit is a wall or missing", () => {
    const p = aimPoint(null, camera(0, 0, 0, 45), -1.5)!;
    expect(p.x).toBeCloseTo(0);
    expect(p.y).toBe(-1.5);
    expect(p.z).toBeCloseTo(-1.5);
    expect(aimPoint({ x: 0, y: -0.6, z: -1 }, camera(0, 0, 0, 45), -1.5)!.z).toBeCloseTo(-1.5);
  });
  it("refuses to aim at the horizon", () => {
    expect(aimPoint(null, camera(0, 0, 0, 0), -1.5)).toBeNull();
    expect(aimPoint(null, camera(0, 0, 0, 4), -1.5)).toBeNull();
  });
});

describe("projection", () => {
  const proj = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, -0.1, 0];
  it("puts a point straight ahead in the centre and hides points behind", () => {
    const vp = multiply(proj, at(0, 0, 0));
    expect(project(vp, { x: 0, y: 0, z: -2 }, 400, 800)).toEqual({ x: 200, y: 400 });
    expect(project(vp, { x: 0, y: 0, z: 2 }, 400, 800)).toBeNull();
  });
  it("cuts a line that runs behind the camera", () => {
    const vp = multiply(proj, at(0, 0, 0));
    const s = projectSegment(vp, { x: 0, y: -1, z: -2 }, { x: 0, y: -1, z: 2 }, 400, 800)!;
    expect(s[0]).toEqual({ x: 200, y: 600 });
    expect(s[1].y).toBeGreaterThan(800);
    expect(projectSegment(vp, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 2 }, 400, 800)).toBeNull();
  });
});

describe("measureOutline", () => {
  const rotate = (deg: number) => (p: { x: number; y: number }) => {
    const a = (deg * Math.PI) / 180;
    return { x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) };
  };
  const rect = [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 2 }, { x: 0, y: 2 }];
  it.each([0, 17, 45, 90, 133])("gives 6 × 2 m however the space is turned (%i°)", (deg) => {
    expect(measureOutline(rect.map(rotate(deg)))).toEqual({ areaM2: 12, lengthM: 6, widthM: 2 });
  });
  it("rejects crossed and tiny outlines", () => {
    expect(() => measureOutline([rect[0]!, rect[2]!, rect[1]!, rect[3]!])).toThrow(/cross/);
    expect(() => measureOutline([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }])).toThrow(/too small/);
  });
  it("saves negative scan corners but keeps photo pixels positive", () => {
    const base = { areaM2: 12, lengthM: 6, widthM: 2 };
    const pts = rect.map((p) => ({ x: p.x - 3, y: p.y - 4 }));
    expect(measurementSchema.safeParse({ ...base, method: "ar", outlineM: pts }).success).toBe(true);
    expect(measurementSchema.safeParse({ ...base, method: "photo", outlinePx: pts }).success).toBe(false);
  });
});

describe("steadyPoint", () => {
  const jitter = (i: number, amp: number) => ({ x: 2 + amp * Math.sin(i * 7), y: -1.5, z: -1 + amp * Math.cos(i * 5) });
  it("averages out jitter and ignores a few wild readings", () => {
    const r = Array.from({ length: 30 }, (_, i) => (i % 10 === 0 ? { x: 9, y: -1.5, z: 9 } : jitter(i, 0.01)));
    expect(floorDistance(steadyPoint(r)!, { x: 2, y: 0, z: -1 })).toBeLessThan(0.01);
  });
  it("refuses a moving phone or too few readings", () => {
    expect(steadyPoint(Array.from({ length: 30 }, (_, i) => ({ x: i * 0.02, y: 0, z: 0 })))).toBeNull();
    expect(steadyPoint(Array.from({ length: 5 }, (_, i) => jitter(i, 0)))).toBeNull();
  });
});

describe("closeLoop", () => {
  const square = [[0, 0], [5, 0], [5, 5], [0, 5]].map(([x, z]) => ({ x: x!, y: 0, z: z! }));
  it("leaves a perfect loop alone", () => {
    const r = closeLoop(square, square[0]!);
    expect(r.closureM).toBe(0);
    expect(r.perimeterM).toBe(20);
    expect(r.corners).toEqual(square);
  });
  it("removes drift that grows with the distance walked", () => {
    const drift = 0.01;
    const drifted = square.map((p, i) => ({ ...p, x: p.x + drift * 5 * i }));
    const r = closeLoop(drifted, { x: drift * 20, y: 0, z: 0 });
    expect(r.closureM).toBeCloseTo(0.2);
    r.corners.forEach((p, i) => expect(floorDistance(p, square[i]!)).toBeLessThan(0.005));
  });
});
