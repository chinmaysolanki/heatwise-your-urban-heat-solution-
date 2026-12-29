"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { COOLING_CONSTANTS as K } from "@/lib/engine/cooling";
import { THERMAL_GRADIENT, thermalRgb } from "@/lib/thermal";
import { ball, depth, inside, poly, prepare, toScreen, type Cam, type Pt } from "@/lib/twin";

const COLS = 16;
const ROWS = 10;
const AIR_C = 41; // Delhi, mean May high
const LO = 38;
const HI = 64;
const FLOORS = 3;
const FLOOR_H = 2.4;

interface Cell {
  x: number;
  y: number;
  walkway: boolean;
  bare: number;
  shaded: number;
}

/** Tiny deterministic PRNG so server and client agree on the same roof. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function buildRoof() {
  const r = rng(7);
  const order: { i: number; at: number }[] = [];
  const cells: Cell[] = Array.from({ length: COLS * ROWS }, (_, i) => {
    const x = i % COLS;
    const y = Math.floor(i / COLS);
    const walkway = y === 4 || y === 5;
    // West edge first (shade strip), then beds; the walkway is never planted.
    if (!walkway) order.push({ i, at: x * 0.9 + r() * 6 });
    const noise = (r() - 0.5) * 3;
    return { x, y, walkway, bare: AIR_C + K.bareSurfaceExcessC + noise + (walkway ? 1 : 0), shaded: AIR_C + K.shadedSurfaceExcessC + noise / 2 };
  });
  return { cells, order: order.sort((a, b) => a.at - b.at).map((o) => o.i) };
}

/** Height of a cell in the model: the hotter, the taller. */
const rise = (t: number) => Math.max(0, (t - LO) / (HI - LO)) * 2.6;
const shade = (c: readonly number[], k: number) => `rgb(${c.map((v) => Math.round(v * k)).join(" ")})`;

function camera(width: number, height: number): Cam {
  const yaw = 0.62;
  const pitch = 0.62;
  const across = COLS * Math.cos(yaw) + ROWS * Math.sin(yaw);
  const deep = (COLS * Math.sin(yaw) + ROWS * Math.cos(yaw)) * Math.sin(pitch);
  const scale = Math.min((width * 0.97) / across, height / (deep + (3.4 + FLOOR_H * 1.6) * Math.cos(pitch)));
  return { yaw, pitch, scale, cx: width / 2, cy: (deep / 2 + 3.2 * Math.cos(pitch)) * scale };
}

const X = COLS / 2;
const Y = ROWS / 2;
const topOf = (cam: Cam, c: Cell, z: number): Pt[] =>
  ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([a, b]) => toScreen(cam, c.x - X + a, c.y - Y + b, z));

function drawWalls(g: CanvasRenderingContext2D, cam: Cam) {
  const H = FLOORS * FLOOR_H;
  const sides: { from: Pt; to: Pt; fill: string; bays: number }[] = [
    { from: [-X, Y], to: [X, Y], fill: "#232867", bays: 7 },
    { from: [X, Y], to: [X, -Y], fill: "#181c4b", bays: 4 },
  ];
  for (const s of sides) {
    const at = (k: number, z: number) => toScreen(cam, s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k, z);
    g.fillStyle = s.fill;
    poly(g, [at(0, 0), at(1, 0), at(1, -H), at(0, -H)]);
    g.fill();
    g.fillStyle = "#0f1233";
    for (let f = 0; f < FLOORS; f++) {
      for (let b = 0; b < s.bays; b++) {
        const z = -f * FLOOR_H - 0.7;
        poly(g, [at((b + 0.25) / s.bays, z), at((b + 0.75) / s.bays, z), at((b + 0.75) / s.bays, z - 1.2), at((b + 0.25) / s.bays, z - 1.2)]);
        g.fill();
      }
    }
  }
}

function draw(el: HTMLCanvasElement, cells: Cell[], temps: Float32Array, probe: number | null) {
  const { g, width, height } = prepare(el);
  if (!width) return;
  const cam = camera(width, height);
  drawWalls(g, cam);
  // The building fades out towards the bottom of the frame.
  const corner = toScreen(cam, X, Y, 0)[1];
  const fade = g.createLinearGradient(0, corner, 0, height);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "#000");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = fade;
  g.fillRect(0, 0, width, height);
  g.globalCompositeOperation = "source-over";

  const leaf = ball("#43c98a");
  const leaf2 = ball("#2fa574");
  const order = cells.map((_, i) => i).sort((a, b) => depth(cam, cells[a]!.x, cells[a]!.y) - depth(cam, cells[b]!.x, cells[b]!.y));
  for (const i of order) {
    const c = cells[i]!;
    const t = temps[i]!;
    const z = rise(t);
    const rgb = thermalRgb(t, LO, HI);
    const p = topOf(cam, c, z);
    const b = topOf(cam, c, 0);
    g.lineWidth = 0.75;
    for (const [q, k] of [
      [[p[3]!, p[2]!, b[2]!, b[3]!], 0.74],
      [[p[2]!, p[1]!, b[1]!, b[2]!], 0.5],
      [p, 1],
    ] as [Pt[], number][]) {
      g.fillStyle = g.strokeStyle = shade(rgb, k);
      poly(g, q);
      g.fill();
      g.stroke();
    }
    if (i === probe) {
      g.strokeStyle = "#fff";
      g.lineWidth = 2;
      poly(g, p);
      g.stroke();
    }
    const grown = c.walkway ? 0 : Math.min(1, Math.max(0, (c.bare - t) / (c.bare - c.shaded)));
    if (grown > 0.3) {
      for (const [dx, dy, dz, r, s] of [
        [0.3, 0.35, 0.3, 0.36, leaf2],
        [0.7, 0.4, 0.36, 0.38, leaf],
        [0.45, 0.72, 0.42, 0.4, leaf],
      ] as const) {
        const [sx, sy] = toScreen(cam, c.x - X + dx, c.y - Y + dy, z + dz * grown);
        const R = r * grown * cam.scale;
        g.drawImage(s, sx - R, sy - R, R * 2, R * 2);
      }
    }
  }
}

/** A roof where temperature is height. Paint it, or use the slider, to plant it and watch it sink. */
export function ThermalTwin({ controls = true }: { controls?: boolean }) {
  const { cells, order } = useMemo(() => buildRoof(), []);
  const [planted, setPlanted] = useState<ReadonlySet<number>>(() => new Set());
  const [probe, setProbe] = useState<{ i: number; x: number; y: number } | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const temps = useRef<Float32Array | null>(null);
  const brush = useRef<"plant" | "clear" | null>(null);
  const sliderId = useId();

  const target = (i: number) => (planted.has(i) ? cells[i]!.shaded : cells[i]!.bare);
  const avg = cells.reduce((n, _, i) => n + target(i), 0) / cells.length;
  const bareAvg = cells.reduce((n, c) => n + c.bare, 0) / cells.length;
  const cover = Math.round((planted.size / cells.length) * 100);

  useEffect(() => {
    const el = canvas.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = (temps.current ??= new Float32Array(cells.length).fill(LO));
    const goal = cells.map((c, i) => (planted.has(i) ? c.shaded : c.bare));
    let raf = 0;
    const frame = () => {
      let left = 0;
      for (let i = 0; i < now.length; i++) {
        const gap = goal[i]! - now[i]!;
        // Heat spreads in from the west side, where the afternoon sun is.
        now[i] = still || Math.abs(gap) < 0.05 ? goal[i]! : now[i]! + gap * (0.14 - cells[i]!.x * 0.006);
        left = Math.max(left, Math.abs(goal[i]! - now[i]!));
      }
      draw(el, cells, now, probe?.i ?? null);
      if (left > 0) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const ro = new ResizeObserver(() => draw(el, cells, now, null));
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [cells, planted, probe]);

  function cellAt(e: React.PointerEvent) {
    const box = canvas.current!.getBoundingClientRect();
    const cam = camera(box.width, box.height);
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let best: number | null = null;
    cells.forEach((c, i) => {
      if (inside(topOf(cam, c, rise(target(i))), x, y) && (best === null || depth(cam, c.x, c.y) > depth(cam, cells[best]!.x, cells[best]!.y))) best = i;
    });
    return best === null ? null : { i: best as number, x, y };
  }

  function paint(e: React.PointerEvent) {
    const hit = cellAt(e);
    setProbe(hit);
    if (!hit || !brush.current || cells[hit.i]!.walkway) return;
    const add = brush.current === "plant";
    // A 2 × 2 brush, so a finger can fill a bed quickly.
    const c = cells[hit.i]!;
    setPlanted((s) => {
      const next = new Set(s);
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
        const j = (c.y + dy) * COLS + c.x + dx;
        if (c.x + dx < COLS && c.y + dy < ROWS && !cells[j]!.walkway) {
          if (add) next.add(j);
          else next.delete(j);
        }
      }
      return next;
    });
  }

  return (
    <figure className="flex flex-col gap-4" aria-label="Interactive heat model of a rooftop">
      <div>
        <p className="readout text-5xl sm:text-6xl" aria-live="polite">
          {avg.toFixed(0)} °C
        </p>
        <p className="mt-1 text-sm text-muted">Roof surface, May afternoon</p>
      </div>
      <div className="relative sm:-mt-16">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Average roof surface ${avg.toFixed(0)} degrees Celsius`}
          className="block aspect-[10/9] w-full cursor-crosshair touch-pan-y select-none"
          onPointerDown={(e) => {
            const hit = cellAt(e);
            brush.current = hit && planted.has(hit.i) ? "clear" : "plant";
            paint(e);
          }}
          onPointerMove={paint}
          onPointerUp={() => (brush.current = null)}
          onPointerCancel={() => (brush.current = null)}
          onPointerLeave={() => {
            brush.current = null;
            setProbe(null);
          }}
        />
        {probe ? (
          <span className="readout pointer-events-none absolute rounded-[3px] bg-night/90 px-2 py-1 text-sm" style={{ left: probe.x + 14, top: probe.y - 34 }}>
            {target(probe.i).toFixed(0)} °C
          </span>
        ) : null}
      </div>
      {controls ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor={sliderId} className="text-sm font-medium">
              Green cover: <span className="tabular">{cover}%</span>
            </label>
            <span className="text-sm text-cool tabular">
              {planted.size === 0 ? "Draw on the roof or drag to add plants" : `${(bareAvg - avg).toFixed(0)} °C cooler than bare`}
            </span>
          </div>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={80}
            step={1}
            value={cover}
            onChange={(e) => setPlanted(new Set(order.slice(0, Math.round((Number(e.target.value) / 100) * cells.length))))}
            className="w-full accent-hot"
          />
        </div>
      ) : null}
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="tabular">{LO} °C</span>
        <span className="h-1.5 flex-1" style={{ background: THERMAL_GRADIENT }} />
        <span className="tabular">{HI} °C</span>
      </div>
      {controls ? (
        <figcaption className="text-sm text-muted">
          Height shows heat. Air at {AIR_C} °C: bare concrete runs about {K.bareSurfaceExcessC} °C above it, and concrete under leaves about{" "}
          {K.shadedSurfaceExcessC} °C.
        </figcaption>
      ) : null}
    </figure>
  );
}
