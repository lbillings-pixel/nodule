// A stone's page: the cut face large, its label beside it. Cabinet stones show the
// desktop render (reflected and through light, and a 3D cut where built); stones made
// here show their quick preview.
import { NEUTRAL_RIND, asset, beforeBall, cabinet, rindLook, skinKind, skinOf, withVolumes } from "../data/catalogue";
import { drawer, session } from "../data/drawer";
import { catalogueNo, describe, duration, esc, parseId, plain, timeLeft, us, type GalleryStone, type MadeStone } from "../data/stones";
import { asVolume, find as findVolume, generatorOf, hold, isQuota, store } from "../data/volumes";
import { StoneView, canDraw3d, loadVolume, type SawFace, type Volume } from "../gl/stone3d";
import { Cancelled, maker, type Forecast } from "../maker/client";
import { usesLibrary } from "../maker/library";
import { EtaSmoother, REFUSE_ABOVE_S, askFirst, briefly, estimate3d, estimateFace, friendly, roughly } from "../maker/progress";
import { BOOT_LABELS } from "../maker/protocol";
import { $, bindSwitch, debug, local, onLeave, params, switchHTML } from "../ui/dom";
import { drawnMark } from "../ui/marks";
import { bindRail, railHTML, type Rail } from "../ui/rail";
import { savePicture } from "../ui/save";
import { shareStone, toast } from "../ui/toast";
import { pngUrl } from "./studio";
import { watchNote } from "./threshold";

export async function stone(id = ""): Promise<HTMLElement | string> {
  // ?made: the preview drawn here, even where the cabinet holds the same stone rendered
  const m = session.get(id) ?? (await drawer.get(id).catch(() => undefined));
  if (m && params().has("made")) return redraw(m) ?? made(m);
  const g = (await cabinet()).find((x) => x.id === id);
  if (g) return gallery(g, (await withVolumes()).has(id));
  if (m) return redraw(m) ?? made(m);
  return `#/make/${encodeURIComponent(id)}`; // not drawn here yet: offer to draw it
}

/** A thunder egg drawn here before its rock ball is drawn again when its page opens, and
 * kept anew if it was kept (owner, 2026-12-10; ADR 0027): the workbench's address for
 * that, else null. Phones' library eggs are redrawn ahead of time, not here. */
function redraw(m: MadeStone): string | null {
  if (!beforeBall(m.summary) || m.library || usesLibrary()) return null;
  return `#/make/${encodeURIComponent(m.id)}?go&rekeep`;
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
  if (s.library || usesLibrary()) return "3D view: drawn on a desktop computer";
  if (beforeBall(s.summary)) return "3D view: this thunder egg was drawn before its rock ball (draw it again for one)";
  if (!canDraw3d()) return "3D view: this browser cannot draw it (WebGL 2 is off)";
  if (!s.recipe_json) return "3D view: this stone was drawn before 3D views (draw it again for one)";
  // Chrome reports the memory roughly (capped at 8 GB); the maker needs about 0.6 GB
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (mem !== undefined && mem < 4) return "3D view: needs a computer with more memory";
  return null;
}

/** ADR 0026 s.3, each a one-line switch: the "Draw a full preview here" button in a drawn
 * stone's 3D view, and the stone's own preview as the picture of the recipe's cut there
 * (off: the 3D view's own coarser colors, as part A showed it). */
const OFFER_FULL_PREVIEW = true;
const OWN_PREVIEW_ON_RECIPE_CUT = true;


/** The 3D view of a drawn stone: shown from its stored volume, or offered to build. */
/** Returns the volume the page shows, once it has one (for keeping it with the stone). */
function bind3d(el: HTMLElement, s: MadeStone): () => Volume | null {
  const d3 = $("#d3", el)!;
  let shown: Volume | null = null;
  let sv: StoneView | null = null;
  let building = false;
  let ticker = 0;
  let staying = false; // the maker is asked to stay while this 3D view is open
  let refreshFull = (): void => {};
  let offered = false; // the "Build its 3D view" offer is on the page
  // the offer's forecast depends on whether the maker holds this stone: said again when
  // the maker ends or grows another
  const unhear = maker.onHeld(() => {
    if (offered && !building && el.isConnected) offer();
  });
  onLeave(() => {
    unhear();
    sv?.destroy();
    clearInterval(ticker);
    if (building) maker.cancel(); // the visitor left: no work for a page that is gone
    if (staying) maker.stay(false);
  });

  // "Draw a full preview here" (ADR 0026 s.3): the worker cuts one full quick preview at
  // the saw; the 3D view lays it on that cut, and the rail marks it.
  const bindFull = (view: StoneView, rail: Rail, vol: Volume): void => {
    const full = $<HTMLButtonElement>("#fullhere", el)!;
    const note = $("#fullnote", el)!;
    const address = parseId(s.id);
    if (!address || !vol.meta.face_map) return;
    // the stone's own preview is the full preview of the recipe's cut
    if (OWN_PREVIEW_ON_RECIPE_CUT)
      void ownFace(s).then((f) => {
        if (!f || !el.isConnected) return;
        view.addFace(f);
        rail.marks(view.facesAt());
      });
    if (!OFFER_FULL_PREVIEW) return;
    let drawing = false;
    let state = "";
    const refresh = (): void => {
      const on = el.dataset.mode === "cut" && view.open > 0.5 && !building && !drawing && view.faceMix < 0.98 && view.sawMeetsStone();
      const est = on ? estimateFace(s.times, maker.heldId === s.id, trusted(), maker.booted) : null;
      const next = !on ? (drawing ? "drawing" : "") : `${est === null ? "" : briefly(est)}`;
      if (next === state && full.hidden === !on) return;
      state = next;
      full.hidden = !on;
      if (!drawing) {
        note.hidden = !on;
        note.textContent = on ? `Takes ${est === null ? "from a few seconds to a few minutes" : briefly(est)}` : "";
      }
    };
    const trusted = (): boolean => Boolean(s.recipe_json) && generatorOf(s.id) !== "" && generatorOf(s.id) === generatorNow;
    let generatorNow = "";
    void maker.generatorId().then((g) => (generatorNow = g)).catch(() => {});
    const prev = view.onframe;
    view.onframe = (v) => {
      prev?.(v);
      refresh();
    };
    refreshFull = refresh; // the page calls it where no frame will (the view paused)
    full.addEventListener("click", async () => {
      if (maker.busy) {
        toast("The stone maker is busy with another stone. Try again when it is done.");
        return;
      }
      const at = view.cutMm;
      const est = estimateFace(s.times, maker.heldId === s.id, trusted(), maker.booted);
      drawing = building = true;
      full.hidden = true;
      note.hidden = false;
      note.innerHTML = `<span id="f3">Drawing a full preview…</span> <button class="btn quiet" id="stopface">Stop</button>`;
      $("#stopface", el)!.addEventListener("click", () => maker.cancel());
      const t0 = performance.now();
      const eta = new EtaSmoother();
      let text = "Drawing a full preview";
      const tick = (): void => {
        const f3 = $("#f3", el);
        if (!f3) return;
        // a wait of over 10-15 s shows the time left (owner's rule): one forecast long, or
        // one that has run 10 s whatever its forecast; a short one, the seconds so far
        const long = (est !== null && est > 10) || performance.now() - t0 > 10_000;
        const left = long ? timeLeft(eta.current(performance.now())) : "";
        f3.textContent = `${text}… · ${duration((performance.now() - t0) / 1000)}${left ? ` · ${left}` : ""}`;
      };
      ticker = window.setInterval(tick, 500);
      try {
        const { face, seconds } = await maker.face(address, at, s.recipe_json, trusted(), (p) => {
          text = p.boot !== "ready" ? (p.boot ? BOOT_LABELS[p.boot] : "Starting the stone maker") : friendly(p.label || "Drawing a full preview");
          if (p.boot === "ready") eta.update(p.eta, performance.now());
          tick();
        });
        if (debug()) {
          const h = async (t: string | null): Promise<string> =>
            [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t ?? "")))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
          const heap = Math.round((maker.wasmBytes.at(-1) ?? 0) / 2 ** 20);
          // px: the decoded pixels' hashes, to compare with the native tool's (the PNG bytes
          // themselves differ between Pyodide's and the desktop's encoder)
          console.info(`face ${s.id} ${JSON.stringify({ at, s: +seconds.toFixed(1), est, held: face.held, times: face.times, box: face.box, heap_mb: heap, png: await h(face.png), masks: await h(face.masks), cutout: await h(face.cutout), px: await pixelHash(face.png), mpx: await pixelHash(face.masks) })}`);
        }
        if (!el.isConnected) return;
        if (!face.box) toast("The saw misses the stone there");
        else {
          const [look, polish] = await Promise.all([loadImg(pngUrl(face.png)), loadImg(pngUrl(face.masks))]);
          view.addFace({ atMm: at, look, lit: null, polish });
          rail.marks(view.facesAt());
        }
      } catch (e) {
        if (!el.isConnected) return;
        if (e instanceof Cancelled) {
          /* stopped: the button comes back */
        } else if (/NOT_THIS_STONE/.test(String((e as Error)?.message))) toast("Nodule has changed since this stone was drawn, so its number now grows a different stone");
        else {
          console.warn(e);
          toast("The full preview could not be drawn");
        }
      } finally {
        drawing = building = false;
        clearInterval(ticker);
        note.textContent = "";
        state = "?";
        refresh();
      }
    });
    if (debug()) (globalThis as { noduleSaw?: (mm: number) => void }).noduleSaw = (mm) => rail.set(mm);
  };

  const show = (vol: Volume): void => {
    shown = vol;
    offered = false;
    d3.innerHTML = `<button class="btn" id="fullhere" hidden>Draw a full preview here</button><span class="eyebrow" id="fullnote" style="color:var(--ash-2)" hidden></span><button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">See it in 3D <span class="arrow">→</span></button>`;
    const cutit = $<HTMLButtonElement>("#cutit", el)!;
    const openit = $<HTMLButtonElement>("#openit", el)!;
    cutit.addEventListener("click", () => {
      if (el.dataset.mode === "cut") {
        el.dataset.mode = "face";
        cutit.innerHTML = `See it in 3D <span class="arrow">→</span>`;
        openit.hidden = true;
        if (sv) sv.paused = true;
        refreshFull(); // back at the flat face: no saw, no offer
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
        const rail = bindRail(el, sv);
        watchNote(sv, $("#facenote", el), true);
        bindFull(sv, rail, vol);
        maker.stay((staying = true));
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

  // from the grown stone if the maker still holds it (within a minute of the workbench)
  const forecast = (): number | null => estimate3d(s.times, maker.heldId === s.id);
  let offerNote = "";
  const offer = (note = offerNote): void => {
    offered = true;
    offerNote = note;
    const est = forecast();
    if (est !== null && est > REFUSE_ABOVE_S) {
      d3.innerHTML = `<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${roughly(est)} here, too long for this computer</span>`;
      return;
    }
    const takes = est === null ? "from under a minute to several minutes" : roughly(est);
    d3.innerHTML = `${note ? `<span class="eyebrow" style="color:var(--ash-2)">${note}</span>` : ""}<button class="btn" id="build3d">Build its 3D view</button><span class="eyebrow" style="color:var(--ash-2)">Takes ${takes} on this computer</span>`;
    $("#build3d", el)!.addEventListener("click", () => void build());
  };

  // asked after the first slices: go on? (only for long or surprising forecasts)
  const ask = (f: Forecast, est: number | null): Promise<boolean> => {
    const rest = f.forecastS;
    const choice = askFirst(f.seconds, rest, est);
    if (choice !== "ask") return Promise.resolve(choice === "go");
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

  const build = async (): Promise<void> => {
    if (maker.busy) {
      toast("The stone maker is busy with another stone. Try again when it is done.");
      return;
    }
    const address = parseId(s.id);
    if (!address) return;
    const est = forecast(); // as the maker stands now (the page's words follow it: onHeld)
    const wasHeld = maker.heldId === s.id;
    building = true;
    offered = false;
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
        console.info(`3d ${s.id} ${JSON.stringify({ s: +v.seconds.toFixed(1), dims: v.meta.dims, est, held: wasHeld, heap_mb: heap, rgba: await h(v.rgba), t: await h(v.t) })}`);
      }
      if (!el.isConnected) return;
      hold(v, await maker.generatorId().catch(() => ""));
      const vol = asVolume(v);
      if (await drawer.get(s.id)) await storeVolume(s.id, vol);
      show(vol);
      $<HTMLButtonElement>("#cutit", el)?.click();
    } catch (e) {
      if (!el.isConnected) return;
      if (refused !== null) d3.innerHTML = `<span class="eyebrow" style="color:var(--ash-2)">3D view: this stone would take ${roughly(refused)} here, too long for this computer</span>`;
      else if (e instanceof Cancelled) offer("");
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
    else offer("");
  });
  return () => shown;
}

/** ?debug: the hash of a base64 PNG's decoded pixels (RGBA bytes, row by row). */
async function pixelHash(b64: string): Promise<string> {
  const im = await loadImg(pngUrl(b64));
  const cv = document.createElement("canvas");
  cv.width = im.naturalWidth;
  cv.height = im.naturalHeight;
  const cx = cv.getContext("2d", { willReadFrequently: true })!;
  cx.drawImage(im, 0, 0);
  const px = cx.getImageData(0, 0, cv.width, cv.height).data;
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", px as BufferSource))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

const loadImg = (src: string): Promise<HTMLImageElement> =>
  new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

/** A drawn stone's own preview as the face picture of the recipe's cut: its whole picture,
 * and its masks set back into that frame (they are kept cropped to the cut-out: the stone's
 * box with 4 pixels round it, as app_stone._cut_out crops). Null if a picture fails. */
async function ownFace(s: MadeStone): Promise<SawFace | null> {
  try {
    const look = await loadImg(pngUrl(s.png));
    let polish: HTMLImageElement | null = null;
    if (s.polish && s.box) {
      const cropped = await loadImg(pngUrl(s.polish));
      const cv = document.createElement("canvas");
      cv.width = look.naturalWidth;
      cv.height = look.naturalHeight;
      const cx = cv.getContext("2d")!;
      cx.fillStyle = "#000";
      cx.fillRect(0, 0, cv.width, cv.height);
      cx.drawImage(cropped, Math.max(0, s.box[0] - 4), Math.max(0, s.box[1] - 4));
      polish = await loadImg(cv.toDataURL("image/png"));
    }
    return { atMm: 0, look, lit: null, polish };
  } catch (e) {
    console.warn(e);
    return null;
  }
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
