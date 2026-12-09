// The 3D view's drawing resolution (release audit 2026-12-08, blocker 2): canvas pixels
// per CSS pixel. The old fixed 0.85 x min(screen, 1.5) left a 3x phone's stone drawn at
// 1.275, which showed its edges and fine bands as steps; 2.0 removes them (sheets of
// 2026-12-09: 1.275 / 1.7 / 2.0 / 2.5 / 3.0 on a 3x phone). A ray marcher's cost grows
// with the pixels (software GL: 82 ms a frame at 1.275, 183 at 2.0), and phones' graphics
// vary, so the view starts at the cap and steps down, once at a time and never back up,
// while it draws slowly, as far as the old setting. All `effective` (by eye and by timing
// on this PC; a phone's cost is unmeasured, to check on a real phone).

/** The most canvas pixels per CSS pixel. */
export const RES_CAP = 2;
/** The old setting, the least the view steps down to: 0.85 x min(screen, 1.5). */
export const RES_FLOOR_OF = (dpr: number): number => 0.85 * Math.min(dpr, 1.5);
/** Each step down multiplies the resolution by this. */
export const RES_STEP = 0.8;
/** A mean frame slower than this (milliseconds; under ~36 frames a second) steps down. */
export const RES_SLOW_MS = 28;
/** Frames in one measurement. */
export const RES_WINDOW = 45;

/** The starting resolution for a screen's device pixel ratio. */
export function resStart(dpr: number): number {
  return Math.max(RES_FLOOR_OF(dpr), Math.min(dpr || 1, RES_CAP));
}

/** The next resolution after a measurement whose mean frame took meanMs. */
export function resStep(res: number, dpr: number, meanMs: number): number {
  if (!(meanMs > RES_SLOW_MS)) return res;
  return Math.max(RES_FLOOR_OF(dpr), res * RES_STEP);
}
