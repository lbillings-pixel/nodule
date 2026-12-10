// A stone's page: the cut face large, its label beside it. Cabinet stones show the
// desktop render (reflected and through light, and a 3D cut where built); stones made
// here show their quick preview.
import { NEUTRAL_RIND, asset, cabinet, rindLook, skinKind, skinOf, withVolumes } from "../data/catalogue";
import { drawer, session } from "../data/drawer";
import { catalogueNo, describe, esc, plain, us, type GalleryStone, type MadeStone } from "../data/stones";
import { StoneView, canDraw3d, loadVolume } from "../gl/stone3d";
import { $, bindSwitch, local, onLeave, params, switchHTML } from "../ui/dom";
import { drawnMark } from "../ui/marks";
import { bindRail, railHTML } from "../ui/rail";
import { savePicture } from "../ui/save";
import { shareStone, toast } from "../ui/toast";
import { pngUrl } from "./studio";
import { watchNote } from "./threshold";

export async function stone(id = ""): Promise<HTMLElement | string> {
  // ?made: the preview drawn here, even where the cabinet holds the same stone rendered
  const m = session.get(id) ?? (await drawer.get(id).catch(() => undefined));
  if (m && params().has("made")) return made(m);
  const g = (await cabinet()).find((x) => x.id === id);
  if (g) return gallery(g, (await withVolumes()).has(id));
  if (m) return made(m);
  return `#/make/${encodeURIComponent(id)}`; // not drawn here yet: offer to draw it
}

function palette(cols: string[]): string {
  return `<div class="column reveal" style="--n:${cols.length};animation-delay:.15s" aria-label="The stone's colors">${cols.map((c) => `<i style="background:${c}" title="${c}"></i>`).join("")}</div>`;
}
function facts(rows: [string, string][]): string {
  return `<dl class="facts reveal" style="animation-delay:.25s">${rows.map(([k, v]) => `<dt class="eyebrow">${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
}

const NO_3D = `<span class="eyebrow" style="color:var(--ash-2)">3D cut view: this browser cannot draw it (WebGL 2 is off)</span>`;
const NOT_DRAWN = `<span class="eyebrow" style="color:var(--ash-2)">3D cut view: could not be drawn here</span>`;

/** Why a cabinet stone has no 3D view: thunder eggs are not drawn in 3D (the 3D stone
 * would hold the agate star without its rock egg; app/prototype/tools/build_volume.py). */
function noVolume(summary: string): string {
  const why = /^thunder-egg/.test(summary) ? "not drawn for thunder eggs (it would show the agate without its rock)" : "not built for this stone yet";
  return `<span class="eyebrow" style="color:var(--ash-2)">3D cut view: ${why}</span>`;
}

function gallery(s: GalleryStone, built: boolean): HTMLElement {
  const hasVol = built && canDraw3d();
  const el = document.createElement("section");
  el.className = "folio";
  el.dataset.light = "0";
  el.dataset.mode = "face";
  el.innerHTML = `
    <div class="stage">
      <img class="face look" src="${asset(s.look)}" alt="The cut face of ${esc(s.name)} in reflected light">
      <img class="face lit" src="${asset(s.lit)}" alt="A 3 mm slice of the same stone, lit from behind">
      <canvas aria-label="The same stone in 3D. Drag, or use the arrow keys, to turn it."></canvas>
      ${hasVol ? `<div class="stage-rail">${railHTML()}</div>` : ""}
      <div class="stage-note meta" id="facenote"></div>
      <div class="controls">
        ${switchHTML("slight")}
        <span style="display:flex;gap:10px">
        ${hasVol ? `<button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">Saw it again <span class="arrow">→</span></button>` : built ? NO_3D : noVolume(s.summary)}
        </span>
      </div>
    </div>
    <aside>
      <div class="reveal">
        <div class="no num">${catalogueNo(s.id)}</div>
        <h1 style="margin-top:12px">${esc(s.name)}</h1>
      </div>
      ${palette(s.palette)}
      ${facts(describe(s.summary, s.size_mm, s.type, s.traits))}
      <div class="provenance reveal" style="animation-delay:.35s">${drawnMark()}<div><strong>Drawn by Nodule.</strong> A made stone, shown for its look and rendered with light on a desktop graphics card. It is not a photograph, and nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.45s">Recipe · <span class="num">${esc(us(s.summary))}</span></div>
      <div class="actions reveal" style="animation-delay:.5s"><a class="btn" href="#/cabinet">← The cabinet</a><a class="btn quiet" href="#/make/${s.id}">Draw its preview here</a></div>
    </aside>`;
  let sv: StoneView | null = null;
  onLeave(() => sv?.destroy());
  bindSwitch($("#slight", el), (v) => {
    el.dataset.light = String(v);
    if (sv) sv.lightTarget = v;
  });
  if (hasVol) {
    const cutit = $<HTMLButtonElement>("#cutit", el)!;
    const openit = $<HTMLButtonElement>("#openit", el)!;
    cutit.addEventListener("click", async () => {
      if (el.dataset.mode === "cut") {
        el.dataset.mode = "face";
        cutit.innerHTML = `Saw it again <span class="arrow">→</span>`;
        openit.hidden = true;
        if (sv) sv.paused = true; // hidden behind the face: no frames (audit item 12)
        return;
      }
      // the cut view only once it can be drawn: on a failure the face stays, with a note
      if (!sv) {
        cutit.disabled = true;
        try {
          const vol = await loadVolume(asset(`vol/${s.id}`));
          if (!el.isConnected) return;
          sv = new StoneView($<HTMLCanvasElement>(".stage canvas", el)!, vol, { yaw: 0.35, pitch: 0.4, dist: 2.2, spin: false, rindTint: skinOf(vol.meta.summary), skin: skinKind(vol.meta.summary), rind: rindLook(s.id, vol.meta.summary) });
          const wx = local() ? Number(params().get("wx") ?? NaN) : NaN; // look checks only
          if (Number.isFinite(wx)) sv.weather = wx;
          const sk = local() ? params().get("skin") : null; // look checks only
          if (sk === "rind" || sk === "worn" || sk === "frosted") sv.skin = sk;
          if (local() && params().get("rind") === "neutral") sv.rind = NEUTRAL_RIND; // look checks only
        } catch (e) {
          console.warn(e);
          cutit.insertAdjacentHTML("afterend", NOT_DRAWN);
          cutit.remove();
          openit.remove();
          return;
        }
        cutit.disabled = false;
        sv.lightTarget = Number(el.dataset.light);
        sv.openTarget = 1;
        bindRail(el, sv);
        watchNote(sv, $("#facenote", el));
        if (params().get("still") === "cut") {
          sv.open = sv.openTarget = 1;
          sv.yaw = 0;
          sv.pitch = 0.3;
        }
        openit.addEventListener("click", () => {
          if (!sv) return;
          sv.openTarget = sv.openTarget > 0.5 ? 0 : 1;
          openit.textContent = sv.openTarget > 0.5 ? "Close the stone" : "Open the stone";
        });
      }
      el.dataset.mode = "cut";
      sv.paused = false;
      cutit.textContent = "Back to the rendered face";
      openit.hidden = false;
    });
    if (params().get("still") === "cut") setTimeout(() => cutit.click(), 50);
  }
  return el;
}

function made(s: MadeStone): HTMLElement {
  const { name, traits } = plain(s.summary, s.type ?? null);
  const el = document.createElement("section");
  el.className = "folio";
  el.dataset.mode = "face";
  el.innerHTML = `
    <div class="stage">
      <img class="face look" src="${pngUrl(s.cutout)}" alt="The cut face of ${esc(name)}, a quick preview drawn in this browser">
      <span class="scale eyebrow" id="scale"><i></i>10 mm</span>
      <div class="controls">
        <span class="tag lamp"><span class="dot"></span>Quick preview · drawn on this device</span>
        <span class="eyebrow" style="color:var(--ash-2)">Light through the stone needs the full render (desktop, later)</span>
      </div>
    </div>
    <aside>
      <div class="reveal">
        <div class="no num">${catalogueNo(s.id)}</div>
        <h1 style="margin-top:12px">${esc(name)}</h1>
      </div>
      ${palette(s.palette)}
      ${facts(describe(s.summary, s.size_mm, s.type, traits))}
      <div class="provenance reveal" style="animation-delay:.35s">${drawnMark()}<div><strong>Drawn by Nodule, not found.</strong> A quick preview, grown in your browser: flat colors, no light passing through. It is not a photograph, and nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.45s">Recipe · <span class="num">${esc(us(s.summary))}</span></div>
      <div class="actions reveal" style="animation-delay:.5s">
        <button class="btn primary" id="keep">Keep in your drawer</button>
        <button class="btn" id="save">Save the picture</button>
        <button class="btn quiet" id="share">Share its number</button>
        <a class="btn quiet" href="#/drawer">Your drawer →</a>
      </div>
    </aside>`;
  const img = $<HTMLImageElement>("img.face", el)!;
  img.onload = () => {
    // a preview is 512 pixels across: never blown up past about 1.6 times
    img.classList.add("made");
    img.style.width = `min(${(img.naturalWidth * 1.6).toFixed(0)}px, 84%)`;
    img.style.height = `min(${(img.naturalHeight * 1.6).toFixed(0)}px, 76%)`;
    const r = img.getBoundingClientRect();
    const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight);
    $("#scale i", el)!.style.width = `${((10 / s.mm_per_px) * k).toFixed(1)}px`;
  };
  const keep = $<HTMLButtonElement>("#keep", el)!;
  void drawer.get(s.id).then((x) => {
    if (x) {
      keep.textContent = "Remove from your drawer";
      keep.dataset.kept = "1";
      keep.classList.remove("primary");
    }
  });
  keep.addEventListener("click", async () => {
    if (keep.dataset.kept) {
      await drawer.remove(s.id);
      keep.textContent = "Keep in your drawer";
      delete keep.dataset.kept;
      keep.classList.add("primary");
      toast("Taken out of your drawer");
    } else {
      await drawer.keep(s);
      keep.textContent = "Remove from your drawer";
      keep.dataset.kept = "1";
      keep.classList.remove("primary");
      toast(`${catalogueNo(s.id)} kept in your drawer`);
    }
    document.dispatchEvent(new CustomEvent("drawer-changed"));
  });
  $("#share", el)!.addEventListener("click", () => void shareStone(s.id));
  $("#save", el)!.addEventListener("click", () => {
    savePicture(s, pngUrl(s.cutout), name).catch((e: unknown) => toast(`The picture could not be saved: ${String((e as Error)?.message ?? e)}`));
  });
  return el;
}
