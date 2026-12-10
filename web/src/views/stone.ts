// A stone's page: the cut face large, its label beside it. Cabinet stones show the
// desktop render (reflected and through light, and a 3D cut where built); stones made
// here show their quick preview.
import { NEUTRAL_RIND, asset, cabinet, rindLook, skinKind, skinOf, withVolumes } from "../data/catalogue";
import { drawer, session } from "../data/drawer";
import { catalogueNo, describe, duration, esc, parseId, plain, timeLeft, us, type GalleryStone, type MadeStone } from "../data/stones";
import { asVolume, find as findVolume, hold, isQuota, store } from "../data/volumes";
import { StoneView, canDraw3d, loadVolume, type Volume } from "../gl/stone3d";
import { Cancelled, maker, type Forecast } from "../maker/client";
import { usesLibrary } from "../maker/library";
import { EtaSmoother, estimate3d, friendly, roughly } from "../maker/progress";
import { BOOT_LABELS } from "../maker/protocol";
import { $, bindSwitch, debug, local, onLeave, params, switchHTML } from "../ui/dom";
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

/** Whether this device may build a drawn stone's 3D view (ADR 0026 s.2), or why not
 * (null: it may). Phones use the pre-drawn library and never run the stone maker; WebGL 2
 * guarantees 3D textures of 256 a side, enough for a 192-voxel stone. */
function why3dNot(s: MadeStone): string | null {
  if (/^thunder-egg/.test(s.summary)) return "3D view: not drawn for thunder eggs yet (it would show the agate without its rock)";
  if (s.library || usesLibrary()) return "3D view: drawn on a desktop computer";
  if (!canDraw3d()) return "3D view: this browser cannot draw it (WebGL 2 is off)";
  if (!s.recipe_json) return "3D view: this stone was drawn before 3D views (draw it again for one)";
  // Chrome reports the memory roughly (capped at 8 GB); the maker needs about 0.6 GB
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem < 4) return "3D view: needs a computer with more memory";
  return null;
}

/** Forecasts (seconds) above which the page asks first, and refuses (effective). */
const ASK_ABOVE_S = 180;
const REFUSE_ABOVE_S = 1200;

/** The 3D view of a drawn stone: shown from its stored volume, or offered to build. */
/** Returns the volume the page shows, once it has one (for keeping it with the stone). */
function bind3d(el: HTMLElement, s: MadeStone): () => Volume | null {
  const d3 = $("#d3", el)!;
  let shown: Volume | null = null;
  let sv: StoneView | null = null;
  let building = false;
  let ticker = 0;
  onLeave(() => {
    sv?.destroy();
    clearInterval(ticker);
    if (building) maker.cancel(); // the visitor left: no work for a page that is gone
  });

  const show = (vol: Volume): void => {
    shown = vol;
    d3.innerHTML = `<button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">See it in 3D <span class="arrow">→</span></button>`;
    const cutit = $<HTMLButtonElement>("#cutit", el)!;
    const openit = $<HTMLButtonElement>("#openit", el)!;
    cutit.addEventListener("click", () => {
      if (el.dataset.mode === "cut") {
        el.dataset.mode = "face";
        cutit.innerHTML = `See it in 3D <span class="arrow">→</span>`;
        openit.hidden = true;
        if (sv) sv.paused = true;
        return;
      }
      if (!sv) {
        try {
          sv = new StoneView($<HTMLCanvasElement>(".stage canvas", el)!, vol, { yaw: 0.35, pitch: 0.4, dist: 2.2, spin: false, rindTint: skinOf(s.summary), skin: skinKind(s.summary), rind: rindLook(s.id, s.summary) });
        } catch (e) {
          console.warn(e);
          d3.innerHTML = NOT_DRAWN;
          return;
        }
        $(".stage-rail", el)!.hidden = false;
        sv.openTarget = 1;
        bindRail(el, sv);
        watchNote(sv, $("#facenote", el), true);
        openit.addEventListener("click", () => {
          if (!sv) return;
          sv.openTarget = sv.openTarget > 0.5 ? 0 : 1;
          openit.textContent = sv.openTarget > 0.5 ? "Close the stone" : "Open the stone";
        });
      }
      el.dataset.mode = "cut";
      sv.paused = false;
      cutit.textContent = "Back to the face";
      openit.hidden = false;
    });
    if (params().get("still") === "cut") setTimeout(() => cutit.click(), 50);
  };

  const offer = (note = ""): void => {
    const est = estimate3d(s.times);
    if (est !== null && est > REFUSE_ABOVE_S) {
      d3.innerHTML = `<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${roughly(est)} here, too long for this computer</span>`;
      return;
    }
    const takes = est === null ? "from under a minute to several minutes" : roughly(est);
    d3.innerHTML = `${note ? `<span class="eyebrow" style="color:var(--ash-2)">${note}</span>` : ""}<button class="btn" id="build3d">Build its 3D view</button><span class="eyebrow" style="color:var(--ash-2)">Takes ${takes} on this computer</span>`;
    $("#build3d", el)!.addEventListener("click", () => void build(est));
  };

  // asked after the first slices: go on? (only for long or surprising forecasts)
  const ask = (f: Forecast, est: number | null): Promise<boolean> => {
    const rest = f.forecastS;
    if (rest > REFUSE_ABOVE_S) return Promise.resolve(false);
    const surprising = est !== null && f.seconds + rest > 1.5 * est;
    if (rest <= ASK_ABOVE_S && !surprising) return Promise.resolve(true);
    return new Promise((resolve) => {
      d3.innerHTML = `<span class="eyebrow">The rest takes ${roughly(rest)} on this computer</span><button class="btn primary" id="go3d">Go on</button><button class="btn quiet" id="nogo3d">Not now</button>`;
      $("#go3d", el)!.addEventListener("click", () => {
        d3.innerHTML = `<span class="eyebrow" id="b3">Cutting it into slices…</span><button class="btn quiet" id="stop3d">Stop</button>`;
        $("#stop3d", el)!.addEventListener("click", () => maker.cancel());
        resolve(true);
      });
      $("#nogo3d", el)!.addEventListener("click", () => resolve(false));
    });
  };

  const build = async (est: number | null): Promise<void> => {
    if (maker.busy) {
      toast("The stone maker is busy with another stone. Try again when it is done.");
      return;
    }
    const address = parseId(s.id);
    if (!address) return;
    building = true;
    d3.innerHTML = `<span class="eyebrow" id="b3">Starting the stone maker…</span><button class="btn quiet" id="stop3d">Stop</button>`;
    $("#stop3d", el)!.addEventListener("click", () => maker.cancel());
    const t0 = performance.now();
    let eta = new EtaSmoother(); // a new one for the slices: it lets an estimate climb only slowly
    let text = "Starting the stone maker";
    let refused: number | null = null;
    const tick = (): void => {
      const b3 = $("#b3", el);
      if (!b3) return;
      const left = timeLeft(eta.current(performance.now()));
      b3.textContent = `${text}… · ${duration((performance.now() - t0) / 1000)}${left ? ` · ${left}` : ""}`;
    };
    ticker = window.setInterval(tick, 500);
    try {
      const v = await maker.volume(
        address,
        s.recipe_json,
        (p) => {
          text = p.boot !== "ready" ? (p.boot ? BOOT_LABELS[p.boot] : "Starting the stone maker") : friendly(p.label || "Growing the stone");
          if (p.boot === "ready") eta.update(p.eta, performance.now());
          tick();
        },
        async (f) => {
          if (f.forecastS > REFUSE_ABOVE_S) refused = f.seconds + f.forecastS;
          const yes = await ask(f, est);
          text = "Cutting it into slices";
          eta = new EtaSmoother();
          eta.update(f.forecastS, performance.now());
          return yes;
        },
      );
      if (debug()) {
        // the voxels' hashes, to compare with the desktop tool's (browser = native)
        const h = async (b: Uint8Array): Promise<string> =>
          [...new Uint8Array(await crypto.subtle.digest("SHA-256", b as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
        const heap = Math.round((maker.wasmBytes.at(-1) ?? 0) / 2 ** 20);
        console.info(`3d ${s.id} ${JSON.stringify({ s: +v.seconds.toFixed(1), dims: v.meta.dims, est, heap_mb: heap, rgba: await h(v.rgba), t: await h(v.t) })}`);
      }
      if (!el.isConnected) return;
      hold(v);
      const vol = asVolume(v);
      if (await drawer.get(s.id)) await storeVolume(s.id, vol);
      show(vol);
      $<HTMLButtonElement>("#cutit", el)?.click();
    } catch (e) {
      if (!el.isConnected) return;
      if (refused !== null) d3.innerHTML = `<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${roughly(refused)} here, too long for this computer</span>`;
      else if (e instanceof Cancelled) offer();
      else if (/NOT_THIS_STONE/.test(String((e as Error)?.message))) d3.innerHTML = `<span class="eyebrow" style="color:var(--ash-2)">3D view: Nodule has changed since this stone was drawn, so its number now grows a different stone</span>`;
      else {
        console.warn(e);
        offer("The 3D view could not be built");
      }
    } finally {
      building = false;
      clearInterval(ticker);
    }
  };

  void findVolume(s.id).then((v) => {
    if (!el.isConnected) return;
    if (v) show(v);
    else offer();
  });
  return () => shown;
}

/** Keep a held 3D view with its kept stone; a full device is said in plain words. */
async function storeVolume(id: string, v: Volume): Promise<void> {
  try {
    await store(id, v, await maker.generatorId());
  } catch (e) {
    if (isQuota(e)) toast("This device is out of room for the 3D view: it stays for this visit only");
    else console.warn(e);
  }
}

function made(s: MadeStone): HTMLElement {
  const { name, traits } = plain(s.summary, s.type ?? null);
  const el = document.createElement("section");
  el.className = "folio";
  el.dataset.mode = "face";
  const not3d = why3dNot(s);
  el.innerHTML = `
    <div class="stage">
      <img class="face look" src="${pngUrl(s.cutout)}" alt="The cut face of ${esc(name)}, a quick preview drawn in this browser">
      <canvas aria-label="The same stone in 3D. Drag, or use the arrow keys, to turn it."></canvas>
      <div class="stage-rail" hidden>${railHTML()}</div>
      <div class="stage-note meta" id="facenote"></div>
      <span class="scale eyebrow" id="scale"><i></i>10 mm</span>
      <div class="controls">
        <span class="tag lamp"><span class="dot"></span>Quick preview · drawn on this device</span>
        <span class="d3" id="d3" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${not3d ? `<span class="eyebrow" style="color:var(--ash-2)">${not3d}</span>` : ""}</span>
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
  const shownVolume = not3d ? () => null : bind3d(el, s);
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
      const v = shownVolume(); // its 3D view, if the page has one, is kept with it
      if (v) await storeVolume(s.id, v);
    }
    document.dispatchEvent(new CustomEvent("drawer-changed"));
  });
  $("#share", el)!.addEventListener("click", () => void shareStone(s.id));
  $("#save", el)!.addEventListener("click", () => {
    savePicture(s, pngUrl(s.cutout), name).catch((e: unknown) => toast(`The picture could not be saved: ${String((e as Error)?.message ?? e)}`));
  });
  return el;
}
