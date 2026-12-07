// The window glint's level in the 3D view (owner, 2026-12-07): a polished face mirrors
// the studio's window only while it moves (in a still picture a glint hides the surface
// detail). The level follows how fast the view turns, rising quickly when the stone is
// dragged, swung or opened and fading out over about GLINT_FADE_S at rest. All
// `effective` (by eye).

/** Turning this fast (radians a second, or the like) shows the whole glint. */
export const GLINT_RATE = 0.05;
/** Seconds the glint takes to rise toward a faster turn (time constant). */
export const GLINT_RISE_S = 0.06;
/** Seconds the glint takes to fade from full to nothing once the face is still. */
export const GLINT_FADE_S = 0.6;

export interface Pose {
  yaw: number;
  pitch: number;
  dist: number;
  cut: number; // the saw's offset, object units
  open: number; // 0 closed .. 1 opened flat
}

/** How fast the face moves between two poses dt seconds apart (radians a second, with
 * the saw's and the zoom's travel counted as turns of about the same look). */
export function poseRate(a: Pose, b: Pose, dt: number): number {
  if (!(dt > 0)) return 0;
  const d =
    Math.abs(b.yaw - a.yaw) +
    Math.abs(b.pitch - a.pitch) +
    0.5 * Math.abs(b.dist - a.dist) +
    2 * Math.abs(b.cut - a.cut) +
    Math.PI * Math.abs(b.open - a.open);
  return d / dt;
}

/** The glint's next level from `level` after dt seconds turning at `rate`; 0 always
 * when the visitor asks for reduced motion. */
export function glintStep(level: number, rate: number, dt: number, reduced = false): number {
  if (reduced) return 0;
  const target = Math.min(1, Math.max(0, rate / GLINT_RATE));
  if (target > level) return level + (target - level) * (1 - Math.exp(-dt / GLINT_RISE_S));
  return Math.max(target, level - dt / GLINT_FADE_S);
}
