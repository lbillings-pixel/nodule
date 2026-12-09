// Nodule: the app shell and router (hash routes; no framework, ADR 0024 stack (ii)).
import "./styles/index.css";
import { drawer } from "./data/drawer";
import { maker } from "./maker/client";
import { usesLibrary } from "./maker/library";
import { $, debug, leave, still } from "./ui/dom";
import { drawnMark, emblem } from "./ui/marks";
import { about } from "./views/about";
import { cabinet } from "./views/cabinet";
import { drawerView } from "./views/drawer";
import { stone } from "./views/stone";
import { report, studio } from "./views/studio";
import { threshold } from "./views/threshold";

type View = (arg?: string) => Promise<HTMLElement | string> | HTMLElement;
const ROUTES: Record<string, { view: View; nav: string; title: string }> = {
  "": { view: threshold, nav: "home", title: "Nodule · the light inside stone" },
  cabinet: { view: cabinet, nav: "cabinet", title: "The cabinet · Nodule" },
  stone: { view: stone, nav: "cabinet", title: "A drawn stone · Nodule" },
  make: { view: studio, nav: "make", title: "Make a stone · Nodule" },
  drawer: { view: drawerView, nav: "drawer", title: "Your drawer · Nodule" },
  about: { view: about, nav: "about", title: "About · Nodule" },
};

function shell(): void {
  document.body.innerHTML = `
    <a class="skip" href="#view">Skip to content</a>
    <header class="top">
      <a class="wordmark" href="#/" aria-label="Nodule, home">${emblem(24)}Nodule</a>
      <nav class="nav" aria-label="Main">
        <a href="#/cabinet" data-route="cabinet">Cabinet</a>
        <a href="#/make" data-route="make">Make a stone</a>
        <a href="#/drawer" data-route="drawer">Drawer<span class="badge num" id="drawerCount" hidden></span></a>
        <a href="#/about" data-route="about">About</a>
      </nav>
      <div class="right"><span class="drawn eyebrow">${drawnMark()}Drawn, not found</span></div>
    </header>
    <main id="view" tabindex="-1"></main>
    <footer class="foot">
      <span class="eyebrow">${drawnMark()}Nodule · drawn, not found</span>
      <nav aria-label="More"><a class="eyebrow" href="#/about">About</a><a class="eyebrow" href="#/about/credits">Credits</a></nav>
    </footer>`;
  if (still()) document.documentElement.classList.add("still");
  addEventListener("scroll", () => $(".top")?.classList.toggle("scrolled", scrollY > 40), { passive: true });
  document.addEventListener("drawer-changed", () => void count());
  // someone heading for the workbench: start its tools a moment early (not on phones,
  // whose workbench shows the library and never needs them)
  $('.nav a[data-route="make"]')?.addEventListener("pointerenter", () => {
    if (!usesLibrary()) void maker.warm().catch(() => {});
  });
  void count();
}

async function count(): Promise<void> {
  const n = await drawer.count().catch(() => 0);
  const b = $("#drawerCount");
  if (!b) return;
  b.hidden = n === 0;
  b.textContent = String(n);
}

let seq = 0;
async function route(): Promise<void> {
  const mine = ++seq;
  leave();
  const h = location.hash.replace(/^#\/?/, "").split("?")[0] ?? "";
  const [name = "", arg] = h.split("/");
  const r = ROUTES[name] ?? ROUTES[""]!;
  document.querySelectorAll(".nav a").forEach((a) => a.removeAttribute("aria-current"));
  const nav = name === "stone" && location.hash.includes("?made") ? "drawer" : r.nav;
  document.querySelector(`.nav a[data-route="${nav}"]`)?.setAttribute("aria-current", "page");
  document.title = r.title;
  const out = await r.view(arg);
  if (mine !== seq) return; // a newer route won
  if (typeof out === "string") {
    location.replace(out);
    return;
  }
  const view = $("#view")!;
  view.replaceChildren(out);
  if (!still()) window.scrollTo(0, 0);
  // after the first view, focus moves to the new one (the link that had it is gone),
  // so a keyboard or screen-reader visitor starts at the top of the page they chose
  if (!firstRoute) view.focus({ preventScroll: true });
  firstRoute = false;
}
let firstRoute = true;

shell();
addEventListener("error", (e) => report({ error: `window: ${e.message}` }));
addEventListener("unhandledrejection", (e) => report({ error: `promise: ${String(e.reason)}` }));
addEventListener("hashchange", () => void route());
// ?debug: the stone maker on the page, for measuring (e.g. its memory) from devtools
if (debug()) (globalThis as { noduleMaker?: unknown }).noduleMaker = maker;
// the skip link moves focus without touching the hash (the router owns it)
$("a.skip")?.addEventListener("click", (e) => {
  e.preventDefault();
  $("#view")?.focus();
});
void route();

// The service worker keeps the app, Pyodide and the generator for later visits and for
// use offline (src/sw.ts). Only in a build: the dev server serves modules unbundled.
// ?nosw leaves it out, to measure a visit without it.
if (import.meta.env.PROD && "serviceWorker" in navigator && !new URLSearchParams(location.search).has("nosw"))
  navigator.serviceWorker
    .register("./sw.js")
    .then(watchUpdates)
    .catch((e: unknown) => report({ error: `service worker: ${String(e)}` }));

/** A new version, once its worker has installed, waits (it never takes over mid-visit):
 * the page offers it, and on "Reload" asks it to take over, then reloads. Every other
 * open tab is told and reloads when it is not drawing a stone (audit item 10). */
function watchUpdates(reg: ServiceWorkerRegistration): void {
  const sw = navigator.serviceWorker;
  const hadController = Boolean(sw.controller); // a first visit has nothing to update
  const offer = (w: ServiceWorker): void => {
    if (!hadController || $(".update")) return;
    const bar = document.createElement("div");
    bar.className = "update";
    bar.setAttribute("role", "status");
    bar.innerHTML = `<span>A new version of Nodule is ready.</span><button class="btn quiet" id="upLater">Later</button><button class="btn primary" id="upNow">Reload</button>`;
    document.body.append(bar);
    $("#upNow", bar)!.addEventListener("click", () => w.postMessage({ type: "skip-waiting" }));
    $("#upLater", bar)!.addEventListener("click", () => bar.remove());
  };
  if (reg.waiting) offer(reg.waiting);
  reg.addEventListener("updatefound", () => {
    const w = reg.installing;
    w?.addEventListener("statechange", () => {
      if (w.state === "installed") offer(w);
    });
  });
  let reloading = false;
  sw.addEventListener("controllerchange", () => {
    if (!hadController || reloading) return;
    const go = (): void => {
      if (maker.busy) return void setTimeout(go, 2000); // never mid-stone
      reloading = true;
      location.reload();
    };
    go();
  });
  // look for a new version when the visitor comes back to the tab
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void reg.update().catch(() => {});
  });
}
