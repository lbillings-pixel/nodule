// The cabinet: every drawn stone, at true scale to one another.
import { asset, cabinetFailed, cabinet as load } from "../data/catalogue";
import { catalogueNo, esc, groupsOf } from "../data/stones";
import { $, bindSwitch, switchHTML } from "../ui/dom";
import { emblem } from "../ui/marks";

const DRAWERS = ["all", "fortification", "waterline", "thunder egg", "crystal heart", "moss & plumes",
  "carnelian & sard", "jasper", "breccia & conglomerate", "chalcedony"];

export async function cabinet(arg?: string): Promise<HTMLElement> {
  const filter = decodeURIComponent(arg || "all");
  // the drawers come from the app's own reading of each recipe (groupsOf)
  const stones = (await load()).map((s) => ({ ...s, groups: groupsOf(s.summary, s.type ?? null) }));
  const maxMm = Math.max(...stones.map((s) => Math.max(s.w_mm, s.h_mm)), 1);
  const counts = Object.fromEntries(DRAWERS.map((d) => [d, d === "all" ? stones.length : stones.filter((s) => s.groups.includes(d)).length]));
  const shown = stones.filter((s) => filter === "all" || s.groups.includes(filter));
  const el = document.createElement("section");
  el.className = "page";
  if (cabinetFailed) {
    el.innerHTML = `
      <div class="page-head"><div>
        <div class="eyebrow reveal">The cabinet</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">The cabinet<br>did not <em>open.</em></h1>
        <p class="reveal" style="animation-delay:.2s">Its list of stones could not be fetched just now. Check your connection, then try again. You can still <a href="#/make">draw a stone</a>.</p>
        <div class="reveal" style="animation-delay:.3s;margin-top:22px"><button class="btn primary" id="retry">Try again</button></div>
      </div></div>`;
    $("#retry", el)?.addEventListener("click", () => location.reload());
    return el;
  }
  el.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow reveal">The cabinet · <span class="num">${stones.length}</span> drawn stones</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">Drawn whole,<br>sawn <em>once.</em></h1>
        <p class="reveal" style="animation-delay:.2s">No stone here was found. Each was drawn whole by Nodule, sawn once near its middle as a lapidary might, and lit as a polished slab. Hover over one (or tab to it) to hold it up to the light, or turn the switch to light them all. Sizes are true to one another.</p>
      </div>
      <div class="reveal" style="animation-delay:.3s;display:grid;gap:12px;justify-items:end">
        ${switchHTML("clight")}
        <label class="eyebrow" style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" id="truescale" checked style="accent-color:#f0b866"> True scale</label>
      </div>
    </div>
    <div class="drawers reveal" style="animation-delay:.35s" role="group" aria-label="Drawers">
      ${DRAWERS.filter((d) => (counts[d] ?? 0) > 0).map((d) => `<button aria-pressed="${d === filter}" data-d="${esc(d)}">${esc(d)}<span class="count num">${counts[d]}</span></button>`).join("")}
    </div>
    <div class="cabinet" data-light="0">
      ${filter === "all" ? `<a class="specimen invite reveal" style="animation-delay:.4s" href="#/make">
        <div class="well plate"><span class="crop"></span>${emblem(120)}</div>
        <div class="caption"><span class="no num">N° —</span><span class="name">Draw <em>your own</em></span><span class="traits">A new stone from a number, grown in your browser in about a minute.</span></div>
      </a>` : ""}
      ${shown.map((s, i) => {
        const fit = (Math.max(s.w_mm, s.h_mm) / maxMm) * 0.94;
        const bar = (10 / Math.max(s.w_mm, s.h_mm)) * 100 * fit;
        return `<a class="specimen reveal" style="animation-delay:${0.45 + Math.min(i, 16) * 0.05}s" href="#/stone/${s.id}" data-fit="${fit}">
          <div class="well plate"><span class="crop"></span>
            <img class="look has-lit" src="${asset(s.look)}" alt="${esc(s.name)}, drawn" loading="lazy" style="--fit:${(fit * 100).toFixed(1)}%">
            <img class="lit" src="${asset(s.lit)}" alt="" loading="lazy" style="--fit:${(fit * 100).toFixed(1)}%">
            <span class="scale eyebrow"><i style="width:${bar.toFixed(2)}cqw"></i>10 mm</span>
          </div>
          <div class="caption">
            <span class="no num">${catalogueNo(s.id, false)}</span>
            <span class="name">${esc(s.name)}</span>
            <span class="traits">${esc(s.traits.join(" · ") || "plain")}</span>
            <span class="chips">${s.palette.slice(-5).map((c) => `<i style="background:${c}"></i>`).join("")}</span>
          </div>
        </a>`;
      }).join("")}
    </div>`;
  el.querySelectorAll<HTMLButtonElement>(".drawers button").forEach((b) =>
    b.addEventListener("click", () => {
      location.hash = `#/cabinet/${encodeURIComponent(b.dataset.d ?? "all")}`;
    }),
  );
  bindSwitch($("#clight", el), (v) => {
    $(".cabinet", el)!.dataset.light = String(v);
  });
  const ts = $<HTMLInputElement>("#truescale", el)!;
  ts.addEventListener("change", () =>
    el.querySelectorAll<HTMLElement>(".specimen[data-fit]").forEach((a) => {
      const f = ts.checked ? Number(a.dataset.fit) : 0.86;
      a.querySelectorAll("img").forEach((im) => im.style.setProperty("--fit", `${(f * 100).toFixed(1)}%`));
    }),
  );
  return el;
}
