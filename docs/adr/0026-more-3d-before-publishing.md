# 26. More 3D before publishing: a 3D view for drawn stones, a full preview at any cut, the thunder egg's rock

- Status: **accepted** (owner, 2026-12-09: "go with Claude's recommendations", with one
  exception, s.6). Part A built 2026-12-09 (8be054e and after); B built 2026-12-09 (s.3; the
  owner's look at its sheets pending); C, D to come.
- Date: 2026-12-09
- Builds on: [ADR 0024](0024-feature-freeze-and-the-app.md) (the app; s.7 the prototype's 3D
  cut view, s.9 making stones in the browser, s.11 phones and memory, s.12 the release audit,
  s.13-15 the stone's outside), [ADR 0025](0025-the-polished-sheen.md) (the sheen)

## Context

The first release was to go to GitHub Pages once the release audit was fixed (ADR 0024
s.12). The owner held the publish for more 3D work. Today only cabinet stones turn in 3D,
from volumes built on the desktop (app/prototype/tools/build_volume.py); a stone drawn in
the browser shows one flat face. The owner asked for three things:

1. a 3D view for the stones a visitor draws;
2. "draw a full preview here": a sawn 3D stone's face at the saw's position drawn as
   finely as the recipe's own face (a middle step towards rendering other cuts);
3. the thunder egg's host rock, so eggs too can be turned in 3D;

and, at first, a recipe export from the drawer (dropped, s.6).

Measured before deciding (this PC, one run each; runs/browser-3d-2026-12/): a drawn
stone's volume in the browser took 14 s (a102-01), 80 s (a102-10, moss) and 240 s
(a102-02, hollow), 1.5-1.8 times the native time, with the worker's heap at about
570 MB; a volume is 2.4-5.5 MB gzipped. Recipes are 1-200 KB.

## Decisions (owner, on Claude's recommendations)

- **A. A 3D view for every drawn stone**, desktop only and opt in: a button on the
  stone's page, gated by the hardware (s.2), with a forecast before the long part and the
  time left while it builds (the owner's rule: any wait over 10-15 s shows the time left;
  heavy features are gated by the hardware, and capable machines are warned of long waits). Volumes are **stored** with kept stones on the device, not rebuilt each visit.
- **B. "Draw a full preview here"** at the saw's position, in the 3D view (s.3).
- **C. Publish after A and B** (GitHub Pages; the final go is still asked).
- **D. Then the thunder egg's host rock**, in the 3D view **and** on cut faces (the four
  cabinet eggs re-rendered on the GPU), in a later update (s.5).
- **No recipe export button** (s.6).

## 1. What "every drawn stone" covers

Every stone drawn on a desktop, **except thunder eggs**, until D: their volume would hold
the agate star without its rock egg (the cabinet's eggs have no 3D view for the same
reason, and say so). Phone-library stones carry no recipe and phones do not run the stone
maker (ADR 0024 s.11), so they have no 3D view either.

## 2. Part A: how the 3D view of a drawn stone is built

- **One slicer.** The volume code moves from build_volume.py into `nodule.volume3d`, which
  both the desktop tool and the browser's stone maker import, so a stone's volume is the
  same bytes in both. Moving it changed no byte (a102-01, unpacked voxels, before and
  after: identical).
- **Slices spread first.** Slices are independent, so they are cut in a spread order (the
  golden-ratio sequence: middle first, then ever finer between). The time per slice so far
  is then a fair forecast of the rest from the first few slices on, whatever the stone's
  shape. The order changes no byte.
- **The forecast and the gate** (thresholds effective, to be tuned on measured logs):
  1. Offered only where it can run: not on phones (the library is used there), WebGL 2
     present (which guarantees 3D textures of 256 a side, enough for 192 voxels), the
     stone's recipe at hand, not a thunder egg, and not where the browser reports under
     4 GB of memory (Chrome only; the worker reaches about 0.6 GB, and about 1 GB on a
     stone with wall dendrites: a108-06, 1021-1050 MB, measured 2026-12-10).
  2. Before the click the button says how long it will take on this computer, from the
     times the stone itself was drawn in there: recipe + growth + 23 x its face's time +
     2 s. Measured natively, a volume's slices took 20, 26 and 21 times the stone's face
     (a102-01, -10, -02), so the factor holds across a plain pebble, a moss stone and a
     hollow one. An estimate over 20 minutes is not offered at all.
  3. The worker draws the recipe again and checks it is the kept stone's (a stone kept
     before a generator change would now grow into another stone: it stops there and says
     so). It grows the stone (its own progress), cuts the first 4 spread slices and sends a
     forecast of the rest. Measured natively, the forecast after 4 slices ran 11-32 % high
     (a102-10, -01, -02): on the safe side.
  4. Forecast up to 3 minutes, and not over 1.5 times the button's estimate: it goes on.
     Longer, or surprising: the page asks, with the forecast, before going on. Over 20
     minutes: it stops and says this computer is too slow for this stone's 3D view (the
     desktop program will draw it, ADR 0024 P3).
  5. While it builds: progress and time left (per-slice time times slices left, steadied
     by the app's EtaSmoother), and a Stop button (it ends the worker, as for stones).
     The recipe and the growth report through `agatesim.progress`, as for any stone; the
     slices report straight to the page (an exception to the project's rule): the time
     left must come from the seconds per slice so far, which the trial slices began, not
     from agatesim's share-of-time estimate, which would count the visitor's pause at the
     question as work.
- **Transfer and storage.** The voxels leave the worker as raw buffers (transferred, not
  copied, about 34 MB for a large stone). The page gzips them (CompressionStream) for
  storage in a separate IndexedDB store, keyed by the stone's number, with a format version
  and the generator's hash; a kept stone's volume is kept with it and removed with it. A
  full device (quota) is reported in plain words; the 3D view then works for the visit only.
- **Measured in the browser** (headless Chrome with the graphics card, this PC, one run
  each, 2026-12-09; the stone drawn first, then its 3D view built):

  | stone | button's estimate | built in | asked first? | worker heap |
  |---|---|---|---|---|
  | a102-01 pebble | 13 s | 17.5 s (with a 6 s worker restart) | no | 464 MB |
  | a102-10 moss | 55 s | 60.5 s | no | 570 MB |
  | a102-02 hollow | 293 s | 219-220 s | yes ("about 5 minutes") | 557 MB |

  Verified: the voxels in the browser are the desktop tool's, byte for byte, for all three
  stones (SHA-256 of the unpacked rgba and t; the desktop tool run after the move to
  `nodule.volume3d`); a102-02 gave the same hashes on two browser runs. The tool's face
  map (the render folder's path) agrees with the shipped a102-01 asset to 1e-14. The time left, sampled
  every 30 s on a102-02, read "about 3 min" with 2.7 min to go and "about 45 s" with 41 s
  to go (a fresh smoother for the slices: the one from the growth would let the estimate
  climb only slowly, and first read "40 s left" with 3 minutes to go). Kept stones' volumes
  reload from the device after a page reload.
- **The cut face.** The volume's own stand-in colours at 192 voxels across, in place of the
  cabinet's rendered faces. Whether this looks too coarse beside the 512-pixel preview is
  shown to the owner first; if it does, the stone's own preview and polish mask can serve as
  the recipe's face (built with part B, s.3; the owner's look pending).

## 3. Part B: a full preview at the saw's position (built 2026-12-09; the owner's look given 2026-12-10)

In the 3D view of a drawn stone, with the saw off any cut that already has a full picture,
a button offers **"Draw a full preview here"**. The worker cuts one 512-pixel quick preview
at the saw's plane, with its polish masks; the 3D view lays it on that cut, and the rail
marks the cut with a pip (a click on a pip moves the saw back onto it).

- **One face function.** `app_stone._face(spec, rec, offset_mm)` draws the stone's own
  face (offset 0) and a face at the saw (the recipe's cut moved `offset_mm` along its
  normal, `nodule.volume3d.saw_plane`). The stone maker's `make` now calls it, so the two
  cannot drift apart. Moving `make` onto it changed no byte (the cut-out's hash of six
  stones, before and after: a102-01, -10, -02, a103-05, t0-05, f0-05).
- **The saw's millimetres are the offset.** The rail's 0 is the recipe's own cut (the
  volume's slice `cut_index`), and +1 mm is 1 mm along the cut's normal. Tested
  (tests/test_volume3d.py, on the irregular t0-05): a face at slice i's offset agrees with
  that slice of the volume on 99.8 % of its voxels; negative controls: the mirrored offset
  (a wrong sign) 83 %, the picture upside down 87 %.
- **Where the picture lies on the volume.** A window parallel to the slices is the same at
  every offset, so one map (`volume3d.window_map`, the code the desktop tool's face map
  already used) serves all of a stone's faces. The volume's meta now carries it
  (`face_map`); stored volumes are format 2 (format 1 volumes, built only on this PC
  before any publish, are built again on request).
- **The stone's own preview is the full preview of the recipe's cut.** With the same
  mechanism the 3D view shows the stone's own 512-pixel preview and its polish masks while
  the saw stands on the recipe's cut (the question left open in s.2, "The cut face"), in
  place of the volume's 192-voxel colours. A face picture fades out over a voxel and a half
  off its cut; a drawn stone's faces have no backlit twin (the volume's glow stays).
- **The grown stone is held.** The worker keeps the last stone it grew (one at most,
  dropped before the next is grown), so a face is cut in about the stone's own face time,
  and a 3D view of a stone still held skips the recipe and the growth. While a
  drawn stone's 3D view is open, an idle maker that holds a stone waits 10 minutes
  (effective; the owner kept it, 2026-12-10) in place of one before it ends (it holds
  about 0.5 GB meanwhile, about 1 GB for a stone with wall dendrites: a108-06, 1021 MB);
  then, or on a later visit, the stone is grown again first, with the time left shown.
- **Leaving the workbench keeps the maker its usual minute** (the owner, 2026-12-10; built
  that day. It revises the choice of 2026-12-07, by which the workbench ended the maker at
  once when it was left). The minute is counted afresh from leaving (`Maker.rest`), so a
  visitor who looked at the new stone for a while still finds it held on its page; a
  stone being made is stopped on leaving, as before. "Build its 3D view" then starts from
  the held stone (`volume_begin` already took it), and the button's forecast leaves out the
  recipe and the growth while the maker holds that stone (`estimate3d(times, held)`). The
  page hears when the held stone changes (`Maker.onHeld`): when the minute runs out, the
  words on the button become the full forecast, and the forecast used by the gate (s.2,
  step 4) is taken at the click. The 10 minutes still apply only with a drawn 3D view open.
  Measured in the browser (headless Chrome with the graphics card, this PC, one run each;
  the stone drawn, looked at for 20 s, "Its page" followed, the button pressed):

  | stone | 3D view from the held stone | button said | grown anew | voxels |
  |---|---|---|---|---|
  | a102-01 pebble | 12.2 s | "under a minute" (13.3 s) | 17.6 s (2026-12-09) | the desktop's |
  | a102-10 moss | 23.8 s | "under a minute" (24.8 s) | 61.6 s (2026-12-09); about 65 s after the minute ran out | the desktop's |
  | a102-02 hollow | 201.5 s | "about 5 minutes" (283.5 s) | 218.8 s (2026-12-09) | the desktop's |
  | a108-06 wall dendrites | 26.2 s | "about 9 minutes" (544 s: a fault, s.3a) | refused as "about 25 minutes" (a fault, s.3a) | the desktop's |

  The saving is the recipe, the growth and the maker's start (about 6 s): large where the
  growth is long (the moss stone), small where the slices are (the hollow one). The
  dendrite stone's two forecasts are a fault found by this walk, older than this change:
  its dendrites are grown once, inside the stone's first face and inside the first trial
  slices, and both forecasts multiply that one-off time by the number of slices (fixed
  next, s.3a). Verified:
  the voxels built from the held stone have the hashes of those grown anew, in the
  browser and natively (a102-01, a108-06: `runs/held-2026-12-10/tools/heldcheck.py`);
  45 s after leaving (65 s after the stone was done) the stone is still held; 65 s after
  leaving the maker has ended and the button reads "about a minute" in place of "under a
  minute" (a102-10). Tests: web/tests/idle.test.ts (the minute from leaving; nothing
  while a stone is made; an ended maker is not started; negative controls),
  progress.test.ts (the forecast, held and not).
- **The kept recipe is read, not drawn again,** when the stone is grown again for a face
  and the volume was drawn by the generator now running (its name is stored with the
  volume): this skips the recipe draw. A kept recipe that does not write back as the same
  JSON is drawn after all (and a number that now draws another recipe is refused as
  "Nodule has changed", as for the 3D view). Checked: 34 recipes of every kind (all of
  sheets t0 and f0, thunder eggs, dendrite, moss, plume and eye agates) read back as the
  same JSON; natively on a102-01, -10, -02, t0-05 and f0-05 the face from a stone grown
  again this way is the held stone's, byte for byte.
  A limit: a recipe altered on the visitor's own device into another valid recipe would
  be grown as it stands (it changes only what that visitor sees).
- **The forecast** on the button comes from the stone's own times: its face (with the
  sheen) if the maker holds the stone; else the growth too, the recipe unless it is read,
  and 6 s if the maker must start. A wait forecast over 10 s, or one that has run 10 s
  whatever its forecast, shows the time left (the tracker's); a shorter one the seconds
  so far; a Stop button ends the maker.
- **Where the saw misses the stone** (the rail runs a little past some stones' ends) the
  button is not offered; the worker also answers such a cut plainly (no box).
- **Measured in the browser** (headless Chrome with the graphics card, this PC, one run
  each, 2026-12-09; the stone drawn, its 3D view built, two faces from the held stone,
  the stone kept, the page loaded again, one face from the kept stone):

  | stone | face, stone held | forecast | face, new visit (grown again) | forecast | worker heap |
  |---|---|---|---|---|---|
  | a102-01 pebble | 0.5-0.6 s | "a few seconds" | 6.2 s | "a few seconds" (6.8 s) | 464 MB |
  | a102-10 moss | 0.7-0.8 s | "a few seconds" | 37.5 s | "about 30 seconds" (28.7 s) | 557 MB |
  | a102-02 hollow | 4.8-5.0 s | "about 10 seconds" (12.2 s) | 25.5 s | "about 30 seconds" (25.1 s) | 557 MB |

  The moss stone's growth took 31.7 s on the new visit against 22 s when first drawn (one
  run; the 3D view was on screen meanwhile), so that forecast ran a quarter low (the
  hollow stone's held face, forecast from its first, slower face, ran high); the time
  left was shown. Verified: the faces' pixels in the browser are the desktop's (SHA-256 of
  the decoded picture and of its masks, both saw positions of each stone; the PNG files
  themselves differ between the two encoders), and the kept-stone route gives the held
  route's PNG bytes in the browser.
- **Edge paths walked in the browser** (a102-01): back at the flat face the button is not
  offered; Stop while the stone is grown again brings the button back, and the next try
  draws the same pixels; the saw moved while a face is drawn leaves the pip at the cut
  asked for and the 3D colours under the saw; a pip answers a click.
- **Two one-line switches** in views/stone.ts (`OFFER_FULL_PREVIEW`,
  `OWN_PREVIEW_ON_RECIPE_CUT`), both on. The owner looked at the sheets and decided
  (2026-12-10): both stay on, the stone's own preview on the recipe's cut included, and
  the rings that wall crystals show when cut near a stone's end stay as they are. The
  owner raised only the dendrites (s.3b).
- **The sheets** (runs/part-b-2026-12-09/sheet-1.png, sheet-2.png; ten stones, the saw at
  80 % and 45 % of the way to each end, drawn by the app's own code): the owner judges
  whether faces off the recipe's cut look right before the app is published. Seen on them
  (plausible as geometry; nothing here is evidence of how a stone forms): lobes part into
  separate discs near a stone's end; a hollow closes; dendrites steered to the recipe's
  cut are all but absent off it; wall crystals cut near the end show as rings.

## 3a. What a stone grows once is counted once (built 2026-12-10)

A stone's Mn dendrites are grown whole the first time a cut comes near them
(`nodule.variety.dendrites`): 12-32 s for each wall dendrite, measured natively. That
one-off time sat inside the stone's first face and inside the worker's first trial slices,
and both 3D forecasts multiplied it by the number of slices. Seen in the browser on
a108-06 (one wall dendrite): the button said "about 9 minutes" for a 3D view that took
26 s from the held stone; once the maker had ended, the build was refused as "about 25 minutes,
too long for this computer" (it takes 80 s). Dendrites are drawn on 4 % of stones.

- `DendriteLayer.grow_s` adds up the seconds spent growing. The worker's code
  (`app_stone._once_s`) leaves them out of the seconds per slice, in the trial slices and
  after, and reports the part of a face's time that was such growth as `once_s` in the
  stone's times (absent where nothing was grown, so other stones' times are as before).
- The page's forecasts count it once: the 3D view is recipe + growth + `once_s` + 23 x
  (face - `once_s`) + 2 s (without the first three from a held stone), and a face at the
  saw from a held stone is its face without `once_s`.
- No picture or voxel changes: the voxel hashes of a108-06, a111-07, a102-01 and a102-02
  are the ones from before the change, natively and in the browser.
- Measured after the change (this PC, one run each; browser: headless Chrome with the
  graphics card):

  | stone | route | button said | worker's forecast of the rest | built in | before the change |
  |---|---|---|---|---|---|
  | a108-06, 1 wall dendrite | browser, same page after the maker's minute ran out | "about a minute" (80.1 s) | went on unasked | 80.0 s | refused, "about 25 minutes" |
  | a108-06 | browser, kept, the page loaded again | "about a minute" (73.0 s) | went on unasked | 72.9 s | - |
  | a108-06 | native, grown anew | - | 24.2 s (the rest took 17.4 s) | 47.7 s | about 23 min forecast (an estimate from its trial slices' time) |
  | a111-07, 2 wall dendrites, plumes | held, browser | "about 2 minutes" (94.5 s) | asked "Go on" | 131.3 s | not measured |
  | a111-07 | native, grown anew | - | 120.9 s (the rest took 84.3 s) | 151.2 s | - |
  | a111-11, dendrites on a crack | browser, same page after the maker's minute ran out | "about 5 minutes" (312.7 s) | asked "Go on" | 278.7 s | - |
  | a102-02 hollow, no dendrites (control) | held, browser | "about 5 minutes" (314.8 s) | asked "Go on" | 225.2 s | 283.5 s forecast, 201.5 s built |

  The control's forecast differs from the earlier run only by its own face's time (drawn
  again each run). a111-07's slices took 32 times its face in the browser (37 natively),
  beyond the 20-26 measured in s.2, so its button ran low and the page asked before going
  on, as the gate is meant to (s.2, step 4).
- Not changed: other first-face one-offs are smaller and leave the forecast on the high
  side (a102-02's first face 5.1 s against 2.3-2.6 s for later faces at other saw
  positions, so partly their smaller sections; on the same cut, a111-07's face without
  its dendrite growth took 2.3 s first and 2.2 s again).
- Tests: tests/test_dendrites.py (the growth is timed once; far points spend none),
  web/tests/progress.test.ts (the forecasts with and without `once_s`; a wrong `once_s`
  cannot turn a forecast negative).

## 3b. Dendrites through the whole stone: measured, not easy, left steered (2026-12-10)

The owner asked (2026-12-10) whether spreading the dendrites through the 3D volume is an
easy fix: if so, do it; if not, leave them steered to the recipe's cut (ADR 0018 s.17).
Measured only; nothing was built. Appearance only (ADR 0002): no result here says how
dendrites form.

- **The gate, written before any result** (`runs/dendrite-spread-2026-12-10/tools/probe.py`):
  easy means nodule only; the recipe's own face pixel-identical; its time unchanged; the
  3D build's added time within today's thresholds (yardstick: under +60 s natively); no
  rework of the forecast; and it does spread them: at least 0.8 of the cuts through the
  middle 80 % of the stone's depth show 1 mm2 or more of dendrite, with today's steered
  stone as the negative control that must fail.
- **Where the steering lives:** in nodule (`variety.draw.with_dendrites`), not agatesim.
  A site's random stream is the child, by its index, of the stone's dendrite key, so sites
  added after the first leave those as they are.
- **Variants** on the two wall-carrier stones (a108-06, one site; a111-07, two): as drawn;
  4 and 10 more wall sites whose growth box stays clear of the recipe's cut; 5 sites in
  free directions with no steering.

  | | cuts that show a dendrite | 3D build, added (native) | the recipe's own face |
  |---|---|---|---|
  | as drawn (control) | 0.30, 0.35: fails, as it must | - | - |
  | 4 more, off the cut | 0.67, 0.90 | +73 s, +63 s | same pixels (hash) |
  | 10 more, off the cut | 1.0, 1.0 | +227 s, +144 s | same pixels (hash) |
  | 5 free, unsteered | 0.61, 0.68 | 100 s, 70 s to grow all five | changes |

  Each wall dendrite took 12-32 s to grow (about half the mask of free cells, half the
  aggregation in agatesim); peak memory over the whole probe 0.96 GiB natively, against
  0.83 after the stone's own face. In the
  browser a108-06's face with its one dendrite took about as long as natively (23.6 s
  against 19.6-25.5 s), so the added times should be similar there (an estimate from one
  stone). The face's time with the extra sites in the recipe (24.1 against 20.2 s; 31.5
  against 30.4 s; one run each) is within the run-to-run spread of the growth itself.
- **Verdict: not easy.** The only variant that spreads them on both stones costs 2.5-4
  minutes more on a 3D build that takes 20-90 s; 4 more sites miss the spread on one stone
  and the time yardstick on both. It would also change wall-dendrite stones' recipes, so
  their cabinet volumes and summaries would be drawn again. By the owner's rule the
  steering stays. Offered as a closing choice: leave it (recommended), or build "4 more".
- **Crack carriers** (a111-11): the film lies on its crack from about 6 mm behind the
  recipe's cut to 4 mm in front of it (the 1 mm2 measure does not fit a 0.2 mm film, so
  no share is given). Spreading these would mean more carrier cracks: not measured.
- The sheet: `runs/dendrite-spread-2026-12-10/look-sheet.png` (local).

## 4. Part C: publishing

After A and B, the release checks of ADR 0024 s.12 are run again (typecheck, tests,
build, the walk and browser = native checks), and the owner is asked for the final go.

Run 2026-12-10 on a8b5ae2 (assets as built for de3b273; nothing the worker imports changed
after it):
- Full pytest: 846 passed, 1788 s. Web: typecheck clean, 91 tests passed; build 11 s.
- *Verified* browser = native: t101-02 and a102-01 drawn at the workbench in headless
  Chrome give the same decoded pixels as `app_stone.make` natively (max difference 0).
- *Verified* the walk (draw, "Its page", build 3D from the held stone) on t101-02: the
  browser's volume hashes equal the native held volume's (rgba 455a924c..., t
  7d2391c9...). The offer said "under a minute" (42.7 s); about 2 s into the build the
  revised forecast passed 1.5x that, so the page asked "Go on" (as designed); the build
  took 66.4 s. So on the simplest stone a visitor is told "under a minute", then asked.
  A third low forecast beside a111-07; the thresholds stay open, not blocking.
  *Owner, 2026-12-10: fix it before publishing (option B).* A surprise (past 1.5x the
  offer) now asks only while over 2 min remain (`SURPRISE_ASK_ABOVE_S`, effective; rule
  `askFirst` in `web/src/maker/progress.ts`, tested with controls: a surprise with 130 s
  left, and any rest over 3 min, still ask). *Verified* in the browser: t101-02 builds
  without the ask (64.6 s), its volume hashes unchanged.
- **Published 2026-12-10 (owner's go):** main pushed (089590f); the site built from it
  force-pushed to `gh-pages` (c3eabf4); GitHub Pages serves that branch's root with HTTPS
  at https://lbillings-pixel.github.io/nodule/ (Pages turned itself on with the branch;
  first build 37 s). *Verified* on the live site in headless Chrome: the eight pages at
  desktop and phone sizes; a cabinet stone's stored 3D view opens; t101-02 drawn and its
  3D view built (about 66 s) without the ask. Next: the real-phone test (ADR 0024 s.12 F).
- *Verified* the same walk at the sub-path `/nodule/` with the service worker on (as
  Pages serves it): same volume hashes (70.1 s). Also there: a cabinet stone's stored 3D
  view opens (a102-02), and the eight pages of the 12-09 walk load at desktop and phone
  sizes (also at the root).
- *Verified* part B's route (t101-02): full previews at +3 and -4 mm from the held stone,
  kept, reloaded and drawn again: the regrown face's hashes equal the held one's, and its
  decoded pixels equal the native `face_at` at both cuts; a hand-altered recipe is
  refused (control).
- Deploy dry run (`web/tools/deploy_pages.py`): 6,358 files, 152.9 MB (under Pages' 1 GB;
  no file over 100 MB; no private names; `.nojekyll` in; the commit carries the no-reply
  address). Of it: stored 3D volumes 79.9 MB, library pictures 63.5 MB, cabinet pictures
  7.3 MB, app and generator 2.1 MB. ADR 0024 s.12's "about 123 MB" is an older figure;
  what grew since was not traced. GitHub Pages is not yet switched on for the
  repository and no `gh-pages` branch exists: both are made at the publish.
- **Real-phone test (ADR 0024 s.12 F), 2026-12-10:** the owner walked the live site on an
  iPhone 14 in Safari with a 10-step checklist (first load, cabinet, a stone's page, its 3D
  view by touch, the cut rail, the phone library and its note, keep and reload, landscape,
  the menu): no issues seen; "the site looks great". Owner-reported, not measured: frame
  rate and heat on the phone were not timed. Android is untested. After the publish, the
  full Python suite passed on 3ae5ff1 (846 tests, 29.3 min). Part F done; next part D.

## 5. Part D: the thunder egg's host rock (later)

Literature first (the host rhyolite's look, the egg's skin), look sheets, then its own ADR.
The egg's shape comes from its own random stream, so no existing stone changes; the
bigger box is measured; agatesim edits need the owner's approval. The 2D sheets already
fill the frame with host colour and specks; missing are the egg's outer boundary and its
3D skin. Taken up in [ADR 0027](0027-the-thunder-eggs-host-ball.md) (2026-12-10: reading
done, the owner's look chosen, the build open).

## 6. No recipe export

"Share its number" (a link that redraws the stone) and "Save the picture" already send a
stone, and recipe_json stays kept with drawn stones. Caveat (told to the owner): a number
redraws the same stone only while the generator is unchanged; if a later change must keep
old links exact, the generator's version can be stamped in the link (offered, not built).

## Consequences

- A drawn stone's page grows a button and a wait of up to minutes; kept stones with 3D
  views take 2.4-5.5 MB each on the device.
- The browser and the desktop tool share one slicer; a change to it changes both.
- The publish waited for B and for the owner's look at B's sheets (given 2026-12-10); it
  now waits for part C's checks and the owner's final go.
- With a drawn stone's 3D view open, an idle stone maker holds its memory (about 0.5 GB;
  about 1 GB for a stone with wall dendrites) for up to 10 minutes in place of one; after
  the workbench is left, for a minute in place of none.
