// The service worker: a return visit downloads nothing and the workbench works offline.
// Built by the `serviceWorker` plugin in vite.config.ts, which compiles this file to
// sw.js and fills in VERSION and SHELL from the build.
//
// Caches:
// - shell (one per build): index.html, the app's hashed scripts, styles and fonts;
//   older builds' shells are deleted when a new worker takes over.
// - runtime: Pyodide and its packages from the CDN (their URLs carry Pyodide's
//   version, so they never change), and the generator zips (source or compiled; each name carries a hash of
//   its contents; older zips are dropped when a new one is stored).
// - gallery: the cabinet's pictures and volumes, kept as they are seen.
/// <reference lib="webworker" />
export {};

declare const __VERSION__: string;
declare const __SHELL__: string[];
declare const __PYODIDE__: string;

const sw = self as unknown as ServiceWorkerGlobalScope;
const SHELL_CACHE = `nodule-shell-${__VERSION__}`;
const RUNTIME_CACHE = "nodule-runtime";
const GALLERY_CACHE = "nodule-gallery";
const GENERATOR = /^gen\/generator-(pyc-)?[0-9a-f]+\.zip$/; // source, or compiled
const scope = new URL(sw.registration.scope);

// Kept at install too, because a first visit asks for them before this worker takes
// over: the generator's manifest and the gallery's index. Each is optional (a build
// without the gallery has no index), so a failure does not stop the install.
const EXTRAS: [string, string][] = [
  ["gen/manifest.json", SHELL_CACHE],
  ["assets/stones.json", GALLERY_CACHE],
];

sw.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      await (await caches.open(SHELL_CACHE)).addAll(__SHELL__.map((p) => new URL(p, scope).href));
      for (const [path, name] of EXTRAS) await (await caches.open(name)).add(new URL(path, scope).href).catch(() => undefined);
    })(),
  );
});

sw.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("nodule-shell-") && name !== SHELL_CACHE) await caches.delete(name);
      await sw.clients.claim(); // so a first visit's own downloads are kept too
    })(),
  );
});

sw.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.href.startsWith(__PYODIDE__)) return event.respondWith(cacheFirst(req, RUNTIME_CACHE));
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (GENERATOR.test(rel)) return event.respondWith(cacheFirst(req, RUNTIME_CACHE, dropOldGenerators));
  if (rel.startsWith("app/")) return event.respondWith(cacheFirst(req, SHELL_CACHE));
  if (rel.startsWith("assets/")) return event.respondWith(staleWhileRevalidate(req, GALLERY_CACHE));
  if (req.mode === "navigate" || rel === "" || rel === "index.html" || rel === "gen/manifest.json")
    return event.respondWith(networkFirst(req, SHELL_CACHE));
});

async function cacheFirst(req: Request, name: string, after?: (c: Cache, url: string) => Promise<void>): Promise<Response> {
  const cache = await caches.open(name);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && (res.type === "basic" || res.type === "cors")) {
    await cache.put(req, res.clone());
    if (after) await after(cache, req.url);
  }
  return res;
}

async function networkFirst(req: Request, name: string): Promise<Response> {
  const cache = await caches.open(name);
  try {
    const res = await fetch(req);
    if (res.ok) await cache.put(req.mode === "navigate" ? new URL("index.html", scope).href : req, res.clone());
    return res;
  } catch (err) {
    const key = req.mode === "navigate" ? new URL("index.html", scope).href : req;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(req: Request, name: string): Promise<Response> {
  const cache = await caches.open(name);
  const hit = await cache.match(req);
  const fresh = fetch(req).then(async (res) => {
    if (res.ok && res.status === 200) await cache.put(req, res.clone());
    return res;
  });
  if (hit) {
    fresh.catch(() => undefined);
    return hit;
  }
  return fresh;
}

/** Drops the older zips of the same kind (source or compiled) as the one just kept. */
async function dropOldGenerators(cache: Cache, keep: string): Promise<void> {
  const kind = (url: string): string | undefined => GENERATOR.exec(new URL(url).pathname.slice(scope.pathname.length))?.[1] ?? "source";
  const isGen = (url: string): boolean => GENERATOR.test(new URL(url).pathname.slice(scope.pathname.length));
  for (const r of await cache.keys())
    if (r.url !== keep && isGen(r.url) && kind(r.url) === kind(keep)) await cache.delete(r);
}
