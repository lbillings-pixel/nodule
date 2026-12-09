// Your drawer: the stones you kept, on this device only.
import { drawer } from "../data/drawer";
import { catalogueNo, esc, plain } from "../data/stones";
import { emblem } from "../ui/marks";
import { pngUrl } from "./studio";

export async function drawerView(): Promise<HTMLElement> {
  const kept = await drawer.list().catch(() => []);
  const maxMm = Math.max(...kept.map((s) => Math.max(s.w_mm, s.h_mm)), 1);
  const el = document.createElement("section");
  el.className = "page";
  el.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow reveal">Your drawer · <span class="num">${kept.length}</span> ${kept.length === 1 ? "stone" : "stones"}</div>
        <h1 class="reveal" style="animation-delay:.1s;margin-top:16px">Stones you<br><em>drew.</em></h1>
        <p class="reveal" style="animation-delay:.2s">Kept on this device only. Each is a quick preview; its number draws the same stone again anywhere.</p>
      </div>
      <div class="reveal" style="animation-delay:.3s"><a class="btn lamp" href="#/make">Draw a new stone <span class="arrow">→</span></a></div>
    </div>
    ${kept.length === 0 ? `<div class="empty reveal" style="animation-delay:.35s">${emblem(64)}<p>Your drawer is empty. Draw a stone on the workbench and keep the ones you like; they wait here for you.</p></div>` : ""}
    <div class="cabinet">
      ${kept.map((s, i) => {
        const { name, traits } = plain(s.summary, s.type ?? null);
        const fit = (Math.max(s.w_mm, s.h_mm) / maxMm) * 0.94;
        return `<a class="specimen reveal" style="animation-delay:${0.35 + Math.min(i, 16) * 0.05}s" href="#/stone/${s.id}?made">
          <div class="well plate"><span class="crop"></span>
            <img class="look" src="${pngUrl(s.cutout)}" alt="${esc(name)}, drawn" loading="lazy" style="--fit:${(fit * 100).toFixed(1)}%">
            <span class="kind tag"><span class="dot" style="color:var(--lamp)"></span>Drawn · preview</span>
          </div>
          <div class="caption">
            <span class="no num">${catalogueNo(s.id, false)}</span>
            <span class="name">${esc(name)}</span>
            <span class="traits">${esc(traits.join(" · ") || "plain")}</span>
            <span class="chips">${s.palette.slice(-5).map((c) => `<i style="background:${c}"></i>`).join("")}</span>
          </div>
        </a>`;
      }).join("")}
    </div>`;
  return el;
}
