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
/** A median frame slower than this (milliseconds; under 25 frames a second) steps down;
 * above a browser's 30-frame cap (33.3 ms), so a capped browser is not taken as slow. */
export const RES_SLOW_MS = 40;
/** Frames in one measurement, and frames skipped after a start or a resize. */
export const RES_WINDOW = 45;
export const RES_SETTLE = 10;

let stepped: number | null = null; // this visit's step-down, kept from view to view

/** The starting resolution for a screen's device pixel ratio (a slow device's earlier
 * step-down holds for the rest of the visit). */
export function resStart(dpr: number): number {
  const r = Math.max(RES_FLOOR_OF(dpr || 1), Math.min(dpr || 1, RES_CAP));
  return stepped === null ? r : Math.min(r, stepped);
}

/** The middle of a list of frame times. */
export function median(ms: number[]): number {
  const s = [...ms].sort((x, y) => x - y);
  const m = s.length >> 1;
  return s.length === 0 ? 0 : s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** The next resolution after a measurement of frame times (ms): the median, so one
 * long frame (a first draw, a busy moment) is not taken as a slow device. */
export function resStep(res: number, dpr: number, frames: number[]): number {
  if (!(median(frames) > RES_SLOW_MS)) return res;
  const next = Math.max(RES_FLOOR_OF(dpr || 1), res * RES_STEP);
  stepped = next;
  return next;
}

/** For tests: forget this visit's step-down. */
export function resetRes(): void {
  stepped = null;
}
