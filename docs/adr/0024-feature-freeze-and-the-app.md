# 24. Feature freeze, and the app: its shape, its photo reader, its platform

- Status: **accepted, amended by the owner's choices** (section 8, 2026-12-06 morning).
  Proposed by Claude the night of 2026-12-06 under the owner's autonomy grant; sections
  1 to 7 keep the proposal as written, and section 8 records what the owner chose.
- Date: 2026-12-06
- Builds on: [ADR 0021](0021-photo-id-and-look-alikes-measure-first.md) (what the photo
  readers can name), [ADR 0022](0022-photo-to-recipe-a-probe-by-hand.md) (the look-alike,
  tabled), [ADR 0023](0023-new-stone-types.md) (the last features before the freeze),
  [ADR 0002](0002-founding-nodule.md) (graded claims), agatesim ADR 0063 (image tiers),
  agatesim ADR 0067 (today's classifier), agatesim ADR 0002 (agatesim's stack).

## Context

On 2026-11-21 the owner asked for Nodule to become "a stand-alone package run as an
executable", for the public, whose heart is uploading a photo and having Nodule identify
it. On 2026-12-05 the photo-to-3D look-alike was tabled (ADR 0022). On 2026-12-06 the
owner set two conditions for the app, and the approved work order (2026-12-03) puts a feature
freeze first:

1. **No paid features on the owner's credits.** "I don't want to integrate paid
   functionality into the app if I'm the one paying for it with my personal monthly API
   credit allotment."
2. **Presentation is first-class.** "Beautiful, elegant, and polished, especially in
   terms of its UI ... creative, memorable and ideally ultimately iconic ... be ambitious
   and bold."

What is known about the parts (all *verified* as counts on the sets named, not rates
for photos in general):

- **Today's photo tool** (agatesim's classifier: a DINOv2-small image model, 88.5 MB as
  ONNX, and one small logistic head per form, 83 kB) runs on an ordinary CPU in about
  0.1 s a photo and needs no internet. On photos its settings were chosen on it passed
  four forms: fortification, waterline, both together, botryoidal (ADR 0021; somewhat
  optimistic). On the friend's 31 unseen photos it found 3 of 14 quartz geodes.
- **The vision model** (Claude Opus 5.5) found more of most forms, about 2 US cents a
  photo, online only. Condition 1 rules out paying for it from the owner's credits.
- **What may be published.** agatesim ADR 0063: published classifier weights may learn
  only from tier 1 images (openly licensed or public domain). The friend's photos are
  excluded in code. Whether the current head file also learned from the owner's own
  photos could not be told from the files (it was retrained from the screen on the same
  day), so **the current head must not be published as it is**; a head retrained on
  tier 1 and Nodule's simulated slabs is needed, and its accuracy is *unmeasured*.
- **Nodule's drawn stones** are its own work (MIT licence) and its distinctive part
  (no search for similar apps was made): whole stones in 3D, rendered by physics, judged by the owner's eye
  since 2026-11-06 (ADR 0018).
- **agatesim's browser app** (React and TypeScript on Vite, served by a local Python
  server) runs on the owner's PC; it is a research workbench, not a public product.

## 1. The feature freeze

**Frozen (the stone generator as of f057c0e):** every variety feature of ADR 0018 and
ADR 0019 (outlines and thunder eggs, quartz and open centres, floors, warp, roughness,
cracks, mottle, dust, plumes, moss, early crystals, rind and specks, tubes, eyes,
dendrites, druse, hollows drawn as air, white opal) and the stone types of ADR 0023
(plain chalcedony, carnelian, sard; opaque, brecciated, banded and green jasper;
puddingstone; folds; fragments; yellow jasper's ochre and its preview colour).

**Allowed after the freeze:** fixes to faults; look fixes the owner asks for by eye; speed
and memory; anything the app needs to show, package or explain the stones.

**Not in (a scope change, each needs the owner):** new features or stone types (orbicular
and picture jasper, non-chalcedony stones); the look-alike (tabled); bands as signals,
the blind trial, the realism score (deferred, not dropped).

*Scope change (owner, 2026-12-06):* three additions from the papers read for ADR 0023
are let in past the freeze: wider banded-jasper bands that fade out, a dark breccia
matrix, and a second kind of puddingstone (flint pebbles in a sandy matrix). See ADR 0023,
'Read 2026-12-06'. They may change the stones existing seeds draw; no seed is published
yet.

**The open look leads** (hollows drawn as grey crystal patches, plumes as small wall
clumps, two filled centres unnamed): options are (a) fix them before the freeze, (b)
carry them as allowed look fixes after it. *Recommendation: (b);* none blocks the app.

## 2. What the app is for (its shape)

- **A. Photo first.** The app opens on "read my photo"; the drawn stones are a side room.
  *Gains:* matches the first wish (2026-11-21). *Losses:* the free reader names only a
  few forms well (section 3), so the front door would be the app's weakest part.
- **B. Stones first, photo as one door.** The app opens on Nodule's drawn stones: a
  cabinet to browse, each stone sawn open in 3D, held to the light; reading a photo is
  one of two doors, and its answers lead back into the cabinet ("stones of this kind").
  *Gains:* leads with what is unique and strongest; the photo reader can stay honest
  about its limits without disappointing; works with no reader at all. *Losses:* less
  of an "identify my rock" tool at first sight.
- **C. Stones only (no photo reading in the first release).** *Gains:* simplest, no
  model to ship or retrain. *Losses:* drops the owner's headline wish.

*Recommendation: B.* The prototype is built this way.

## 3. Which photo reader

- **R1. Today's tool, retrained for publishing, running on the user's device.** Free to
  the owner and the user; private (the photo never leaves the device); works offline.
  *Losses:* names few forms reliably; the retrained head is unmeasured; adds an 88 MB
  model to the download (a smaller quantised copy may do; its size and answers are
  *unmeasured*).
- **R2. The vision model with the user's own key** (opt-in, advanced setting): the user
  pastes an Anthropic API key, kept on their device; their photo goes to the service.
  Free to the owner. *Losses:* few users have keys; a privacy notice and key handling
  are needed; answers vary with the model; whether the service accepts calls made
  straight from a web page is *unchecked*.
- **R3. The vision model on the owner's credits.** Ruled out by the owner (2026-12-06).
- **R4. No reader in the first release** (shape C).

*Recommendation:* R1 as the only built-in reader, released only after a measured test
under rules fixed in advance (section 6); R2 is the owner's call and could come later
without changing the design. Either way each named form shows its own measured record,
and forms without one are not offered.

## 4. Where it runs (platform)

- **P1. A web app** that runs entirely in the browser: a static site (no server of ours),
  installable to a phone or desktop home screen, usable offline after the first visit.
  *Gains:* one code base for Windows, Mac, Linux, phones and tablets; free hosting (for
  example GitHub Pages from the public repo); updates reach everyone; photos stay on the
  device; no installer warnings or signing fees. *Losses:* not an ".exe"; it shows
  stones made in advance (Python and the GPU renderer cannot run in a browser), so users
  cannot generate new stones (*amended:* the Python preview generator does run in a
  browser, section 9; the GPU render does not); first visit downloads the stones (about 2 MB each in 3D,
  measured, section 7) and the reader (if any).
- **P2. A desktop program** (Windows first) with Python inside. *Gains:* a true
  executable, as first wished; could generate new stones on the user's machine (preview
  quality in seconds; the physical render needs an NVIDIA GPU and took 62 to 3,128 s a
  stone in ADR 0021 part 2).
  *Losses:* a download of several hundred MB to over 1 GB; one build per operating
  system; unsigned programs trigger "unknown publisher" warnings, and a code-signing
  certificate costs money each year; no phones.
- **P3. Web first, the same app wrapped as a desktop program later** (a thin wrapper
  around the web app, adding live generation only if wanted).
  *Gains:* everything in P1 now, the executable later without redoing the design.
  *Losses:* two packagings to maintain once the wrapper exists.

*Recommendation: P3, starting with P1.* The owner's ".exe" wish can still be met, and the
beautiful part (the cabinet, the 3D saw, the light) works everywhere from day one.

**Stack for the web app** (a hard-to-reverse choice, the owner's): (i) plain modern
JavaScript with no framework and no build step, as the prototype is (smallest, nothing
to download, but more hand-built); (ii) TypeScript with a build tool and no runtime
framework; (iii) agatesim's React and TypeScript stack (familiar, more dependencies).
*Recommendation: (ii)*, keeping the prototype's zero-runtime-dependency design while
gaining type checks; every downloaded tool is asked first.

## 5. Open points that need answers, not code

- **Credit for training images.** Tier 1 images under CC BY and BY-SA ask for credit.
  Whether a classifier trained on them owes it is unsettled; listing every image's
  author and licence on a credits page is cheap and *recommended* (a risk judgement,
  not legal advice).
- **Fonts.** *Settled:* the app ships Newsreader and Archivo (SIL Open Font License
  1.1, self-hosted from the fontsource packages; credited on About, section 12).
- **The app's name and mark.** *Settled* (owner, 2026-12-09, section 12 C): "Nodule"
  and the five-ring emblem. No name-clash search was done.

## 6. Measures before building (rules to fix before any run)

1. **The publishable reader:** retrain the head on tier 1 plus simulated slabs only, in
   nodule's runs (not in agatesim's files), and score it on photos it never saw, with
   the 0.8 precision floor and the chance test of ADR 0021; report counts per form.
   Only forms that pass are offered.
2. **The reader in a browser:** model download size, load time and seconds a photo on an
   ordinary laptop and phone; whether a smaller quantised model keeps the same answers
   on the test photos.
3. **The 3D stones' look:** the owner judges the prototype's 3D view against the renders
   by eye (rule in force: the owner's eye over statistics).

## 7. The prototype (2026-12-06 night, app/prototype; not pushed)

A local, zero-dependency web page built to show the options (shape B, platform P1):

- **The threshold:** one drawn stone in 3D (a ray-marched colour volume, 195 x 159 x 178
  voxels of 0.24 mm); the saw passes through and the halves open like a book. On the
  recipe's own cut the faces show the **real Monte Carlo render** (look and backlit);
  sawn anywhere else they show the stand-in preview colours, labelled so. A switch
  turns the room dark and lights the slice from behind.
- **The cabinet:** drawn stones (12 agates of sheet 102, 14 of the new stone types, and
  sheet 103's agates as their renders finish) at true scale to one another, each cut out on dark velvet, held to the light on hover;
  drawers by form and stone type. Ten of the agates and all 14 type stones open in 3D;
  thunder eggs do not yet (the volume holds the agate star but not its rock egg).
- **A stone's page:** the render, its backlit slice, its colours as a column, plain facts,
  and a provenance note ("drawn by Nodule; not evidence of how a real agate formed").
- **Read a photo:** a lightbox; the photo stays on the device; the reading shown is a
  **mock**, flagged on screen, to show how a measured record and grade would look: one
  form named with its record, the untested forms listed plainly without a grade.

Costs (measured): a 3D stone builds in 28-36 s on the CPU (192 layers); 22 MB raw,
1.75 MB compressed (gzip), plus about 0.25 MB for its two render faces. Frame time,
in headless Chrome on the owner's GPU at 1440 x 900: the 3D threshold, the cabinet and a
stone page each ran at the browser's cap, about 126 frames a second (median 8 ms a
frame), so the true cost is at most that. Driven by hand in Chrome, drag, saw, light and
open answered, with no console errors. Not measured: other GPUs, laptops without a
graphics card, and phones (the phone layout was checked only in 390 px frames).

## 8. The owner's choices (2026-12-06 morning)

1. **Freeze now** (option (b)): the stone generator is frozen as of f057c0e; the three
   open look leads are carried as allowed look fixes after the freeze.
2. **Shape C for the first release:** stones only, no photo reading. The owner: the
   reader "as-is isn't good enough to feature prominently". The prototype's read door
   is out of the first release (it stays in the prototype as a sketch only).
3. **Reader: none in the first release; R1 plus the own-key option (R2) in a later one**,
   planned in section 10.
4. **Platform: web first, TypeScript (P3 with stack (ii)), on one condition** (owner):
   making new stones "is one of the most important features, so whatever choice we make
   must support that." Owner's follow-up choice: **both, in steps**: the web app makes
   quick-preview stones on any device, labelled as such; a later desktop version adds
   full renders on PCs with an NVIDIA card. Shown before choosing: the preview and the
   render of four sheet-103 stones side by side (the preview is flat and opaque, the
   render translucent). *Caution:* the figures given when the owner chose were 0.5-28 s
   a stone natively and "2 to 3 times slower" in a browser; they left out drawing the
   recipe. Measured since (section 9): 15-216 s a stone in the browser on this desktop.
   Put back to the owner, who answered (2026-12-06): try the speed-up first, before any
   further work on making stones in the app or on phones.

## 9. Making stones in the browser (measured 2026-12-06)

The quick-preview generator (recipe, build, 512-pixel face) imports only numpy, scipy,
pydantic, Pillow and tomli-w; with `AGATESIM_GPU=0` and `AGATESIM_NUMBA=0` it loads no
numba, CuPy, zarr or onnxruntime. It was run unchanged in Pyodide 314.0.8 (Python 3.14.2,
numpy 2.4.6, scipy 1.18.0, pydantic 2.12.5) in headless Chrome on the owner's PC, source
loaded as a zip with stub package metadata (no agatesim change).

| stone | native, CPU only (s) | browser (s) | browser memory (MB) |
|---|---|---|---|
| type sheet 101 stone 2 | 7.1 | 14.6 | 487 |
| sheet 103 stone 2 | 49.5 | 107.8 | 584 |
| sheet 103 stone 1 | 37.7 | 216.2 | 701 |

- **Same stone from the same seed: verified for three stones**: recipes identical, faces
  identical to the pixel, despite the older numpy, scipy and pydantic and the newer Python.
  The native GPU path (CuPy, default) also gave the same pixels for two of them (sheet 103
  stone 1, type sheet 101 stone 2), so the cabinet's seeds reproduce in the browser.
- The native column ran with GPU and numba off but without pinning threads; it includes
  the native imports (about 5 s), which the browser column does not.
- Start-up: Pyodide 1.6 s, packages 1.3-2.3 s, imports 3.5 s on this PC (packages may
  have come from the browser cache; first-visit download size *unmeasured*).
- Most of the time is drawing the recipe (12-95 s: the sheet draws all 12 stones) and, for
  stone 1, the build (182 s in the browser against 27 s natively; the cause is
  *unmeasured*). Both are speed work, allowed after the freeze, and must keep each seed's
  stone unchanged.
- *Unmeasured:* phones and laptops (expected slower), the 3D volume in the browser
  (28-36 s natively for 192 layers), the first-visit download, and stones with
  dendrites (numba's pure-Python fallback), moss, fragments or thunder eggs.
- Files: runs/browser-stones/ (page, server, stone script, both results, comparison).
- The full render stays desktop-only: it needs an NVIDIA GPU (62 to 3,128 s a stone in
  ADR 0021 part 2).
- **Corrections (2026-12-06 afternoon).** The native column was not single-threaded:
  agatesim's nearest-sample searches (`NearestIndex.query`, `workers=-1`) used every core.
  With one thread, stone 1's native build takes 118 s (104 s of it in those searches), so
  the browser's 182 s is about 1.5 times one native core, not 7 times. Stone 1's recipe
  figure (28.6 s) was warm: the same sheet had been drawn just before.

### 9.1 Speed-up, step 1: one stone, not the sheet (2026-12-06 afternoon)

`draw_sheet` is split into the sheet's cheap plan (`sheet_plan`, about 1.5 ms: every
choice that couples its stones) and `finish_stone`, so `draw_sheet_stone(seed, i)` and
`draw_type_stone(seed, i)` draw stone i alone. No draw changed:

- **Same recipes: verified** for 111 stones (seven agate sheets, including n = 3 and 5 and
  two combination stones, sheets 68 and 180; four type sheets): drawn alone by the new
  code, identical to the whole sheets drawn by the code before the change. In the browser
  the three stones above gave the same recipes and the same pixels as natively.
- A stream reused from one plan must start fresh (numpy's `SeedSequence.spawn` counts its
  children); `finish_stone` copies each, and a test finishes one stone twice.

| stone, in the browser | before (s) | one stone (s) | recipe / build / face (s) |
|---|---|---|---|
| type sheet 101 stone 2 | 14.6 | 2.2 | 0.02 / 0.4 / 1.7 |
| sheet 103 stone 2 | 107.8 | 12.7 | 0.15 / 7.1 / 5.5 |
| sheet 103 stone 1 | 216.2 | 206.3 | 11.7 / 189.0 / 5.6 |

- Stone 1 stays slow: 170 of its 206 s in the browser are nearest-sample searches of its
  outline (a solid of revolution; 11 s in the recipe, 159 s in the build), and 23 s are
  the aggregation loop that grows its moss. Natively, on one thread (scratch probe, no
  agatesim edit), the searches split by caller: `contains` (inside or not) 60 s for 10.4
  million points; the moss growth's wall distances 26 s for 3.5 million; placing growth
  sites 26 s for 1.4 million; the rest 6 s.
- **Option measured, not built (agatesim change, needs the owner's approval):** answer
  `contains` for outline solids without the search, from the outline raster the code
  already holds plus the exact polygon test in a band of 6 pixels around the edge. Same
  answer for all 10.4 million points of stone 1 (*verified for this one stone*); 4.8 s
  instead of 61.5 s, so stone 1's one-thread native build would fall from about 128 s to
  about 71 s. In the browser that suggests about 125-130 s instead of 206 s (*estimate*:
  `contains` is 51 % of the one-thread searches, so about 86 of the browser's 170 s,
  less the new test's own cost).
- **Owner's choice (2026-12-06 afternoon): option B** of three put to them (A: the
  search-free `contains` only; B: A plus speeding the other searches and the moss's
  aggregation loop; C: no agatesim work, slow stones labelled in the app). agatesim changes
  for this speed work are approved, on the usual terms: each keeps every seed's stone
  unchanged (verified by recipe and pixel checks on several stones), carries its own
  agatesim tests with a negative control, and moves nodule's pin.
- **The other moss recipes timed (2026-12-06 pm; native, build only; nearest searches on
  one thread but k-nearest searches on all cores, so stones with sticks read low):** the
  10 moss recipes of the identity check's agate sheets took 11-151 s. Five took over 60 s:
  sheet 180 stone 10 (vesicle) 151 s, sheet 2 stone 7 (prolate) 146 s, sheet 180 stone 4
  (vesicle) 120 s, sheet 68 stone 8 (prolate) 93 s, sheet 68 stone 7 (irregular) 61 s.
  Where the time went (searches split by caller only for `query`, not the k-nearest
  search of growth balls): on the two prolates `contains` took 48-60 s, and on sheet 2
  stone 7 placing growth sites another 46 s; on the others, placing growth sites took
  0.3-59 s (up to 55 s of it nearest-sample searches), other nearest-sample searches up
  to 48 s (callers not yet split), and the moss's aggregation loop 0.7-30 s. So `contains`
  alone leaves the slow vesicle moss stones slow.
- **B, step 1 built (2026-12-06 pm): the search-free `contains`** (agatesim ADR 0093,
  agatesim a486afd; owner approved the push, 2026-12-06 evening; nodule's pin moved).
  23 stones (all 17 prolates of the check sheets, and 6 controls of other shapes) gave the same recipes and
  preview pixels as before (*verified*); on the prolate outline, 1 million points near
  the edge gave the same inside answers. One thread natively: sheet 103 stone 1 recipe
  7.6 -> 3.2 s, build 118 -> 70 s; sheet 2 stone 7 build 138 -> 84 s; peak memory
  unchanged (512 -> 516 MB). In the browser, both stones run alike before and after: sheet
  103 stone 1 195 -> 116 s (206 s in the earlier three-stone run), sheet 2 stone 7
  244 -> 156 s; heap 606 -> 584 MB; recipes and pixels as natively.
- **Sheet 180 stone 10 split by caller (2026-12-06 evening; one thread, every search
  included).** Its build took 499 s, not 151: the earlier timing left the k-nearest
  searches on all cores. 389 s were the wall-crystal sticks' nearest-sample search, made
  slow by points far from any stick (up to 270 microseconds each); then the moss's
  nearest-ball search 43 s and its aggregation loop 28 s. Skipping points whose stick
  distance cannot matter would save at most 6 % of them (measured), so not built.
- **B, step 2 built: a faster tree for the stick search** (agatesim ADR 0094, branch
  `far-stick-queries`; pushed as a077681 and pinned, owner "Yes to all"). The same exact search on a tree built differently
  (scipy's `compact_nodes=False, balanced_tree=False`), for the sticks only: on every tree
  at once it changed 6 of 23 stones' pixels (moss and thunder-egg samples lie on
  lattices, where tied distances are common and their order changes). 29 stones, all 8
  with sticks among them, gave the same recipes and pixels (*verified*). Sheet 180
  stone 10, one thread natively 499 -> 191 s.
- **Found on the way: no stone with wall-crystal sticks could be made in the browser**
  (numpy in WebAssembly refuses the sticks' int64 repeat counts). Fixed in the same
  agatesim change (owner: "You can edit agatesim", 2026-12-06 evening); natively the
  same values and type. Sheet 180 stone 10 in the browser, both runs with the fix:
  869 -> 341 s, recipe and pixels as natively; three more stones with sticks (sheet 68
  stone 10, sheet 1 stone 6, sheet 180 stone 1) 17-41 s, as natively. Only 8 stones have
  run in the browser so far. *Unmeasured:* other browser-only faults in features no
  browser run has reached yet.
- **Breadth sweep (2026-12-06 night): every stone of agate sheet 103 and type sheet 101**
  (24 stones; agatesim a077681). Natively one thread 0.5-74 s each (284 s in all); in the
  browser, all in one page, 0.5-116 s (452 s; heap 832 MB at the end, and it never
  shrinks). No stone crashed. 23 of 24 gave the same recipe and pixels as natively
  (*verified*), 12 of them with the sampled distance field (browser 5.6-10.6 s of it).
  Sheet 103 stone 4, a winding thunder egg, did not: its stored cavity differed at 0.3 %
  of the lattice nodes (by up to 0.21 cell; 54 nodes changed side), so 4 % of its
  preview pixels differ. Traced stage by stage: the drawing, the blurred field, the wall
  points and the distances are identical; only which of several equally near wall points
  the search returns differs (`nodule._scipy.nearest_within`, used by `level_cells` for
  winding and lens thunder eggs), and that point's normal sets the stored distance.
  Cause (*plausible*): the search tree orders the same wall points differently on the
  two platforms (its point order differed on the two eggs checked), as scipy's balanced
  tree is built with the C++ library's median step; numpy and scipy versions also differ
  (2.5.5 / 1.18.1 natively, 2.4.6 / 1.18.0 in Pyodide). agatesim's own tie-sensitive
  searches matched on these stones. Ten more cavities from fresh streams: all 6 winding
  ones stored differently in the browser, all 4 lens ones alike. Tested, not built: an
  explicit tie rule (the lowest-numbered point among equal distances, from the 8 nearest)
  stored all 10 alike in both (*verified*; distances differ only in the last bits, which
  the 8-bit storage drops), about 0.2 s more an egg, but moves today's cavities (stone 4:
  0.5 % of nodes, 73 change side; 0.13 % of its preview pixels, unseen by eye). On the
  way, a probe of the rule failed only in the browser: a 64-bit placeholder wrapped in
  Pyodide's 32-bit indices (a test fault, not a stone fault; any built rule must avoid
  it).
  **Built 2026-12-06 night (owner's option A):** `nearest_within` now picks
  the lowest-numbered point among equal distances (sentinel `len(points)`, never a 64-bit
  maximum), asking for 8 neighbours (16, 32, ... while all are tied) in chunks of 65 536
  grid nodes. All 10 fresh cavities now store identically natively and in the browser,
  and match the tested rule's hashes on both sides (*verified*). Cost on one winding egg
  (1.15 M grid nodes, 39 k wall points; native, one thread): search 1.03 -> 1.32 s, the
  same as the tested rule; peak memory 46 -> 38 MB (the unchunked tested rule peaked at
  230 MB, which a browser heap that never shrinks would keep). Ten eggs in the browser:
  22.7 -> 25.2 s, about 0.25 s an egg. Tests
  (`tests/test_nearest_ties.py`): ties go to the lowest index in two point orders,
  48 tied points (widening), nothing in range; negative control: the plain tree search
  misses the lowest index on the same tie lattice.
  Sheet 103 stone 4 itself still differed by 17 pixels (0.01 %), traced in two steps.
  (1) `level_cells` differed at 5 936 of 724 k nodes by at most 9e-16: `einsum` and
  `norm` sum in a different order natively; now written as plain products in a fixed
  order, its output is identical on both sides at every stage and the 10 fresh
  cavities' stored hashes are unchanged (*verified*). It moved no pixel of stone 4 on
  either side: a safeguard, not the cause (that a last-bit difference could tip a
  stored node is *plausible*, not seen). (2) The remaining 17 pixels come
  from agatesim's own node distances for the stored cavity (`sampled._node_distance`):
  the stored cavity is identical, its nearest-wall search returns the same distances
  but different points among ties, and refinement then starts from a different wall
  point (*verified* by stage hashes). Tested without an agatesim edit (`probe_a4tie.py`:
  the same lowest-index rule swapped into that search only): stone 4 then matched to the
  pixel on both sides, and moved 80 pixels (0.03 %) from today's stone natively; type
  sheet 101 stones 1 and 5, which also use this search, did not move (*verified*). Node
  distances took about 0.3-0.4 s longer natively on those (6.0 -> 6.3, 6.6 -> 6.9 s). A
  fix there is an agatesim change: the owner's call.
  **Built (2026-12-06, owner's approval; agatesim ADR 0095, pin 75b74fe):** the rule is
  now agatesim's own (`NearestIndex.query_lowest` in `_node_distance`). Natively, 24
  stones (type sheet 101, agate sheet 103): recipes unchanged; 13 use the search; only
  sheet 103 stone 4 moved, 80 pixels (0.03 %), as the stand-in predicted. In the browser
  all 13 match native to the pixel, stone 4 included (*verified*). Cost: that stage
  0.2-0.45 s longer per stone natively (about 5-7 %).
- **Browser memory (2026-12-06 night, with the tie rule):** no leak found. One stone
  repeated in a fresh page kept the heap flat (agate sheet 103 stone 1: 584 MB twice;
  type sheet 101 stone 11: 487 MB five times, repeats 3 s against 12 s, likely from the
  caches below). Natively
  (tracemalloc, numpy included), the memory still held after each of 6 different stones
  rose only 9 -> 29 MB, all in agatesim's and nodule's capped caches (4 built solids,
  64 thunder-egg cavities, 256 lump shapes); clearing them left 1 MB (*verified*). Each
  stone's temporary peak is 160-430 MB natively. So the sweep's 832 MB is a high-water
  mark: the heap keeps the largest peak it has needed, and after twelve differently
  sized stones the same agate stone left it 250 MB higher than alone (*plausible*:
  fragmentation of the never-shrinking heap). It held at 832 MB through the sweep's
  last 11 stones. **A longer, varied session (2026-12-06, pin 75b74fe):** 50 stones in one
  page, 19 min (type sheet 102; type sheet 101 again, by a cached harness file; agate sheets 104 and 105, with
  moss, plumes, crystals and thunder eggs; agate sheet 2 stone 8; a green jasper). No
  crash. The heap rose 406 -> 487 -> 584 -> 701 MB and then held at 701 MB for the last
  25 stones, among them the six slowest (84-132 s); Python's tracked objects grew by
  about 4 a stone (90 803 -> 91 003; the capped caches filling is *plausible*). The flat
  heap is *verified* for this session; that it never creeps further is *plausible*. *Unmeasured:* phones' memory limits.
  **Owner's choice (2026-12-06 eve):** accept the flat heap; no worker restart between
  stones (a restart would cost about 6.5 s of reload and empty the caches, and would
  not lower any one stone's peak). Revisit if phones run short of memory.
- **Sweep gaps closed (2026-12-06):** brecciated jasper and puddingstone (fragment
  sheet 101, all 12) and agate sheet 2 stone 8 match native in the browser: the same
  recipes and pixels (*verified*).
- Known slow case: moss on a prolate (revolution) outline, 3 of 68 agate recipes drawn
  here. *Unmeasured:* other slow cases; first-visit download (the source bundle is
  0.77 MB compressed).
- **The moss's aggregation loop measured (2026-12-06 night; B, step 3 candidates).** In
  the 50-stone session the loop (agatesim `_dla._aggregate_cpu`, the NumPy loop the
  browser runs, as Numba is missing there) took 17-69 s of the slowest stones' builds.
  One call from each of four stones (agate sheets 104 and 105) was saved and replayed
  alone; every replay below gave the same result, sweep by sweep, as the stone's own
  run (*verified* by a hash of each sweep's cells in order; a deliberately wrong loop
  failed it). Seconds per call:

  | call | native NumPy | native Numba, 1 thread | browser NumPy | browser tuned | browser WebAssembly |
  |---|---|---|---|---|---|
  | 105-08 | 28.3 | 7.7 | 69.7 | 78.0 | 9.0 |
  | 104-06 | 44.8 | 5.3 | 68.6 | 58.6 | 6.7 |
  | 104-07 | 14.9 | 4.3 | 35.1 | 42.2 | 4.5 |
  | 105-09 | 8.0 | 1.9 | 17.6 | 19.3 | 1.9 |

  'Tuned' is the NumPy loop rearranged (no temporaries, one flag byte a cell): 15 %
  faster on one call, slower on the other three, so dropped. 'WebAssembly' is a measurement prototype, the loop written in
  AssemblyScript (TypeScript-like; a 2 KB module; owner allowed the download), set up
  as the Numba loop is: 8-10 times faster in the browser, about the Numba loop's one-
  thread speed. Plain JavaScript was measured at 13 ns a hash alone (it lacks 64-bit
  multiplication) against about 50 ns a whole particle step for browser NumPy: at
  most about 3 times, so not pursued. Whole stones (recipe, build and face) would gain
  the loop's share only (*estimates*, from the 50-stone session's parts): agate sheet
  105 stone 8 about 99 -> 40 s, sheet 104 stone 6 84 -> 29 s, but sheet 104 stone 7
  111 -> 81 s and sheet 105 stone 9 132 -> 117 s, where tree searches lead (47 and
  67 s; its face another 38 s). All four calls are moss on lattices of about 8.3
  million cells; dendrite calls and calls with no particles are untested. Memory: the
  module's memory reached 47.6 MB (held afterwards, as the Python heap is), plus
  15-26 MB of set-up copies during a call.
  The owner's chosen slow stones in the browser (2026-12-06 night, every search timed;
  `chosen-web.json`): agate sheet 180 stone 4 217 s (nearest-sample searches 186 s,
  the loop 14 s); sheet 1 stone 10 166 s (the loop 54 s, all in the face step;
  k-nearest searches 34 s; about 60 s of its face not yet split); sheet 104 stone 4
  51 s (k-nearest searches 39 s; no moss loop). So searches, not the loop, lead on
  most of the slowest stones; the loop leads on sheet 104 and 105's moss stones.
- **B, step 3 built (2026-12-06 night; owner: "Build it in agatesim"): the WebAssembly
  loop** (agatesim ADR 0096; pull request 21, CI green on Linux; merged and pushed as
  e6bc40b and pinned here, owner "Yes, all three steps").
  Chosen by agatesim only in Pyodide; natively nothing changes. Through agatesim's own
  glue in the browser, the four saved calls gave their saved results (*verified*);
  three whole stones gave the same recipes and every pixel of their earlier browser runs
  (*verified*; `wasm-stones-web.json`, `probe/same_png.py`): agate sheet 105 stone 8
  99 -> 41 s, sheet 104 stone 6 84 -> 29 s, sheet 1 stone 10 166 -> 120 s. Still slow:
  stones led by searches (sheet 180 stone 4, sheet 104 stone 4), and about 70 s of sheet
  1 stone 10's face not yet split by part.
  From the pinned package (the wheel carries the module; bundle 0.78 MB): the 24-stone
  sweep (agate sheet 103, type sheet 101) in one page gave the same recipes and every
  pixel as natively (`sweep-0096-web.json` against `native-sweep-0095.json`; *verified*);
  the WebAssembly loop ran on its 4 stones that grow aggregates (two moss, one with
  plumes, one with dendrites on a crack: the first dendrite calls through it) and the
  NumPy loop on none. 373 s in all
  (452 s before); heap 701 MB at the end (832 MB before). Where a built loop lives
  (agatesim, beside its Numba loop, or nodule's app) is the owner's choice.
  Files: `probe/dla_capture.py`, `dla_replay.py` (now replays through agatesim's loop),
  `probe/mixbench.js` (the JavaScript hash), `probe/browser_run.ps1` (one headless
  Chrome run), results `dla-web.json`, `dla-wasm-web.json`; index.html takes `data=`
  (binary files beside a probe). The prototype (`wasm/`, `dla_wasm.py`) and the tuned
  loop (`dla_tuned.py`) were deleted once agatesim's loop was pinned (owner,
  2026-12-07).
- **B, step 4 (2026-12-07 overnight; owner: merge if CI is green and the sweep matches):
  bounded searches** (agatesim ADR 0097, pull request 22, merged as d24516b and pinned).
  The slowest stone's searches were the moss's ball index asked about points far from
  every ball, whose answers cannot matter (a nearer wall undercuts them; a point outside
  every ball reads as outside). Searches now stop at the distance that matters; the same
  for crystal blades and the growth solid's balls. Same stones (*verified*): the 24-stone
  sweep natively and the three chosen slow stones natively and in the browser, recipes
  and every pixel; a control with bounds cut to a third changed 1,988 pixels. Browser:
  agate sheet 180 stone 4 217 -> 47 s, sheet 104 stone 4 51 -> 37 s, sheet 1 stone 10
  120 -> 111 s. Native, one search thread: 155 -> 38 s, 38.5 -> 27.6 s.
- **Nodule's dendrites skip the gradient outside the stone (2026-12-07; d40137c).** Sheet 1
  stone 10's face was nodule's own dendrite build: each of its three sites reads the
  cavity's level, and its gradient (six more reads), over a lattice box half outside the
  stone, where no dendrite grows. Outside points now get no gradient; every value used
  is unchanged (*verified*: that stone and agate sheet 103, every pixel). Native, one
  search thread: 101.5 -> 75 s; in the browser 111 -> 82 s, the same recipe and pixels
  (*verified*). Recipes now carry an empty
  `band_fade` (the paper features), so recipe texts differ from older results by that
  key alone; compare them without it.
- **Measured again on a quiet machine (2026-12-07, native, one search thread).** The 24-stone
  sweep with agatesim e6bc40b against d24516b, the same nodule: 290 -> 247 s, the same
  recipes and pixels on all 24, no stone slower (agate sheet 103 stone 1 74 -> 57 s, stone 5
  45 -> 35 s, stone 11 33 -> 23 s); earlier sweeps that read slower ran beside other work.
  The stick row-skip alone (the PR's last step): sheet 104 stone 4 29.5 -> 26 s (two runs
  each). The five paper stones (type sheet 0 stones 5 and 9, fragment sheet 0 stones 1, 5
  and 9) draw in the browser as natively, recipe and every pixel (*verified*). New native
  reference: runs/browser-stones/native-sweep-0097.json (29 stones on current code).
- Files: runs/browser-stones/ (`make_zip.py` builds the bundle; `stone.py` times parts;
  `native-one.json`; `result.json` now holds the one-stone run; `probe/` holds the identity
  and `contains` probe scripts; the sweep: `native_sweep.py`, `native-sweep.json`,
  `result-sweep.json`, `compare.py`; the tie probes `probe_sinuous.py`, `probe_tierule.py`,
  `probe_eggs.py`, `probe_refuse.py`).

## 10. Photo reading: plan for a later release (Claude's draft; owner: "looks right", 2026-12-06)

Not built in the first release. To make it good enough to offer:

1. **R1, the free on-device reader.** Retrain the head on tier-1 images plus simulated
   slabs (section 6, rule 1). The ADR 0021 test slice is spent, so a **fresh held-out
   test set** is gathered first from tier-1 sources by automated harvest (the owner has
   no capacity to tag at scale; small audits only), with the 0.8 precision floor and
   the chance test fixed before the run. Only forms that pass are offered, each with its
   measured record. Then rule 2: model size, load time and seconds a photo in the browser,
   and whether a quantised copy keeps the same answers.
2. **R2, the user's own key** (opt-in, advanced setting): needs a privacy notice, key
   handling on the device, and a check that the service accepts calls made straight from
   a web page (*unchecked*). The vision model beat today's tool on most forms in the ADR
   0021 trial (moss excepted), so R2 may read better than R1; its answers are shown with
   the same grammar of certainty.
3. Neither is offered until its own measure passes; a later ADR fixes the test rules.

## 11. Phones and memory (owner's choices, 2026-12-07)

**Measured** (runs/phone-perf-2026-12-07/REPORT.md). The phone stand-in is a desktop
CPU throttled 4x, not a real phone:
- **Start-up:** 25-30 s, of which the imports take 13.3 s. It starts only at the tap
  into the workbench.
- **Stones:** a simple stone takes about 10 s, a flint puddingstone about 60 s, and
  agates 1-6 min. Agate recipes alone take 40-50 s.
- **Tab memory:** the whole tab holds about 0.88 GB, about 90 % of it the stone maker:
  - the WebAssembly heap, at its high-water mark, 557 MB;
  - the moss loop, 33 MB;
  - the worker's buffers, 78 MB;
  - malloc, about 80 MB.
- **Ending the worker** returns about 790 MB at once (*verified*, 2 runs). A restart
  takes 6.1-6.6 s on this PC and 25-30 s on the stand-in.

The owner's targets: under 15 s, ideally a few seconds; and no tab that holds about
1 GB. Live making cannot reach them on phones for most stones.

**Choices:**
- **Phones show a library of stones drawn ahead of time.**
  - Size: 1,000 per family (owner).
  - Built with `web/tools/build_library.py`: `app_stone.make` run natively with the
    browser's settings, so a library stone is the stone a desktop draws from its number.
  - On a touch device that cannot hover, the workbench never starts the stone maker
    (`maker/library.ts`). A quiet note says the stones are drawn ahead of time, and that
    a desktop draws any number.
  - Pictures are WebP, 8-26 KB each; about 60 MB for the whole library (*estimated*
    from samples).
- **Desktop:** the stone maker ends after 60 s idle, or on leaving the workbench. The
  next stone waits for a restart, about 6 s, which the hover warm-up mostly hides.
  This supersedes the 2026-12-06 "no restart" choice (s.9).
- **Kept:** compiled start-up; the desktop-only glow of the workbench dial; memory
  snapshots unmerged.
- **agatesim ADR 0098** (owner-approved edit) defers `scipy.integrate`, `scipy.sparse`
  and the version lookup. With stand-ins, that saved about 2.4 s of a phone-speed
  start (*plausible* until measured in the browser).
- **numpy's unused parts at start-up** (2026-12-07 night; the cost agatesim ADR 0098
  left to Nodule, so no agatesim change). scipy's array-API shim copies every public
  name of numpy, which imports `numpy.testing`, `f2py`, `ma`, `polynomial` and others
  that start-up does not need. `app_stone.py` hides them from numpy's name list only while the
  shim loads; numpy still imports any of them on first use.
  - *Measured* (desktop Chrome, first stone a103-02, 3 warm runs each,
    runs/phone-perf-2026-12-07/shim): imports 2.07-2.11 s instead of 2.54-2.59 s; the
    first stone 17.95-18.04 s instead of 18.33-18.50 s; the same picture.
  - *Measured* natively: six stones (a1-10, a103-04, a103-05, a104-04, t101-02, f0-05)
    give the same pixels with and without it. Of the hidden parts only `numpy.ma` is
    imported later, while a stone is made.
  - *Measured* on the phone stand-in (Chrome throttled 4x, Python on the page thread
    as in the profile above, its import timer on; 2 runs each): imports 9.15-9.58 s
    with it, 11.26-11.39 s with the shim loaded whole first. In the app's worker the
    throttle does not take, so the worker itself is not measured.
  - The net gain to a first stone is smaller than the imports' gain: `numpy.ma` then
    loads while the stone is made (about 0.3 s on the stand-in, from the profile). On
    the desktop the first stone came 0.3-0.4 s sooner for 0.47 s less of imports.
- **The library without recipe text** (owner, 2026-12-08 morning). Each record held its
  stone's full recipe (`recipe_json`), which the app never reads: 184 of the library's
  236 MB. The served records now leave it out (`build_library.py` drops it; the
  existing 3,000 records were rewritten, no picture redrawn but the 19 thunder eggs
  that lost their plumes, ADR 0018 s.13). The library is now 59.9 MB in 6,003 files,
  and the built app 123 MB in 6,291 files (it was about 315 MB). A desktop still draws
  any stone's recipe from its number. The full old library, recipes and the 19 old
  pictures included, is kept outside the app's files, in the local, untracked
  `runs/library-full-2026-12-08/` (with the 19 redrawn stones' new recipes).
  `MadeStone.recipe_json` is optional in the app's types.

## 12. The first release: the audit and the owner's choices (2026-12-09)

A release-readiness audit of the built app (2026-12-08 night;
`runs/release-audit-2026-12-08/REPORT.md`, local) found 3 blockers and 11 items worth
fixing. The owner, 2026-12-09: fix the blockers, then all the items, and chose:

- **A. Host: GitHub Pages**, from a deploy branch *replaced* (not appended) at each
  release: the built files (about 123 MB, assets built locally because CI has no GPU)
  would otherwise grow the repository with every re-render. The app works under the
  sub-path `/nodule/` (verified). Absolute sharing URLs default to
  `https://lbillings-pixel.github.io/nodule/` (`siteUrl()` in `web/vite.config.ts`).
  The push is asked for first (publishing).
- **B. Pyodide stays on jsDelivr** (self-hosting would add about 28 MB); About no longer
  says "Nothing leaves it": it says what the first stone fetches, from where, that the
  requests show servers the visitor's address, and that Nodule itself keeps no
  accounts and collects nothing.
- **C. Name and mark kept:** "Nodule" and the five-ring emblem.
- **D. 3D views for the cabinet stones that had none.** 10 of the 14 built; the other 4
  are thunder eggs, which `build_volume.py` does not draw in 3D (the volume holds the
  agate star without its rock egg). Their pages now say so instead of "not built yet".
  A thunder-egg volume with its host rock is open work.
- **E. The owner's verdict on the 3D view against the renders** (section 6, rule 3):
  still to record. A sheet of 9 stones (render; 3D at the render's cut; 2 mm off it, in
  the stand-in colours; closed) is in `runs/overnight-2026-12-09/e-sheet.png` (local).
  An apparent fault checked while making it, and *not* a fault: seen from above, the
  opened halves' lower edges look cut flat. The view draws every point of the cut
  plane that lies inside the stone (*certain* from the code: `march()` draws the face
  wherever the ray meets the plane inside the box with occupancy over 0.5, and the
  stone lies wholly in its box). *Verified* on A103-02: no undrawn pixel lies inside
  the stone (pitch 0.3); the lowest 5 % of the outline spans 0.42-0.47 of its width at
  four views, as an ellipse would (0.44), where a lost strip would give far more; the
  stored slice is symmetric top to bottom. Why it reads flat is *plausible* only: from
  above, the skin shows above the face and none below, and the level floor bands run
  along the lower edge.
- **F. A real-phone test** with the owner once the app is hosted.

The blockers (2026-12-09 day) and the items (2026-12-09 night) as built, in a dozen
local commits (some carry several items): phones never warm the maker; 3D edges anti-aliased analytically (never
`fwidth`: it stalled a first load 35 s), resolution steps down on slow frames; a still
picture when WebGL fails; saved pictures carry the drawn label in their pixels (PNG);
the generator zip holds only what a stone can reach (identical stones, half the
download); plain-word failures with a stall watch (10 minutes with no bytes arriving; the
longest silence measured on a 3 Mbit/s cold start was 29 s, one whole package); keyboard and focus fixes and AA
contrast; scoped and pruned service-worker caches with a "new version" offer; sharing
tags, a share image labelled as drawn, a web manifest; a footer reaching About and
credits on phones; dev flags local only.

## 13. Stones with no husk show themselves outside (owner, 2026-12-10)

Before the first push and publish, the owner: jaspers and puddingstones are not nodules
as such; they form in flat beds or as conglomerates and have no husk or rind, so their
inner qualities should show on the outside in the 3D view, not a plain drab skin
(the owner's statement of the geology, recorded as their choice, not a sourced claim).
On the first sheet (`runs/overnight-2026-12-09/skin-sheet.png`) the owner chose:
wear 0.5 as the default; banded jasper gets its rind back; carnelian, sard and
chalcedony pebbles show their colour through a frosted skin; and jaspers and
puddingstones other than banded jasper take rounded shapes, no lobes (s.14).

As built (local), `skinKind()` (`web/src/data/catalogue.ts`), from the recipe summary:
- **worn:** jaspers (plain, brecciated) and puddingstones. The outside is the volume's
  colour two voxels in, worn to an unpolished finish (paler, duller, finely pitted;
  strength 0.5, *effective*, by eye), lit as matte.
- **frosted:** carnelian, sard and plain chalcedony *pebbles*: their colour from deeper
  in (translucent stone), under a thin veil (*effective*, by eye).
- **rind:** everything else: agates, thunder eggs, banded jasper (wall or flat bands),
  and chalcedony or carnelian in other outlines (asked: `skin-sheet-2.png` shows T0-01
  and T0-02 frosted as the option).
The stand-in colours run off the renders (an orange carnelian's are pale grey-pink), so
an own outside is toned to its render: per channel, the render's mean over the
stand-ins' mean at the cut slice's solid voxels, in linear light (`toneGain`,
*effective*). Notes read "outside: its own colours, worn (or frosted) finish
illustrated". Tests carry agates, a thunder egg, banded jasper and non-pebble
chalcedony and carnelian as controls. *Verified:* rind stones unchanged to the pixel;
cold first frame 2.7 s against 2.6 s before (one run 3.2 s): a branch, or a noise call
of its own, each cost 0.7-1.5 s of shader compile, so the shader blends and reuses.
Sheet: `runs/overnight-2026-12-09/skin-sheet-2.png` (local).
*Later (owner, 2026-12-10):* frosted for these stone types in every outline, not only
pebbles (T0-01, T0-02 now frosted). The rule keys on the type's name, which always
follows a shade ("deep red carnelian"), so carnelian-coloured agates (A102-08, A103-06)
keep the rind; tests carry them as controls.

## 14. Bedded stones are rounded (owner, 2026-12-10)

Jasper, brecciated jasper and puddingstone take rounded shapes, no lobes; banded jasper
keeps the nodule outlines. This supersedes ADR 0023 choice 2 ("jasper in nodule
outlines") for those kinds. As built: `ROUNDED_KINDS` (`nodule.variety.types`); a
vesicle of these kinds is always the round preset and an irregular one is drawn as a
round vesicle with the same draws (`solid_for(rounded=True)`), so each stone keeps its
colours and pieces; what follows the shape (the cut, mottle scale, roughness) changes
with it. *Verified* by comparing every recipe the app shows (the 2,000 phone-library
type stones and the cabinet's 14) before and after: 483 changed, all of these three
kinds; no other kind changed (control; also `tests/test_rounded_types.py`, banded jasper
as the control). Rebuilt (owner's go; 25.5 min, mostly the F0-05 render, 615 s): the 3 cabinet stones that changed
(T2-10, F0-11, F0-05: renders, polish masks, volumes), 480 library pictures. The old
renders, volumes and pictures are kept in `runs/shapes-2026-12-10/` (local). *Verified* after
the rebuild: browser = native to the pixel on F0-05, T2-10 and a library stone
(f7426470-05); a stone page reads "Outline: Rounded" for these kinds.
*Later (owner, 2026-12-10): plain ovals.* A prolate stone of these kinds is a plain oval,
not an almond: an ellipsoid with the almond preset's proportions (`effective`; 1 : 0.43 :
0.43, measured 59.5 x 25.6 x 25.7 mm against the almond's 58.2 x 25 x 24.9 at 60 mm),
drawn as a 3D cavity in nodule (`lumps.oval_solid`; agatesim has no elongated ellipsoid
preset, so no agatesim change) on a 64-node grid (the lumps' 128 made agatesim's first
distance pass 2.4 s, and the browser's build 6.4 s against 0.3 s for the round preset; 64
gives 0.6 s natively, the same outline to 0.1 mm, depth 12.0 mm against 12.45), with the
stone's own size, turn and tilt draws. Banded
jasper and the chalcedony types keep their almonds (control in
`tests/test_rounded_types.py`). The recipe keeps its prolate outline; the stone page
reads "Outline: Oval". 322 of the 2,014 shown recipes change (129 puddingstone, 125
brecciated jasper, 68 jasper), two in the cabinet (T0-03, F0-03); rebuilt with the
owner's go (renders, polish masks, volumes, 320 library pictures; almond files in
`runs/shapes-2026-12-10/oval-*-old`, the first 128-grid pass in `oval128-*-old`, local).

## 15. Rinds vary, and windows show (owner, 2026-12-10)

The owner asked for windows and more pitting, patina and texture variety on a portion
of the nodules. As built (3D view only; `rindLook()`, `web/src/data/catalogue.ts`),
fixed by the stone's number: pits light (2 in 5), as before (7 in 20) or heavy (1 in 4);
texture scale 0.6-1.6; a patina on about half (dark varnish 1 in 4, pale crust 3 in 20,
rust 1 in 10), each in patches. A window only where the recipe has one, so the 3D view
agrees with the render; there the stone's own colour shows, frosted and darker. All
*effective*, by eye. Neutral settings give the earlier rind to the pixel (*verified*).
Sheet: `runs/shapes-2026-12-10/rind-sheet.png` (local).
*Later (owner, 2026-12-10): more variety, from reference photos.* The reference set: the
25 photos of whole agates already in the licensed reference library (agatesim
references, labelled "rough"; mostly Lake Superior beach stones, so lava nodules are
under-represented) and the private set's notes (lessons only). Seen there: thick,
granular rusty crusts; stones worn through to their bands under a soft sheen, with pocks;
a crust cap on one side; sparkly crystalline crusts; specked crusts; bubbly (botryoidal)
outsides. As built (`rindLook`, the shader's worn-through blend; all *effective*, by
eye), drawn after the earlier draws so those stay as they were (*verified* against the
earlier code on the cabinet and 500 more ids):
- **Style by what the recipe says of the rind** (shares of crust / partly worn / mostly
  worn): a thick shell 0.8 / 0.2 / 0; a thin rim 0.45 / 0.35 / 0.2; an irregular sediment
  stone 0.6 / 0.3 / 0.1; a pebble 0.1 / 0.3 / 0.6; thunder eggs and banded jasper (the
  owner gave it its rind back) always a crust.
- A limit: a worn-through outside is an illustration; the render's cut face still shows
  the recipe's rind ring at its edge (A102-08, mostly worn, is the plainest case).
- **Worn through:** where the stain noise, leaning to one side on half the partly worn
  stones (a crust cap), passes a threshold, the rind is gone and the agate's own colours
  show, sampled deeper the further from the rind's edge, so its bands run as contours
  parallel to the edge; where that reaches a hollow centre the outer layer shows. A
  darker line at the edge, a soft sheen, pocks.
- **Crusts:** relief 0.2-0.6 (0.35 before); sparkle on 15 % of crust-bearing stones;
  specks (green-grey, white or rust) on a quarter. An "echo" rind now takes its muted
  colour from the stone's colour class (`nodule.rind.ECHO`; it showed one grey before);
  a stone whose recipe names no rind colour draws a crust colour (rusty, grey, cream,
  green-black).
- *Measured:* worn and frosted stones unchanged but for blend rounding (T0-01: 0.01 % of
  pixels, at most 2 levels; T2-10 shot idle: 0.014 %, 2 pixels by more than 3 levels,
  at most 27). Cold 3D load, longest frame on a fresh browser profile, 3.06-3.28 s
  (mean 3.12, 7 runs) against 2.88-3.00 s (mean 2.95, 6 runs) before: +0.18 s. A second
  volume fetch had cost +0.5 s, so a worn stone takes its one deep sample at the ground
  depth instead (`runs/shapes-2026-12-10/ffplan.py`).
- Not built: bubbly outsides (they would need noise of their own: 0.7-1.5 s of shader
  compile). Sheet: `runs/shapes-2026-12-10/style-sheet.png` (local).

*Later (owner, 2026-12-10): broaden the references (too much Lake Superior); fire agate
not needed; autonomy preferred.* Wikimedia Commons was searched and crawled (61
agate, geode, amygdale and nodule categories; 722 candidates, thumbnails kept locally
with title, page, author and licence in `runs/rind-refs-2026-12-10/`, never committed).
Claude tagged by eye, from thumbnails, every stone whose outside shows: 72 stones in
130 photos, all openly licensed (CC BY / BY-SA, public domain, CC0). Dropped after a
second look: amethyst "cathedral" outsides (even, dark, perhaps cement-backed or
painted), thunder-egg-like stones, and sediment nodules that are not silica (ironstone,
siderite, limonite, aragonite). All counts are *effective*: what people chose to
photograph, not rates in nature.

| setting | stones | crust or broken open | partly worn | mostly worn |
|---|---|---|---|---|
| lava, dug or in its rock | 46 | 44 | 1 | 1 |
| sediment, dug or in its rock | 10 | 10 | 0 | 0 |
| stream | 10 | 2 | 6 | 2 |
| beach or glacial | 6 | 1 | 1 | 4 |

Locality spread: 22 unknown, Black Hills 8, Lake Superior 4, Czechia, Germany, Brazil or
Uruguay 3 each, about 20 other places (India, Botswana, Poland, Slovakia, Scotland, Iraq, Iran,
Norway, Mexico, Morocco, Argentina, South Africa, the Urals, Estonia, Italy, Keokuk-type
geodes). Before, about 4 in 5 of the stones seen were Lake Superior. As built
(`rindLook`; 3D view only; the recipe's rind colours, widths and window rate unchanged):
- **Style shares.** A recipe does not say where a stone was found, so a rim stone mixes
  the dug and loose rates, *assuming* two in three are dug: 0.7 / 0.16 / 0.14 (was
  0.45 / 0.35 / 0.2). Shell 0.85 / 0.15 / 0; sediment 0.8 / 0.15 / 0.05. Pebbles keep
  0.1 / 0.3 / 0.6: 12 of the 16 loose stones come from two places, too narrow to move
  them. Eggs always a crust.
- **Crust colours** where the recipe names none, by the references' shares (of 72): tan
  20, brown 12, cream 10, grey 9, rust 9, dark 8, grey-green 3, white 1 (was rusty,
  grey, cream, green-black).
- **Crust texture** (granular 32, smooth 7, pitted 5 of the 44 lava stones with a whole
  skin): granular 0.7, smooth 0.15, pitted 0.15. Each sets the texture scale, relief
  and pits within its own range (heavy pits only on pitted crusts), and is drawn from the
  stone's number alone. This replaces the earlier pits, scale and relief draws, so
  those change on every rind stone but thunder eggs and banded jasper, which keep the
  earlier draws (none are among the references). Patina and seed are as before on every
  stone (*verified*, 12,000 looks against the earlier code); where a stone keeps its style
  (91 %), cap, sparkle and specks are too; where its style changed, they shift.
- **Not built: knobby (botryoidal) crusts**, seen on 6 of the 10 sediment stones. Tried:
  the shader's noise at a coarse scale gives soft blotches, not knobs; knobs would need
  noise of their own (compile cost, as for the bubbly outsides above).
- *Measured:* uniforms only, no shader change, so no new compile time. T0-05 (a thunder
  egg) renders as before but for blend rounding (0.006 % of pixels, at most 7 levels).
  Tests: 72 web tests pass, with controls: eggs keep the earlier draws; the texture does
  not follow the recipe's rind words. Of the cabinet's 21 rind stones only A102-05
  changed style (partly worn to crust); the rest changed crust colour and texture. Sheet: `runs/rind-refs-2026-12-10/look-sheet.jpg` (local; the 21
  rind stones of the cabinet, before and after).

*Later (owner, 2026-12-10): A102-05 looked better worn; wear two or three more cabinet
stones like it. The owner's own photos of nodule outsides (private; lessons only) are
weighed a bit higher than the other references, without superseding them, with close
attention to surface texture and its variation.* Lessons, by eye and by measurement
against a white ground: crust colours run to olive, ochre yellow and dark olive-grey; a
fine light-and-dark grain everywhere, like sandpaper, with only soft broad variation;
pale rings round some pits; one part of a stone rougher or darker than another;
blue-black stains. Local contrast (the 10th to 90th percentile spread of log luminance
over a blur of 1/60 of the stone) is 0.32-0.85 in the photos (relief shadows included)
against 0.08-0.16 in the earlier renders of crusts. As built (`rindLook` and the
shader's crust; all *effective*):
- **Rim shares 0.65 / 0.2 / 0.15** (crust / partly / mostly worn): the owner's choice,
  3 to 4 in 10 newly made thin-rimmed stones worn (0.4 / 0.4 / 0.2, 6 in 10, was tried
  and set aside; the two-in-three assumption is dropped). In the cabinet A102-05 is
  partly worn again under these shares, and A102-04 and A103-02 are pinned partly worn
  (`CABINET_STYLES`, the owner's choice).
- **A centre seldom shows** on an unpolished stone (the owner). A thin (prolate) stone
  with a centre, partly worn, is ground only 10 voxels deep (its outer bands; it was up
  to 21) and in smaller patches (threshold +0.12, cap halved): A102-04 showed a large
  patch of its amethyst centre. Tried and set aside: the same limit on every stone with a
  centre; flat worn faces then cut thin bands at a grazing angle and drew dense
  fingerprint rings, and mostly worn stones lost their colours.
- **Small windows (chips)** on 1 in 5 rind stones (own stream; never thunder eggs, nor
  beside a recipe window, where their edges drew white squiggles): a few small spots
  where the crust is chipped, the stone's own colour showing, frosted and dark, under a
  pale broken edge; from the bump's high tail where the stain is high (no noise of its
  own). 3D view only, like the crust: the render's recipe windows (1 in 12-15, the owner's
  earlier choice) are unchanged. Effective, by eye (the owner's photos, lessons only).
- **Colours:** one in seven stones that draw a crust colour takes one of the owner's
  photos' colours (olive half the time, ochre yellow or dark olive-grey a quarter each),
  from a stream of its own, so the others keep the colour drawn before. No cabinet stone
  draws one (their rinds are named or echo the stone). A blue-black stain joins the
  patinas (half of the dark varnish's share; shares otherwise unchanged).
- **Textures:** granular 0.62, smooth 0.13, pitted 0.25 (more pitted, after the owner's
  photos); pitted crusts' pits 0.6-0.75 deep (were 0.75-0.9: black dots at full size).
- **Grain** (shader `rindGrain`, from its own stream of the stone's number, so no other
  draw shifts): a coarse grain (the bump) kept soft, and a fine grain from one octave of
  value noise of its own, finer than any noise before; the bump-scale grain alone read
  as marbling, not sand (tried). Pale rings inside the larger pits on about 3 in 10
  stones (never smooth ones); zones from the stain noise on about half, which soften
  pits and grain in part of a stone, never deepen them. Neutral for thunder eggs and
  banded jasper, and for every stone without a husk.
- *Measured:* local contrast of the crusts now 0.14-0.41 (smooth crusts lowest; 0.08-0.16
  before). T0-01 (worn), T2-10 (frosted) and T0-05 (thunder egg) render as before but for
  blend rounding (at most 0.04 % of pixels). Cold 3D load, longest frame on a fresh
  browser profile, alternating builds, 7 runs each: 3.27-3.35 s (mean 3.31) against
  3.02-3.17 s (mean 3.09) before the grain: +0.22 s, of which the fine noise is about
  0.13 s and the windows about 0.03 s. Tests: 77 web tests pass, with controls (eggs keep
  the neutral grain and get no windows; smooth crusts have no rings; a named rind draws
  no colour; a round stone with a centre keeps the full depth; no windows beside a
  recipe window). Sheets (local, renders only): `runs/rind-refs-2026-12-10/look-sheet-3.jpg`,
  `look-close-3.jpg`.

## Consequences

- Work order (owner's choices, section 8): the app's first release in TypeScript, built
  in steps and shown by pictures, including in-browser quick-preview stones (speed work
  first: the owner's order, 2026-12-06); the desktop version with full
  renders later; photo reading in a later release (section 10).
- Every stone in the app is labelled as drawn; any photo reading shows its measured
  record; nothing in the app is offered as evidence of how a stone formed (ADR 0002).
