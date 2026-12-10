// Make a stone: a quick preview drawn in this browser from a stone number.
import { asset, cabinet } from "../data/catalogue";
import { drawer, session } from "../data/drawer";
import {
  FAMILIES, catalogueNo, describe, duration, esc, formatId, parseId, plain, randomAddress, timeLeft,
  type Family, type MadeStone, type StoneAddress,
} from "../data/stones";
import { Cancelled, Stalled, maker } from "../maker/client";
import { inLibrary, libraryAddress, libraryStone, usesLibrary } from "../maker/library";

/** A number outside the phone library: said plainly, not as an error. */
class NotInLibrary extends Error {
  constructor() {
    super("This number is not in the phone library. Open Nodule on a desktop to draw any number.");
  }
}
import { EtaSmoother, friendly } from "../maker/progress";
import { BOOT_LABELS, overall } from "../maker/protocol";
import { $, debug, onLeave, params } from "../ui/dom";
import { drawnMark, growthDial, setDial } from "../ui/marks";
import { shareStone, toast } from "../ui/toast";

// a sample stone per family for the picker (cabinet ids; any missing just shows no thumb)
const SAMPLE: Record<Family, string> = { a: "a102-05", t: "t2-06", f: "f0-05" };

const random = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
// a library stone's cut-out is a WebP (base64 "UklGR": RIFF), a made one's a PNG
export const pngUrl = (b64: string): string => `data:image/${b64.startsWith("UklGR") ? "webp" : "png"};base64,${b64}`;
const LIBRARY_NOTE =
  "On phones, stones come from a library drawn ahead of time: the same stones a desktop draws from their numbers. Open Nodule on a desktop to draw any number.";

export async function studio(arg?: string): Promise<HTMLElement> {
  const pre = arg ? parseId(decodeURIComponent(arg)) : null;
  let family: Family = pre?.family ?? "a";
  let address: StoneAddress = pre ?? randomAddress(family, random(), random());
  // an old thunder egg sent from its page to be drawn again and kept anew (ADR 0027)
  let rekeep = params().has("rekeep") && pre !== null;
  // phones show stones drawn ahead of time (owner, 2026-12-07; maker/library.ts)
  const lib = usesLibrary();
  const stones = await cabinet();
  const thumb = (f: Family): string => {
    const s = stones.find((x) => x.id === SAMPLE[f]) ?? stones.find((x) => x.id.startsWith(f));
    return s ? `<img src="${asset(s.look)}" alt="" loading="lazy">` : "";
  };
  const el = document.createElement("section");
  el.className = "studio";
  el.dataset.state = "idle";
  el.innerHTML = `
    <div class="bench">
      <div class="plate-label reveal">
        <span class="eyebrow">The workbench</span>
        <span class="no num" id="plateNo">${catalogueNo(formatId(address))}</span>
      </div>
      <span class="scale eyebrow" id="benchScale" hidden><i></i>10 mm</span>
      <div class="well">${growthDial()}<img class="made" alt=""></div>
      <div class="readout">
        <div class="status"><span class="eyebrow" id="stageNo">Ready</span><span class="label" id="label" aria-live="polite">Choose a kind of stone, then draw.</span></div>
        <div class="pct num" id="pct" role="progressbar" aria-label="Drawing the stone" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
        <button class="btn lamp bench-go" id="benchGo">Draw</button>
      </div>
    </div>
    <aside>
      <div class="reveal intro">
        <div class="eyebrow">Make a stone</div>
        <h1 style="margin-top:14px">Draw one<br>of your <em>own.</em></h1>
      </div>
      <p class="lede reveal intro" style="animation-delay:.1s">Every stone number is a different stone. Nodule grows it ${lib ? "" : "here, in your browser, "}band by band, then saws it open near the middle.</p>
      <div class="result" id="result" hidden></div>
      <div class="choice reveal" style="animation-delay:.18s" role="group" aria-label="Kind of stone">
        ${(Object.keys(FAMILIES) as Family[]).map((f) => `
          <button data-f="${f}" aria-pressed="${f === family}">
            <span class="thumb">${thumb(f)}</span>
            <span class="what"><strong>${FAMILIES[f].name}</strong><span>${FAMILIES[f].blurb}</span></span>
            <span class="tick"></span>
          </button>`).join("")}
      </div>
      <div class="field reveal" style="animation-delay:.26s">
        <label class="field-label" for="stoneNo">Stone number</label>
        <div class="numfield"><span class="num">N°</span><input id="stoneNo" class="num" spellcheck="false" autocomplete="off" inputmode="text" value="${esc(catalogueNo(formatId(address), false))}"><button id="dice" title="A new number" aria-label="A new random number">⟳</button></div>
        <span class="hint" id="noHint">Share a number and anyone can draw the same stone.</span>
      </div>
      <div class="go reveal" style="animation-delay:.32s">
        <button class="btn lamp" id="draw">Draw this stone <span class="arrow">→</span></button>
        <button class="btn" id="cancel" hidden>Stop</button>
      </div>
      <p class="note reveal" style="animation-delay:.38s" id="note">${lib ? LIBRARY_NOTE : "Most stones take a quarter of a minute to a minute here; a few take up to four. The first one also fetches the tools, once. Nothing you make leaves this device."}</p>
      <div class="error" id="error" hidden></div>
    </aside>`;

  const input = $<HTMLInputElement>("#stoneNo", el)!;
  const hint = $("#noHint", el)!;
  const plateNo = $("#plateNo", el)!;
  const drawBtn = $<HTMLButtonElement>("#draw", el)!;
  const cancelBtn = $<HTMLButtonElement>("#cancel", el)!;
  const dial = $<SVGSVGElement>("svg.dial", el);
  const label = $("#label", el)!;
  const stageNo = $("#stageNo", el)!;
  const pct = $("#pct", el)!;
  const img = $<HTMLImageElement>("img.made", el)!;
  const result = $("#result", el)!;
  const error = $("#error", el)!;
  const scale = $("#benchScale", el)!;
  const benchGo = $<HTMLButtonElement>("#benchGo", el)!;

  const setAddress = (a: StoneAddress): void => {
    address = a;
    input.value = catalogueNo(formatId(a), false);
    plateNo.textContent = catalogueNo(formatId(a));
    hint.textContent = "Share a number and anyone can draw the same stone.";
    hint.classList.remove("bad");
    drawBtn.disabled = false;
  };
  const readInput = (): StoneAddress | null => {
    const v = input.value.replace(/[N°\s]/gi, "").replace("·", "-").replace(".", "-");
    return parseId(v);
  };
  input.addEventListener("input", () => {
    const a = readInput();
    if (a) {
      address = a;
      family = a.family;
      plateNo.textContent = catalogueNo(formatId(a));
      el.querySelectorAll<HTMLButtonElement>(".choice button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === family)));
      hint.textContent = `${FAMILIES[a.family].name}, sheet ${a.sheet}, stone ${a.index + 1} of 12.`;
      hint.classList.remove("bad");
      drawBtn.disabled = maker.busy;
    } else {
      hint.textContent = "A number looks like A48213·07: a letter (A, T or F), a sheet, and a stone 01–12.";
      hint.classList.add("bad");
      drawBtn.disabled = true;
    }
  });
  // a new number: any on a desktop; on a phone, one of the library's (any, without one)
  const newAddress = async (): Promise<StoneAddress> =>
    (lib ? await libraryAddress(family, random()) : null) ?? randomAddress(family, random(), random());
  // an unknown number says so (after the library, on phones, has chosen the new one)
  const notANumber = (): void => {
    if (!arg || pre) return;
    hint.textContent = `“${decodeURIComponent(arg).slice(0, 40)}” is not a stone number, so here is a new one. A number looks like A48213·07.`;
    hint.classList.add("bad");
  };
  if (lib && !pre)
    void newAddress().then((a) => {
      setAddress(a);
      notANumber();
    });
  else notANumber();
  $("#dice", el)!.addEventListener("click", () => void newAddress().then(setAddress));
  el.querySelectorAll<HTMLButtonElement>(".choice button").forEach((b) =>
    b.addEventListener("click", () => {
      family = b.dataset.f as Family;
      el.querySelectorAll<HTMLButtonElement>(".choice button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      void newAddress().then(setAddress);
    }),
  );

  // warm the worker as soon as someone opens the workbench: the downloads start now
  if (!lib && !params().has("cold")) void maker.warm().catch(() => {});

  let ticker = 0;
  const show = (a: StoneAddress): void => {
    el.dataset.state = "making";
    result.hidden = true;
    error.hidden = true;
    img.removeAttribute("src");
    scale.hidden = true;
    // keep keyboard focus on the bench's button as Draw gives way to Stop
    const hadFocus = document.activeElement === drawBtn;
    drawBtn.hidden = true;
    cancelBtn.hidden = false;
    if (hadFocus) cancelBtn.focus();
    benchGo.textContent = "Stop";
    setDial(dial, 0);
    plateNo.textContent = catalogueNo(formatId(a));
  };

  let fetching = false;
  // a library stone: fetched, not made (the dial fills as it arrives)
  const fromLibrary = async (a: StoneAddress): Promise<{ stone: MadeStone; seconds: number }> => {
    if (!(await inLibrary(a))) throw new NotInLibrary();
    setDial(dial, 0.4);
    const stone = await libraryStone(a);
    setDial(dial, 1);
    return { stone, seconds: 0 };
  };

  const draw = async (): Promise<void> => {
    if (maker.busy || fetching) return;
    fetching = lib;
    const a = address;
    show(a);
    const t0 = performance.now();
    const last = { label: "", raw: "", f: 0 };
    const eta = new EtaSmoother();
    const showRaw = debug(); // the stage names as agatesim reports them (this PC only)
    const tick = (): void => {
      const now = performance.now();
      const left = timeLeft(eta.current(now));
      stageNo.textContent = left ? `${duration((now - t0) / 1000)} · ${left}` : duration((now - t0) / 1000);
    };
    ticker = window.setInterval(tick, 500);
    tick();
    try {
      const { stone, seconds } = lib ? await fromLibrary(a) : await maker.make(a, (p) => {
        const f = overall(p.boot, p.fraction);
        if (f > last.f) last.f = f;
        setDial(dial, last.f);
        pct.innerHTML = `${Math.floor(last.f * 100)}<small>%</small>`;
        pct.setAttribute("aria-valuenow", String(Math.floor(last.f * 100)));
        const text = p.boot !== "ready" ? (p.boot ? BOOT_LABELS[p.boot] : "Starting") : friendly(p.label || "Growing the stone");
        if (p.boot === "ready") eta.update(p.eta, performance.now());
        const raw = showRaw ? `${p.label} · eta ${p.eta === undefined || p.eta === null ? "–" : Math.round(p.eta)}` : "";
        if (text !== last.label || raw !== last.raw) {
          last.label = text;
          last.raw = raw;
          label.textContent = showRaw ? `${text}… [${raw}]` : `${text}…`;
        }
      });
      const wall = (performance.now() - t0) / 1000;
      session.set(stone.id, stone);
      // the visitor left while a library stone was on its way: this page is gone, and
      // the address bar now belongs to another (audit 2026-12-08, item 8)
      if (!el.isConnected) return;
      report({ id: stone.id, png: stone.png, times: stone.times, summary: stone.summary, wall_s: wall, worker_s: seconds });
      done(stone, wall, seconds);
    } catch (e) {
      el.dataset.state = "idle";
      if (e instanceof Cancelled) {
        label.textContent = "Stopped. Draw it again whenever you like.";
      } else if (e instanceof NotInLibrary) {
        // not a fault: phones show only stones drawn ahead of time (owner, 2026-12-07)
        label.textContent = e.message;
        stageNo.textContent = "";
      } else {
        const { plainText, detail } = explain(e);
        error.hidden = false;
        error.innerHTML = `<p>${esc(plainText)}</p>${detail ? `<details><summary>Details</summary><pre>${esc(detail)}</pre></details>` : ""}`;
        label.textContent = "The stone could not be drawn.";
      }
      pct.textContent = "";
      setDial(dial, 0);
    } finally {
      fetching = false;
      clearInterval(ticker);
      const hadFocus = document.activeElement === cancelBtn;
      drawBtn.hidden = false;
      cancelBtn.hidden = true;
      // after a stone, focus goes to its name; after a stop or an error, back to Draw
      const heading = $("#result h2", el);
      if (el.dataset.state === "done" && heading && hadFocus) heading.focus();
      else if (hadFocus) drawBtn.focus();
      benchGo.textContent = el.dataset.state === "done" ? "Another" : "Draw";
    }
  };

  const done = (s: MadeStone, wall: number, inWorker: number): void => {
    // an old thunder egg opened from the drawer (stone.ts): the new one takes its place
    if (rekeep && s.id === formatId(pre ?? address)) {
      rekeep = false;
      void drawer.get(s.id).then(async (old) => {
        if (!old) return;
        await drawer.keep(s);
        const b = $<HTMLButtonElement>("#keep", result);
        if (b) {
          b.textContent = "In your drawer";
          b.disabled = true;
        }
        toast(`${catalogueNo(s.id)} drawn again with its rock ball, and kept in your drawer`);
        document.dispatchEvent(new CustomEvent("drawer-changed"));
      });
    }
    img.src = pngUrl(s.cutout);
    img.alt = `The cut face of a drawn stone, ${catalogueNo(s.id)}: a quick preview`;
    el.dataset.state = "done";
    pct.innerHTML = "";
    stageNo.textContent = `Drawn in ${duration(wall)}`;
    label.textContent = s.library ? "A quick preview, drawn ahead of time." : "A quick preview, drawn on this device.";
    // a 10 mm bar at the bench's scale (the picture is contained in the well)
    img.onload = () => {
      const well = $(".well", el)!.getBoundingClientRect();
      const k = Math.min(well.width / img.naturalWidth, well.height / img.naturalHeight);
      $("i", scale)!.style.width = `${((10 / s.mm_per_px) * k).toFixed(1)}px`;
      scale.hidden = false;
    };
    const { name, traits } = plain(s.summary, s.type ?? null);
    result.hidden = false;
    result.innerHTML = `
      <div class="reveal"><div class="eyebrow num">${catalogueNo(s.id)}</div><h2 style="margin-top:10px" tabindex="-1">${esc(name)}</h2></div>
      <div class="column reveal" style="--n:${s.palette.length};animation-delay:.1s">${s.palette.map((c) => `<i style="background:${c}"></i>`).join("")}</div>
      <dl class="facts reveal" style="animation-delay:.18s">${describe(s.summary, s.size_mm, s.type, traits).map(([k, v]) => `<dt class="eyebrow">${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      <div class="go reveal" style="animation-delay:.26s">
        <button class="btn primary" id="keep">Keep in your drawer</button>
        <a class="btn" href="#/stone/${s.id}?made">Its page <span class="arrow">→</span></a>
        <button class="btn quiet" id="share">Share its number</button>
        <button class="btn quiet" id="again">Draw another</button>
      </div>
      <div class="provenance reveal" style="animation-delay:.32s">${drawnMark()}<div><strong>Drawn by Nodule, not found.</strong> A quick preview: flat colors, no light passing through. Nothing in it is evidence of how a real stone formed.</div></div>
      <div class="eyebrow recipe reveal" style="animation-delay:.38s">${s.library ? "From the phone library, drawn ahead of time" : "In your browser"}: ${s.library ? "" : `${duration(inWorker)} · `}recipe ${s.times.recipe_s ?? "–"} s · growth ${s.times.build_s ?? "–"} s · face ${s.times.face_s ?? "–"} s</div>`;
    $("#keep", result)!.addEventListener("click", async (ev) => {
      const b = ev.currentTarget as HTMLButtonElement;
      await drawer.keep(s);
      b.textContent = "In your drawer";
      b.disabled = true;
      toast(`${catalogueNo(s.id)} kept in your drawer`);
      document.dispatchEvent(new CustomEvent("drawer-changed"));
    });
    $("#share", result)!.addEventListener("click", () => void shareStone(s.id));
    $("#again", result)!.addEventListener("click", () => {
      void newAddress().then((a) => {
        setAddress(a);
        void draw();
      });
    });
    history.replaceState(null, "", `#/make/${s.id}`);
  };

  drawBtn.addEventListener("click", () => void draw());
  benchGo.addEventListener("click", () => {
    if (maker.busy) maker.cancel();
    else if (el.dataset.state === "done") {
      void newAddress().then((x) => {
        setAddress(x);
        void draw();
      });
    } else void draw();
  });
  cancelBtn.addEventListener("click", () => maker.cancel());
  onLeave(() => {
    clearInterval(ticker);
    // leaving the workbench stops the stone being made (it holds the device's CPU); an idle
    // maker keeps its usual minute, counted from now, so the stone's page can build the 3D
    // view from the grown stone it still holds (owner, 2026-12-10, in place of ending it at
    // once, 2026-12-07; ADR 0026 s.3)
    if (maker.busy) maker.cancel();
    else maker.rest();
  });
  if (rekeep && pre) label.textContent = "This thunder egg was drawn before its rock ball: drawing it again.";
  if (params().has("go") && pre) queueMicrotask(() => void draw());
  return el;
}

/** A failure in plain words; the technical text (trimmed) for anyone who asks. */
function explain(e: unknown): { plainText: string; detail: string } {
  const raw = String((e as Error)?.message ?? e);
  const detail = raw.length > 1200 ? `…${raw.slice(-1200)}` : raw;
  if (e instanceof Stalled)
    return { plainText: "The drawing tools stopped arriving. Check your connection, then draw again: the files that finished arriving are kept.", detail: "" };
  if (/failed to fetch|networkerror|load failed|network error|err_internet|err_connection|could not load|failed to load/i.test(raw))
    return { plainText: "The drawing tools could not be downloaded. Check your connection, then draw again.", detail };
  if (/out of memory|memory access out of bounds|array buffer allocation failed/i.test(raw))
    return { plainText: "This device ran out of memory drawing the stone. Closing other tabs may help; a desktop draws every stone.", detail };
  return { plainText: "Something went wrong while drawing this stone. Drawing it again may work; if not, try another number.", detail };
}

/** Local check runs only: send the result to the serving check script (tools/serve_check.py). */
const reporting = params().has("report"); // read once: the workbench rewrites its address
export function report(body: Record<string, unknown>): void {
  if (!reporting || !/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return;
  const main = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).map((e) => ({
    name: e.name, transfer: e.transferSize, encoded: e.encodedBodySize, decoded: e.decodedBodySize,
  }));
  void fetch("/report", { method: "POST", body: JSON.stringify({ ...body, boot: maker.bootInfo, main }) });
}
