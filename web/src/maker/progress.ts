// Progress in plain words: agatesim's and the app's stage names as short phrases, and
// a steadied estimate of the time left. Pure functions (tests/progress.test.ts).

// Stage names as agatesim reports them (volume/growth.py and volume/fronts.py
// STAGE_LABEL, _rd.py, liesegang.py) and as app_stone.py's own spans name them.
const PHRASES: [RegExp, string][] = [
  [/^Drawing the recipe/, "Drawing up the recipe"],
  [/^Growing the stone/, "Growing the stone"],
  [/^Sawing/, "Sawing the stone"],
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

/** The time left, steadied: it counts down between reports, follows new estimates
 * part of the way, and never rises by more than a little at once (estimates from
 * progress shares jump about). Shown only from the second estimate on. */
export class EtaSmoother {
  private est: number | null = null;
  private at = 0;
  private n = 0;

  /** A new raw estimate (seconds) at time `now` (ms); returns what to show. */
  update(raw: number | null | undefined, now: number): number | null {
    if (raw === null || raw === undefined || !Number.isFinite(raw) || raw < 0) return this.current(now);
    const cur = this.est === null ? null : Math.max(0, this.est - (now - this.at) / 1000);
    let next = raw;
    if (cur !== null) {
      next = cur + 0.3 * (raw - cur);
      next = Math.min(next, cur + Math.max(3, 0.1 * cur)); // rises only a little
    }
    this.est = Math.max(0, next);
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
