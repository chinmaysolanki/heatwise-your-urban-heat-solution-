const RAMP = ["#1f3170", "#4b2f8f", "#8e2f8a", "#d1434a", "#f0822f", "#ffc457", "#fff2b8"];

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

/** Maps a temperature onto the thermal-camera ramp between lo and hi. */
export function thermalColor(t: number, lo = 20, hi = 65): string {
  const f = Math.min(1, Math.max(0, (t - lo) / (hi - lo))) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(f));
  const a = hex(RAMP[i]!);
  const b = hex(RAMP[i + 1]!);
  const k = f - i;
  const c = a.map((v, j) => Math.round(v + (b[j]! - v) * k));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

export const THERMAL_GRADIENT = `linear-gradient(90deg, ${RAMP.join(", ")})`;
