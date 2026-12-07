// Progress in plain words: agatesim's and the app's stage names as short phrases, and
// a steadied estimate of the time left. Pure functions (tests/progress.test.ts).

// Stage names as agatesim reports them (volume/growth.py and volume/fronts.py
// STAGE_LABEL, _rd.py, liesegang.py) and as app_stone.py's own spans name them.
const PHRASES: [RegExp, string][] = [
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
