// Nodule's marks, drawn in SVG: the emblem, the graded-claim glyphs (ADR 0002) and
// the "drawn" provenance mark.

/** The emblem: a fortification agate's face reduced to five rings, each the one
 * outside it pulled inward and bent, with the lamp at the centre. `progress` (0..1)
 * draws the rings from the wall inward, as bands grow: the app's loading mark. */
export function emblem(size = 22, cls = "mark"): string {
  const rings: string[] = [];
  const n = 5;
  for (let k = 0; k < n; k++) {
    const r = 10.5 - k * 2.05;
    const pts: string[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const wob = 1 + (0.13 - k * 0.018) * Math.cos(3 * a + 0.6) + 0.05 * Math.sin(2 * a + 1.3);
      const rr = r * wob;
      pts.push(`${(12 + rr * Math.cos(a)).toFixed(2)},${(12 + rr * Math.sin(a) * 0.92).toFixed(2)}`);
    }
    rings.push(`<path pathLength="100" d="M${pts.join("L")}Z" opacity="${(1 - k * 0.12).toFixed(2)}"/>`);
  }
  return `<svg class="${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${rings.join("")}<circle class="core" cx="12.4" cy="12.3" r="0.95"/></svg>`;
}

export type Grade = "verified" | "plausible" | "speculative";

/** verified: a filled disc; plausible: half filled; speculative: an open dashed ring. */
export function grade(level: Grade): string {
  const c = "currentColor";
  const g = {
    verified: `<circle cx="6" cy="6" r="4.6" fill="${c}"/>`,
    plausible: `<circle cx="6" cy="6" r="4.6" fill="none" stroke="${c}" stroke-width="1.1"/><path d="M6 1.4 A4.6 4.6 0 0 0 6 10.6 Z" fill="${c}"/>`,
    speculative: `<circle cx="6" cy="6" r="4.6" fill="none" stroke="${c}" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>`,
  }[level];
  return `<svg class="grade-mark" viewBox="0 0 12 12" aria-hidden="true">${g}</svg>`;
}

/** A drawn stone's provenance mark: a saw cut through a ring. */
export function drawnMark(): string {
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6"/><path d="M1 13.5 L19 6.5" stroke="var(--lamp)" stroke-width="1.2"/></svg>`;
}

/** The growth dial: the stone's progress drawn as bands growing in from the wall.
 * Rings fill in order (outer first); the inner ring fills last. */
export function growthDial(): string {
  const rings: string[] = [];
  const n = 9;
  for (let k = 0; k < n; k++) {
    const r = 46 - k * 4.6;
    const pts: string[] = [];
    for (let i = 0; i <= 144; i++) {
      const a = (i / 144) * Math.PI * 2 - Math.PI / 2;
      const wob = 1 + (0.09 - k * 0.006) * Math.cos(3 * a + 0.9) + 0.035 * Math.sin(5 * a + 0.4 + k * 0.3) + 0.03 * Math.sin(2 * a + 1.3);
      const rr = r * wob;
      pts.push(`${(50 + rr * Math.cos(a)).toFixed(2)},${(50 + rr * Math.sin(a) * 0.94).toFixed(2)}`);
    }
    const d = `M${pts.join("L")}Z`;
    rings.push(`<path class="ghost" d="${d}"/><path class="band" data-k="${k}" pathLength="100" d="${d}"/>`);
  }
  // the breathing core is an HTML element beside the SVG, animated by transform and
  // opacity only, so the browser composites it without repainting the dial: an
  // animated SVG filter repainted the whole dial every frame, which slowed the stone
  // maker's worker by about half on this PC (ADR 0024 s.9, round 3)
  return `<svg class="dial" viewBox="0 0 100 100" aria-hidden="true">${rings.join("")}</svg><span class="dial-core" aria-hidden="true"></span>`;
}

/** Set a growth dial's fill: f in [0, 1] spread over its rings, outer first. */
export function setDial(svg: SVGSVGElement | null, f: number): void {
  if (!svg) return;
  const bands = svg.querySelectorAll<SVGPathElement>("path.band");
  const n = bands.length;
  bands.forEach((b, k) => {
    const local = Math.min(1, Math.max(0, f * n - k));
    b.style.strokeDashoffset = String(100 - 100 * local);
    b.style.opacity = local > 0 ? "1" : "0";
    // the band growing now glows slowly, so a long quiet stage still shows life
    b.classList.toggle("active", local > 0 && local < 1);
  });
}
