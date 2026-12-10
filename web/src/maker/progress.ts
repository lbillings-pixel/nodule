// Progress in plain words: agatesim's and the app's stage names as short phrases, and
// a steadied estimate of the time left. Pure functions (tests/progress.test.ts).

// Stage names as agatesim reports them (volume/growth.py and volume/fronts.py
// STAGE_LABEL, _rd.py, liesegang.py) and as app_stone.py's own spans name them.
const PHRASES: [RegExp, string][] = [
  // a drawn stone's 3D view (app_stone.volume_finish)
  [/^Cutting it into slices/, "Cutting it into slices"],
  [/^Smoothing its outside/, "Smoothing its outside"],
  [/^Drawing the recipe/, "Drawing up the recipe"],
  [/^Growing the stone/, "Growing the stone"],
  [/^(Sawing|cutting)/, "Sawing the stone"],
  [/^(Wall lining|Banded wall)/, "Laying bands"],
  [/^Liesegang/, "Laying bands"],
  [/^Spherulites/, "Growing spherulites"],
  [/^Branched inclusions/, "Growing moss and plumes"],
  [/^Sticks/, "Growing crystal needles"],
  [/^Quartz crystals/, "Growing quartz crystals"],
  [/^Settled (layers|floor)/, "Settling a level floor"],
  [/^Chemical-garden/, "Growing tubes"],
  [/^Setting up/, "Setting up"],
];

/** A stage name in plain words; anything unknown reads as growing the stone. */
export function friendly(label: string): string {
  const l = label.trim();
  for (const [re, p] of PHRASES) if (re.test(l)) return p;
  return "Growing the stone";
}

/** The time left, steadied. Estimates from progress shares swing (a stage that takes
 * longer than its share makes them climb, then fall), so: between reports the time
 * counts down; a report moves it toward the new estimate gradually in time (TAU_S, so
 * a burst of reports moves it no more than one), and it may climb by at most RISE
 * seconds per second (a net drift up of half a second a second at worst) and never
 * by more than STEP at once, even after a long quiet stretch. Shown only
 * from the second estimate on. */
export class EtaSmoother {
  static readonly TAU_S = 10;
  static readonly RISE = 1.5;
  static readonly STEP = 2; // the most the shown time may jump up at once, in seconds
  private est: number | null = null;
  private at = 0;
  private n = 0;

  /** A new raw estimate (seconds) at time `now` (ms); returns what to show. */
  update(raw: number | null | undefined, now: number): number | null {
    if (raw === null || raw === undefined || !Number.isFinite(raw) || raw < 0) return this.current(now);
    if (this.est === null) {
      this.est = raw;
    } else {
      const dt = Math.max(0, (now - this.at) / 1000);
      const cur = Math.max(0, this.est - dt);
      let next = cur + (1 - Math.exp(-dt / EtaSmoother.TAU_S)) * (raw - cur);
      if (this.n === 1) next = cur + 0.5 * (raw - cur); // the first two meet half way
      this.est = Math.max(0, Math.min(next, cur + Math.min(EtaSmoother.RISE * dt, EtaSmoother.STEP)));
    }
    this.at = now;
    this.n += 1;
    return this.current(now);
  }

  /** What to show at `now` (ms): the last estimate, counted down. */
  current(now: number): number | null {
    if (this.est === null || this.n < 2) return null;
    return Math.max(0, this.est - (now - this.at) / 1000);
  }
}

/** A drawn stone's 3D volume: its slices take about this many times the stone's own face
 * (measured natively on a102-01, -10, -02: 20, 26, 21; ADR 0026 s.2). Effective. */
export const SLICES_PER_FACE = 23;

/** The part of a stone's first face that went into what it grows once, at first need (its
 * Mn dendrites; `once_s`, absent on most stones): counted once in a forecast, never once
 * per slice (ADR 0026 s.3a). */
const onceOf = (times: Record<string, number> | undefined, f: number): number => Math.min(Math.max(times?.["once_s"] ?? 0, 0), f);

/** The 3D build's seconds, from the times the stone was drawn in (on the same device):
 * the slices and about 2 s to assemble; and, unless the maker still holds the grown stone
 * (`held`: e.g. within a minute of leaving the workbench), the recipe, the growth and
 * what the stone grows once again before them. Null without the times (stones from the
 * phone library, or drawn before they were kept). */
export function estimate3d(times: Record<string, number> | undefined, held = false): number | null {
  const r = times?.["recipe_s"], b = times?.["build_s"], f = times?.["face_s"];
  if (r === undefined || b === undefined || f === undefined) return null;
  const once = onceOf(times, f);
  const slices = SLICES_PER_FACE * (f - once) + 2;
  return held ? slices : r + b + once + slices;
}

/** A 3D build asks "Go on" first when the rest is long (over 3 min), or when it runs past
 * 1.5x what the offer said and still has over 2 min to go: a short surprise is not worth
 * a question (owner, 2026-12-10: "under a minute" then asked, at 62 s left, was clumsy).
 * Seconds; effective. Past 20 min it is refused. */
export const ASK_ABOVE_S = 180;
export const SURPRISE_ASK_ABOVE_S = 120;
export const REFUSE_ABOVE_S = 1200;

/** "go" builds on, "ask" asks first, "refuse" stops: from the seconds already spent, the
 * rest's forecast, and the offer's estimate (null when the offer gave none). */
export function askFirst(spent: number, rest: number, est: number | null): "go" | "ask" | "refuse" {
  if (rest > REFUSE_ABOVE_S) return "refuse";
  if (rest > ASK_ABOVE_S) return "ask";
  const surprising = est !== null && spent + rest > 1.5 * est;
  return surprising && rest > SURPRISE_ASK_ABOVE_S ? "ask" : "go";
}

/** The stone maker's start when it has ended (its files are on the device by then):
 * about 6 s (measured, ADR 0026 s.2). Effective. */
export const MAKER_START_S = 6;

/** A full preview at the saw (ADR 0026 s.3), in seconds, from the times the stone was
 * drawn in: its face again, with the sheen; and, when the maker no longer holds the
 * grown stone (`held`), the growth before it, the recipe unless the kept one is read
 * (`readsRecipe`), and the maker's start if it has ended (`running`). Null without the
 * times. */
export function estimateFace(times: Record<string, number> | undefined, held: boolean, readsRecipe: boolean, running: boolean): number | null {
  const r = times?.["recipe_s"], b = times?.["build_s"], f = times?.["face_s"];
  if (f === undefined) return null;
  const face = f + (times?.["sheen_s"] ?? 0);
  if (held) return face - onceOf(times, f); // a held stone has grown its dendrites already
  if (r === undefined || b === undefined) return null;
  return (running ? 0 : MAKER_START_S) + (readsRecipe ? 0 : r) + b + face;
}

/** A short wait in loose words: "a few seconds", "about 20 seconds", then as roughly(). */
export function briefly(s: number): string {
  if (s < 8) return "a few seconds";
  if (s < 50) return `about ${Math.max(10, Math.round(s / 10) * 10)} seconds`;
  return roughly(s);
}

/** A wait in loose words: "under a minute", "about a minute", "about 4 minutes". */
export function roughly(s: number): string {
  if (s < 50) return "under a minute";
  if (s < 90) return "about a minute";
  return `about ${Math.round(s / 60)} minutes`;
}