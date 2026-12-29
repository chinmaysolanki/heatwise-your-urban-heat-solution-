"use client";

import { useId, useMemo, useState } from "react";
import { thermalColor, THERMAL_GRADIENT } from "@/lib/thermal";
import { COOLING_CONSTANTS } from "@/lib/engine/cooling";

const COLS = 16;
const ROWS = 10;
const AIR_C = 41; // Delhi, mean May high
const LO = 38;
const HI = 64;

/** Tiny deterministic PRNG so server and client render the same roof. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function ThermalRoof() {
  const [cover, setCover] = useState(0);
  const sliderId = useId();

  const cells = useMemo(() => {
    const r = rng(7);
    const all = Array.from({ length: COLS * ROWS }, (_, i) => {
      const x = i % COLS;
      const y = Math.floor(i / COLS);
      const walkway = y === 4 || y === 5;
      // West edge first (shade strip), then beds; walkway never planted.
      const order = walkway ? Infinity : x * 0.9 + r() * 6;
      return { x, y, walkway, noise: (r() - 0.5) * 3, order };
    });
    const plantable = all.filter((c) => !c.walkway).sort((a, b) => a.order - b.order);
    plantable.forEach((c, i) => ((c as { rank?: number }).rank = i));
    return { all };
  }, []);

  const k = COOLING_CONSTANTS;
  const plantedCount = Math.round((cover / 100) * cells.all.length);
  const temps = cells.all.map((c) => {
    const rank = (c as { rank?: number }).rank ?? Infinity;
    const planted = rank < plantedCount;
    const bare = AIR_C + k.bareSurfaceExcessC + c.noise + (c.walkway ? 1 : 0);
    return { ...c, planted, t: planted ? AIR_C + k.shadedSurfaceExcessC + c.noise / 2 : bare };
  });
  const avg = temps.reduce((n, c) => n + c.t, 0) / temps.length;
  const bareAvg =
    cells.all.reduce((n, c) => n + AIR_C + k.bareSurfaceExcessC + c.noise + (c.walkway ? 1 : 0), 0) / cells.all.length;

  return (
    <figure className="flex flex-col gap-4" aria-label="Interactive thermal view of a rooftop">
      <div className="relative overflow-hidden rounded-lg border border-line bg-surface p-3">
        <svg viewBox={`0 0 ${COLS * 10} ${ROWS * 10}`} className="block w-full" role="img" aria-label={`Average roof surface ${avg.toFixed(0)} degrees Celsius`}>
          {temps.map((c) => (
            <g key={`${c.x}-${c.y}`}>
              <rect x={c.x * 10} y={c.y * 10} width={10} height={10} fill={thermalColor(c.t, LO, HI)} style={{ transition: "fill 300ms" }} />
              {c.planted ? <circle cx={c.x * 10 + 5} cy={c.y * 10 + 5} r={3.2} fill="none" stroke="#7fd1e8" strokeOpacity={0.6} strokeWidth={0.6} /> : null}
            </g>
          ))}
        </svg>
        <div className="pointer-events-none absolute right-5 top-5 rounded bg-night/80 px-2.5 py-1.5 backdrop-blur">
          <p className="text-xs text-muted">Roof surface, May afternoon</p>
          <p className="font-display text-3xl font-semibold tabular" aria-live="polite">
            {avg.toFixed(0)}
            <span className="text-lg text-muted"> °C</span>
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor={sliderId} className="text-sm font-medium">
            Green cover: <span className="tabular">{cover}%</span>
          </label>
          <span className="text-sm text-cool tabular">
            {cover === 0 ? "Drag to add plants" : `${(bareAvg - avg).toFixed(0)} °C cooler than bare`}
          </span>
        </div>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={80}
          step={5}
          value={cover}
          onChange={(e) => setCover(Number(e.target.value))}
          className="w-full accent-cool"
        />
        <div className="flex items-center gap-2 text-xs text-faint">
          <span className="tabular">{LO} °C</span>
          <span className="h-1.5 flex-1 rounded-full" style={{ background: THERMAL_GRADIENT }} />
          <span className="tabular">{HI} °C</span>
        </div>
      </div>
      <figcaption className="text-sm text-muted">
        Air at {AIR_C} °C. Bare concrete runs about {k.bareSurfaceExcessC} °C above air; under leaves, about {k.shadedSurfaceExcessC} °C. The walkway stays bare.
      </figcaption>
    </figure>
  );
}
