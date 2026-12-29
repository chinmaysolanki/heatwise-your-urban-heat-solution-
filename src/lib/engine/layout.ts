import type { Placement, Role, Side, SpaceType, Zone } from "./types";

const CELL = 0.1; // metres per grid cell
const EDGE = 0.2; // clearance from parapet / railing

export interface LayoutRequest {
  speciesId: string;
  role: Role;
  spreadM2: number;
  count: number;
}

export interface LayoutResult {
  zones: Zone[];
  placements: Placement[];
  plantableM2: number;
}

export const stripDepth = (t: SpaceType) => (t === "balcony" ? 0.7 : 1.2);

/** Plan view: x runs along length (west → east), y along width (north → south). */
export function planZones(spaceType: SpaceType, lengthM: number, widthM: number, sunSide: Side): Zone[] {
  const side: Exclude<Side, "unknown"> = sunSide === "unknown" ? "west" : sunSide;
  const depth = stripDepth(spaceType);
  const inner = { x: EDGE, y: EDGE, w: lengthM - 2 * EDGE, h: widthM - 2 * EDGE };
  const zones: Zone[] = [];

  const strip: Record<typeof side, Zone> = {
    west: { kind: "shade-strip", x: inner.x, y: inner.y, w: depth, h: inner.h },
    east: { kind: "shade-strip", x: inner.x + inner.w - depth, y: inner.y, w: depth, h: inner.h },
    north: { kind: "shade-strip", x: inner.x, y: inner.y, w: inner.w, h: depth },
    south: { kind: "shade-strip", x: inner.x, y: inner.y + inner.h - depth, w: inner.w, h: depth },
  };
  zones.push(strip[side]);

  // Walkway: down the middle of large spaces, along the far side of narrow ones.
  const walk = spaceType === "balcony" ? 0.8 : 1.0;
  const shortSide = Math.min(lengthM, widthM);
  const alongLength = lengthM >= widthM;
  if (shortSide >= 3.2) {
    zones.push(
      alongLength
        ? { kind: "walkway", x: inner.x, y: widthM / 2 - walk / 2, w: inner.w, h: walk }
        : { kind: "walkway", x: lengthM / 2 - walk / 2, y: inner.y, w: walk, h: inner.h },
    );
  } else {
    const opposite: Record<typeof side, Zone> = {
      west: { kind: "walkway", x: inner.x + inner.w - walk, y: inner.y, w: walk, h: inner.h },
      east: { kind: "walkway", x: inner.x, y: inner.y, w: walk, h: inner.h },
      north: { kind: "walkway", x: inner.x, y: inner.y + inner.h - walk, w: inner.w, h: walk },
      south: { kind: "walkway", x: inner.x, y: inner.y, w: inner.w, h: walk },
    };
    zones.push(opposite[side]);
  }
  zones.push({ kind: "bed", ...inner });
  return zones;
}

class Grid {
  readonly cols: number;
  readonly rows: number;
  private cells: Uint8Array; // 0 free bed, 1 shade strip (free), 2 walkway, 3 taken

  constructor(lengthM: number, widthM: number) {
    this.cols = Math.max(1, Math.floor(lengthM / CELL));
    this.rows = Math.max(1, Math.floor(widthM / CELL));
    this.cells = new Uint8Array(this.cols * this.rows).fill(3);
  }

  fill(z: Zone, value: number, onlyIf?: number) {
    const x0 = Math.max(0, Math.round(z.x / CELL));
    const y0 = Math.max(0, Math.round(z.y / CELL));
    const x1 = Math.min(this.cols, Math.round((z.x + z.w) / CELL));
    const y1 = Math.min(this.rows, Math.round((z.y + z.h) / CELL));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const i = y * this.cols + x;
        if (onlyIf === undefined || this.cells[i] === onlyIf) this.cells[i] = value;
      }
  }

  private fits(cx: number, cy: number, w: number, h: number, want: Set<number>): boolean {
    if (cx + w > this.cols || cy + h > this.rows) return false;
    for (let y = cy; y < cy + h; y++)
      for (let x = cx; x < cx + w; x++) if (!want.has(this.cells[y * this.cols + x]!)) return false;
    return true;
  }

  /** First-fit scan; returns top-left cell or null. */
  find(w: number, h: number, want: Set<number>): [number, number] | null {
    for (let y = 0; y + h <= this.rows; y++)
      for (let x = 0; x + w <= this.cols; x++) if (this.fits(x, y, w, h, want)) return [x, y];
    return null;
  }

  take(cx: number, cy: number, w: number, h: number) {
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) this.cells[y * this.cols + x] = 3;
  }

  count(values: number[]): number {
    let n = 0;
    for (const c of this.cells) if (values.includes(c)) n++;
    return n;
  }
}

/**
 * Greedy first-fit packing of square pot footprints onto a 10 cm grid.
 * Shade plants go to the sun-side strip first, then spill into beds.
 * Returns only what physically fits; callers must trust placement counts over requested counts.
 */
export function layoutGarden(
  spaceType: SpaceType,
  lengthM: number,
  widthM: number,
  sunSide: Side,
  requests: LayoutRequest[],
): LayoutResult {
  const zones = planZones(spaceType, lengthM, widthM, sunSide);
  const grid = new Grid(lengthM, widthM);
  const bed = zones.find((z) => z.kind === "bed")!;
  grid.fill(bed, 0);
  grid.fill(zones.find((z) => z.kind === "shade-strip")!, 1);
  grid.fill(zones.find((z) => z.kind === "walkway")!, 2);
  const plantableM2 = grid.count([0, 1]) * CELL * CELL;

  const order: Role[] = ["shade", "accent", "edible", "cover"];
  const queue = [...requests].sort(
    (a, b) => order.indexOf(a.role) - order.indexOf(b.role) || b.spreadM2 - a.spreadM2,
  );

  const strip = zones.find((z) => z.kind === "shade-strip")!;
  const vertical = strip.h > strip.w;
  const depthCells = Math.floor(Math.min(strip.w, strip.h) / CELL);

  const placements: Placement[] = [];
  for (const req of queue) {
    // Pots sit edge to edge, so a square footprint has side = sqrt(canopy area).
    const side = Math.ceil(Math.max(0.3, Math.sqrt(req.spreadM2)) / CELL);
    // In the strip, wide shade plants are trained along it: same area, depth limited to the strip.
    const along = Math.ceil(req.spreadM2 / (depthCells * CELL) / CELL);
    const stripShape: [number, number] =
      side <= depthCells ? [side, side] : vertical ? [depthCells, along] : [along, depthCells];
    const tries: [number, number, Set<number>][] =
      req.role === "shade"
        ? [[...stripShape, new Set([1])], [side, side, new Set([0])], [side, side, new Set([0, 1])]]
        : [[side, side, new Set([0])], [side, side, new Set([0, 1])]];
    for (let i = 0; i < req.count; i++) {
      let placed = false;
      for (const [w, h, want] of tries) {
        const spot = grid.find(w, h, want);
        if (!spot) continue;
        grid.take(spot[0], spot[1], w, h);
        placements.push({
          speciesId: req.speciesId,
          x: round2((spot[0] + w / 2) * CELL),
          y: round2((spot[1] + h / 2) * CELL),
          rx: round2((w * CELL) / 2),
          ry: round2((h * CELL) / 2),
        });
        placed = true;
        break;
      }
      if (!placed) break;
    }
  }
  return { zones, placements, plantableM2: round2(plantableM2) };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
