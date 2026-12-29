const RAMP = ["#1f3170", "#4b2f8f", "#8e2f8a", "#d1434a", "#f0822f", "#ffc457", "#fff2b8"];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Maps a temperature onto the thermal-camera ramp between lo and hi. */
export function thermalRgb(t: number, lo = 20, hi = 65): [number, number, number] {
  const f = Math.min(1, Math.max(0, (t - lo) / (hi - lo))) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(f));
  const a = hex(RAMP[i]!);
  const b = hex(RAMP[i + 1]!);
  const k = f - i;
  return a.map((v, j) => Math.round(v + (b[j]! - v) * k)) as [number, number, number];
}

export function thermalColor(t: number, lo = 20, hi = 65): string {
  return `rgb(${thermalRgb(t, lo, hi).join(" ")})`;
}

export const THERMAL_GRADIENT = `linear-gradient(90deg, ${RAMP.join(", ")})`;
