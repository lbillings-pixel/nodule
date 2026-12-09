// The service worker: a return visit downloads nothing and the workbench works offline.
// Built by the `serviceWorker` plugin in vite.config.ts, which compiles this file to
// sw.js and fills in VERSION and SHELL from the build.
//
// Caches (names carry the app's path, so two copies on one origin keep apart):
// - shell (one per build): index.html, the app's hashed scripts, styles and fonts;
//   when a new worker takes over, the one before it is kept (a page still open on the
//   old build can load its remaining scripts) and older ones are deleted.
// - runtime: Pyodide and its packages from the CDN (their URLs carry Pyodide's
//   version, so they never change), and the generator zips (source or compiled; each name carries a hash of
//   its contents; older zips are dropped when a new one is stored).
// - gallery: the cabinet's pictures and volumes, kept as they are seen.
// A new version waits until the page asks it to take over ("skip-waiting", sent when
// the visitor accepts the page's "new version" note; main.ts), never mid-visit.
/// <reference lib="webworker" />
export {};

declare const __VERSION__: string;
declare const __SHELL__: string[];
declare const __PYODIDE__: string;

const sw = self as unknown as ServiceWorkerGlobalScope;
const scope = new URL(sw.registration.scope);
const PREFIX = `nodule:${scope.pathname}:`; // this copy of the app's caches only
const SHELL_PREFIX = `${PREFIX}shell-`;
const SHELL_CACHE = `${SHELL_PREFIX}${__VERSION__}`;
const RUNTIME_CACHE = `${PREFIX}runtime`;
const GALLERY_CACHE = `${PREFIX}gallery`;
const GENERATOR = /^gen\/generator-(pyc-)?[0-9a-f]+\.zip$/; // source, or compiled
// caches named before they carried the path (builds up to 2026-12-09)
const LEGACY = /^nodule-(shell-[0-9a-f]+|runtime|gallery)$/;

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
      const names = await caches.keys(); // in the order they were made
      // shells: this build's, and the newest one before it
      const older = names.filter((n) => n.startsWith(SHELL_PREFIX) && n !== SHELL_CACHE);
      for (const name of older.slice(0, -1)) await caches.delete(name);
      for (const name of names) if (LEGACY.test(name)) await caches.delete(name);
      // Pyodide of other versions (its URL carries the version): never used again
      const runtime = await caches.open(RUNTIME_CACHE);
      for (const r of await runtime.keys())
        if (r.url.includes("/pyodide/") && !r.url.startsWith(__PYODIDE__)) await runtime.delete(r);
      await sw.clients.claim(); // so a first visit's own downloads are kept too
    })(),
  );
});

sw.addEventListener("message", (event) => {
  if ((event.data as { type?: string } | null)?.type === "skip-waiting") void sw.skipWaiting();
});

sw.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.href.startsWith(__PYODIDE__)) return event.respondWith(cacheFirst(req, RUNTIME_CACHE));
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const rel = url.pathname.slice(scope.pathname.length);
  if (GENERATOR.test(rel)) return event.respondWith(cacheFirst(req, RUNTIME_CACHE, dropOldGenerators));
  if (rel.startsWith("app/")) return event.respondWith(fromAnyShell(req));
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

/** The app's own files: from this build's shell or the one kept before it (a page
 * still open on the old build), else the network (kept in this build's shell). */
async function fromAnyShell(req: Request): Promise<Response> {
  for (const name of await caches.keys()) {
    if (!name.startsWith(SHELL_PREFIX)) continue;
    const hit = await (await caches.open(name)).match(req, { ignoreVary: true });
    if (hit) return hit;
  }
  const res = await fetch(req);
  if (res.ok && res.type === "basic") await (await caches.open(SHELL_CACHE)).put(req, res.clone());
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
