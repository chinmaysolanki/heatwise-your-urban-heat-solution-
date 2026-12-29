import type { Point } from "./types";

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** Shoelace formula. Absolute area of a simple polygon, in the input's units². */
export function polygonArea(points: Point[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

/** True when any two non-adjacent edges cross. */
export function selfIntersects(points: Point[]): boolean {
  const n = points.length;
  const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const intersect = (p1: Point, p2: Point, p3: Point, p4: Point) =>
    cross(p3, p4, p1) * cross(p3, p4, p2) < 0 && cross(p1, p2, p3) * cross(p1, p2, p4) < 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (intersect(points[i]!, points[(i + 1) % n]!, points[j]!, points[(j + 1) % n]!)) return true;
    }
  return false;
}

/**
 * Longer ÷ shorter side of the smallest rectangle around the outline, at any angle.
 * The smallest one always shares a direction with an edge between two of the points.
 */
export function outlineAspect(points: Point[]): number {
  let best = { area: Infinity, ratio: 1 };
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) {
      const len = distance(points[i]!, points[j]!);
      if (len === 0) continue;
      const ux = (points[j]!.x - points[i]!.x) / len;
      const uy = (points[j]!.y - points[i]!.y) / len;
      const along = points.map((p) => p.x * ux + p.y * uy);
      const across = points.map((p) => p.y * ux - p.x * uy);
      const w = Math.max(...along) - Math.min(...along);
      const h = Math.max(...across) - Math.min(...across);
      if (w * h > 0 && w * h < best.area) best = { area: w * h, ratio: Math.max(w, h) / Math.min(w, h) };
    }
  return best.ratio;
}

export interface OutlineSize {
  areaM2: number;
  /** Sides in metres, longer first, used for the plan layout. */
  lengthM: number;
  widthM: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Area of an outline, and a rectangle that keeps that area and the outline's proportions. */
export function measureOutline(outline: Point[], metresPerUnit = 1): OutlineSize {
  if (outline.length < 3) throw new RangeError("Mark at least 3 corners");
  if (selfIntersects(outline)) throw new RangeError("Outline edges cross; mark corners in order around the space");
  const areaM2 = polygonArea(outline) * metresPerUnit ** 2;
  if (areaM2 < 0.1) throw new RangeError("That outline is too small; mark the corners of the whole space");
  const widthM = Math.sqrt(areaM2 / outlineAspect(outline));
  return { areaM2: r2(areaM2), lengthM: r2(areaM2 / widthM), widthM: r2(widthM) };
}

export interface PhotoMeasureResult extends OutlineSize {
  metresPerPx: number;
}

/**
 * Scale from a reference of known length lying flat on the floor, then measure the outline.
 * Assumes a roughly top-down photo; the UI tells the user this and shows ±15 % on the result.
 */
export function measureFromPhoto(reference: [Point, Point], referenceLengthM: number, outline: Point[]): PhotoMeasureResult {
  const refPx = distance(reference[0], reference[1]);
  if (refPx < 10) throw new RangeError("Reference line is too short; draw it along the full object");
  if (!(referenceLengthM > 0)) throw new RangeError("Reference length must be positive");
  const metresPerPx = referenceLengthM / refPx;
  return { ...measureOutline(outline, metresPerPx), metresPerPx };
}
