/** Orthographic camera for the 3D views. World: x east, y south, z up, metres. Larger depth is nearer. */
export interface Cam {
  yaw: number;
  pitch: number;
  scale: number;
  cx: number;
  cy: number;
}

export type Pt = [number, number];

export function toScreen(c: Cam, x: number, y: number, z = 0): Pt {
  const rx = x * Math.cos(c.yaw) - y * Math.sin(c.yaw);
  return [c.cx + rx * c.scale, c.cy + (depth(c, x, y) * Math.sin(c.pitch) - z * Math.cos(c.pitch)) * c.scale];
}

export const depth = (c: Cam, x: number, y: number) => x * Math.sin(c.yaw) + y * Math.cos(c.yaw);

/** Canvas transform that maps floor metres (z = 0) to the screen. */
export function floorMatrix(c: Cam): [number, number, number, number, number, number] {
  const o = toScreen(c, 0, 0);
  const ex = toScreen(c, 1, 0);
  const ey = toScreen(c, 0, 1);
  return [ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]];
}

export function poly(g: CanvasRenderingContext2D, pts: Pt[]) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
}

export function inside(pts: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i]!;
    const [xj, yj] = pts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const sprites = new Map<string, HTMLCanvasElement>();

/** A lit ball in one colour, drawn once and reused for every bit of foliage. */
export function ball(rgb: string): HTMLCanvasElement {
  const found = sprites.get(rgb);
  if (found) return found;
  const el = document.createElement("canvas");
  el.width = el.height = 64;
  const g = el.getContext("2d")!;
  g.fillStyle = rgb;
  g.beginPath();
  g.arc(32, 32, 31, 0, Math.PI * 2);
  g.fill();
  const light = g.createRadialGradient(22, 18, 2, 32, 32, 34);
  light.addColorStop(0, "rgba(255,255,255,.45)");
  light.addColorStop(0.4, "rgba(255,255,255,0)");
  light.addColorStop(1, "rgba(11,13,38,.62)");
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = light;
  g.fillRect(0, 0, 64, 64);
  sprites.set(rgb, el);
  return el;
}

/** Sizes the canvas to its box at device resolution and returns a context in CSS pixels. */
export function prepare(el: HTMLCanvasElement) {
  const { width, height } = el.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(width * dpr);
  const h = Math.round(height * dpr);
  if (el.width !== w || el.height !== h) {
    el.width = w;
    el.height = h;
  }
  const g = el.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, width, height);
  return { g, width, height, dpr };
}
