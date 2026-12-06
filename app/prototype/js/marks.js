// Marks: Nodule's emblem and the graded-claim glyphs, drawn in SVG.

// The emblem: a fortification agate reduced to five lines. Each ring is the one
// outside it pulled inward and bent, as bands follow the wall; the lamp sits at the
// centre where the last band closed.
export function emblem(size = 22) {
  const rings = [];
  const n = 5;
  for (let k = 0; k < n; k++) {
    const r = 10.5 - k * 2.05;
    const pts = [];
    const lobes = 3;
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const wob = 1 + (0.13 - k * 0.018) * Math.cos(lobes * a + 0.6) + 0.05 * Math.sin(2 * a + 1.3);
      const rr = r * wob;
      pts.push(`${(12 + rr * Math.cos(a)).toFixed(2)},${(12 + rr * Math.sin(a) * 0.92).toFixed(2)}`);
    }
    rings.push(`<path pathLength="80" d="M${pts.join("L")}Z" opacity="${(1 - k * 0.12).toFixed(2)}"/>`);
  }
  return `<svg class="mark" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${rings.join("")}<circle class="core" cx="12.4" cy="12.3" r="0.95"/></svg>`;
}

// Graded claims (ADR 0002) as a visual grammar: verified a filled disc, plausible a
// half-filled disc, speculative an open ring.
export function grade(level) {
  const c = "currentColor";
  const g = {
    verified: `<circle cx="6" cy="6" r="4.6" fill="${c}"/>`,
    plausible: `<circle cx="6" cy="6" r="4.6" fill="none" stroke="${c}" stroke-width="1.1"/><path d="M6 1.4 A4.6 4.6 0 0 0 6 10.6 Z" fill="${c}"/>`,
    speculative: `<circle cx="6" cy="6" r="4.6" fill="none" stroke="${c}" stroke-width="1.1" stroke-dasharray="1.6 1.6"/>`,
  }[level];
  return `<svg viewBox="0 0 12 12" aria-hidden="true">${g}</svg>`;
}

// A drawn stone's provenance mark: a compass-like saw cut through a ring.
export function drawnMark() {
  return `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="10" cy="10" r="4" fill="none" stroke="currentColor" stroke-width="1" opacity="0.6"/><path d="M1 13.5 L19 6.5" stroke="#f0b866" stroke-width="1.2"/></svg>`;
}
