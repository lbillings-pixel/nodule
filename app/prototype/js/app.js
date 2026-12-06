// Nodule prototype: views and routing. No framework, no build step.
import { StoneView, loadVolume } from "./stone3d.js";
import { emblem, grade, drawnMark } from "./marks.js";

const view = document.getElementById("view");
if (new URLSearchParams(location.search).has("still")) document.documentElement.classList.add("still");
if (new URLSearchParams(location.search).has("debug")) setTimeout(() => { document.title = JSON.stringify([...document.querySelectorAll(".top > *, nav a")].map((e) => [e.tagName, e.textContent.trim().slice(0, 12), Math.round(e.getBoundingClientRect().left), Math.round(e.getBoundingClientRect().width)])); }, 1500);
document.getElementById("emblem").innerHTML = emblem(22);

const HERO = "a102-05"; // the stone on the threshold (has a volume)
let stones = [];
let volumes = new Set();
let live = null; // the running StoneView, destroyed on leaving a view

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const no = (id) => {
  const m = /^([atf])(\d+)-(\d+)$/.exec(id);
  return m ? `N° ${m[1].toUpperCase()}${m[2]}·${m[3]}` : id;
};

// What the 3D view is showing, said plainly (ADR 0002): the faces are the physical
// render only on the recipe's own cut; elsewhere stand-in colours; the skin is drawn.
function faceNote(sv) {
  if (sv.open < 0.03) return "Whole stone · outer skin illustrated";
  const real = sv.faceMix > 0.98;
  const parts = [real ? "Faces: the physical render of this cut" : "Faces: stand-in colours, off the rendered cut"];
  if (!real && sv.light > 0.5) parts.push("glow approximated");
  parts.push("outer skin illustrated");
  return parts.join(" · ");
}
function watchNote(sv, el) {
  let last = "";
  const prev = sv.onframe;
  sv.onframe = (v) => { if (prev) prev(v); const t = faceNote(v); if (t !== last && el) { el.textContent = t; last = t; } };
}

// The outer skin's tint from the recipe: its rind colour where it has one; thunder eggs
// show their host rock (no rind, owner 2026-11-16); otherwise a muted grey-brown.
function skinOf(summary) {
  const rgb = (r, g, b) => [r / 255, g / 255, b / 255];
  if (/^thunder-egg/.test(summary)) return rgb(150, 112, 98);
  const tints = [["yellow-ochre", rgb(150, 118, 70)], ["red-brown", rgb(122, 74, 54)], ["brown-green", rgb(104, 98, 70)],
    ["green", rgb(92, 104, 82)], ["tan", rgb(150, 128, 100)], ["brown", rgb(112, 86, 62)]];
  for (const [w, c] of tints) if (summary.includes(`${w} rind`)) return c;
  if (/^pebble/.test(summary)) return rgb(148, 128, 104);
  return rgb(112, 104, 96);
}

async function boot() {
  try {
    stones = await (await fetch("assets/stones.json")).json();
  } catch { stones = []; }
  try {
    const list = await (await fetch("assets/vol/index.json")).json();
    volumes = new Set(list);
  } catch { volumes = new Set([HERO]); }
  window.addEventListener("hashchange", route);
  route();
}

function route() {
  if (live) { live.destroy(); live = null; }
  const h = location.hash.replace(/^#\/?/, "");
  const [name, arg] = h.split("/");
  document.querySelectorAll("nav a").forEach((a) => a.toggleAttribute("aria-current", false));
  const cur = name === "" ? "home" : name === "stone" ? "cabinet" : name;
  const link = document.querySelector(`nav a[data-route="${cur}"]`);
  if (link) link.setAttribute("aria-current", "page");
  window.scrollTo(0, 0);
  if (name === "cabinet") return cabinet(arg);
  if (name === "stone") return specimen(arg);
  if (name === "read") return reading();
  return threshold();
}

/* ------------------------------------------------------------------ threshold */

function switchHTML(id) {
  return `<div class="switch" id="${id}" data-on="0" role="group" aria-label="Light">
    <span class="thumb"></span>
    <button class="eyebrow" aria-pressed="true" data-v="0">Reflected</button>
    <button class="eyebrow" aria-pressed="false" data-v="1">Through light</button>
  </div>`;
}
function bindSwitch(el, onchange) {
  el.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const v = b.dataset.v;
    el.dataset.on = v;
    el.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === v)));
    onchange(Number(v));
  }));
}

function railHTML() {
  let ticks = "";
  for (let i = 0; i <= 40; i++) ticks += `<i class="${i % 5 === 0 ? "major" : ""}" style="top:${(i / 40) * 100}%"></i>`;
  return `<div class="rail" id="rail" aria-label="Where the saw cuts">
    <span class="cap top eyebrow">Saw</span>
    <span class="track"></span><span class="ticks">${ticks}</span>
    <span class="blade" id="blade" role="slider" tabindex="0" aria-valuemin="-1" aria-valuemax="1"></span>
    <span class="readout num" id="readout"></span>
  </div>`;
}

function bindRail(sv, onmove) {
  const rail = $("#rail"), blade = $("#blade"), readout = $("#readout");
  const range = sv.cutRangeMm() * 0.82;
  let mm = 0;
  const place = () => {
    const f = 0.5 - mm / (2 * range);
    blade.style.top = `${f * 100}%`;
    readout.style.top = `${f * 100}%`;
    readout.textContent = `${mm >= 0 ? "+" : "−"}${Math.abs(mm).toFixed(1)} mm`;
    sv.setCut(mm);
    if (onmove) onmove(mm);
  };
  let drag = false;
  const fromY = (y) => {
    const r = rail.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (y - r.top) / r.height));
    mm = (0.5 - f) * 2 * range;
    place();
  };
  rail.addEventListener("pointerdown", (e) => { drag = true; rail.setPointerCapture(e.pointerId); fromY(e.clientY); });
  rail.addEventListener("pointermove", (e) => { if (drag) fromY(e.clientY); });
  rail.addEventListener("pointerup", () => { drag = false; });
  blade.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") { mm = Math.min(range, mm + 0.5); place(); }
    if (e.key === "ArrowDown") { mm = Math.max(-range, mm - 0.5); place(); }
  });
  place();
  return { set: (v) => { mm = v; place(); } };
}

async function threshold() {
  const hero = stones.find((s) => s.id === HERO);
  view.innerHTML = `
  <section class="threshold" data-light="0">
    <canvas class="stone" aria-label="A drawn agate in 3D. Drag to turn it."></canvas>
    <div class="halo"></div>
    <div class="loader" id="loader">${emblem(72)}<span class="eyebrow">Drawing the stone</span></div>
    <div class="title">
      <div class="eyebrow reveal" style="animation-delay:.2s">A cabinet of drawn agates</div>
      <h1 class="display reveal" style="animation-delay:.35s;margin-top:18px">The light<br>inside <em>stone.</em></h1>
      <p class="lede reveal" style="animation-delay:.6s">Nodule draws agates whole, in three dimensions, band by band. Saw one open anywhere, hold it to the light, and learn to read the ones in your hand.</p>
      <div class="doors reveal" style="animation-delay:.8s">
        <a class="btn primary" href="#/cabinet">Open the cabinet <span class="arrow">→</span></a>
        <a class="btn" href="#/read">Read a photo</a>
      </div>
    </div>
    <div class="instrument reveal" style="animation-delay:1.2s">${railHTML()}</div>
    <div class="console reveal" style="animation-delay:1.3s">
      ${switchHTML("light")}
      <button class="btn" id="open">Close the stone</button>
    </div>
    <div class="label-card reveal" style="animation-delay:1.4s">
      <div class="no">${no(HERO)}</div>
      <div class="what">${hero ? esc(hero.name) : "A drawn agate"}${hero ? ` · ${hero.size_mm.toFixed(0)} mm` : ""}</div>
      <span class="meta">Drawn, not found</span>
      <span class="meta" id="facenote" style="margin-top:4px"></span>
    </div>
  </section>`;
  const sec = $(".threshold");
  const canvas = $("canvas.stone");
  let vol;
  try { vol = await loadVolume(`assets/vol/${HERO}`); } catch (e) { console.warn(e); return; }
  const wide = innerWidth > 900;
  $("#loader")?.classList.add("done");
  const sv = new StoneView(canvas, vol, { yaw: 0, pitch: 0.42, dist: 2.3, scale: 0.6, shift: wide ? [0.38, -0.04] : [0, 0.38], rindTint: skinOf(vol.meta.summary) });
  const still = new URLSearchParams(location.search).get("still");
  live = sv;
  sv.open = 0; sv.openTarget = 0; sv.cut = 0.6; // the saw starts beyond the stone: it is whole
  const rail = bindRail(sv);
  // the opening: the saw passes through, the halves part
  sv.cut = sv.box[2] * 1.2;
  let t0 = performance.now();
  const frameAt = still && /^t[\d.]+$/.test(still) ? parseFloat(still.slice(1)) : null; // ?still=t2.5: one moment of the intro
  sv.onframe = () => {
    if (frameAt !== null) {
      const T = frameAt;
      const k = Math.min(1, Math.max(0, (T - 1.0) / 1.6));
      sv.cut = (1 - (1 - Math.pow(1 - k, 3))) * sv.box[2] * 1.2;
      const o = Math.min(1, Math.max(0, (T - 2.7) / 1.8));
      sv.open = sv.openTarget = 1 - Math.pow(1 - o, 3);
      sv.yaw = 0.3 * Math.sin(T * 0.22) * Math.min(1, T / 6);
      return;
    }
    const t = still ? 9 : (performance.now() - t0) / 1000;
    if (still && sv.openTarget === 0) { sv.cut = 0; sv.openTarget = still === "closed" ? 0 : 1; sv.open = sv.openTarget; if (still === "lit") { sv.lightTarget = sv.light = 1; sec.dataset.light = 1; $("#light .thumb").parentElement.dataset.on = "1"; $("#light").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === "1"))); } }
    if (t < 3.6) {
      const k = Math.min(1, Math.max(0, (t - 1.0) / 1.6));
      const e = 1 - Math.pow(1 - k, 3);
      sv.cut = (1 - e) * sv.box[2] * 1.2;
      if (t > 2.7 && sv.openTarget === 0) sv.openTarget = 1;
    }
    if (!sv.touched) sv.yaw = 0.3 * Math.sin(t * 0.22) * Math.min(1, t / 6);
  };
  sv.spin = false;
  watchNote(sv, $("#facenote"));
  bindSwitch($("#light"), (v) => { sv.lightTarget = v; sec.dataset.light = v; });
  const openBtn = $("#open");
  openBtn.addEventListener("click", () => {
    sv.openTarget = sv.openTarget > 0.5 ? 0 : 1;
    openBtn.textContent = sv.openTarget > 0.5 ? "Close the stone" : "Open the stone";
  });
  rail.set(0);
  sv.cut = still ? 0 : sv.box[2] * 1.2;
}

/* ------------------------------------------------------------------ cabinet */

const DRAWERS = ["all", "fortification", "waterline", "thunder egg", "crystal heart", "moss & plumes",
  "carnelian & sard", "jasper", "puddingstone", "chalcedony"];

function cabinet(filter = "all") {
  filter = decodeURIComponent(filter || "all");
  const maxMm = Math.max(...stones.map((s) => Math.max(s.w_mm, s.h_mm)), 1);
  const counts = Object.fromEntries(DRAWERS.map((d) => [d, d === "all" ? stones.length : stones.filter((s) => s.groups.includes(d)).length]));
  view.innerHTML = `
  <section class="page">
    <div class="page-head">
      <div>
        <div class="eyebrow reveal">The cabinet · ${stones.length} drawn stones</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:14px">Drawn whole,<br>sawn <em style="color:var(--lamp)">once.</em></h1>
        <p class="reveal" style="animation-delay:.2s">No stone here was found. Each was drawn whole by Nodule, sawn once near its middle as a lapidary might, and lit as a polished slab. Hover over one to hold it up to the light, or turn the switch for all. Sizes are true to one another.</p>
      </div>
      <div class="reveal" style="animation-delay:.3s;display:grid;gap:12px;justify-items:end">
        ${switchHTML("clight")}
        <label class="eyebrow" style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" id="truescale" checked style="accent-color:#f0b866"> True scale</label>
      </div>
    </div>
    <div class="drawers reveal" style="animation-delay:.35s" role="group" aria-label="Drawers">
      ${DRAWERS.filter((d) => counts[d] > 0).map((d) => `<button aria-pressed="${d === filter}" data-d="${esc(d)}">${esc(d)}<span class="count num">${counts[d]}</span></button>`).join("")}
    </div>
    <div class="cabinet" data-light="0">
      ${stones.filter((s) => filter === "all" || s.groups.includes(filter)).map((s, i) => {
        const fit = (Math.max(s.w_mm, s.h_mm) / maxMm) * 0.94;
        const bar = (10 / Math.max(s.w_mm, s.h_mm)) * 100 * fit;
        return `<a class="specimen reveal" style="animation-delay:${0.4 + Math.min(i, 16) * 0.05}s" href="#/stone/${s.id}" data-fit="${fit}">
          <div class="well plate"><span class="crop"></span>
            <img class="look" src="assets/${s.look}" alt="" loading="lazy" style="--fit:${(fit * 100).toFixed(1)}%">
            <img class="lit" src="assets/${s.lit}" alt="" loading="lazy" style="--fit:${(fit * 100).toFixed(1)}%">
            <span class="scale eyebrow"><i style="width:${bar.toFixed(2)}cqw"></i>10 mm</span>
          </div>
          <div class="caption">
            <span class="no">${no(s.id).replace("N° ", "")}</span>
            <span class="name">${esc(s.name)}</span>
            <span class="traits">${esc(s.traits.join(" · ") || "plain")}</span>
            <span class="chips">${s.palette.slice(-5).map((c) => `<i style="background:${c}"></i>`).join("")}</span>
          </div>
        </a>`;
      }).join("")}
    </div>
  </section>`;
  document.querySelectorAll(".drawers button").forEach((b) => b.addEventListener("click", () => {
    location.hash = `#/cabinet/${encodeURIComponent(b.dataset.d)}`;
  }));
  bindSwitch($("#clight"), (v) => { $(".cabinet").dataset.light = v; });
  const ts = $("#truescale");
  const apply = () => document.querySelectorAll(".specimen").forEach((a) => {
    const f = ts.checked ? Number(a.dataset.fit) : 0.86;
    a.querySelectorAll("img").forEach((im) => im.style.setProperty("--fit", `${(f * 100).toFixed(1)}%`));
  });
  ts.addEventListener("change", apply);
  document.querySelectorAll(".well").forEach((w) => { w.style.containerType = "inline-size"; });
}

/* ------------------------------------------------------------------ specimen */

function describe(s) {
  const w = s.summary.split(", ");
  const out = [];
  out.push(["Size", `${s.size_mm.toFixed(0)} mm across`]);
  const outline = { vesicle: "Rounded cavity (vesicle)", prolate: "Almond-shaped cavity", pebble: "Pebble-shaped", irregular: "Lobed cavity", "thunder-egg (sinuous)": "Thunder egg, winding star", "thunder-egg (jagged)": "Thunder egg, jagged star" }[w[0]];
  if (outline) out.push(["Outline", outline]);
  const centre = w.find((x) => /^(solid|quartz-lined|quartz-filled)/.test(x));
  const unbanded = s.summary.includes("unbanded") || (s.type || "").includes("unbanded");
  if (centre && unbanded) out.push(["Centre", "Solid, without bands"]);
  else if (centre) out.push(["Centre", centre.startsWith("solid") ? "Banded to the middle" : centre.startsWith("quartz-lined") ? "Crystal-lined hollow" : "Filled with quartz"]);
  const bands = w.find((x) => x.startsWith("bands "));
  if (bands) out.push(["Bands", `about ${bands.replace("bands ", "")} apart`]);
  if (s.type) out.push(["Stone", s.type.split(",")[0]]);
  if (s.traits.length) out.push(["Also", s.traits.join(", ")]);
  return out;
}

async function specimen(id) {
  const s = stones.find((x) => x.id === id);
  if (!s) { location.hash = "#/cabinet"; return; }
  const hasVol = volumes.has(id);
  view.innerHTML = `
  <section class="folio" data-light="0" data-mode="face">
    <div class="stage">
      <img class="look" src="assets/${s.look}" alt="The cut face of ${esc(s.name)} in reflected light">
      <img class="lit" src="assets/${s.lit}" alt="A 3 mm slice of the same stone, lit from behind">
      <canvas aria-label="The same stone in 3D. Drag to turn it."></canvas>
      ${hasVol ? `<div class="stage-rail">${railHTML()}</div>` : ""}
      <div class="stage-note meta" id="facenote"></div>
      <div class="controls">
        ${switchHTML("slight")}
        <span style="display:flex;gap:10px">
        ${hasVol ? `<button class="btn" id="openit" hidden>Close the stone</button><button class="btn" id="cutit">Saw it again <span class="arrow">→</span></button>` : `<span class="eyebrow" style="color:var(--ash-2)">3D cut view: not built for this stone yet</span>`}
        </span>
      </div>
    </div>
    <aside>
      <div class="reveal">
        <div class="no">${no(s.id)}</div>
        <h1 style="margin-top:12px">${esc(s.name)}</h1>
      </div>
      <div class="column reveal" style="--n:${s.palette.length};animation-delay:.15s" aria-label="The stone's colours">${s.palette.map((c) => `<i style="background:${c}" title="${c}"></i>`).join("")}</div>
      <dl class="facts reveal" style="animation-delay:.25s">${describe(s).map(([k, v]) => `<dt class="eyebrow">${k}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
      <div class="provenance reveal" style="animation-delay:.35s">${drawnMark()}<div><strong style="font-weight:400;color:var(--bone)">Drawn by Nodule.</strong> A made stone, shown for its look. It is not a photograph, and nothing in it is evidence of how a real agate formed.</div></div>
      <div class="eyebrow reveal" style="animation-delay:.45s;color:var(--ash-2)">Recipe · <span class="num" style="text-transform:none;letter-spacing:0">${esc(s.summary)}</span></div>
      <a class="btn reveal" style="animation-delay:.5s;align-self:flex-start" href="#/cabinet">← Back to the cabinet</a>
    </aside>
  </section>`;
  const folio = $(".folio");
  let sv = null;
  bindSwitch($("#slight"), (v) => { folio.dataset.light = v; if (sv) sv.lightTarget = v; });
  if (hasVol && new URLSearchParams(location.search).get("still") === "cut") setTimeout(() => $("#cutit").click(), 50);
  if (hasVol) {
    $("#cutit").addEventListener("click", async () => {
      if (folio.dataset.mode === "cut") {
        folio.dataset.mode = "face"; $("#cutit").innerHTML = `Saw it again <span class="arrow">→</span>`; $("#openit").hidden = true; return;
      }
      folio.dataset.mode = "cut";
      $("#cutit").innerHTML = `Back to the rendered face`;
      $("#openit").hidden = false;
      if (!sv) {
        const vol = await loadVolume(`assets/vol/${id}`);
        sv = new StoneView($(".stage canvas"), vol, { yaw: 0.35, pitch: 0.4, dist: 2.2, spin: false, rindTint: skinOf(vol.meta.summary) });
        sv.lightTarget = Number(folio.dataset.light);
        sv.openTarget = 1;
        live = sv;
        bindRail(sv);
        watchNote(sv, $("#facenote"));
        if (new URLSearchParams(location.search).get("still") === "cut") { sv.open = sv.openTarget = 1; sv.yaw = 0; sv.pitch = 0.3; }
        $("#openit").addEventListener("click", () => {
          sv.openTarget = sv.openTarget > 0.5 ? 0 : 1;
          $("#openit").textContent = sv.openTarget > 0.5 ? "Close the stone" : "Open the stone";
        });
      }
    });
  }
}

/* ------------------------------------------------------------------ reading */

function reading() {
  view.innerHTML = `
  <section class="reading">
    <div class="lightbox" id="lb">
      <label class="drop" id="drop">
        <input type="file" accept="image/*" hidden id="file">
        <div>
          <div style="font-family:var(--serif-display);font-size:28px;color:var(--bone)">Lay a cut face<br>on the light.</div>
          <div class="eyebrow" style="margin-top:14px">Drop a photo, or choose one</div>
          <div style="margin-top:18px;font-size:13px">Your photo stays on this device.<br>Nothing is uploaded.</div>
        </div>
      </label>
      <svg class="scan" id="scan" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet"></svg>
    </div>
    <div class="verdicts">
      <div class="reveal">
        <div class="eyebrow">Read a photo</div>
        <h1 style="margin-top:14px">What one face<br>can tell you.</h1>
      </div>
      <p class="reveal lede" style="animation-delay:.15s">Nodule looks at the pattern of a cut agate and names the forms it knows, with its own record beside each name: how often it was right when tested on photos it had never seen.</p>
      <div class="reveal" style="animation-delay:.25s;display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="sample">Try it with a drawn stone</button></div>
      <div id="results"></div>
      <div class="legend reveal eyebrow" style="animation-delay:.35s;display:flex;gap:22px;color:var(--ash);flex-wrap:wrap">
        <span class="grade">${grade("verified")} measured</span>
        <span class="grade">${grade("plausible")} likely, not measured</span>
        <span class="grade">${grade("speculative")} a guess</span>
      </div>
    </div>
  </section>`;
  const show = (src) => {
    const lb = $("#lb");
    $("#drop").style.display = "none";
    lb.querySelector(".photo")?.remove();
    const ph = document.createElement("div");
    ph.className = "photo";
    ph.innerHTML = `<img src="${src}" alt="The photo being read">`;
    lb.insertBefore(ph, $("#scan"));
    scan();
  };
  $("#file").addEventListener("change", (e) => { const f = e.target.files[0]; if (f) show(URL.createObjectURL(f)); });
  const drop = $("#drop");
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.style.borderColor = "var(--lamp)"; });
  drop.addEventListener("drop", (e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) show(URL.createObjectURL(f)); });
  $("#sample").addEventListener("click", () => {
    const s = stones.find((x) => x.id === HERO) || stones[0];
    if (s) show(`assets/${s.look}`);
  });
  if (new URLSearchParams(location.search).get("still") === "sample") $("#sample").click();
}

function scan() {
  const svg = $("#scan");
  const res = $("#results");
  res.innerHTML = "";
  // the reading: rings close in from the rim, then a sweep
  let rings = "";
  for (let k = 0; k < 9; k++) {
    rings += `<ellipse cx="50" cy="50" rx="${41 - k * 4.4}" ry="${41 - k * 4.4}" fill="none" stroke="#f0b866" stroke-width="0.15" opacity="0">
      <animate attributeName="opacity" values="0;0.9;0.15" begin="${0.15 * k}s" dur="1.6s" fill="freeze"/>
      <animate attributeName="stroke-dasharray" values="0 300;300 0" begin="${0.15 * k}s" dur="1.4s" fill="freeze"/>
    </ellipse>`;
  }
  svg.innerHTML = `${rings}<line x1="0" y1="0" x2="0" y2="100" stroke="#f0b866" stroke-width="0.2" opacity="0.8"><animate attributeName="x1" values="0;100" dur="2.2s" begin="0.6s" fill="freeze"/><animate attributeName="x2" values="0;100" dur="2.2s" begin="0.6s" fill="freeze"/><animate attributeName="opacity" values="0.8;0.8;0" dur="2.4s" begin="0.6s" fill="freeze"/></line>`;
  setTimeout(() => {
    // only forms whose reader passed its measured test are ever named (ADR 0024 s.3)
    const rows = [{ form: "Fortification", g: "verified", hits: 19, why: "Bands follow the rim all the way round." }];
    const unseen = ["waterline", "botryoidal"];
    res.innerHTML = `<span class="mock-flag eyebrow">Mock reading · illustrative figures · reader not wired in</span>` + rows.map((r, i) => `
      <div class="verdict reveal" style="animation-delay:${0.15 * i}s">
        <span class="form">${r.form}</span>
        <span class="grade eyebrow" style="color:${r.g === "verified" ? "var(--lamp)" : "var(--ash)"}">${grade(r.g)} ${r.g === "verified" ? "measured" : r.g === "plausible" ? "likely" : "a guess"}</span>
        <span class="record" aria-label="Right ${r.hits} of 20 times in tests">${Array.from({ length: 20 }, (_, k) => `<i class="${k < r.hits ? "hit" : ""}"></i>`).join("")}</span>
        <span class="why">${r.why} ${r.hits ? `Right ${r.hits} of 20 times in tests.` : ""}</span>
      </div>`).join("") + `
      <div class="verdict reveal" style="animation-delay:.2s"><span class="why" style="grid-column:1/-1">Not seen on this face: ${unseen.join(", ")}. Nodule only asks about forms it has been tested on.</span></div>
      <p class="unknowable reveal" style="animation-delay:.6s">One face shows one plane. Nodule can name what this face shows; it cannot see the rest of your stone, and a name is never evidence of how the stone formed.</p>
      <a class="btn reveal" style="animation-delay:.7s;margin-top:8px" href="#/cabinet/fortification">Stones of this kind in the cabinet <span class="arrow">→</span></a>`;
  }, 2600);
}

boot();

// ?fps: measure real frame times for 4 s after a 6 s settle; result in the title (for headless checks)
if (new URLSearchParams(location.search).has("fps")) {
  setTimeout(() => {
    const t = [];
    let go = true;
    const f = (n) => { t.push(n); if (go) requestAnimationFrame(f); };
    requestAnimationFrame(f);
    setTimeout(() => {
      go = false;
      const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b);
      const q = (p) => (d.length ? d[Math.min(d.length - 1, Math.floor(d.length * p))].toFixed(1) : "na");
      document.title = `FPS ${(t.length / 4).toFixed(1)} median ${q(0.5)} p95 ${q(0.95)} max ${q(1)}`;
    }, 4000);
  }, 6000);
}
