"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { COOLING_CONSTANTS as K } from "@/lib/engine/cooling";
import type { Role, Side, SpaceType, Zone } from "@/lib/engine/types";
import { thermalRgb } from "@/lib/thermal";
import { ball, depth, floorMatrix, poly, prepare, toScreen, type Cam, type Pt } from "@/lib/twin";

export interface TwinPlant {
  x: number;
  y: number;
  rx: number;
  ry: number;
  heightM: number;
  role: Role;
}

export const HEAT_LO = 30;
export const HEAT_HI = 65;

const FOLIAGE: Record<Role, [string, string]> = {
  shade: ["#2f9e6d", "#3dbb83"],
  cover: ["#3f9fc4", "#6fe0ff"],
  edible: ["#a3a53e", "#d2d36a"],
  accent: ["#9a72c4", "#c9a4e8"],
};

/** Unit vector from the space towards the afternoon sun. */
const SUN: Record<Side, Pt> = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1], unknown: [-1, 0] };

/** Floor temperature map with the same constants the cooling estimate uses. */
function heatMap(L: number, W: number, plants: TwinPlant[], airC: number, sunHours: number) {
  const cell = Math.max(0.15, Math.sqrt((L * W) / 2400));
  const nx = Math.max(2, Math.round(L / cell));
  const ny = Math.max(2, Math.round(W / cell));
  const bare = airC + (K.bareSurfaceExcessC * Math.min(sunHours, K.fullSunHours)) / K.fullSunHours;
  const leafy = Math.min(bare, airC + K.shadedSurfaceExcessC);
  const el = document.createElement("canvas");
  el.width = nx;
  el.height = ny;
  const g = el.getContext("2d")!;
  const img = g.createImageData(nx, ny);
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = ((i + 0.5) / nx) * L;
      const y = ((j + 0.5) / ny) * W;
      let cover = 0;
      for (const p of plants) {
        const d = Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry);
        if (d < 1.15) cover = Math.max(cover, Math.min(1, (1.15 - d) / 0.3));
      }
      img.data.set([...thermalRgb(bare + (leafy - bare) * cover, HEAT_LO, HEAT_HI), 255], (j * nx + i) * 4);
    }
  }
  g.putImageData(img, 0, 0);
  return el;
}

interface SceneProps {
  lengthM: number;
  widthM: number;
  spaceType: SpaceType;
  sunSide: Side;
  plants: TwinPlant[];
  zones: Zone[];
  /** Set to colour the floor by temperature. */
  heat?: { airC: number; sunHours: number };
  showDims?: boolean;
}

function drawScene(el: HTMLCanvasElement, s: SceneProps, heat: HTMLCanvasElement | null, yaw: number, pitch: number) {
  const { g, width, height } = prepare(el);
  if (!width) return;
  const { lengthM: L, widthM: W } = s;
  const D = Math.hypot(L, W);
  const wall = s.spaceType === "balcony" ? 1.05 : 0.9;
  const tallest = Math.max(wall, ...s.plants.map((p) => p.heightM + 0.3));
  const scale = Math.min((width * 0.86) / D, (height * 0.92) / (D * Math.sin(pitch) + tallest * Math.cos(pitch)));
  const cam: Cam = { yaw, pitch, scale, cx: width / 2, cy: height / 2 + (tallest * Math.cos(pitch) * scale) / 2 };
  const X = L / 2;
  const Y = W / 2;
  const at = (x: number, y: number, z = 0) => toScreen(cam, x - X, y - Y, z);
  const slab = Math.min(0.35, D * 0.03);

  // Slab sides, walls and front edges depend on which way the camera looks.
  const edges = [
    { a: [0, W], b: [L, W], n: [0, 1], len: L },
    { a: [L, W], b: [L, 0], n: [1, 0], len: W },
    { a: [L, 0], b: [0, 0], n: [0, -1], len: L },
    { a: [0, 0], b: [0, W], n: [-1, 0], len: W },
  ].map((e) => ({ ...e, a: e.a as Pt, b: e.b as Pt, front: depth(cam, e.n[0]!, e.n[1]!) > 0.001 }));

  for (const e of edges.filter((e) => e.front)) {
    g.fillStyle = e.n[0] ? "#12153c" : "#1a1e52";
    poly(g, [at(...e.a), at(...e.b), at(...e.b, -slab), at(...e.a, -slab)]);
    g.fill();
  }

  // Floor, zones and shadows are drawn flat, in metres.
  const m = floorMatrix(cam);
  g.save();
  g.transform(...m);
  g.translate(-X, -Y);
  g.beginPath();
  g.rect(0, 0, L, W);
  g.clip();
  if (heat) {
    g.imageSmoothingEnabled = true;
    g.drawImage(heat, 0, 0, L, W);
  } else {
    g.fillStyle = "#2b3170";
    g.fillRect(0, 0, L, W);
    g.strokeStyle = "#373e88";
    g.lineWidth = 1 / scale;
    const step = D > 24 ? 5 : 1;
    g.beginPath();
    for (let x = step; x < L; x += step) {
      g.moveTo(x, 0);
      g.lineTo(x, W);
    }
    for (let y = step; y < W; y += step) {
      g.moveTo(0, y);
      g.lineTo(L, y);
    }
    g.stroke();
    for (const z of s.zones) {
      if (z.kind !== "walkway") continue;
      g.fillStyle = "#454d9e";
      g.fillRect(z.x, z.y, z.w, z.h);
    }
    const [sx, sy] = SUN[s.sunSide];
    g.fillStyle = "rgba(11,13,38,.42)";
    for (const p of s.plants) {
      const reach = p.heightM * 0.55;
      g.beginPath();
      g.ellipse(p.x - (sx * reach) / 2, p.y - (sy * reach) / 2, p.rx * 0.85 + (Math.abs(sx) * reach) / 2, p.ry * 0.85 + (Math.abs(sy) * reach) / 2, 0, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();

  const wallQuad = (e: (typeof edges)[number]): Pt[] => [at(...e.a), at(...e.b), at(...e.b, wall), at(...e.a, wall)];
  for (const e of edges.filter((e) => !e.front)) {
    g.fillStyle = e.n[0] ? "rgba(65,72,148,.55)" : "rgba(82,90,176,.55)";
    poly(g, wallQuad(e));
    g.fill();
  }

  // Sun marker, on its side of the space.
  const [ux, uy] = SUN[s.sunSide];
  const sun = at(X + ux * (X + D * 0.07), Y + uy * (Y + D * 0.07), wall + D * 0.1);
  const glow = g.createRadialGradient(...sun, 2, ...sun, 34);
  glow.addColorStop(0, "rgba(255,196,87,.55)");
  glow.addColorStop(1, "rgba(255,196,87,0)");
  g.fillStyle = glow;
  g.fillRect(sun[0] - 34, sun[1] - 34, 68, 68);
  g.fillStyle = "#ffc457";
  g.beginPath();
  g.arc(...sun, 9, 0, Math.PI * 2);
  g.fill();

  // Plants, far to near.
  g.globalAlpha = s.heat ? 0.45 : 1;
  const sinP = Math.sin(pitch);
  const cosP = Math.cos(pitch);
  for (const p of [...s.plants].sort((a, b) => depth(cam, a.x, a.y) - depth(cam, b.x, b.y))) {
    const [dark, light] = FOLIAGE[p.role];
    const r = Math.min(p.rx, p.ry);
    const potR = Math.min(0.26, r * 0.62);
    const potH = Math.min(0.4, potR * 1.6);
    const base = at(p.x, p.y);
    const top = at(p.x, p.y, potH);
    const pr = potR * scale;
    g.fillStyle = "#a4553f";
    g.beginPath();
    g.ellipse(...base, pr * 0.8, pr * 0.8 * sinP, 0, 0, Math.PI);
    g.lineTo(top[0] - pr, top[1]);
    g.lineTo(top[0] + pr, top[1]);
    g.closePath();
    g.fill();
    g.fillStyle = "#c26a50";
    g.beginPath();
    g.ellipse(...top, pr, pr * sinP, 0, 0, Math.PI * 2);
    g.fill();

    const blob = (dx: number, dy: number, z: number, br: number, bh: number, colour: string) => {
      const [bx, by] = at(p.x + dx, p.y + dy, z);
      const hw = br * scale;
      const hh = Math.hypot(br * sinP, bh * cosP) * scale;
      g.drawImage(ball(colour), bx - hw, by - hh, hw * 2, hh * 2);
    };
    const h = p.heightM;
    if (p.role === "shade") {
      // Stretched along the sun side, so it reads as a hedge.
      const along = p.rx > p.ry ? ([1, 0] as const) : ([0, 1] as const);
      const spread = Math.max(p.rx, p.ry) - r * 0.6;
      const lobes = ([-1, 0, 1] as const).map((k) => ({ k, d: depth(cam, along[0] * k, along[1] * k) })).sort((a, b) => a.d - b.d);
      for (const { k } of lobes) {
        const f = k === 0 ? 1 : 0.78;
        blob(along[0] * k * spread * 0.62, along[1] * k * spread * 0.62, potH + (h * f) / 2, r * 0.85, (h * f) / 2, k === 0 ? light : dark);
      }
    } else if (p.role === "cover") {
      blob(0, 0, potH + h * 0.35, r * 0.95, Math.max(0.08, h * 0.4), light);
    } else {
      blob(-r * 0.3, -r * 0.15, potH + h * 0.38, r * 0.62, h * 0.38, dark);
      blob(r * 0.28, r * 0.1, potH + h * 0.5, r * 0.62, h * 0.42, light);
    }
  }
  g.globalAlpha = 1;

  for (const e of edges.filter((e) => e.front)) {
    const q = wallQuad(e);
    g.fillStyle = "rgba(111,224,255,.06)";
    poly(g, q);
    g.fill();
    g.strokeStyle = "rgba(111,224,255,.55)";
    g.lineWidth = 1.25;
    g.stroke();
  }

  if (s.showDims !== false) {
    g.font = `600 ${width < 420 ? 12 : 14}px "Anek Latin Variable", sans-serif`;
    g.fillStyle = "#f1f2ff";
    g.textBaseline = "middle";
    for (const e of edges.filter((e) => e.front)) {
      const off = 20 / scale;
      const [x, y] = at((e.a[0] + e.b[0]) / 2 + e.n[0]! * off, (e.a[1] + e.b[1]) / 2 + e.n[1]! * off, -slab);
      g.textAlign = x < width / 2 - 4 ? "right" : x > width / 2 + 4 ? "left" : "center";
      g.fillText(`${Number(e.len.toFixed(2))} m`, x, y + 6);
    }
  }
}

/** 3D model of a space. Drag to turn it, or focus it and use the arrow keys. */
export function SpaceTwin({ label, className, ...scene }: SceneProps & { label: string; className?: string }) {
  const { lengthM, widthM, plants, heat, spaceType, sunSide, zones, showDims } = scene;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState({ yaw: 0.6, pitch: 0.62 });
  const grab = useRef<{ x: number; y: number } | null>(null);
  const airC = heat?.airC;
  const sunHours = heat?.sunHours;
  const props = useMemo<SceneProps>(
    () => ({ lengthM, widthM, plants, spaceType, sunSide, zones, showDims, heat: airC === undefined ? undefined : { airC, sunHours: sunHours! } }),
    [lengthM, widthM, plants, spaceType, sunSide, zones, showDims, airC, sunHours],
  );

  useEffect(() => {
    const el = canvas.current!;
    const map = props.heat ? heatMap(props.lengthM, props.widthM, props.plants, props.heat.airC, props.heat.sunHours) : null;
    const paint = () => drawScene(el, props, map, view.yaw, view.pitch);
    const raf = requestAnimationFrame(paint);
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    void document.fonts?.ready.then(paint);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [props, view]);

  const turn = (dy: number, dp: number) =>
    setView((v) => ({ yaw: v.yaw + dy, pitch: Math.min(1.35, Math.max(0.35, v.pitch + dp)) }));

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`${label}. Arrow keys turn it.`}
      tabIndex={0}
      className={`block w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${className ?? "aspect-[4/3]"}`}
      onPointerDown={(e) => {
        grab.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const from = grab.current;
        if (!from) return;
        turn((from.x - e.clientX) * 0.008, e.pointerType === "mouse" ? (e.clientY - from.y) * 0.005 : 0);
        grab.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => (grab.current = null)}
      onPointerCancel={() => (grab.current = null)}
      onKeyDown={(e) => {
        const step = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key];
        if (!step) return;
        e.preventDefault();
        turn(step[0]!, step[1]!);
      }}
    />
  );
}
