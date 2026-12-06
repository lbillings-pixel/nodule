# 24. Feature freeze, and the app: its shape, its photo reader, its platform

- Status: **proposed** (Claude, the night of 2026-12-06, under the owner's autonomy grant).
  Nothing here is decided until the owner chooses; each section ends in options with
  Claude's recommendation. A working prototype (section 7) exists only to show the
  options; it is reversible and was not pushed.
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
  cannot generate new stones; first visit downloads the stones (about 2 MB each in 3D,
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
- **Fonts.** The prototype uses only fonts already on Windows. A public app should ship
  an open-licence typeface pairing (to download only with the owner's approval).
- **The app's name and mark.** The prototype uses "Nodule" and a five-ring emblem.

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

## Consequences

- On the owner's choices this ADR is amended to accepted, and the work order follows:
  the reader measure (if R1), then the app build in steps, each shown by pictures.
- Every stone in the app is labelled as drawn; any photo reading shows its measured
  record; nothing in the app is offered as evidence of how a stone formed (ADR 0002).
