# 27. The thunder egg's host ball

- Status: **proposed**. The owner chose the look on 2026-12-10 (look sheet 3, all on
  Claude's recommendations; s.3). Values, cost and the build are open (s.5, s.6).
- Date: 2026-12-10
- Builds on: [ADR 0026](0026-more-3d-before-publishing.md) s.5 (part D), ADR 0018 (thunder
  eggs: s.20-22 the 3D stars; the rind amendment of 2026-11-16, which deferred the egg's
  outer skin "until that surface is modelled"), [ADR 0002](0002-founding-nodule.md)

## Context

A thunder egg is drawn today as its agate star alone; its cut face fills the frame with
rhyolite host, and it has no 3D view, because the volume would hold the star without its
rock egg (ADR 0026 s.1). Part D models the egg itself: a ball of spherulitic rhyolite
round the star, seen on cut faces and in the 3D view.

## 1. What the sources say

Read 2026-12-10; table, grades and gaps in the local reading note
(notes/part-d-reading.md). Eye estimates are Claude's, from published figures.

- A thunder egg is a lithophysa: a spherulite with a cavity; the host glass weathers to
  clay and frees the ball [@ross1941, p. 731; @breitkreuz2013, p. 7; @staples1965, p. 203]
  (*verified*, observed).
- Shape: spherical, ellipsoidal or oblate, flattened along foliation or bedding, which the
  lens's long axis also follows [@staples1965, p. 196; @kile2002, p. 254;
  @aragon2006, p. 348; @breitkreuz2013, p. 11] (*verified*).
- Outside: smooth, warty, cauliflower-like or ribbed; ribs "related to the apexes of the
  star"; small bumps at the star's points [@staples1965, pp. 196-197; @ross1941, p. 731;
  @breitkreuz2013, Fig. 5; @kile2002, p. 254] (*verified* as observed; the rib-to-star
  link *plausible*, no spacing or height given).
- Core to ball: the star's longest extent on a cut is typically about 0.6-0.85 of the
  ball's (range 0.1-0.9; about 27 published cuts from Egypt, Saxony, Colorado, Oregon,
  Patagonia; the owner's thunderegg-1 about 0.75) [@breitkreuz2013, Figs. 4, 6;
  @goetze2024, Fig. 2; @kile2002, Fig. 5; @aragon2006, Fig. 2; @staples1965, Figs. 1-2]
  (*plausible*: eye estimates of selected specimens, not a distribution).
- Shell: usually brown; also red-brown, tan, cream, pink, grey, with green tints; white
  phenocryst specks; radial fibres of feldspar and cristobalite [@staples1965, pp. 199,
  203; @kile2002, p. 255; @aragon2006, p. 349; @breitkreuz2013, Figs. 4-6] (*verified*
  per locality). Whether the shell is one split spherulite or many intergrown ones the
  sources disagree [@aragon2006, p. 349; @staples1965, p. 203]; the look does not depend
  on it.
- Outer skin: a pale skin about 1-4 mm on about half of one set of cut eggs (eye,
  [@breitkreuz2013, Fig. 4]); a thin porous smectite zone [@kile2002, p. 254]; adhering
  pitchstone [@goetze2024, p. 30] (*plausible*; no source gives a thickness statistic or a
  rate).

Procedural results here are pictures, never evidence for how a thunder egg forms (ADR 0002).

## 2. The model (prototype, runs/part-d-2026-12-10/tools/ballsheet.py)

All values `effective`.
- The ball is a knobby oblate spheroid joined smoothly to the star swollen by a tip
  thickness, so the shell is never thinner than that at an arm's end and bulges broadly
  where an arm nears the rim (the bumps at the star's points; the coupling's source:
  [@ross1941, p. 731], [@staples1965, Fig. 2B]). Defined in world mm and sampled on any
  plane, so previews, full faces and the 3D view agree.
- The star's distance is taken from a 1 mm world grid of its inside (the cavity's own
  `level` is exact only within about 1.25 mm of its wall); the grid covers the whole ball
  and the blend's reach (a shorter grid left a crease on the ball, sheet 3).
- Flattened along the star's thinnest direction (the papers tie the flattening to the
  foliation that the lens follows).
- Core/ball drawn on the star's 3D extent, 0.72-0.95, which gave 0.72-0.81 on the four
  cabinet faces; the shell's tip thickness 2-4 mm; flattening 0.78-1.0; knobs 3.5 % of
  the radius.
- The ball's draws come from its own stream keyed on the recipe's seed, so no existing
  draw moves.

## 3. The owner's choices (2026-12-10, look sheet 3; sheet 4 the crease fix)

1. A cut face shows the ball on the background, not host filling the frame.
2. A thin pale skin (about 1-3 mm) on about half the eggs.
3. Shell look D: each egg its own shell colour (seven by eye from the papers' figures),
   faint radial fibres, mottle, a darker zone round the core (the owner's thunderegg-1).
4. Outside: knobs and the broad bumps at the arms only; no ribs for now (ribs would be an
   assumption; a later sheet may try them on some eggs).

## 4. Where it lives

Nodule only: `Specimen.cut` already pads its window (`pad_mm`), and the 3D stack's bounds
and inside mask are nodule's. No agatesim change is expected.

## 5. Open before the build

- Shares of the seven shell colours, set on purpose ("usually brown": [@staples1965,
  p. 203]): **chosen** (owner, 2026-12-10, on Claude's proposal): brown 30 %, red-brown
  20 %, pink-brown (today's tint) 15 %, tan 15 %, grey-brown 10 %, cream 5 %,
  green-brown 5 % (`effective`; brown shades about two in three). Neither the shares nor
  the proposal come from a count in the sources.
- The ratio range checked on about 30 drawn eggs (lens and jagged included): **deferred**
  (owner, 2026-12-10). The draw stays 0.72-0.95 on the 3D extent, checked so far only on
  the four cabinet faces (0.72-0.81).
- Cost measured through the whole 3D stack on a slow egg (moss or dendrites), with the
  forecast checked. First rough figures (one middle slice of a103-04, core 67 mm, ball
  88 mm): at 192 voxels across the ball (as every other stone) about 9 M voxels and
  about 25 s of slices, the core 1.4x coarser than a bare star; keeping the bare star's
  voxel about 26 M voxels and 75 s. The star grid: 0.7 s, 78 MB peak.
  **Measured 2026-12-10** (runs/part-d-2026-12-10/tools/stackprobe.py; moss egg a100-04,
  ball 58 mm, 192 voxels across the ball, 234 slices; native CPU while the owner used the
  PC, so rough). As prototyped, the forecast was 333 s, most of it the rhyolite grains
  drawn on every pixel of each slice's square window. **Chosen** (owner, 2026-12-10, on
  Claude's options): option B, the ball's look drawn only on pixels its edge can show and
  no grains in the volume (a grain is 1-2 voxels at this size), with two trims: the
  stone evaluated only within 2 mm of the star (from the star grid), and the knobs
  computed only where they can change a drawn value. The trims were byte-exact on 8
  slices of a100-04 (a 1 mm-short star reach and a ball without knobs each change them:
  negative controls); exactness on lens, jagged and fractured eggs is checked in the
  build. Result: the ball adds about 15 s to the star's own 9 s (24 s of slices and
  assembly, forecast 28 s), 8.4 M voxels, peak working set 528 MB (the stone's growth;
  the stack adds about 120 MB), no ball voxel on the stack's edges (bounds 1.2 R and
  1.15 R; the build takes them from the ball's level). Browser time not yet measured.
  **Correction (same day):** Claude told the owner the saw's resting face keeps the
  grains. It does not today: the app's face is `preview_rgb`, flat host, cropped to the
  star; grains are drawn only on sheets and the render look (`sheet.dress`). Grains on
  the 2D face cost about 4 s a face (173 k shell pixels at 512 px across a 58 mm ball,
  native, under load); put back to the owner. **Chosen** (owner, 2026-12-10, option 3):
  try a faster grain routine first; under about 1 s a face, grains go on the egg faces.
  Probe (runs/part-d-2026-12-10/tools/fastgrains.py): each cell's grain drawn once and
  the exact shape test run only on points inside its bounding sphere gives the same
  hit, rel and ids as `rind.grains` on an egg face, random 3D points and the volcanic
  holes (a halved bound differs: negative control), in 0.31 s a face (was 3.95 s;
  13x; 3D points 7x, holes 4x). So **grains go on the egg faces**, and `rind.grains`
  is replaced by the faster one in the build (sheets and render looks unchanged, only
  faster); the volume keeps option B (no grains).
- The app's 3D outside: the egg branch of `rindLook` and `skinOf` give one fixed egg tint
  today; the shell colour and skin must reach the recipe summary, and one egg pushed
  through `volume3d` and opened in the viewer before that look is promised.
- The Monte Carlo faces: one egg's look and backlit faces rendered with its ball, timed;
  whether the shell is matte under the sheen rule (ADR 0025).
- Eggs drawn before this change (the phone library's pre-drawn eggs, eggs kept on
  devices): **redrawn** with their balls (owner, 2026-12-10). How kept eggs on a device
  are redrawn (on open, or on a 3D request) is settled in the build.
- Shared numbers: an egg's number redraws with its ball, not as first shared (the caveat
  of ADR 0026 s.6): **accepted** (owner, 2026-12-10).
- Baselines before `src` changes: each cabinet egg's cavity pixels at a fixed spacing,
  pad on and off (whole-face hashes change with the frame; cavity pixels must not).
- Negative controls: a ball that leaves an arm's tip thinner than the tip thickness must
  fail the shell check; a ball without the knobs must fail the knob-relief check.
- The prototype's hash noise is replaced by the project's world-coordinate noise.

## 6. The build (from 2026-12-10, sixth session)

- **Faster grains** in `rind.grains`, byte-equal to the per-point form kept in
  tests/test_rind.py (face, 3D points, holes; a half-wide bound differs). Face and framed
  hashes of a volcanic, a sediment, a rindless stone and a cabinet egg unchanged.
- **`Specimen.cut(only=...)`**: the trim's mask; equal to the full cut field for field
  on a stone, a mask leaving the rim out differs, a template point inside raises.
- **`nodule.eggball`**: the ball's draws are a recipe field (`StoneRecipe.ball`, only on
  thunder eggs), drawn last in `finish_stone` from a stream keyed on the stone's seed
  (spawn key `BALL_KEY`), so no other draw moves; the summary gains "shell <colour>[,
  skin <mm>]". An egg recipe without `ball` is one drawn before it (to be redrawn). The
  prototype's hash noise is replaced by `rind.value_noise` (world mm). The skin is drawn
  on half the eggs (the prototype gave every egg one).
- Checks, 3D-sampled (tests/test_eggball.py, cabinet egg a102-07; probe
  runs/part-d-2026-12-10/tools/ballcheck.py on the four cabinet eggs): the thinnest shell
  over the whole star 3.6-7.3 mm against tips of 3.1-3.5 mm (a bare spheroid just
  holding the star's box: 0.2-0.8 mm on three of four; the test's control drops the
  join); knob relief about 0.8 % of the radius (none without knobs). The ball's box is a
  proven bound (the union exceeds its larger part by at most BLEND R / 4): about 1.14 R
  from the centre, some 0.1 R loose; the bare spheroid's box misses ball points.
- Trims (`near_star` cut mask; `face_level`): byte-exact on 5 parallel planes of each of
  seven eggs (four cabinet, lens a104-11, jagged a101-08, cracked a100-04; the eggs'
  cracks carry no slip, so a slipped egg is untested); a 1 mm-short reach and a halved
  knob bound each differ on some planes (tools/trimcheck.py).
- A face with grains dresses in about 0.3 s (300 px across the ball).
- Look sheet 5 (runs/part-d-2026-12-10/look-sheet-5.png, from the build code): put to the
  owner, since the noise changed. The outside's colour now follows the egg: its skin
  where it has one, else its shell (sheet 4 mixed the two on every egg). **Accepted**
  (owner, 2026-12-10: "looks okay").
- **Chosen** (owner, 2026-12-10, on Claude's recommendation): the cut shell takes ADR
  0025's soft matte sheen (as cement and sand), rhyolite taking a duller polish than the
  agate (`effective`, by eye; both to be shown on one render before it is fixed).
- **Chosen** (owner, 2026-12-10, on Claude's recommendation): an egg kept on a device
  without its ball is redrawn when opened, with the usual progress, and kept anew.

## Consequences

- Eggs gain a 3D view and a framed face; their faces change (frame 1.2-1.4x wider, the
  star smaller in it).
- Egg links shared before the change redraw differently (accepted by the owner).
- Old eggs in the phone library and on devices are redrawn.
- The cabinet's four eggs are re-rendered.
