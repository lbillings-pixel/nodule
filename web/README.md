# Nodule web app

The first release of Nodule's app (ADR 0024): stones only, TypeScript with Vite and no
runtime framework. The cabinet shows stones rendered on a desktop GPU; "Make a stone"
draws a quick-preview stone in the browser with Nodule's own generator running in
Pyodide in a Web Worker (the same calls as `runs/browser-stones/stone.py`, so a stone
number gives the same pixels as natively).

## Run

```
# once, and after any change to nodule's or agatesim's Python (nodule's environment):
uv run --no-sync python web/tools/build_assets.py [--pyc]  # gallery -> public/assets, generator -> public/gen
#   --pyc also compiles the generator inside Pyodide (headless Chrome, network for Pyodide)
cd web
npm install
npm run dev        # http://localhost:5181
npm run typecheck && npm test && npm run build
```

`public/assets` (the cabinet's images and volumes, about 61 MB) and `public/gen` are
built locally and never committed. The gallery comes from `app/prototype/assets`
(`app/prototype/tools/build_gallery.py`, `build_volume.py`). Pyodide 314.0.8 and its
packages load from the jsDelivr CDN at run time (`src/maker/runtime.ts`).

A service worker (`src/sw.ts`, built to `sw.js` with the build's version and app shell)
keeps the app, Pyodide's files and the generator zip, so a return visit downloads
almost nothing and the workbench works offline. `?nosw` leaves it out, `?source` uses
the source generator even when a compiled one exists, `?debug` shows agatesim's raw
stage names and time estimates on the workbench.

## Stone numbers

`A102·05` is stone 5 of agate sheet 102 (`draw_sheet_stone(102, 4)`); `T` is the type
sheets (carnelian, chalcedony, jasper), `F` the fragment sheets (breccia,
puddingstone). Random numbers use sheets from 10 000 up.

## Checks

- `tools/serve_check.py OUT [--forever]` serves `dist/` on 127.0.0.1:8790; the workbench
  opened with `#/make/<id>?go&report` posts its stone (PNG, timings, downloads) to it.
- `node tools/cdp.mjs plan.json` drives one headless Chrome (its own profile; it kills
  only the Chrome it started): pages at a size, waits, key presses, screenshots,
  console lines from the page and the worker, a network tally per step (with the
  service worker's own fetches when `sw_net` is set), extra Chrome switches (`args`;
  a dead proxy tests offline use).
- `node tools/pyodide_run.mjs <zip> <script.py> [out]` runs Python inside Pyodide with
  a generator unpacked as in the worker (to time imports, or to compile).

## Measured (this PC, 2026-12-07; other work ran at the same time, so times are noisy)

- App bundle: JS 53 KB (19 KB gzip), CSS 27 KB (7 KB gzip), fonts as needed (latin
  subsets 90-147 KB each).
- First visit, empty cache, to the first stone (type sheet 101 stone 2): 13.4 s;
  downloads 26.7 MB (scipy 13.9, Pyodide 3.4, numpy 2.9, stdlib 2.5, pydantic-core
  1.3, Pillow 1.0, generator 0.78) + 0.75 MB for the page; start-up 9.5 s, the stone
  3.8 s. Its picture is identical to the harness's to the pixel.
- Return visit (cached): 14.2 s to the same stone; the start-up (about 9.5-10 s: Pyodide
  2 s, packages 2-2.3 s, unpacking and importing Nodule 4.5-5 s) does not shrink much
  with a warm cache on this PC, so a faster start means less to import, not less to
  download.
- Agate sheet 103 stone 5 (moss and plumes): 1 min 19 s in the app (recipe 15 s, growth
  44 s, face 10 s; the harness sweep measured 40 s with nothing else running), identical
  to the harness's picture to the pixel.

### Round 2 (2026-12-07, after the paper features; same PC, same caveat)

- Service worker, stone T101-02: after one visit its caches hold every Pyodide file,
  package and the generator; with the HTTP cache cleared and the network cut (dead
  proxy), stones are still made (T0-05, F0-05, F0-01, A103-05). A return visit, back
  to back with and without it: 13.3-13.8 s to the stone either way; over the network
  0.29 MB with it (the three sample thumbnails and small JSON, refreshed in the
  background) against 2.36 MB without (this test server forbids HTTP caching of its
  own files; the CDN's came from the HTTP cache). Start-up, not download, is what a
  return visit waits on.
- Start-up on a return visit: Pyodide 1.8 s, packages 2.4 s, Nodule's imports
  5.1-5.6 s (in a page, without the worker: libraries 1.7 s, Nodule and agatesim 1.8 s;
  most of the latter is scipy.optimize, sparse, integrate, linalg and spatial, which
  agatesim imports at module level).
- Compiled generator (`--pyc`): imports 5.07-5.10 s against 5.41-5.65 s from source
  (3 runs each), about 0.4 s saved; 1.61 MB to download instead of 0.78 MB. Stones
  T101-02 and A103-05 are pixel-identical to the harness with it.

### Round 3 (2026-12-07; checks now use the real GPU, `"gpu": true` in cdp plans)

- The import gap (3.3 s in a bare page, about 5 s in the app) came from headless
  Chrome's software drawing of the workbench's endless animations, which took CPU from
  the worker. With the real GPU there is no gap: imports 3.1 s, stone T101-02 at 8.4 s
  on a return visit (software GL: 11.7 s). The dial's pulse is now compositor-only.
- Memory snapshots: experiment on branch `app-snapshot` (not merged). Only a bare
  interpreter can be snapshotted (Pyodide refuses once packages are loaded); it saves
  about 1.2 s per start (7.3 s vs 8.5 s) for 31.5 MB of device storage.
- Phone-sized (390x844, CPU throttled 4x). Chrome throttles pages, not workers, so
  in the app the stone maker ran at desktop speed (8.7-8.9 s to T101-02, nothing
  phone-like). The generator run on the throttled page's own thread instead (4.3x
  slower, a stand-in for a slow phone): T101-02 34.8 s (Pyodide 6.0, packages 5.6,
  imports 13.6, the stone 9.6); moss A103-05 144.9 s (the stone 119.7 s). Both
  pixel-identical to native sweep 0097. Memory was not measured in the app.
- Earlier figures (rounds 1-2) were taken with software GL drawing and are slower
  than a visitor with a GPU sees; the bytecode saving is nearer 0.3 s in a bare page.
