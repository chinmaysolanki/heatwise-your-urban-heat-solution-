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

export interface PhotoMeasureResult {
  areaM2: number;
  /** Bounding-box sides in metres, longer first, used for the plan layout. */
  lengthM: number;
  widthM: number;
  metresPerPx: number;
}

/**
 * Scale from a reference of known length lying flat on the floor, then measure the outline.
 * Assumes a roughly top-down photo; the UI tells the user this and shows ±15 % on the result.
 * The rectangle we plan on keeps the measured area and the outline's aspect ratio.
 */
export function measureFromPhoto(reference: [Point, Point], referenceLengthM: number, outline: Point[]): PhotoMeasureResult {
  const refPx = distance(reference[0], reference[1]);
  if (refPx < 10) throw new RangeError("Reference line is too short; draw it along the full object");
  if (referenceLengthM <= 0) throw new RangeError("Reference length must be positive");
  if (outline.length < 3) throw new RangeError("Mark at least 3 corners");
  if (selfIntersects(outline)) throw new RangeError("Outline edges cross; mark corners in order around the space");

  const metresPerPx = referenceLengthM / refPx;
  const areaM2 = polygonArea(outline) * metresPerPx ** 2;
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const bw = Math.max(...xs) - Math.min(...xs);
  const bh = Math.max(...ys) - Math.min(...ys);
  const ratio = Math.max(bw, bh) / Math.max(1, Math.min(bw, bh));
  const widthM = Math.sqrt(areaM2 / ratio);
  const lengthM = areaM2 / widthM;
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return { areaM2: r2(areaM2), lengthM: r2(lengthM), widthM: r2(widthM), metresPerPx };
}
