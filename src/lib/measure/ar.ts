/** Pure maths for camera scanning. Matrices are column-major 4×4, as WebXR and WebGL give them. */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
export type Mat4 = ArrayLike<number>;

/** Hits this close to the first corner's height count as the same floor. */
const FLOOR_TOLERANCE_M = 0.12;
/** The floor is well below a phone held in the hand; this skips tables and parapet tops. */
const MIN_CAMERA_HEIGHT_M = 0.5;
/** Aiming further than this turns a small hand tremble into a large error. */
const MAX_REACH_M = 10;
const NEAR_W = 0.01;

export function multiply(a: Mat4, b: Mat4): number[] {
  const out = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return out;
}

/** The hit position when the surface is level and below the camera, otherwise null. */
export function levelHit(hitPose: Mat4, camera: Mat4): Vec3 | null {
  if (hitPose[5]! < 0.95) return null;
  if (camera[13]! - hitPose[13]! < MIN_CAMERA_HEIGHT_M) return null;
  return { x: hitPose[12]!, y: hitPose[13]!, z: hitPose[14]! };
}

/**
 * Where the centre of the screen meets the floor. The first corner fixes the floor height. After that
 * every corner lands on that level, so walls, pots and plain floors with no detail do not break the outline.
 */
export function aimPoint(hit: Vec3 | null, camera: Mat4, floorY: number | null): Vec3 | null {
  if (floorY === null) return hit;
  if (hit && Math.abs(hit.y - floorY) <= FLOOR_TOLERANCE_M) return { x: hit.x, y: floorY, z: hit.z };
  const dir = { x: -camera[8]!, y: -camera[9]!, z: -camera[10]! };
  if (dir.y >= -0.05) return null;
  const t = (floorY - camera[13]!) / dir.y;
  if (t <= 0 || t > MAX_REACH_M) return null;
  return { x: camera[12]! + dir.x * t, y: floorY, z: camera[14]! + dir.z * t };
}

export const floorDistance = (a: Vec3, b: Vec3) => Math.hypot(b.x - a.x, b.z - a.z);

type Clip = [x: number, y: number, w: number];

const toClip = (m: Mat4, p: Vec3): Clip => [
  m[0]! * p.x + m[4]! * p.y + m[8]! * p.z + m[12]!,
  m[1]! * p.x + m[5]! * p.y + m[9]! * p.z + m[13]!,
  m[3]! * p.x + m[7]! * p.y + m[11]! * p.z + m[15]!,
];

const toScreen = ([x, y, w]: Clip, width: number, height: number) => ({
  x: ((x / w + 1) / 2) * width,
  y: ((1 - y / w) / 2) * height,
});

/** Screen position of a world point, or null when it is behind the camera. */
export function project(viewProjection: Mat4, p: Vec3, width: number, height: number) {
  const c = toClip(viewProjection, p);
  return c[2] < NEAR_W ? null : toScreen(c, width, height);
}

/** Screen ends of a world segment, cut where it passes behind the camera. */
export function projectSegment(viewProjection: Mat4, a: Vec3, b: Vec3, width: number, height: number) {
  let ca = toClip(viewProjection, a);
  let cb = toClip(viewProjection, b);
  if (ca[2] < NEAR_W && cb[2] < NEAR_W) return null;
  const cut = (from: Clip, to: Clip): Clip => {
    const t = (NEAR_W - from[2]) / (to[2] - from[2]);
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, NEAR_W];
  };
  if (ca[2] < NEAR_W) ca = cut(ca, cb);
  else if (cb[2] < NEAR_W) cb = cut(cb, ca);
  return [toScreen(ca, width, height), toScreen(cb, width, height)] as const;
}
