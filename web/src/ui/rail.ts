// The saw rail: where the saw cuts, dragged along a millimetre rule.
import type { StoneView } from "../gl/stone3d";

export function railHTML(): string {
  let ticks = "";
  for (let i = 0; i <= 40; i++) ticks += `<i class="${i % 5 === 0 ? "major" : ""}" style="top:${(i / 40) * 100}%"></i>`;
  return `<div class="rail" aria-label="Where the saw cuts">
    <span class="cap top eyebrow">Saw</span>
    <span class="track"></span><span class="ticks">${ticks}</span>
    <span class="blade" role="slider" tabindex="0" aria-label="Where the saw cuts, in millimeters from the middle" aria-orientation="vertical"></span>
    <span class="readout num"></span>
  </div>`;
}

export interface Rail {
  set(mm: number): void;
  /** Mark the cuts that have a full picture (mm); a click on a mark moves the saw there. */
  marks(mm: number[]): void;
}

export function bindRail(root: HTMLElement, sv: StoneView): Rail {
  const rail = root.querySelector<HTMLElement>(".rail")!;
  const blade = rail.querySelector<HTMLElement>(".blade")!;
  const readout = rail.querySelector<HTMLElement>(".readout")!;
  const range = sv.cutRangeMm() * 0.82;
  blade.setAttribute("aria-valuemin", (-range).toFixed(1));
  blade.setAttribute("aria-valuemax", range.toFixed(1));
  let mm = 0;
  const place = (): void => {
    const f = 0.5 - mm / (2 * range);
    blade.style.top = `${f * 100}%`;
    readout.style.top = `${f * 100}%`;
    readout.textContent = `${mm >= 0 ? "+" : "−"}${Math.abs(mm).toFixed(1)} mm`;
    blade.setAttribute("aria-valuenow", mm.toFixed(1));
    blade.setAttribute("aria-valuetext", readout.textContent);
    sv.setCut(mm);
  };
  let drag = false;
  const fromY = (y: number): void => {
    const r = rail.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (y - r.top) / r.height));
    mm = (0.5 - f) * 2 * range;
    place();
  };
  rail.addEventListener("pointerdown", (e) => {
    const at = (e.target as HTMLElement).dataset?.["mm"];
    if (at !== undefined) {
      // a mark: the saw goes exactly onto that cut
      mm = Number(at);
      place();
      return;
    }
    drag = true;
    rail.setPointerCapture(e.pointerId);
    fromY(e.clientY);
  });
  rail.addEventListener("pointermove", (e) => drag && fromY(e.clientY));
  rail.addEventListener("pointerup", () => (drag = false));
  blade.addEventListener("keydown", (e) => {
    const clamp = (v: number): number => Math.max(-range, Math.min(range, v));
    if (e.key === "ArrowUp" || e.key === "ArrowRight") mm = clamp(mm + 0.5);
    else if (e.key === "ArrowDown" || e.key === "ArrowLeft") mm = clamp(mm - 0.5);
    else if (e.key === "PageUp") mm = clamp(mm + range / 5);
    else if (e.key === "PageDown") mm = clamp(mm - range / 5);
    else if (e.key === "Home") mm = range;
    else if (e.key === "End") mm = -range;
    else return;
    e.preventDefault();
    place();
  });
  place();
  return {
    set: (v: number) => {
      mm = Math.max(-range, Math.min(range, v));
      place();
    },
    marks: (list: number[]) => {
      for (const b of rail.querySelectorAll(".drawn")) b.remove();
      for (const v of list) {
        if (Math.abs(v) > range) continue;
        const b = document.createElement("button");
        b.className = "drawn";
        b.dataset["mm"] = String(v);
        b.style.top = `${(0.5 - v / (2 * range)) * 100}%`;
        const label = `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} mm`;
        b.title = v === 0 ? "The stone's own cut" : `A full preview, ${label}`;
        // the keyboard's Enter and Space (a pointer is answered on its way down, above)
        b.addEventListener("click", () => {
          mm = v;
          place();
        });
        b.setAttribute("aria-label", `Move the saw to ${v === 0 ? "the stone's own cut" : `the full preview at ${label}`}`);
        rail.append(b);
      }
    },
  };
}
