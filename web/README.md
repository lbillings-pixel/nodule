# Nodule web app

The first release of Nodule's app (ADR 0024): stones only, TypeScript with Vite and no
runtime framework. The cabinet shows stones rendered on a desktop GPU; "Make a stone"
draws a quick-preview stone in the browser with Nodule's own generator running in
Pyodide in a Web Worker (the same calls as `runs/browser-stones/stone.py`, so a stone
number gives the same pixels as natively).

## Run

```
# once, and after any change to nodule's or agatesim's Python (nodule's environment):
uv run --no-sync python web/tools/build_assets.py   # gallery -> public/assets, generator -> public/gen
cd web
npm install
npm run dev        # http://localhost:5181
npm run typecheck && npm test && npm run build
```

`public/assets` (the cabinet's images and volumes, about 61 MB) and `public/gen` are
built locally and never committed. The gallery comes from `app/prototype/assets`
(`app/prototype/tools/build_gallery.py`, `build_volume.py`). Pyodide 314.0.8 and its
packages load from the jsDelivr CDN at run time.

## Stone numbers

`A102·05` is stone 5 of agate sheet 102 (`draw_sheet_stone(102, 4)`); `T` is the type
sheets (carnelian, chalcedony, jasper), `F` the fragment sheets (breccia,
puddingstone). Random numbers use sheets from 10 000 up.

## Checks

- `tools/serve_check.py OUT [--forever]` serves `dist/` on 127.0.0.1:8790; the workbench
  opened with `#/make/<id>?go&report` posts its stone (PNG, timings, downloads) to it.
- `node tools/cdp.mjs plan.json` drives one headless Chrome (its own profile; it kills
  only the Chrome it started): pages at a size, waits, screenshots, console lines from
  the page and the worker.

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
