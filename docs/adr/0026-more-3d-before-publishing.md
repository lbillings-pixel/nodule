# 26. More 3D before publishing: a 3D view for drawn stones, a full preview at any cut, the thunder egg's rock

- Status: **accepted** (owner, 2026-12-09: "go with Claude's recommendations", with one
  exception, s.6). Part A built 2026-12-09 (8be054e and after); B, C, D to come.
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
     4 GB of memory (Chrome only; the worker reaches about 0.6 GB).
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
  the recipe's face (offered, not built).

## 3. Part B: a full preview at the saw's position (planned, not built)

The worker cuts one 512-pixel preview face at the saw's plane, with its polish masks, as
the stone maker does for the recipe's own cut. It needs the built stone: the maker is kept
alive while a 3D page is open (its 60-second idle end waits), else the stone is rebuilt
with time left. Loading the stored recipe_json, to skip the recipe draw (10-11 s for
agates), is tried. Faces off the recipe's cut are shown to the owner on a sheet before the
button is offered.

## 4. Part C: publishing

After A and B, the release checks of ADR 0024 s.12 are run again (typecheck, tests,
build, the walk and browser = native checks), and the owner is asked for the final go.

## 5. Part D: the thunder egg's host rock (later)

Literature first (the host rhyolite's look, the egg's skin), look sheets, then its own ADR.
The egg's shape comes from its own random stream, so no existing stone changes; the
bigger box is measured; agatesim edits need the owner's approval. The 2D sheets already
fill the frame with host colour and specks; missing are the egg's outer boundary and its
3D skin.

## 6. No recipe export

"Share its number" (a link that redraws the stone) and "Save the picture" already send a
stone, and recipe_json stays kept with drawn stones. Caveat (told to the owner): a number
redraws the same stone only while the generator is unchanged; if a later change must keep
old links exact, the generator's version can be stamped in the link (offered, not built).

## Consequences

- A drawn stone's page grows a button and a wait of up to minutes; kept stones with 3D
  views take 2.4-5.5 MB each on the device.
- The browser and the desktop tool share one slicer; a change to it changes both.
- The publish waits for B.
