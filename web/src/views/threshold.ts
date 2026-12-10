// The threshold: one drawn stone in 3D, sawn open as you arrive.
import { asset, cabinet, rindLook, skinKind, skinOf } from "../data/catalogue";
import { catalogueNo, esc } from "../data/stones";
import { StoneView, canDraw3d, loadVolume } from "../gl/stone3d";
import { $, bindSwitch, onLeave, params, switchHTML } from "../ui/dom";
import { emblem } from "../ui/marks";
import { bindRail, railHTML } from "../ui/rail";

export const HERO = "a102-05"; // the stone on the threshold (it has a volume)

function faceNote(sv: StoneView, drawn: boolean): string {
  // no husk: the outside is the stone's own stand-in colours, its worn finish illustrated
  const outside = {
    rind: "outer skin illustrated",
    worn: "outside: its own colors, worn finish illustrated",
    frosted: "outside: its own colors, frosted finish illustrated",
  }[sv.skin];
  if (sv.open < 0.03) return `Whole stone · ${outside}`;
  const real = sv.faceMix > 0.98;
  // a stone drawn in the browser has no render: its faces are always the quick preview's colors
  // (the stone's own preview, or a full preview drawn at the saw; elsewhere the 3D view's coarser colors)
  const parts = [drawn ? (real ? "Faces: the full preview of this cut" : "Faces: quick 3D colors, coarser than a full preview") : real ? "Faces: the physical render of this cut" : "Faces: stand-in colors, off the rendered cut"];
  if (!real && sv.light > 0.5) parts.push("glow approximated");
  parts.push(outside);
  return parts.join(" · ");
}

export function watchNote(sv: StoneView, el: HTMLElement | null, drawn = false): void {
  let last = "";
  const prev = sv.onframe;
  sv.onframe = (v) => {
    prev?.(v);
    const t = faceNote(v, drawn);
    if (t !== last && el) {
      el.textContent = t;
      last = t;
    }
  };
}

export async function threshold(): Promise<HTMLElement> {
  const hero = (await cabinet()).find((s) => s.id === HERO);
  const el = document.createElement("section");
  el.className = "threshold";
  el.dataset.light = "0";
  el.innerHTML = `
    <canvas class="stone" aria-label="A drawn agate in 3D. Drag, or use the arrow keys, to turn it."></canvas>
    <div class="halo"></div>
    <div class="loader" id="loader">${emblem(72)}<span class="eyebrow">Drawing the stone</span></div>
    <div class="title">
      <div class="eyebrow reveal" style="animation-delay:.2s">A cabinet of drawn agates</div>
      <h1 class="display reveal" style="animation-delay:.35s;margin-top:20px">The light<br>inside <em>stone.</em></h1>
      <p class="lede reveal" style="animation-delay:.6s">Nodule draws agates whole, in three dimensions, band by band. Saw one open anywhere, hold it to the light, or draw a stone no one has seen before.</p>
      <div class="doors reveal" style="animation-delay:.8s">
        <a class="btn primary" href="#/cabinet">Open the cabinet <span class="arrow">→</span></a>
        <a class="btn" href="#/make">Draw a new stone</a>
      </div>
    </div>
    <div class="instrument reveal" style="animation-delay:1.2s">${railHTML()}</div>
    <div class="console reveal" style="animation-delay:1.3s">
      ${switchHTML("light")}
      <button class="btn" id="open">Close the stone</button>
    </div>
    <div class="label-card reveal" style="animation-delay:1.4s">
      <div class="no num">${catalogueNo(HERO)}</div>
      <div class="what">${hero ? esc(hero.name) : "A drawn agate"}${hero ? ` · ${hero.size_mm.toFixed(0)} mm` : ""}</div>
      <span class="meta">Drawn, not found</span>
      <span class="meta" id="facenote" style="margin-top:4px"></span>
    </div>`;
  void start(el, hero?.summary ?? "", hero?.look);
  return el;
}

/** Without the 3D view (no WebGL2, or its stone failed to load): the stone's rendered
 * face as a still picture, and no controls for a view that is not there. */
function still3d(el: HTMLElement, look: string | undefined): void {
  $("#loader", el)?.classList.add("done");
  el.classList.add("no3d");
  if (!look) return;
  const img = document.createElement("img");
  img.className = "still-stone";
  img.alt = "A drawn agate, sawn open: the rendered face of its cut";
  img.src = asset(look);
  $(".halo", el)?.before(img);
}

/** On narrow screens the stone stands between the controls and the title: centred in
 * that gap and, on short phones, smaller (the gap is about 0.42 of a tall phone's
 * height, where the stone keeps its size). Effective, by eye. */
function placeOnPhone(el: HTMLElement, sv: StoneView): void {
  if (innerWidth > 900) return;
  const box = el.getBoundingClientRect();
  const top = ($(".console", el)?.getBoundingClientRect().bottom ?? box.top) - box.top;
  const bottom = ($(".title", el)?.getBoundingClientRect().top ?? box.bottom) - box.top;
  const gap = Math.max(1, bottom - top);
  sv.shift = [0, 1 - (top + bottom) / box.height];
  sv.scale = 0.6 * Math.min(1, gap / (0.42 * box.height));
}

async function start(el: HTMLElement, summary: string, look: string | undefined): Promise<void> {
  if (!canDraw3d()) return still3d(el, look);
  let vol;
  try {
    vol = await loadVolume(asset(`vol/${HERO}`));
  } catch (e) {
    console.warn(e);
    still3d(el, look);
    return;
  }
  if (!el.isConnected) return;
  const canvas = $<HTMLCanvasElement>("canvas.stone", el)!;
  const wide = innerWidth > 900;
  $("#loader", el)?.classList.add("done");
  let sv: StoneView;
  try {
    sv = new StoneView(canvas, vol, { yaw: 0, pitch: 0.42, dist: 2.3, scale: 0.6, shift: wide ? [0.38, -0.04] : [0, 0.38], rindTint: skinOf(vol.meta.summary || summary), skin: skinKind(vol.meta.summary || summary), rind: rindLook(HERO, vol.meta.summary || summary) });
  } catch (e) {
    console.warn(e);
    still3d(el, look);
    return;
  }
  onLeave(() => sv.destroy());
  placeOnPhone(el, sv);
  const place = (): void => placeOnPhone(el, sv);
  addEventListener("resize", place);
  void document.fonts?.ready.then(place); // the title's height changes as its fonts land
  onLeave(() => removeEventListener("resize", place));
  const still = params().get("still");
  sv.spin = false;
  const rail = bindRail(el, sv);
  rail.set(0);
  // reduced motion: the stone waits already open, and does not sway (audit item 9)
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // the opening: the saw passes through, the halves part
  sv.cut = still || calm ? 0 : sv.box[2] * 1.2;
  if (calm && !still) sv.open = sv.openTarget = 1;
  if (still) {
    sv.open = sv.openTarget = still === "closed" ? 0 : 1;
    if (still === "lit") {
      sv.light = sv.lightTarget = 1;
      el.dataset.light = "1";
      $("#light", el)!.dataset.on = "1";
    }
  }
  const t0 = performance.now();
  let chose = false; // the visitor opened or closed it with the button
  sv.onframe = () => {
    if (still || calm) return;
    const t = (performance.now() - t0) / 1000;
    if (t < 3.6) {
      const k = Math.min(1, Math.max(0, (t - 1.0) / 1.6));
      sv.cut = (1 - (1 - Math.pow(1 - k, 3))) * sv.box[2] * 1.2;
      // it opens unless the visitor took the button (a drag only stops the sway; the
      // button already reads "Close the stone")
      if (t > 2.7 && sv.openTarget === 0 && !chose) sv.openTarget = 1;
    }
    if (!sv.touched) sv.yaw = 0.3 * Math.sin(t * 0.22) * Math.min(1, t / 6);
  };
  watchNote(sv, $("#facenote", el));
  bindSwitch($("#light", el), (v) => {
    sv.lightTarget = v;
    el.dataset.light = String(v);
  });
  const openBtn = $<HTMLButtonElement>("#open", el)!;
  openBtn.addEventListener("click", () => {
    chose = true;
    sv.openTarget = sv.openTarget > 0.5 ? 0 : 1;
    openBtn.textContent = sv.openTarget > 0.5 ? "Close the stone" : "Open the stone";
  });
}
