# 19. Rendering the variety layers

- Status: accepted (owner, 2026-11-09, after the decisions of section 6; built by
  Claude overnight with the owner's leave to choose the night's work). Option A2 of
  section 5 (air with refraction) was built in track A (s.12); track B built (s.13);
  track C, the red fix, probed and closed (s.14, 2026-11-20).
- Date: 2026-11-09
- Builds on: [ADR 0007](0007-renderer-cut-face-monte-carlo.md) (the GPU renderer and its
  growth-time grid), [ADR 0014](0014-optics-tuning-step-4-colour.md) (optics defaults, the iron
  floor), [ADR 0016](0016-renderer-materials-that-vary-with-place.md) (materials that
  vary along bands; the baked drift), [ADR 0018](0018-the-variety-gap-broad-mock-ups.md)
  (the variety layers).

## Context

ADR 0018 built its features as quick layers on agatesim's fields and judged them on
stand-in previews. Before any render (HANDOFF's warning), a check of the renderer
found it could show none of the variety stones:

1. **Outlines.** The GPU scene tested only sphere unions exactly; every variety stone
   is a rotated sphere union or a thunder-egg prism, so `pack` refused them all.
2. **Layers.** The grid held agatesim's growth time and the materials came from a
   per-step record, so mottle, rim and crack stains, crack fills, dust, quartz kept low
   in iron and white bands thinning inward never reached a render.
3. **Band roughness.** The grid read the growth model unwarped.
4. **Open cavities** (quartz-lined centres, a third of each sheet): refused, as the
   renderer has no void material.
5. **The stone record** was read through `Specimen.evaluate`, which now includes the
   layers; the record's own check refuses fields that vary within a growth step.

## Decision (built; proposed)

1. **Layers in two parts** (`nodule.specimen.Layers`): `per_step` changes what depends
   on the growth step alone (white fade by the step's own time `t_dep`, quartz iron);
   the call adds what varies from place to place. `Specimen.step_fields` /
   `restored_step_fields` give the first; `evaluate` gives both, as before.
2. **The record and the grid** read `step_fields` (through any warp), so each growth
   step keeps one material and band roughness reaches the render.
3. **Any outline:** for solids other than sphere unions the grid fill also bakes the
   solid's signed `level` at its nodes; the GPU reads it trilinearly for the inside
   test (`Scene.level`). Sphere unions keep the exact test (the old path, unchanged).
4. **Layers as absorption** (`nodule.render.layerbake`): the place-to-place part is
   baked, in the same pass as the grid fill, as the extra absorption (mm^-1, three
   channels) it gives at each node; the camera adds it to each sample's own and the
   majorant grows by its largest value (`Scene.absorb`). Absorption, not impurity, is
   averaged: nodes the layers touch are sampled at 2 x 2 x 2 sub-points with the
   layers at the sub-point spacing, because the optics' iron floor (ADR 0014 4l) would
   swallow a thin dust line whose impurity was averaged over a cell first (test).
5. **Close-ups:** the grid covers the view padded by the slab's depth (light wanders
   sideways about that far), so a 12 mm close-up at 0.03 mm fills a 16 mm window, not
   the whole stone.

**Tests** (tests/test_layers_gpu.py), each with a negative control: the level grid's
inside test against the solid (control: no level puts every point outside); the warped
growth time on the grid (control: the unwarped model differs); absorption averaged after
the floor (control: impurity averaged first loses the line); the bake acts only where
layers act (control: a stone without place-to-place layers bakes nothing); mottle
darkens a render where it lies and nowhere else (control: the same stone unlayered); the
fused bake equals the separate pass (control: no optics, no bake). All 562 earlier
tests still pass (sphere-union scenes and their images unchanged).

**Cost** (measured, stone 11 of sheet 1, 41 mm, band roughness): whole face at 0.1 mm
grid, 2 mm slab: fill + bake 48 s (88 s before the bake joined the fill), render
~2 s per 64 spp; 12 mm close-up at 0.03 mm: fill + bake 224 s (410 s before). Band
roughness costs about 7 x per node (its frame reads growth time 7 times).

## Limits

- **Scattering is not baked.** A clear-filled crack trace loses its iron but keeps its
  band's haze; translucency changes from place to place are not rendered (white fade,
  per step, is).
- **A pigment change** takes the new pigment's absorption at the point, at full weight.
- **The level grid** places the wall within a fraction of a grid cell (test: exact
  beyond 0.3 cells from the wall).

## 5. Options for the owner

**A. Open cavities** (quartz-lined stones cannot render).
A1: a dark absorbing stand-in material for the void, as the stand-in preview does
(cheap; the cavity reads as a black hole, which is how a lined geode's face often
photographs). A2: true air with refraction at the cavity's lining (right, but the
renderer's single-interface design needs a second interface: days of work).
*Recommended: A1 first, A2 only if the look asks for it.*

**B. Red stones render pale** (measured 2026-11-09, runs/variety-render-phi/). The
optics' hematite loading (`phi_iron_oxide` 4e-4, ADR 0014 4f) and iron floor (0.28, 4l)
were set on the n2-slice stone against its photos. Red variety stones render grey-brown:
mean face colour (sRGB, red minus blue) 15-19 against a deep red stand-in (stone 10,
carnelian: render 93/84/79, stand-in 135/58/45). The cause predates this ADR: stone 11
without layers or warp renders the same (122/113/102). **Tripling the loading darkens
without reddening** (red minus blue falls, 15 to 7 on stone 10), so more pigment is not
the fix. **Diagnosis** (same night, runs/variety-render-phi/): a homogeneous slab of the
band's own optics (hematite, impurity 0.4, 2 mm, black bottom) reflects red, R/B 1.7 to
3.7 at every translucency, so the material is red. Two things take the red away in the
render: (i) **the face's glare**: the dome adds its mirror reflection, F0 = 4.5 % white
(n 1.54), over body reflectance of only 1-3 % in translucent bands; removing it at the
same mean lightness raises red minus blue from 15 to 44 (stone 11) and 14 to 50 (stone
10). What is left reads dark brown-orange rather than red; (ii) **the bottom** matters
little: an air bottom instead of black, glare removed, raises red minus blue only from
28 to 34 (stone 11) and 34 to 37 (stone 10), so the rest of the gap to the stand-in's red
lies in the pigment's hue and darkness at this loading (untested). The glare comes from
the lighting chosen for the photo compare (ADR 0008 7c, ADR 0014), not from the pigment.

B1: keep (ADR 0014 is closed; the photo compare was matched under this lighting). B2
(dropped by the measurement): a stronger loading. B3: a **look preset** for the owner's
eye only, leaving the compare's settings alone: a light without the face's glare (as a
photographer's polariser or dark surround gives), shown beside the current render; then,
if red stones still read brown, a look at the pigment's hue (a separate question). B4: reopen ADR 0014's lighting against the
library's red-agate photos. *Recommended: B3*, cheap (a render setting, no new
physics), and it keeps the closed calibration intact.

## 6. The owner's decisions (2026-11-09)

The owner found every render washed out, not only the red stones: structure built in
the model no longer showed. A look sheet (runs/look-sheet/: four stones and a close-up;
as now, no face glare, no glare plus a display curve, a backlit 3 mm slice) was shown.

1. **B3 accepted: the owner's look.** Renders for the eye leave out the face's mirror
   reflection (`camera.render(glare=False)`, as a polariser or dark surround gives) and
   are exposed so the face's mean lightness equals the photo compare's
   (`Rendering.look`, `cutface.look_exposure`). The compare's renderings are unchanged.
2. **Backlit slices as a second view** (the owner's idea): a 3 mm slice (owner's
   choice of 3-4 mm) on a light box (L3, ADR 0007 7b, the existing back light), at one
   fixed exposure (3.0, `effective`) for every stone so slices differ in how much light
   they pass. Rendered on the look's grid fill (`CutRenderer.on`): no second fill.
3. **The display curve is dropped** (it warmed the host to orange more than it helped).
4. **Carnelian was too opaque** (owner's judgement; no photo test wanted). Two sweeps on
   stone 10 (runs/carnelian-sweep/): less pigment alone turns the slice tan and the look
   olive-grey, not lighter red; lowering hematite's red absorption as well gives
   carnelian red-orange (median red transmission of the slice 2.3 % -> 12 %). Owner's pick:
   **hematite pigment k(650 nm) = 0.05 (source 0.2) and carnelian loading x 0.5**
   (`varietyrender.optics_for`; `OpticsTable.hematite_red_k`), both `effective`; the k
   *plausible* since s.14 (was *speculative*), the loading still *speculative* (not
   examined). The reason first given here (the red
   channel sits beside hematite's 682 nm band, and red light passes through a window
   between its bands) was tested and is **withdrawn** (s.14): neither hematite's measured
   k nor red agate's spectra show such a window. What supports the pick instead: measured
   values of hematite's red absorption disagree about sixfold, and 0.05 lies at their low
   end (s.14). Only the HEMATITE pigment takes it (carnelian, one iron palette); the IRON
   pigment of the photo compare keeps the source's k, so ADR 0014's calibration stands.
   The fuller fix (several wavelengths per channel) was probed and closed (s.14).
5. **A grey bottom for the look** (owner's pick after runs/grey-bottom/, 2026-11-09).
   Over the black bottom, clear quartz centres rendered black (seed 1, stones 1 and 6):
   light passing through them was lost. The look's slab (2 mm) now ends in an
   index-matched Lambertian reflector of albedo **0.15**, neutral (`Rendering.look`,
   `cutface.LOOK_BOTTOM_ALBEDO`; kernel: a nonzero `bottom_albedo` with
   `Flag.BLACK_BOTTOM`, dome only, as no next-event estimation reaches the bottom),
   `effective`: a stand-in for whatever lies below the face, not a measured rock.
   Trial: black, grey 0.15, grey 0.35 and a warm rock tint (0.33, 0.29, 0.24) on stones
   1, 5, 6 and 7. Any grey lit the quartz centres; at 0.35 the lightness matching washed
   out fine bands (stone 5) and clear zones (stone 1); 0.15 kept them. The warm tint
   looked like the grey; iron-stained stone 7 barely changed. Look renders take ~1.5x
   longer (paths return from the bottom). The photo compare keeps the black bottom
   (ADR 0014). Tests: the matte bottom matches a closed form for a pure absorber (with
   internal reflections at the face), per channel; the black bottom fails the same check
   (negative control); refusals without the black-bottom flag or the dome.
6. **A highlight roll-off for backlit slices** (owner's pick after runs/backlit-rolloff/,
   2026-11-09). At the fixed exposure 3.0, clear neutral slices blew out: 45 % of stone
   1's face and 15 % of stone 8's at full white. The backlit view now passes values
   through a shoulder (`camera.rolloff`, `varietyrender.BACKLIT_KNEE`): unchanged up to
   a **knee of 0.6**, then compressed so the bare light box (transmittance 1) is exactly
   white, slope 1 at the knee; `effective`, a display choice, not optics. The exposure
   stays one value for every stone. Carnelian's median colour is unchanged (stone 10),
   only its brightest glow softens; stone 1's near-white share (all channels >= 245)
   falls from 40 % to 6 %. Clear quartz itself stays pale and flat: it passes nearly
   all the light, so there is no hidden detail to recover. Bright bands get their
   shading back, though bands passing 40-90 % of the light span only grey levels
   239-254. Trial: knee 0.6 and 0.8 per channel, and 0.4 per channel or on the brightest
   channel (keeps hue); 0.4 greyed the whites. Only the variety backlit view uses it;
   the photo compare's L3 renders and the look are unchanged. Tests: below the knee
   unchanged, light box white, smooth and rising; bright bands stay distinct and not
   white, while plain clipping fails the same check (negative control); refused for
   the dome and for exposures that cannot exceed white.

7. **Open cavities, option A1** (owner's order of work, 2026-11-09; look sheet
   runs/void-look/, owner: "cavity looks right"). A void point (agatesim phase VOID, no growth time: an open cavity or a
   hollow crystal) fills no growth step: the record leaves it out
   (`record.void_points`) instead of refusing the stone; any other unfilled point is
   still refused. The grid fill marks void nodes (`GrowthGrid.void`) and gives each the
   growth time of its nearest filled node (`tgrid.fill_void`), the cavity's lining, so
   the camera reads the lining's material there; a stand-in absorption is added at the
   void nodes to the layers' absorption grid (`scene.with_void`), every channel alike,
   placed within a grid cell (trilinear). `Rendering.void_mua`, `effective`:
   **10 mm^-1 under the dome** (`cutface.VOID_MUA`; over the clear quartz lining, mus
   0.05, an albedo under 1 %: the cavity reads dark, as the stand-in preview and a
   lined geode's face often photograph), **0 under the back light** (the slice's hole
   passes the light box, through the lining's clear material). Not air: no refraction
   at the lining (A2). The void's absorption joins the majorant (bands' largest mu_t
   ~16-28 mm^-1), so stones with a cavity render somewhat slower. The look's lightness
   and the noise are measured over the face without the void, so a dark cavity does
   not brighten the rest. The backlit view on the look's fill swaps only the absorption
   grid (one more scene upload). `varietyrender` no longer skips quartz-lined stones.
   Finding: on sheet 1 only stone 2's cut shows a clear cavity; stones 3, 4 and 9 are
   quartz-lined by recipe but their cuts show a tiny void or none. The owner put why
   low on the wait list.
   Tests (tests/test_void.py), each with a negative control: the void fill takes the
   lining's t (the edge fill alone leaves a cavity's middle at the first band); the
   absorption lands on void nodes only (none without a void or a stand-in); sheet 1's
   stone 2 fills its void with quartz-lining steps (control: its cut holds a void); its
   look renders the cavity dark (luminance 0.00 against 0.40 around it) and its slice
   bright (0.80 against 0.50), while the look without the stand-in shows it lit (0.33,
   the control); the backlit view on the look's fill equals one on its own fill, sample
   for sample. tests/test_materials.py: a void is left out, a non-void hole refused.

8. **Host rind and specks on the look, option B** (owner's pick, 2026-11-17; probe
   runs/rind-render-probe/, look sheet rind-render-sheet.png). The renderer has one
   host material (`OpticsTable.host`, a tan scatterer) for every stone, and draws
   neither rind nor specks (ADR 0018 s.16). Options probed on four existing renders
   (outlines matched the saved previews to the pixel, tubes stripped as the renders
   predate them):
   - A, the render's host kept, rind and specks at one scalar gain per stone (render
     host lightness / sheet host lightness): the gain was 3.4-7.2 on volcanic stones
     (render host sRGB ~140-200 against the sheet's basalt 68), so rinds glowed and
     basalt stayed tan. Rejected.
   - **B, the host redrawn** (`sheet.dressed_look`): host, specks and rind in the
     sheets' colours (`sheet.dress`, shared with `framed_rgb`), one gain for every
     stone (the sheet's values as displayed, `effective`), times the render's own
     grain there (pixel / the host's median); the rind's share of each edge pixel
     blended in linear light; agate clear of the rind kept as rendered. CPU, about
     2 s a stone. *Assumption*: no light passes between agate and rind (the render's
     own bleed into its host is kept only as grain).
   - Only on the look; never on the backlit slice (owner): its host is opaque black,
     so the slice is unchanged.
   - Room for the rind: `varietyrender` pads the cut by the rind's reach
     (`Specimen.cut(pad_mm=)`), so the frame no longer clips it (it did on seed 1
     stone 6's 3 mm shell). Sheets are unchanged (`framed_rgb` pads its own picture).
   Test (tests/test_rind.py): on a flat stand-in render, host pixels equal the sheet
   picture's to rounding, not the render's tan, and agate clear of the rind is kept.
9. **Tinted quartz centres and white needles** (work plan item 11, 2026-11-17; built,
   the owner's eye pending; look sheet from `runs/tint-probe/` and
   `runs/needle-grid-probe/`, local).
   - Cause of the grey amethyst: nothing in the renderer read the recipe's tint.
     `OpticsTable.quartz_tint_mua` now adds colour-centre absorption to quartz laid
     at or after `quartz_tint_from` (the first step after the early stage, so clear
     early crystals stay clear), its own material key so other quartz keeps its row.
     `varietyrender.QUARTZ_TINT_MUA` (`effective`, *plausible*): medium amethyst
     0.033, 0.079, 0.022 mm^-1 at 450, 550, 650 nm (a 6.2 mm Anahi slab, o-ray, from
     Rossman's Caltech spectra [@rossman-quartz2026], not peer-reviewed; a deep zone reads ~0.075, 0.165,
     0.07 off [@hassan1974, Fig. 3]); medium smoky 0.12, 0.093, 0.072 (a Saline Valley
     spectrum, same server, read off its plot; [@marshall1955] for a moderately
     coloured stone). Pale amethyst has no source. ADR 0014's grey absorber (0.13)
     stays on quartz; with it 1x reads mauve-grey and 2x purple-grey in the 3 mm look.
     Strength x TINT_STRENGTH: 2, the owner's pick (2026-11-17, after whole-face
     renders of sheet 1 stone 6 at 1x and 2x, `runs/item11-render/`); the owner kept
     the 0.05 mm needle grid too. Colour zoning (amethyst in r-sector growth zones) is
     not drawn.
     *Read later (2026-11-17, night; `notes/n1-reading/item11-quartz-colour-papers.md`,
     local).* [@nassau1977] (owner-supplied) puts smoky colour in the A3 band at 2.90 eV
     (428 nm, FWHM 1.5 eV; *verified*). In one natural crystal it grows from about 0.6
     to 2.6 cm^-1 (decadic, E parallel to c) between a low dose and saturation (*plausible*,
     read off Fig. 5). The smoky ratio of blue to red, 1.67, matches its saturated crystal
     (about 1.74, *plausible*), and 2x (0.24 mm^-1 at 450 nm) lies between its low-dose
     and saturated cases. So the smoky values stay. The paper has no amethyst data. The
     file supplied as Lehmann was [@lehmann-yellow1971] (yellow centres, no amethyst
     spectrum). Rossman 1994 could not be obtained.
     *Lehmann 1967 read (2026-11-18; `notes/n1-reading/item11-lehmann1967.md`, local).*
     [@lehmann1967] (owner-supplied, German) puts amethyst's colour in a band at 545 nm
     (*verified*). Its Fig. 3 amethyst reads about 0.85, 2.1, 0.66 cm^-1 at 450, 550,
     650 nm (*plausible*; decadic by convention, thickness and polarisation not given),
     so 450/550 0.40 and 650/550 0.31 against the tuple's 0.42 and 0.28: the shape holds.
     That stone is about 6x the tuple (0.49 mm^-1 Napierian at 550 nm, *speculative*), a
     single very dark stone, so it bounds the strength from above (TINT_STRENGTH up to
     about 6) and does not set a medium. Amethyst stays as above.
   - Needles: see ADR 0018 s.15 (correction): white remnants enter the record as milky
     chalcedony, and white fine needles render the whole face at NEEDLE_GRID_MM
     0.05 mm, coarsened to stay within NEEDLE_VOXELS (100 M voxels; ~11 GB RAM, ~5 GB
     GPU, an estimate scaled from the stone below, not measured). Measured on sheet 0 stone 2 (40 mm): fill 168 s against 24 s, peak RAM
     3.9 GB against 1.0 GB, GPU pool 1.8 GB against 0.24 GB.

Tests (tests/test_look.py), each with a negative control: glare off removes exactly
F0 Ld; the look's exposure matches the compare's lightness; one fill serves a backlit
slice sample for sample; the red setting touches only the HEMATITE pigment's red;
carnelian alone takes the lighter loading; tinted centres take their tint, untinted
stones none; white fine needles alone take the finer grid, within the budget
(test_materials.py: early-stage quartz stays untinted; tint off changes nothing).

10. **Depth through clear bands: probe** (work plan item 16, 2026-11-18; nothing decided;
   `runs/depth-probe/`, local). The look is a 2 mm slab over the grey matte bottom
   (s.6.5), so nothing deeper than 2 mm can show. Diffusion theory with the model's own
   clear-band values gives a diffusion length of about 7-18 mm (ADR 0014, from
   [@jensen2001]; *inference*), so a clear band should show stone well below 2 mm. Probe:
   one grid filled at the deepest slab, the look rendered at 2, 5, 10 and 15 mm from it,
   and at the deepest over a black bottom; same record, optics and seeds; compared at the
   2 mm look's exposure, luminance blurred 2 px, against a noise floor from the two
   halves of the 2 mm render. Whole faces on a 0.2 mm grid (coarser than the look's
   0.1 mm, so thin layers blur), 256 spp. Results (*verified* as measurements of the
   model, *speculative* as optics):
   - **Negative control** (sheet 2 stone 10 with every chalcedony step milky, translucency
     0.08): mean change 1.2 grey levels against a floor of 1.15, 0.1 % of pixels above 5.
     The same stone as drawn: 6.0 at 5 mm, 6.5 at 10 mm, 44 % of pixels above 5.
   - **Clear stones** (sheet 0 stones 1 and 3, sheet 2 stone 10): 6-13 grey levels, 43-60 %
     of the face. The change saturates by 10 mm (15 mm adds nothing measurable), and at
     10 mm or more the bottom no longer matters (black against grey: same to 0.05).
     5 mm gives most of it (6.0 of 6.5, 6.7 of 7.2, 8.9 of 13.2). By eye: clear zones
     darken and show the walls curving away below the face (soft gradients at lobe joins
     and round centres).
   - **Quartz centres go black** by 10 mm (sheet 0 stones 1 and 11; the amethyst tint of
     stone 11 vanishes; at 5 mm both are dark but keep some tone). The model's quartz is
     nearly clear (`quartz_mus` 0.05 mm^-1, g 0.9, `effective`), so light entering a
     centre runs down and is lost; at 2 mm the grey bottom returned it, the reason it was
     chosen (s.6.5). Whether real centres scatter more (grain boundaries, fluid
     inclusions, fractures) is not read: *speculative*. On stone 11 the look's matched
     exposure rises from 5.1 to 8.8, so the whole stone re-levels (8.7 grey levels
     between matched and fixed at 10 mm).
   - **Iron stone** (sheet 0 stone 8): 2.0 grey levels, 7 % of pixels: iron absorbs before
     depth tells. Carnelian not tried.
   - **Dendrites seen through** (sheet 80 stone 9, 12 mm close-up at the face's densest
     Mn, 0.08 mm grid, 2/5/10 mm): 3.2 grey levels, 21 % of pixels; the branches look the
     same, no new ones appear from below (they sit in milky bands that hide what is under
     them); only the clear bands between darken. So depth alone does not give the
     face-on fern view of ADR 0018 s.17.
   - **Cost** (sheet 2 stone 10, 64 x 51 mm face, the look's own 0.1 mm grid): 3 mm fill
     ~12 M voxels, 5 mm 23 M (measured: fill 22 s, peak RAM 2.1 GB, GPU pool 0.5 GB,
     look render 43 s against 22 s at 2 mm, 256 spp), 10 mm ~60 M (estimated, ~5 GB RAM).
     The window pads by the fill depth, so close-ups grow fastest. White-needle stones'
     voxel budget (NEEDLE_VOXELS) is padded by the 3 mm slice and would need revisiting.
   - **The owner's pick (2026-11-18):** 5 mm, full renders first; the default changes only
     on their verdict. *Full renders* (0.1 mm grid, 512 spp, matched lightness; sheet 2
     stone 10, sheet 0 stones 1, 3, 11; `out/depth-full-2v5.png`): change at 5 mm 5.9-8.7
     grey levels on the clear stones, 14.1 on the amethyst stone (its matched exposure 5.1
     to 6.7), against floors of 0.9-1.2. Fill at 5 mm 22-305 s (rough and eye stones the
     slowest), peak RAM 2.1-2.8 GB, GPU pool 0.5-0.7 GB; the 5 mm look renders in about
     twice the 2 mm look's time.
   - **Built (2026-11-18; the owner: "yes, lighter amethyst").** The look renders
     `cutface.LOOK_DEPTH_MM` 5 mm (`effective`) over the same grey bottom; the photo
     compare keeps 2 mm (ADR 0010 10b, 0014). `varietyrender` fills one grid FILL_MM
     (max of the look and the 3 mm slice) deep for both views, and the white-needle
     budget is padded by it (those faces coarsen a little more). Tinted centres: at 5 mm a
     centre is darker whatever its tint (less light returns); the tint sets its hue.
     Calibrated on sheet 0 stone 11 (0.2 mm grid, 128 spp): the 2 mm look at 2x gave a
     centre green/red of 0.79; at 5 mm, 2x gave 0.53, 1x 0.74, 0.6x 0.83, so
     `TINT_STRENGTH` 0.8 (*effective*): 2.0 x 2 mm and 0.8 x 5 mm give the same tint
     optical depth down to the bottom, which is also the basis for scaling smoky alike.
     Measured on the pipeline's own render (0.1 mm grid, 512 spp): centre green/red 0.78,
     RGB about (69, 54, 65) against (101, 79, 96) before. Tests: the look's
     depth against the compare's 2 mm (control); one fill serves both views, sample for
     sample (control: another seed), with and without a void.
   - **Side effects, the owner's calls (2026-11-18).** (i) The one tint strength also
     lightens a backlit slice's tinted centre (sheet 1 stone 6, `out/backlit-check.png`):
     kept, 0.8x for both views. (ii) Close-ups keep the 2 mm look
     (`varietyrender.CLOSE_LOOK_MM`) on the slice's 3 mm fill: at 5 mm their grid, padded
     by the fill, would grow from ~36 M to ~90 M points (est. 8-9 GB RAM, ~2.5x the fill
     time; not measured). Whole face and close-up then differ a little in depth (test:
     each call's look and fill depth; control: they differ). (iii) White-needle faces
     coarsen within NEEDLE_VOXELS: on sheets 0-11, 5 of 6 go from 0.05 to 0.054-0.063 mm
     (sheet 0 stone 2 stays 0.05, now 82 M points against 41 M): accepted, needles may be
     a little fainter. Cost: whole faces at 5 mm, sheet 0 stone 1 (rough, eyes) took
     550 s against about 5 min before.
11. **Renderer physics, order of work** (work plan item 19; the owner's choices,
   2026-11-19). Item 19 splits into three tracks: (A) the open hollow as air, so the
   crystal wall shows (option A2 above), then an optional small-lamp view for sparkle and
   six-faced crystal tips in agatesim; (B) scattering that varies by place (today only
   absorption is baked per grid node, s.6.7 and ADR 0018's plume bake; scattering comes
   from the band material's row); (C) the fuller red fix (several wavelengths per
   channel, then recheck ADR 0014; probed and closed, s.14). **The owner chose A first, and wants white (ghost)
   plumes on some stones**, so B stays in item 19 (the owner's 2026-11-09 condition for a
   plume material of its own, ADR 0018). Whether real quartz centres scatter more is
   still unread (s.6.10): B reads it before any change there.
   - **No cheap stand-in for A.** Dropping the void's stand-in absorption (`void_mua` 0)
     does not show the wall: void nodes carry the lining's growth time (`tgrid.fill_void`),
     so the hollow becomes clear lining quartz with no surface, as the backlit view's
     plain white hole shows (runs/void-look/seed1/stone-02-backlit.png). The wall shows in
     photographs through reflection and refraction at the air-to-crystal surface, which
     needs the second interface. Item 18's mock-up (runs/druse-centres/glint-probe.png;
     host-side shading, appearance only) stands for the look; the next step is the
     interface's design, then a measured build.
12. **The hollow as air: design** (track A; proposed 2026-11-19, nothing built).
   *Owner's verdict (2026-11-19 night): yes to all four points:* the agatesim change
   returning the CRYSTAL-stage level is approved; the void box reaches the hollow's bottom;
   the plan, order and ~8-session cost below are accepted; the design was pushed.
   - *Where the wall is.* Quartz-lined centres come from agatesim's CRYSTAL stage
     (`agatesim/volume/growth.py`, `evaluate`): a point stays open when its crystal
     arrival `metric.assign` (mm of full-rate growth) exceeds the stage's last reach.
     The difference, arrival minus last reach, is a signed level: positive in the hollow,
     negative in the crystals, zero on the wall made of the crystal tips. agatesim returns only the
     open/filled verdict, so nodule sees a bare mask; slopes from a mask are too coarse
     for glints (ADR 0018 s.24, the 3-bisection run). **Needs an agatesim change**: return this level with
     the fields, as agatesim ADR 0089 takes a level, not a mask (approved by the owner
     2026-11-19 night). Hollow crystals (stick
     moulds) have another level source and keep the stand-in (s.6.7).
   - *The hollow is deeper than the fill.* The wide hollow probed for s.24 has its far wall
     a median 9.2 mm below the face; the look fills 5 mm and close-ups 3 mm. Proposed:
     a **void box** of its own around each hollow, reaching its bottom, at a fixed world
     spacing (so face, close-up and needle grids see the same wall: the
     resolution-independence rule). It holds the level and, in a shell of lining around
     the hollow (thickness `effective`, 1-3 mm to be measured), the material; light
     leaving the shell below the slab is lost (black, as into the rest of a stone, ADR
     0014; *assumption*).
   - *Grid spacing, measured first.* Today's tips are round cones, curved about their axes,
     and the minimum over crystals has kinks, so trilinear normals are not exact. A probe
     (runs/, no agatesim edit: it reads the stage's metric from outside) compares
     normals from the level on 0.1, 0.05 and 0.025 mm grids with the bisection reference
     on the s.24 stone. It reports the share of wall within 1.5 deg, whether 30-74 glints
     a view come back, the bowl control, and any jumps in the level where agatesim's
     candidate crystals change between lattice cells. The spacing, memory and cost
     follow from it.
   - *The camera (`cuda/camera.cu`).* Each free flight in the stone that enters the void
     box is tested against the level (half-cell steps, then bisection); at a crossing the
     path reflects or refracts by Fresnel (n 1.54 to 1, normal from the level's
     gradient). In air it runs straight to the next wall, the face or the slab bottom, with
     no scattering. Radiance bookkeeping: x n^2 leaving stone for air, / n^2 back. A
     camera ray over an open pixel starts in air (no face Fresnel, no 1/n^2), and a path
     leaving through the open mouth adds the light's radiance without n^2; the host's
     face glare F0 Ld (photo compare) is masked there, since there is no polished face.
     The stand-in absorption is off on a hollow drawn as air (it bleeds a cell into the
     lining). Shadow rays cannot bend at the wall: a shadow leg that meets the wall (direct
     and both mirror legs, tested exactly) carries nothing, and light paths through the
     hollow are counted by phase sampling alone at weight 1, which stays unbiased. So glints
     need the DISC lamp (a small lamp, the sparkle view): a DIRECTIONAL light has no
     phase-sampled route and can never glint. The dome look needs no shadow rays.
     `slab.cu` has no void path and is unchanged; stones without a hollow run the old code.
   - *Order.* (1) the probe; (2) the agatesim level (with its own ADR and tests); (3)
     the void box and its fill; (4) the camera under the dome, shown to the owner;
     (5) the small-lamp view; (6) six-faced tips (agatesim), rechecking the probe's
     numbers.
   - *Tests planned, each with a negative control.* The wall test also works under flag 4
     (homogeneous material), so analytic cases exist: a flat air layer under the face
     against Fresnel's slab result (control: no level); a tilted flat facet glinting at
     the predicted lamp angle under the disc (control: an untilted facet stays dark); a
     white furnace (no absorption, white bottom, dome: every pixel Ld, hollow or not;
     control: the n^2 step left out breaks it); with no hollow the image equals today's,
     sample for sample.
   - *Cost, estimated.* (Claude's estimates have run about 2x low, so these are already
     doubled.) Work: probe 1 session; agatesim level 1; void box 2; camera and tests 3;
     renders for the owner 1: about 8 sessions. Run time per stone with a wide hollow: fill
     +1-3 min (narrow band at the fine spacing; agatesim's fill ran ~11 us a point in
     s.24), GPU memory +0.1-0.3 GB, render 1.3-2x the look's. Stones without a hollow:
     unchanged. All to be measured at each step.
   - *Step 1, the probe: results* (2026-11-19; runs/hollow-air/, gitignored: normals_probe,
     jumps_probe, edges_probe, look_and_cost; ~15 min of runs in all, peak 3.55 GB traced
     once, in a candidate check since split into chunks, otherwise <= 1.1 GB). One stone
     and one view (sheet 4, stone 5: 11 266 crystals, grain 0.5 mm, tip half-angle 38
     deg, elongation 4); *verified* for it, untested on others.
     - *Gate.* The level read from outside (arrival - last reach) has agatesim's VOID
       sign on 100 % of points 2 um either side of the s.24 wall; every wall found is the
       crystal level; |level| on it ~3e-5 mm. s.24's depths still hold after 740c2c4.
     - *Controls.* A sphere level passes on every grid and store (100 % within 1.5 deg,
       analytic glint share); its sign-only mask fails (0.5 %, median 18 deg).
     - *Spot counts do not choose a spacing.* Every grid returns 38-96 spots a view
       (exact normals 33-79; s.24's slopes 30-74, though they match the exact normals
       on only 38 % of the wall). The share within 1.5 deg does: 0.1 mm 12-18 %, 0.05 mm
       38-58 %, 0.025 mm 72-82 % (per-cell / node gradients). int16 storage equals
       float64; int8 harms the per-cell gradient. Rays with no crossing near the wall:
       1.4 % at 0.1 mm, 0.3 % at 0.05, 0.06 % at 0.025 (thin tips lost).
     - *Why the rest fail: edges between crystals.* At 0.025 mm, cells whose stencil holds
       one crystal: 96 % within 1.5 deg; within one cell of an owner change: 2 %; 1-2
       cells: 78 %; beyond: 96-98 %. A grid rounds each edge over about a cell (an
       `effective` rounding, shrinking with the spacing). The ~4 % still off far from
       edges are *plausibly* the tip-to-side kink inside a crystal (the owner test
       cannot see it). Six-faced tips would be exact inside faces but add edges.
     - *Candidate jumps in agatesim's `assign`.* Against a wider candidate set (16
       sites, 64 owner nodes) `assign` is late on 4.4 % of wall points, by up to 0.5 mm
       (0.6 mm at nodes). Not the normals' cause: the jump-free level scores the same
       (80 % at 0.025 mm). A jump-free wall would move > 0.1 mm on 3.1 % of rays (to at
       least the 1 mm search limit). Whether the steps show in an air hollow is
       untested.
     - *Cost of a level grid.* This stone's world-aligned void box is 26 x 25 x 27 mm
       (the cut is tilted). Dense: 0.1 mm 18 M nodes, 0.04 GB int16, fill ~1 min; 0.05
       mm 143 M, 0.29 GB, ~6 min; 0.025 mm 1 140 M, 2.3 GB, ~51 min (out of budget). A
       +-2-cell band at 0.025 mm is ~4 M nodes (from a lower-bound wall area), but needs
       sparse storage on the GPU.
     - *Alternative measured: an owner lattice.* Store each node's crystal (a dense box
       at 0.2 mm is ~2 M nodes, at 0.1 mm ~18 M) plus each crystal's few numbers (site,
       axis); at a point take the earliest of the 8 corners' crystals in closed form
       (`Crystals.pair_times`). Over all wall rays found, normals within 1.5 deg: 98.2 %
       (0.2 mm), 98.4 % (0.1 mm); where the wall did not move, exact (median 0.001 deg);
       edges stay sharp. Its wall is a third one, neither agatesim's nor the jump-free:
       it moves > 0.01 mm on ~2 % of rays, ~90 % of those making the hollow smaller (up
       to the 3 mm search limit); the shell's material comes from agatesim's fields, so
       those slivers need a rule (e.g. clear quartz). It has candidate jumps of its own:
       late on 3.9 % of its wall points, up to 0.7 mm, much as `assign`. About 1.2 % of
       rays found no wall within +-1 mm on every lattice and the jump-free level: cause
       unknown (likely the search window). Not measured: GPU time of up to 8 closed-form
       crystals a wall test against one trilinear fetch.
       *Copy rule:* the closed form must not be copied into nodule's CUDA. agatesim would
       ship it (a small CUDA function, checked against `pair_times` in its own tests)
       with its crystals, and six-faced tips would then change it there once. That is a
       larger agatesim change than the level approved: **the owner's choice.**
     - *Look* (runs/hollow-air/normals-look.png, mock-up shading, appearance only):
       its pixels are 0.06 mm, coarser than the 0.025-0.05 mm edge rounding, so the
       panels barely differ (0.1 mm scatters more glints). The look cannot decide this;
       cost and risk do.
     - *Owner's choice (2026-11-19 night): the owner lattice ("crystal list").* The
       larger agatesim change is approved: agatesim returns the crystal stage's crystals
       and ships their closed form for the GPU. Order step 2 is now this change; the
       slivers' rule and the GPU cost are measured as it is built.
   - *Step 2, the agatesim change: done* (2026-11-19; agatesim ADR 0090, 7b9fa04, pin
     moved). `VolumeSimulation.crystal_wall` gives the last crystal stage's crystals
     (`CrystalWall`: sites, axes, tip angle, side rate, last reach, grain offset;
     `arrival` = agatesim's `assign`, `level` = arrival − last reach, `packed()` rows), and `agatesim.volume.crystal_gpu.CRYSTAL_TIME_CUDA` ships the
     closed form as CUDA device functions (time and gradient: the exact normal),
     tested on the GPU against `pair_times` and finite differences, with controls.
     agatesim's fields are unchanged (hash before and after). The min over a point's
     corner crystals stays in nodule. *GPU cost, measured* (RTX 4070, 10 M random
     points, float32): the earliest of 8 crystals with the gradient 0.41 ns a point,
     one trilinear fetch from a 260^3 grid 0.88 ns; with the 8 owner ids to fetch, a wall
     test should cost about one fetch (*plausible*: synthetic points, one card; the id
     fetches themselves are untimed, measured in step 3). Smoke
     check on the probe stone (runs/hollow-air/wall_smoke.py, 33 s): the public wall is
     the stage the closure walk found. *The level's sign marks the hollow only where
     crystals could still grow* (quartz or hollow: there it matches VOID at every
     sampled point); it is also positive on all host and outside points and on 80 % of
     chalcedony points (behind the crystals' sites). So the void box must take the
     hollow's wall from the level only inside the crystal stage's region (the phase,
     or the stage's solid), not from its sign alone.
   - *Step 3, the void box: probe* (2026-11-19 late; runs/hollow-air/box_probe.py,
     box_fill.py, gpu_probe.py; nothing in src yet). The probe stone again (sheet 4, stone
     5); *verified* for it, untested on others (thin linings, hollows meeting chalcedony,
     tubes or needles).
     - *The hollow.* A coarse pass (0.4 mm, 3 s) finds it: one piece of 74 972 nodes plus
       three single nodes (not examined); it meets crystal quartz only. The box holds the
       whole hollow, both sides of any cut, + 3 mm, so it is one box per stone, shared by
       every cut and view: 36 x 37 x 33 mm. (Step 1's 26 x 25 x 27 mm was another
       measure: the part seen from one cut's face, + 1 mm.) Nodes are world-anchored
       (node i at i x 0.2 mm): 5.5 M.
     - *Crystal ids at every node* (int32, 22 MB): `wall.arrival` 14 s, 0.25 GB traced
       in the ids loop (the 0.27 GB of node coordinates, allocated before, not counted).
       0.1 mm would be 44 M nodes, ~106 s, for the same normals (step 1: 98.4 % against
       98.2 %), so 0.2 mm (`effective`). The wall's shape comes from the closed form, so
       the id spacing does not limit its sharpness in any view.
     - *Phase and growth time in a band* (0.8 mm into the hollow, out to the shell's
       edge), for the gate and as one material option: 1 mm 0.27 M nodes ~3 s; 2 mm
       0.56 M ~5 s; 3 mm 0.91 M ~7 s.
     - *The region gate holds at node resolution.* Among quartz and void nodes the
       level's sign equals VOID at every node; of 84 022 wall cells none has a corner
       outside quartz or void. The false hollow (level > 0 in chalcedony behind the sites)
       starts 2.8 mm from the real one (the stage's last reach). So a per-node flag
       (quartz or void; the hollow's inside) gates the wall.
     - *Slivers.* Of 300 000 points in wall cells, 0.22 % are VOID in agatesim but solid
       on the lattice (median 0.06 mm deep, at most 0.47 mm); 0.01 % the reverse (air
       where agatesim has quartz). *Assumption* (proposed rule): a sliver takes its
       lining's material, the nearest filled node's growth time, as `fill_void` gives
       open nodes today.
     - *Material below the slab: open.* Variety renders read material on the view's own
       grid: the whole face 0.1 mm (`WHOLE_GRID_MM`), needle stones 0.05, close-ups 0.03,
       down to 5 mm (close-ups 2 mm). A 0.2 mm material shell would be coarser than all of
       them. Measured on 0.2 mm in the quartz lining only (no chalcedony sampled): growth
       time read trilinearly is off by 2.6 growth steps typical, 19 at p99 (of 400; ~14
       steps a cell here); two samplings half a cell apart differ by 2.0 and 16 steps,
       the size of a seam between two grids (*plausible* as the slab grids' error too, at
       their spacing: not measured on them). Options: (a) one world 0.2 mm material shell
       for every view (~7 s, view-independent), coarser than every view, with a seam
       where each view's grid hands over, at a depth that differs by view (5 mm, close-ups
       2 mm); (b) each view's own grid continued down under the hollow (same nodes, so no
       seam, and the polished face unchanged); cost grows with the view (the whole face
       roughly a footprint of 26 x 25 mm to ~10 mm further down at 0.1 mm, ~6-8 M nodes;
       close-ups at 0.03 mm far more unless coarsened), measured when built. The choice
       is the owner's; it does not change the id box or the gate.
     - *GPU cost* (RTX 4070, 10 M points drawn from the real near-wall points; agatesim's
       string prepended, fast math as the camera): the wall test (8 ids, 8 closed forms
       with gradient, the earliest) 0.40 ns a point in random order; one trilinear read of
       a float32 grid of the same box 0.15 ns. (Sorted by cell, 0.06 and 0.03 ns, near
       the card's memory bandwidth for the harness's own reads and writes: those time the
       harness, not the test.) Its level matches the CPU's float64 to 3e-6 mm, sign on
       every point. Per point, not a risk; how many tests a flight needs is step 4's
       measure.
     - *Total per hollow stone:* ~25 s of fill (coarse 3, ids 14, band 7) and ~0.05 GB on
       the GPU for ids and gate, on top of the stone's build; material by the option
       taken. Not checked again: step 1's 98 % normals (`arrival` is agatesim's `assign`,
       at the same world nodes, and the GPU matches the CPU).
     - *Next stone for the gate:* the false hollow's 2.8 mm margin equals the stage's
       last reach, so it likely shrinks with a thinner lining; the build checks the stone
       with the smallest `last_reach` it can find.
     - *Owner's verdict (2026-11-19 late): all proposals accepted.* Material below the
       slab by option (b): each view's own grid continued down under the hollow (no
       seam, face unchanged; close-up cost measured when built). The 0.2 mm world id box
       per stone, its per-node region gate, a 3 mm shell (`effective`), and slivers taking
       the lining's material (*assumption*). agatesim's `CrystalWall` docs and ADR 0090
       now say where the level's sign marks the hollow (wording only, approved). Next:
       the build, unwired from `pack` and `cutface`, with tests and controls.
   - *Step 3, the build* (2026-11-19 night; `nodule.render.voidbox`, unwired;
     tests/test_voidbox.py, 9 s, each with its control; checks in runs/hollow-air/
     gate_check.py, gate_diag.py, thin_lining_map.py). The box holds ids and gate only
     (material by option (b) stays on each view's grid). The coarse hollow is open points
     with a positive crystal level (not every open point, so hollow crystals and tubes
     elsewhere do not widen the box). *Assumption:* a cell is air when all 8 corners are
     gated and the box's level is positive. The gate takes the stage's own quartz by grain
     (`grain_offset + j`): early wall crystals are quartz too, with a positive level, and
     passed the phase gate (977 of 400 000 points on sheet 0, stone 1).
     - *Measured* (6 stones of sheets 0-11; random points in the box; *verified* for
       them): gated air is never chalcedony or outside the stone, against 41 000-395 000
       chalcedony points a stone where the ungated level is positive. Box cost: probe
       stone 25 s, 0.35 GB traced (coordinates included); small stones 1-6 s, 0.21-0.25
       GB. A box with wider bounds agrees node for node.
     - *Where crystals cover the wall* (probe stone; sheet 0, stone 2): the hollow is air
       but for 0.02-0.06 % of open points (slivers).
     - *Where the hollow meets bare chalcedony it fails.* Thin crystal linings (sheet 3,
       stone 9, last reach 0.35 mm; sheet 8, stone 4, 0.25 mm) leave sparse crystals on
       a bare chalcedony wall; sheet 0, stone 1 (needles, a tube) has patches of it. Cells
       with a chalcedony corner are solid, so 38 %, 38 % and 14 % of open points are not
       air, within 0.16 mm (median) to 1.6 mm of air, and the wall there follows the
       0.2 mm cells in steps with the crystals' normals (runs/hollow-air/
       thin-lining-map.png). The bare wall is the chalcedony's last surface, which the
       box does not hold. How many stones have it: not counted (2 of the 6 chosen for
       thin linings). Options for the owner: (A) a second, smooth level for that surface
       (air beyond both), its source to be measured first (read from agatesim's fields
       from outside, as in step 1, or an agatesim change); (B) the gate on a finer grid,
       steps smaller but normals still wrong there; (C) such stones keep the stand-in.
     - *Owner's choice (2026-11-19 night): (A)*, starting with a probe of the surface's
       source; an agatesim change would be asked for separately.
     - *Option A probe* (runs/hollow-air/front_probe.py, front_diag.py, logs beside them;
       ~3.5 min for both). *The source:* on all three thin-lining stones the stage before
       the crystals is a chalcedony lining that coats everything earlier (3/9 a settled
       floor, 0/1 needles), so its own fill rule is the surface: phi = d - the stage's last
       reach, d the clamped distance to the stage's solid plus the tapered wobble plus the
       channel delay; positive where the crystals start from open space. agatesim does
       not expose it: the probe reads `evaluate`'s closure (a probe only; never a source
       for src, which would copy agatesim). *Measured* (*verified* for these 4 stones):
       phi's sign equals "the stage's quartz by grain, or VOID" at every one of 1.6 M
       random points; at 15 000 surface points found by bisection on that predicate |phi|
       is 3e-10 mm at p99. Air = crystal level > 0 and phi > 0 (the gate kept for other
       phases changed nothing here): lost hollow 38.7 / 38.4 / 15.7 % -> 2.5 / 1.9 / 1.6 %
       with phi read trilinearly from 0.2 mm world nodes; the control (0/2, crystals cover
       the wall) unchanged at 0.07 %. False air 0-5 points in ~390 000 solid, but now some
       are chalcedony (1 on 3/9, 4 on 0/1 at 0.2 mm), where the grid's phi crosses zero
       early: the build's "gated air is never chalcedony" no longer holds exactly. With
       phi exact the loss is 0 % on 3/9 and 0.23 % on 0/1 (all of it the crystal box's
       slivers); so the rest is the grid: 0.2 mm 2.7 / 1.5 %, 0.1 mm 0.66 / 0.51 %.
       Surface position from the 0.2 mm grid: median 1-4 um, p99 0.03-0.08 mm, max 0.33 mm.
       Normals: median 0.2-0.3 deg off at 0.1 mm (0.6-1.0 at 0.2); over 20 deg at 4.5 / 1.9
       % of near-surface points on 0.1 mm (9.3 / 3.6 % on 0.2 mm). Of the 0.2 mm ones,
       91-95 % lie where phi's own normal turns over 10 deg within 0.1 mm (17 % / 9 % of
       all near-surface points do). That these are creases where a floor or needle's coat
       meets the wall lining is *plausible* (3/9 has a floor, 0/1 needles), not checked
       piece by piece. Cost: phi at the 0.2 mm nodes 0.1-3 s and 1-3 MB a stone; at 0.1 mm
       ~8x the nodes (an estimate, not timed).
     - *The other source, not tested:* reading the surface from agatesim's public fields
       (`t_smooth` in the chalcedony, inverted through the growth schedule) gives phi
       only inside the stone's solid; past the wall it would have to be extrapolated,
       and it adds error at the same creases. Dropped, since phi exists exactly in agatesim.
     - *How many stones* (runs/hollow-air/stage_census.py, recipes only, 173 s): of the 144
       stones on sheets 0-11, 96 end in quartz crystals, and every one of them has a
       chalcedony lining just before; 15 have thin crystal linings (last reach under 1 mm,
       incl. 3/9, 8/4, 0/1). So the one rule covers every crystal stone drawn.
     - *What it needs:* an agatesim change exposing phi (beside `CrystalWall`, sharing
       `evaluate`'s code, outputs unchanged), the owner's to approve. phi needs the
       wall distance, noise, delay and coats, so no closed form for the GPU: proposed, a
       float grid at 0.1 mm world nodes (`effective`) near the surface, read trilinearly.
     - *Owner's verdict (2026-11-19, late night): yes to both.* agatesim exposes phi
       (beside `CrystalWall`, sharing `evaluate`'s code, outputs unchanged, a sign test
       against its phases); nodule stores it on a 0.1 mm world grid, timed when built.
     - *Built in agatesim (2026-11-19, agatesim ADR 0091, c52c256):*
       `CrystalWall.chalcedony_level(points, inside)`, Fields unchanged (hashes equal on
       four runs, runs/hollow-air/phi_baseline.py). **Correction to "covers every crystal
       stone" above:** the sign is exact only while a wall channel's stack stays within
       the last lining. Where earlier stages (spherulites, a first lining) lie under the
       last lining and the stack reaches past it, the lining's channel delay reaches their
       material and phi calls it open (1 613 false points, about 4 % of the open region
       and up to 1.6 mm deep, on a test geode at a stack 1.85x the lining; 12 at 1.0x;
       none at 0.9x). agatesim therefore returns None when such a stack exceeds 0.8 of
       the last lining (*effective*), and the void box keeps its gate there. Nodule's
       stones are not affected so far: of the 96 crystal stones on sheets 0-11, 17 have a
       channel and 11 of those an earlier stage, all with stacks 0.25-0.65 of the last
       lining, and phi is exact on all 11 (runs/hollow-air/phi_census.py,
       phi_sign_check.py). nodule caps a stack at half of all the chalcedony
       (tubes.DEPTH_CAP_SHARE), so a stone with thick early layers under a thin last
       lining could still fall back.
     - *Built in nodule (2026-11-19, step 2 of option A; `nodule.render.voidbox`,
       unwired):* the box holds phi at world nodes i * 0.1 mm (`PHI_MM`, *effective*),
       float32, read trilinearly (base = floor(p / h), the GPU's rule). phi is exact at
       the 0.2 mm id nodes; a 0.1 mm node is evaluated exactly when any of its 0.2 mm
       parents lies within 0.6 mm of the surface (`PHI_BAND_MM`, *effective*) or the
       parents differ in sign (a tube core reads minus the reach, a jump); elsewhere it
       takes the parents' trilinear mean. Air is the probe's rule R2: box level > 0, phi
       > 0, and all 8 id-cell corners gated or chalcedony (phase) at nodes with |phi| <
       0.6 mm. Without phi (agatesim's None, or `with_phi=False`) the box is the gate-only
       box, ids and gate unchanged. Tests: tests/test_voidbox.py (7, 18 s), a thin crystal
       lining with the gate-only box as negative control, phi equal over a wider box,
       exact nodes beside a synthetic jump (the parents' mean as control), trilinear
       exact on linear fields.
       - *Measured* (runs/hollow-air/phi_box_check.py and .log; 400 000 random points in
         each box; *verified* for these stones): lost hollow gate-only -> with phi: 3/9
         38.5 -> 0.53 %, 0/1 14.1 -> 0.45 %, 8/4 38.2 -> 0.50 %; control 0/2 0.063 %
         unchanged. False air gate-only -> with phi: 0 -> 0 on 3/9, 8/4, 0/2; 4 -> 7 on
         0/1, 2 of the 7 chalcedony: "gated air is never chalcedony" (step 3 build) now
         holds for the gate-only box only. Against phi evaluated at every 0.1 mm node:
         band and dense agree in sign at every filler node (filler nodes lie >= 0.55 mm
         from the surface) and give the same air at all 400 000 points on all four
         stones. The sign-change rule picked no node on 0/1 or 0/2 (tested on a synthetic
         jump only). Cost (runs/hollow-air/phi_cost.py, .log): phi adds 5.6 s on 0/1 (box
         5.0 -> 10.6 s) and 6.2 s on 0/2 (6.0 -> 12.2 s); boxes with phi 0.8-12 s, traced
         peak 0.21-0.27 GB, phi grid 4-20 MB. The step 3 probe stone's 25 s was a larger
         box (4/4, 5.5 M nodes), not timed with phi.
   - *Step 4, the camera: built* (2026-11-19; `cuda/voidbox.cuh`, `camera.cu` under
     `NODULE_VOID`, `nodule.render.voidgpu`; tests/test_render_void.py, 10 GPU checks, and
     a deep-fill check in tests/test_voidbox.py). As planned above, with these choices:
     - *A separate compile.* The void path is the camera kernel compiled with
       `NODULE_VOID` (agatesim's `CRYSTAL_TIME_CUDA` prepended, never copied), so stones
       without a hollow run the plain kernel and its register use (ADR 0016 s.15). With no
       air (kind 0) the void kernel gives the plain kernel's image (checked).
     - *One wall test for stones and checks.* `air_at` holds the box rule (8 corners gated
       or chalcedony near phi, the earliest corner crystal past the last reach, phi > 0;
       off the box: solid) and two analytic shapes (a flat air layer, an air sphere) that
       run the same march, bisection and Fresnel code. The path carries its medium. A free
       flight in the stone, and the hop to the face or bottom, is tested at steps of at most
       half an id cell (0.1 mm, `effective`) and bisected (18 halvings); the path is placed
       on the bracket point of the side it ends on. In air it is tested at the same steps;
       the face's plane is tested before the wall (an open mouth leaves to the dome). The
       normal comes from the value that changes sign across the bracket (the crystal level,
       or phi); where neither does, the gate alone decided and the level's normal is a
       guess, counted (`Rendered.guessed`).
     - *Below the slab.* The box now holds its shell (nodes within 3 mm of the coarse
       hollow). The look's bottom at 5 mm does not apply within the shell; a stone path
       there below the slab that leaves the shell is lost (black), as proposed above
       (*assumption*). The view's growth grid continues down to the deepest shell node
       under its window (the owner's option (b)), filled only at nodes within one id node
       of the shell (`GrowthGrid.fill(deep_mm, keep)`); the rest stay NaN and are never
       read. The slab's nodes are those of the plain fill (checked).
     - *Stand-in.* Void nodes of the crystal hollow (in the shell, agatesim's crystal level
       positive; slivers included) take no stand-in absorption; tubes and hollow crystals
       elsewhere keep it.
     - *Scope.* The dome without face glare only (the look), black or matte bottom, no
       slipping fractures; the backlit slice and close-ups keep the stand-in
       (`Rendering.hollow`, default "stand-in").
     - *Checks* (each with its control): the wall's turn against Snell and the mirror
       (control: the indices swapped); a buried flat air layer under a pure absorber against
       the incoherent Fresnel stack (control: no layer returns nothing), and the layer open
       at the face giving F0; white furnaces (no absorption, white matte bottom) with a
       buried layer (1 - F0 of the dome at every pixel), an open layer (all of it) and an
       air sphere open at the face (both, by pixel; exact to 1e-4); control: the wall's n^2
       left out breaks the sphere's furnace (an air layer alone hides it: its n^2 cancels
       on the way in and out); the GPU's air rule against `VoidBox.air` on a lined stone
       (random and near-wall points: no disagreement more than 1e-4 mm from a surface;
       off the box never air; control: a box without its gate).
     - *A fault found on the probe stone, and its fix.* The first render met the wall 184
       times a path and ran 36x the stand-in's time. With the stone's index set to 1
       (nothing can reflect) only 75 % of meetings passed: one path had met the same wall
       200 000 times (the event cap). Where the box's level jumps (a cell's corner crystals
       change, step 1's candidate jumps) the wall is a cell face, the found crystal's normal
       can lie almost along it, and the path reflected into itself. Now a normal that does
       not face along the crossing (|cos| < 0.02, `VOID_FACING`, `effective`) is replaced by
       the path's own direction (met head-on) and counted as guessed: 0.18-0.26 % of meetings
       on the probe stone's box under a homogeneous material (runs/hollow-air/
       crossings_diag.py). Meetings a path then 0.8 (clear) to 1.9 (milky), every one passing
       at n = 1, the image means unchanged (the circling paths carried nothing), times 20-70x
       lower. Test: tests/test_render_void.py, the stone's box at n = 1 (all pass) and 1.54
       (meetings and events a path bounded); it fails with the fix taken out.
     - *Cost measured* (probe stone 4/4, a 12 mm window on the hollow's edge, 0.1 mm grid;
       runs/hollow-air/air_render.py and logs): void box 51-55 s (with phi; step 3's 25 s
       was gate-only); the deep grid to 17.5 mm with ~2 M shell nodes below the slab: one
       fill 233 s, 0.90 GB traced (a first window centred on the hollow, slab only:
       209 s for 2.6 M nodes). The fill's
       time is agatesim's own evaluation (the vesicle solid's seam distance and the crystals'
       assign, ~50 us a node on this stone), not the deep part's bookkeeping; the old
       "~2 s per million points" (tgrid) holds for the n2 stones only. Render, 512 samples,
       224 x 224 px, after the fix: air 8.0 s against the stand-in's 17.9 s (its 10 mm^-1
       raises the majorant for every path); 1.04 meetings a path, 0.30 % guessed.
     - *Looks for the owner* (runs/hollow-air/air-render/air-compare.png; 12 mm windows,
       stand-in left, air right; appearance only, ADR 0002). 0/1 (thin lining, needles):
       the black hole becomes a sparkling crystal-lined cavity (fill 40 s, render 10.8 s,
       2.1 meetings a path, 0.20 % guessed). 4/4: crystal tips show in the hollow; the quartz
       band at its edge is darker than under the stand-in (its light now passes into the
       hollow; the black beyond the shell may add to it: the matte alternative is open).
       3/9: the hollow barely reaches the cut (110 open pixels); its dark slit becomes a
       faint pale sliver. 8/4's hollow does not reach its cut. Exposure is matched on the
       face without the hollow, so it shifts a little (0/1: 4.97 -> 3.76).
     - *The built specimen agrees with the box* (runs/hollow-air/box_vs_specimen.py, 400 000
       random points a box): the renders read `Specimen.restored_fields` (warp, layers), the
       box the bare volume; on 0/1, 4/4 (warped) and 3/9 (warped) their open points are the
       same at every point, hollow lost 0.03-0.60 %, false air 0-4 points (*verified* for
       these stones).
     - *4/4's darker edge band is the bottom rule* (runs/hollow-air/air-render/
       air-4-4-shell-vs-noshell.png): with the shell cleared, so the look's matte bottom
       applies at 5 mm everywhere (and stone below it is lost), the band under the crystals
       is lighter (row luminance 61 -> 85, 72 -> 88; deeper rows differ mostly by the matched
       exposure, 3.39 vs 2.86). So under the shell's footprint, which on a geode covers most
       of the face, the owner's matte bottom (s.6.5) is gone. Options for the owner: (a) keep
       light leaving the shell below the slab lost (black); (b) the matte reflector at the
       shell's edge below the slab as well (the look's stand-in for the rest of the stone).
     - *Owner's verdict (2026-11-19 evening):* the air looks are the right direction; the
       bottom by option (b); push approved. *Built, refined:* (b) taken literally (the matte
       reflector at the shell's edge below the slab) barely lightened the band (row 100:
       61 -> 65), since under it the stone continues down around the hollow and the
       reflector sits far below. What lit it in the picture the owner chose is the grey
       bottom at 5 mm right under the band. So the rule is now: a stone path coming down
       from above meets the bottom at the slab's depth as without a hollow; only a path
       already below it (one that came through the hollow's air, to its far wall) has no
       bottom there, within the shell; leaving the shell below the slab it meets the
       bottom's rule (matte: sent back up; black: lost). *Assumption*, `effective`. On 4/4
       the band's rows then read 85, 96, 127, 157, 150, the values of the shell-cleared
       render; 0/1 unchanged in look (runs/hollow-air/air-render/air-compare-b.png).
     - *Wired into `varietyrender`* (2026-11-19): `render_stone` builds the box; the whole
       face's look draws the hollow as air; the backlit slice (`on`) and the close-ups keep
       the stand-in; `--stand-in` keeps the old look (test: tests/test_look.py, with its
       control). The deep part is small on the whole face (runs/hollow-air/whole_plan.py,
       nodes slab + below): 0/1 85.1 + 3.8 M (0.05 mm needle grid), 4/4 27.7 + 4.7 M,
       0/2 25.8 + 0.4 M, 3/9 and 8/4 none.
     - *Whole faces measured* (runs/hollow-air/whole/; 512 samples; RAM: python processes
       sampled every 5 s; GPU: the card, 1.0 GiB idle). 4/4: box 50 s, fill 604 s (~19 us
       a node), look 130 s, backlit 51 s, 14.8 min in all; RAM 7.5 GB, GPU 5.6 GiB. 3/9:
       6.4 min, RAM 1.7 GB, GPU 1.8 GiB. *Control:* 3/9 rendered with the stand-in as well:
       backlit and preview identical to the pixel; the look differs by noise (another
       kernel, other random paths; mean 0.05 of 255) except at the hollow, whose dark slit
       becomes nearly invisible, with one bright speck (appearance only, ADR 0002).
       Scaled by nodes from 4/4, needle stone 0/1 would need ~20 GB RAM and ~12-13 GiB GPU
       (the look's and the slice's scenes are both on the card): over the 12 GB card, not
       run (the owner's call).
     - *Owner's verdict on 4/4 (2026-11-19 late):* close, needs changes: the hollow too
       dark, a dark ring just outside it, crystals like uniform fur rather than faces, the
       hollow a square cushion inside the lobed stone (the last is the build's geometry:
       the stand-in preview shows it too). Needle stone 0/1: the look only. Each fault is
       diagnosed with probes before any change.
     - *Diagnosis (2026-11-19 night; runs/hollow-air/dark_probe.py, dark_options.py,
       shell_exit_probe.py).* Probe set-up: 4/4's whole face on a 0.2 mm grid at half the
       pixels (about 3 min; RAM 1.8 GB peak, GPU 1.9 GiB), so far walls read their own
       materials. Means are linear (dome radiance 1).
       - *No light lost by the void path:* a white furnace on the stone's real box (no
         absorption in any material or layer, bottom albedo 1) reads 0.9549 on the face (1 -
         F0 = 0.9548) and 0.9997 over the hollow (0.9986 at its rim).
       - *Too dark: the lining's material.* As built the hollow's centre reads 0.011, its
         rim 0.038, the face's chalcedony 0.126. 59 % of the nodes filled below the slab are
         the lining's quartz (mua 0.13 mm^-1, ADR 0014's matrix absorber; mus 0.05): light
         entering a crystal passes on to the shell's edge and meets the grey rule there. With
         no absorption anywhere the centre reads 0.025; bottom albedo 1: x6.6; quartz without
         its absorber: x1.6; quartz scattering like the stone's milkiest chalcedony: x20.
       - *A fault in the shell's exit rule, fixed:* the turn left the path outside the
         shell, so the next short flight met the rule again, 2.25 turns an exit on 4/4 (x0.15
         each). The turn is now made from where the flight began, inside the shell: the
         hollow's centre 0.011 -> 0.014, its rim and the face unchanged; turned about -d
         instead of up (a probe variant, not kept), the same (0.0136). Test: `test_shell_exit_turns_once` (control: the
         old turn, `voidgpu.SHELL_STAY`). Its count (1.12 turns a run on 4/4) is a floor: one
         step inside the shell ends a run, so a quick re-exit counts as a new one. In clear
         stone a turned path can leave again in one flight (1.7 a run); untested whether that
         matches a reflector at the shell's edge.
       - *The dark ring is the look's clear quartz,* not the rule below the hollow (as Claude
         first told the owner): the lining's crystal layer, cut, reads 0.034 under air, 0.017
         under the stand-in, and 5 mm of the same quartz, flat over the grey bottom, 0.014. It
         is clear quartz at the look's depth (s.6.5, s.6.10), as every quartz centre; air made
         it lighter.
       - *Look options* (runs/hollow-air/dark-probe/hollow-options.png; one exposure, 2.44;
         appearance only, ADR 0002; before the exit fix): A quartz without its absorber; B, C,
         D quartz scattering 5, 15 and 40 % of the stone's milkiest chalcedony (that row's
         phase function, borrowed: blue-heavy). Hollow centre / ring: A 0.018 / 0.071, B 0.031
         / 0.088, C 0.071 / 0.170, D 0.139 / 0.282.
       - *Fur: the crystals' form.* agatesim's crystal metric is rotationally symmetric (a
         cone tip on a round prism: `Crystals.pair_times`, `CRYSTAL_TIME_CUDA`), so the tips
         read as uniform fur. The six-faced tips the owner approved are the first step,
         untested as the fix; milkier crystals soften faces, so both are judged together.
       - *Square cushion: the bands.* agatesim's `nodule-irregular` is one fixed union of
         seven spheres (`_LUMPS`; the lobate vesicle one fixed `_LOBES`), so every irregular
         stone has the same outline. On 4/4's cut its four lobes (the outline radius's
         fourth harmonic, 0.11 of the mean) become corners inward: 0.20 at the last
         chalcedony surface, 0.18 at the hollow (the crystal layer rounds them a little).
         Wall distance does this (ADR 0005, "Corners stay sharp to the centre"); real bands
         commonly lose their sharp edges toward the centre [@moxon2013, p. 228].
     - *Owner's verdict on the options (2026-11-19 night):* the milky crystals look good,
       C and D the most realistic. Then, on Claude's recommendations: the crystals lining
       an open hollow first, each stone drawn between C and D, white rather than bluish
       (neutral scattering); filled quartz centres keep item 16's look until the owner has
       seen C-D on one, with a backlit slice. The square: each irregular and lobate
       stone gets its own lumps (nodule, agatesim's drawn solid, checked first), then the
       owner judges the corners; corner rounding in agatesim not chosen. `effective`, look
       choices; reading first (item 19 B).
     - *Reading on milky druse (2026-11-20; helper report notes/n1-reading/item19-milky-quartz.md,
       two critic passes).* Centre and lining quartz in agates and amethyst geodes is mostly
       called colourless [@goetze2020; @comminfischer2010] or, at one agate locality, clear
       [@gilg2003, p. 1012] (*verified* as wording; whether "colourless" also means clear is
       open). Whitish-only geodes occur [@morteani2010, p. 933] (*verified*); no source gives
       how often, and none reports milky bases, milky zones or a milky layer under amethyst
       in agates; colourless quartz precedes amethyst, which is never called milky
       [@gilg2003, p. 1009]. Geode inclusions sit on growth planes and healed fractures and
       are almost all one-phase liquid [@gilg2003, p. 1013] (*verified*); no number density
       or volume fraction exists for geode quartz. Clear and milky zones alternating along
       growth faces are a vein texture [@dong1995, p. 1842] (*verified* for veins only).
       Neutral (white) scattering from inclusions of a few µm or more, and forward-peaked
       scattering, rest on transfer from ice, alumina and vein quartz (*plausible* at best).
       C-D sits nearer milky vein quartz than the sparse inclusions agate papers describe
       (inference). **Assumption stated:** milky hollow linings are the owner's `effective`
       look choice, not a physical claim. C-D as shown were total mu_s with the borrowed
       row's blue slope (blue/red 2.3) and two-lobe phase function, so the neutral build is
       matched to C-D by lightness (hollow centre and ring), not by copying mu_s.
     - *Owner's choices after the reading (2026-11-20):* milkiness even within each stone's
       lining (no base-to-tip fade, no milky shells: those are vein analogues only); a
       per-stone spread from near-clear up to D (replacing "between C and D"; some hollows
       will read darker, as clear quartz does); amethyst-lined hollows: one stone rendered
       both ways (milky as the others vs barely milky), the owner picks. `effective`.
     - *Built (2026-11-20; awaiting the owner's look).* `OpticsTable.milk_mus`: neutral
       scattering (every channel alike) added as lobe b to quartz laid from the end of the
       early stage on (`milk_from`, as the tint), so early wall crystals stay clear and an
       amethyst lining takes tint and milk together; set by `optics_for` on quartz-lined
       hollows only (quartz-filled centres keep clear quartz). Its asymmetry `MILK_G` 0.94
       is Mie for water in quartz (m 0.863) over log-normal diameters with medians 2-50 µm
       (0.938-0.957, flat across the channels; Q_sca ~2, so neutral;
       runs/hollow-air/milk_g.log): `physical` for that inclusion, liquid by
       [@gilg2003, p. 1013], sizes assumed. Strength by lightness on 4/4 (probe set-up,
       after d176428; runs/hollow-air/milk_probe.py, milk_probe.log, milk_levels.log): the
       hollow's centre over the chalcedony face reads 0.547 for the borrowed C and 1.052 for
       D; neutral 13.1 and 34.8 per mm match them, and at both the ring and the rim agree
       within 2 %, so one strength matches the whole hollow. Per stone a level drawn
       uniformly in 0-1 on a stream spawned after the grades' (sheets 0-11: every other
       draw unchanged, checked), mapped so levels step evenly in that lightness from
       `MILK_NEAR_CLEAR` 2 per mm (level 0; an assumption: barely milky) to D (level 1).
       The strengths are `effective`, read on one stone. The stand-in hollow (backlit
       slice, close-ups) rendered a void as its lining's material, which filled a slice's
       hole with the milk. Stand-in renderings of a milky lining now carry a void mask (1 at
       void nodes; `Scene.voidf`, `CutRenderer._void_mask`): where its trilinear value
       passes 1/2 the camera takes the profile's last entry, the last step without the
       milk. Stones without milk, and the look with the hollow as air, are unchanged bit for
       bit. (First built as a growth time past the run's end at the void nodes; an
       independent review the same night found that, interpolated, it passed through every
       later step in the cells along the wall, and the mask replaced it.)
     - *Owner's verdict on the level sheet (2026-11-20; runs/hollow-air/milk-probe/
       owner-sheet.png):* levels 0.67 and 1 both work, neither clearly better; amethyst
       "definitely" near-clear. On Claude's recommendations: about 4 in 5 untinted lined
       stones draw between 2/3 and D, 1 in 5 below (`MILK_HIGH_FROM`, `MILK_LOW_SHARE`,
       `draw.milk_level`, one draw on the same stream); amethyst and smoky linings stay
       near-clear (level 0). `effective`.
     - *Milky filled centres (2026-11-20; the owner's look, owed since 2026-11-19).* Probe
       (runs/hollow-air/filled_milk_probe.py, .log; sheet filled-milk/owner-sheet.png): sheet
       0 stone 1 (`draw_sheet(0)[0]`; vesicle, quartz-filled 0.29, untinted, neutral; the
       centre 18.4 mm across
       as an equal-area circle on the cut) with the shipped neutral milk on its centre quartz
       (one row, every quartz step from the early stage's end) at clear, level 0 (2.0 per
       mm), 1/3 (10.2), 2/3 (20.3) and D (34.8); the look (5 mm, one exposure for all, the
       clear render's own 2.39) and the 3 mm backlit slice; 0.2 mm grid, half the pixels,
       256 spp; 172 s in all, RAM peak 0.85 GB, GPU 1.22 GiB. The centre over the
       chalcedony (linear) reads 0.112, 0.218, 0.898, 1.464 and 1.996: one level reads far
       whiter in a solid centre than in a lining round air (D twice the bands' lightness);
       backlit, the centre turns from white (clear) to dark grey (D). Control: the
       chalcedony's rows are unchanged, yet it lightens 1.3, 3.7, 4.4 and 4.9 % with the
       level: light from the whiter centre reaching the bands through the slab. The look
       holds the face's lightness with the centre counted (`look_exposure`): the renders'
       own exposures fall to 2.29, 2.12, 2.08 and 2.05, so a milky filled stone's bands
       come out 4-14 % darker than with a clear centre, as a camera's would; kept so
       (owner, 2026-11-20: camera-like, as the milky hollows; an exact hold would need a
       clear pre-pass per stone).
     - *Owner's choice (2026-11-20), on Claude's recommendation:* "mostly glassy grey":
       about 4 in 5 untinted filled centres between level 0 and 1/3, 1 in 5 between 2/3 and
       D. Grounds: one level whitens a solid centre far more than a lining, and centre quartz
       in agates is mostly called colourless (the reading above), so a chalk-white core sits
       nearer milky vein quartz (inference). `effective`.
     - *Built (2026-11-20).* `StoneRecipe.takes_milk`: quartz-lined hollows and untinted
       quartz-filled centres (thunder eggs' too); tinted filled centres stay clear, item
       16's look (an assumption: the owner has not seen them milky). `draw.filled_milk_level`
       (`FILLED_MILK_LOW_TO` 1/3, `FILLED_MILK_HIGH_SHARE` 0.2) on the same draw as the
       linings' (every stone already took it, so no other draw moves); `optics_for` gives
       `milk_mus(level)` from the same step as for linings. Sheets 0-11: 48 filled centres;
       of the 41 untinted, 35 draw glassy grey (2.0-10.1 per mm) and 6 white (20.6-33.4);
       the 7 amethyst and smoky ones stay clear.
       Tests (test_look): both centres take the milk, even in lightness; controls: solid
       and tinted filled centres take none (the tint kept); the shares on the mapping, no
       filled level between 1/3 and 2/3. Checked through the shipped path
       (runs/hollow-air/filled_built_check.py, .log; filled-built/): sheet 0 stones 1 and 9
       (a thunder egg, level 0.14) and sheet 1 stone 10 (white, 0.68) at the probe set-up,
       each drawn level reaching `optics_for` (asserted); 322 s for the three, RAM peak
       1.36 GB, GPU 1.33 GiB.
     - *Tinted filled centres take a little milk (owner, 2026-12-03; from ADR 0021's
       part 2 pilot).* On sheet 100 stone 1 the cut only grazes an amethyst centre in an
       onyx stone, and the centre drew near black (mean 19, 18, 20 of 255 at exposure
       7.6): clear quartz sends no light back, and the black bands under it send none
       either. Not a fault of the code: sheet 0 stone 11, the look approved on 2026-11-18,
       redraws to the same pixels today. Probe (runs/look-leads/milk_probe.py; the milk
       passed in through the base optics, no source change): stone 1 at levels 0, 0.15
       and 0.35, sheet 0 stone 11 and the smoky sheet 6 stone 7 at 0 and 0.15. The owner
       chose "B to C, varied": each tinted filled centre draws its level evenly over
       [0, `TINTED_FILLED_MILK_TO`] (0.15; 2.0 to 5.6 per mm), on the draw every stone
       already took, so no other draw moves. `effective`: a look device standing in for
       the scatter of flaws and grain boundaries that the render does not model, not a
       claim that colour-centre quartz is milky [@gilg2003, p. 1009 calls it clear].
       Tinted linings stay at level 0. `takes_milk` is now every quartz centre. Checked
       against recipes saved first (runs/look-leads/baseline/): on sheets 0-11 and 100
       only the 8 tinted filled stones differ, and only in `milk` (0.050 to 0.144).
       Tests (test_look): a tinted filled centre takes tint and milk; controls: a tinted
       lining above 0 and a tinted filled centre above its range are refused, tinted
       linings and solid centres stay at 0 on the sheets.
       Through the shipped path (runs/look-leads/after/): stone 1, drawn at level 0.051,
       has a centre of mean 99, 92, 98, between the probe's level 0 (75, 70, 74) and 0.15
       (136, 127, 134), against 19, 17, 20 before; control: sheet 100 stone 3 (no quartz,
       no floor) renders to the same bytes as before, look and backlit.
     - *Thick clear floor layers are drawn less clear (owner, 2026-12-03; from ADR 0021's
       part 2 pilot).* On sheet 100 stone 7 the floor's first layer drew as dark as the
       backdrop (mean 62, 62, 59 of 255 against the backdrop's 68, 66, 66) and the reader
       reported an open void there. It is no hole: the cut holds chalcedony, one band
       6.0 mm high at the cavity's lowest point (4.8 mm on the cut) in a stone with
       0.54 mm bands, translucency 0.76, no impurity. A
       cavity's narrow bottom fills fastest (agatesim settles by volume), so a floor's
       first layers are its thickest, and a clear one shows the look's
       whole depth (item 16). Not a fault of the code. Probe
       (runs/look-leads/floor_probe.py; the record's translucency capped for that band's
       steps, no source change): caps 0.45 and 0.25; the owner chose 0.45, "half as
       clear", and that thin clear bands stay as they are.
       How clear floor stretches came out in four whole-face looks
       (runs/look-leads/stretch_look.py; height on the measuring column, the rest on the
       cut's pixels):

       | Stone | Stretch, mm | Translucency | Impurity | Look, mean of 255 |
       |---|---|---|---|---|
       | 100/7 | 5.96 | 0.76 | 0.00 | 61 (backdrop 67): read as a gap |
       | 100/10 | 4.02 | 0.70 | 0.31 | 116 |
       | 11/10 | 3.66 | 0.78 | 0.12 | 81 |
       | 11/10 | 2.74 | 0.87 | 0.08 | 72 |
       | 10/9 | 2.64 | 0.84 | 0.06 | 93 |
       | 10/9 | 2.10 | 0.88 | 0.14 | 69 |
       | 11/10 | 1.58, 1.04 | 0.78 | 0.13 | 88, 89 |
       | 100/7 | 0.96, 0.96 | 0.68, 0.80 | 0.11, 0.14 | 122, 116 |

       A very clear band draws dark at any height (the depth look the owner chose with
       item 16), so darkness alone is no fault; a dark band several millimetres high is
       what reads as a gap. *The rule* (`layers.clear_floor_ranges`, `floor_capped`):
       where floor chalcedony clearer than `FLOOR_CLEAR_FROM` (0.6) runs for
       `FLOOR_CLEAR_MM` (3 mm) or more of the floor's height, its translucency is capped
       at `FLOOR_CLEAR_CAP` (0.45), whatever its pigment. All `effective`. The cap is
       the owner's pick, made on the 6.0 mm layer. The two limits are Claude's
       assumptions, read off the table (6.0 mm a gap; that 2.6 to 2.7 mm still reads as
       a band is Claude's reading, and the 2.7 and 2.1 mm stretches draw nearly as dark
       as the gap); the owner was shown the edge (10/9 unchanged, 11/10 before and
       after) with the confirmation sheets.
       *The pigment clause, built and withdrawn (2026-12-04).* The first build also
       asked for impurity below 0.2, Claude's assumption from one render (100/10,
       impurity 0.31, drew light) and not part of the owner's pick; it kept the rule to
       4 of the 30 floor stones then seen. On the next unseen sheet (ADR 0021's repeat
       pilot) a 5.7 mm layer with translucency 0.82 and impurity 0.23 drew at grey 56
       against the backdrop's 67, a gap again (101/11), and 4.6 mm of clear floor with
       impurity 0.30 to 0.55 drew near black in an iron stone (101/12). So impurity does
       not tell which thick clear layers draw dark. The owner was shown the plain rule
       on three stones, before and after (runs/look-leads/plain_rule.py, the limit
       patched and no source change; plain-rule-before-after.png): 101/11's gap and the
       broad dark band in the middle of its floor turn pale, 101/12's bottom turns tan,
       and the control 100/10 changes on 1.9 % of its image, lighter (mean 127 to 162 of
       255 there). They chose the plain rule, knowing five more seen stones change
       unseen. With it 12 of the 33 seen floor stones are capped (sheets 0-11, 100,
       101; runs/look-leads/caps-all.txt): the four below over the same growth times as
       before, and 5/4, 5/7, 6/11, 7/11, 11/7, 100/10, 101/11 (two stretches) and
       101/12; the built ranges on the three shown stones equal the probe's. The height is
       measured on the stone alone: a column up from the cavity's lowest point, 0.02 mm a
       step, read from the per-step fields without the roughness, so no cut, pixel size
       or random draw enters; a stretch runs while the floor's own points stay clear
       (an early crystal or a bulge of the wall on the column does not end it). The
       lowest point comes from a lattice search that keeps every lattice point within a
       step of the lowest: a first version followed one point only and came to rest up
       to 2.3 mm above the bottom where a broad bottom tied many (found before any use
       beyond sheet 100; runs/look-leads/column_check.py). Now the column's foot lies
       within 0.015 mm of the lowest point on all 30 seen floor stones, the floor's run
       on it is unbroken, and the measure takes 0.01 to 0.10 s a stone. `build` stores
       the growth-time ranges; `per_step` applies the cap to the step's values, so the
       cut, the preview and the render's record agree.
       Checked against baselines saved first (runs/look-leads/floor_check.py): of sheet
       100's twelve cuts only stone 7's translucency differs, on 4.7 % of its face, at
       most 0.45 there; of the 30 floor stones on sheets 0-11 and 100, four were capped
       under the first build (3/8 at 5.7 mm, 8/11 at 4.4, 11/10 at 3.7, 100/7 at 6.0),
       and its thickest uncapped pigment-poor stretch was 2.7 mm (2/1, and 11/10's
       second layer). Tests (test_floor_clear): sheet 3 stone 8's layer is capped and
       nothing else on its column changes; sheet 11 stone 7's thick clear layer, which
       carries pigment, is capped too; controls: a floor with thin clear bands only
       (4/6), a thick stretch not clear enough (0/2, carnelian) and a stone with no
       floor take no cap.
       Through the shipped path: stone 7's look differs from the probe's 0.45 panel by
       0.06 of 255 on average; control as above (stone 3, the same bytes). In the backlit
       slice the capped layer passes less light (grey-beige where it was white). Sheet 11
       stone 10, where both rules act, was rendered before and after for the owner.
     - *Six-faced tips (step 6; 2026-11-20 night, the owner away; approved 2026-11-19).*
       Built in agatesim as ADR 0092 on its branch `six-faced-tips` (15ddc46; 5029fc7 the
       GPU's face choice without angles; 83ab9d0 its ADR note; not pushed: pushing and
       moving the pin wait for the owner). Each crystal is a hexagonal prism
       under a hexagonal pyramid, its faces at the 38 deg tip half-angle, turned by a
       draw crystal sites never used (no stream moves); `quartz_tip_faces` 6 in the
       recipes' crystal stage (`layers.QUARTZ_TIP_FACES`, `physical` for quartz). Nodule
       reads the row width and face count from agatesim (`voidbox.cuh` by
       AGATESIM_CRYSTAL_ROW, `voidgpu.pack_box` by `shape_numbers`), so it runs with the
       pinned agatesim (round, six-number rows) and with ADR 0092 (checked by putting the
       branch's source first on the path: test_voidbox, test_render_void, and the new
       six-faces test pass both ways; rechecked after the night's later changes, at
       90a7a73 against 5029fc7: 28 passed). *Adopted 2026-11-20 morning (owner: "push
       everything"):* agatesim main fast-forwarded to 83ab9d0 and pushed, the pin moved
       there, the shims dropped; the full suite had passed with that code (727). The shims (`FACES_KNOWN`, the #else path, the
       length test) go when the pin moves. On agatesim's quartz geode the hollow is
       2.93 % of the solid against 2.97 % round.
     - *The small lamp in the camera (step 5; 2026-11-20 night).* The void kernel now also
       renders under the disc lamp (L2, ADR 0007 7b), so crystal faces open to the hollow can
       glint; the soft look stays the default (the owner's word, 2026-11-19). As planned
       above: a path leaving through the open mouth inside the lamp's cone adds the lamp's
       radiance (no face there, so no n^2); a shadow leg (direct, and both mirror legs) that
       meets the hollow's air carries nothing, tested at the flights' steps
       (`leg_meets_air`), since a shadow ray cannot bend at the wall; and a path that met the
       wall since its last real collision keeps phase weight 1, as NEE cannot make its
       route. Tests (`tests/test_render_void.py`), each with controls: a flat facet open at
       the face, tilted half the lamp's polar angle toward it, makes every open pixel read
       R(22.5 deg) Lr (an untilted facet, or one turned away, stays dark); under a wide lamp
       the combined estimate equals phase sampling alone over a buried air layer and an air
       sphere (shadow rays alone read darker; shadow legs let through the air read biased,
       control flag LEGS_IGNORE_AIR); with no air the void kernel gives the plain kernel's
       image under the lamp too, sample for sample. The matte bottom stays dome-only (no
       NEE reaches it), so a lamp pass takes the black bottom.
     - *The sparkle view (step 5, built; the owner's look 2026-11-20: "all looks good", on
       whole faces of 4/4, 1/9 and 10/8; the soft look stays the default).* `varietyrender
       --sparkle` adds, for a crystal-lined hollow drawn as air, `<stone>-sparkle.png`: the
       look plus a lamp pass on the same fill (`Rendering.lamp`, `sparkle_rgb`), exposed so
       the face without its hollow keeps the look's mean lightness; facets mirroring the lamp
       clip to white, as glints do in photographs. The lamp (`SPARKLE_LAMP`, all
       `effective`): a disc 45 deg from the normal toward the upper left, radius 5 deg (a
       desk lamp's shade from ~50 cm; L2's 2.5 deg lit a quarter of the facets) and half the
       dome's irradiance. *Glints, not fireflies:* counting every path that leaves through
       the hollow's mouth into the lamp, 4.0-4.8 % of 4/4's hollow pixels went white (probe
       set-up, runs/hollow-air/sparkle_probe.py), but light scattered in the milky crystals
       finds the small lamp that way about once in a thousand paths, by phase sampling alone
       (no shadow ray bends at the wall), so most were fireflies: counting only paths that
       never scattered (`Flag.MOUTH_GLINTS_ONLY`, the lamp pass's default) left 0.16 %, a few
       sparse glints. The scattered glow so left out is faint (a test's tilted facet over a
       scattering stone: ~1 % of the glint at 2.5 deg); a documented bias. The lamp pass
       runs at a quarter of the look's samples (`SPARKLE_SPP_SHARE`): a glint pixel
       saturates once any sample mirrors the lamp. Cost (runs/hollow-air/lamp_cost.py,
       64 spp): the leg test was 3/4 of the lamp
       pass (58 s; 13 s without it, the dome look 7 s), since the milky lining scatters and
       every collision there sends a leg through the crystals, each step evaluating 8
       crystals. Clipping legs to the box changed nothing (they lie in it); skipping ahead by
       the air test's own values brought it to 40 s (phi changes at most ~1.2 per mm; for the
       crystals' level the review's provable bound, -level / K - sqrt(3) h with K =
       max(elongation, 1 + cot alpha), since the box's 8-corner estimate can overstate the
       arrival by up to K sqrt(3) h; skips capped at 4 steps; the tube cores' jump in phi is
       bounded by the cap only). A leg that leaves the shell below the slab is blocked, as a
       phase path there meets the bottom's rule. With the safe bound the skips gain little:
       a lamp pass costs ~8 looks a sample (4/4: 362 s against 44 s at 256 spp, probe
       set-up), so ~12 min a whole face at 128 spp. Tests: the composite keeps the face's mean lightness
       (sRGB luminance, as `look_exposure`) and lights the hollow (control: a lamp of no
       irradiance gives the look back); the combined estimate equals phase sampling over a
       real stone's box too (control: legs let through).
     - *The "grey patch" lead (2026-12-07; ADR 0021 part 2, written down on sheets 101 and
       102).* Wide hollows lined with milky crystals read, shown small, as a filled grey
       patch, not an open hollow. Appearance only (ADR 0002); the owner judges by eye.
       - *Row A, today's renders* (runs/look-leads; sheets 100-102, 12 hollows). Read as
         open: small clear hollows (100/6, 100/8, milk 0) and half-domes over a floor
         (101/11, 102/12). Read as patches: wide (open 0.51-0.58), milky (0.70-0.85)
         hollows without a floor (101/10, 102/2, 102/6, 102/10). Claude's grouping by eye.
       - *Depth below the cut (option B)* (hollow_depth.py; 3D sampling along the face
         normal at 0.1 mm, 1,500 open pixels a stone): patches 0.37-0.75 deep for their
         width, the open-reading stones 0.65-1.33; each hollow is cut 0.34-0.82 of its
         height from its bottom. Depth alone does not separate the groups (100/6 0.65 open,
         102/6 0.75 patch); milk and a floor do. *Verified* as measures on these 8 stones.
       - *Two levers (option C)* (hollows_c.py; 102/2, 102/6, 101/10; ~55 min): the small
         lamp (sparkle view) and milk level 1/3. Neither changes the read much at sheet
         size: the lamp adds sparse glints (mouth glints only; it does not test a key
         light's shading), less milk darkens the hollow a little. Each tile auto-exposed.
       - *A fault found: the 5 mm ring.* 102/2's hollow showed a dark ring exactly on the
         contour where the far wall is the look's depth D (5 mm) deep (ring_check.py).
         Cause: a path that came through the air into a far wall less than D deep still met
         the slab's bottom at D, so a wall just above D drew thin over the bottom; one just
         below D had the shell (option (b) above). *Fixed (2026-12-07):* a path that has
         been in the hollow's air does not meet the bottom while in the shell, above D too;
         a path from the face meets it as before (owner's option (b) unchanged for those).
         Probe (seam_probe.py; the test stone, homogeneous milky stone, over a no-bottom
         reference): just above D / just below D 0.77 / 0.76 fixed, 0.31 / 0.57 before.
         Test `test_the_far_wall_has_no_seam_at_the_slabs_depth` (control
         `voidgpu.SLAB_BOTTOM`). Stones without a hollow drawn as air, the backlit slice and
         the browser previews (hollows near-black, no milk) are unchanged. On the three
         stones the ring is gone, the hollow's mean grey rises 5-6 levels (of 255), and the
         darker edge round 101/10's and 102/6's hollows goes too (that it is the same seam
         is inferred, not checked against the 5 mm contour): the
         hollows read more even, not deeper (seam_after.py, seam-before-after.png). A whole
         face's look took 80-235 s a render on the GPU (seam_wider.py's logs). The
         shell's exit rule still darkens the far wall against a no-bottom reference
         (0.69-0.86 on the probe), smoothly. The owner's look on the fix is pending.
         On 4/4, where the milk strength was matched (MILK_CURVE), the hollow's centre
         over chalcedony is 0.942 after the fix against 0.935 before (+0.7 %;
         seam_wider4.py): the match stands, nothing retuned. *Verified* as a measure on
         that stone.
13. **Scattering by place: white plumes** (track B; 2026-11-20: reading done, the owner's
   picks, the probe judged; built the same evening, the owner's look pending).
   - *Reading* (helper report notes/n1-reading/item19-white-plumes.md; the quotes below
     re-checked in the local PDFs). Del Norte thunder-egg opal "is invariably an opaque to
     translucent white, with textures in hand samples ranging from vitreous ... to
     chalky", "heavily included with an unknown substance" that accounts for its white
     colour and opacity, while "in thin sections under plane-polarized light the opal has
     an overall tan to pale brown color"; one sample n = 1.444 [@kile2002, p. 258]. "White
     plume structures were identified as a phase of opal" [@kile2002, p. 260]. Both
     *plausible* (a magazine); that the white plumes look like the p. 258 opal is
     inference. Green moss is "commonly mantled with cryptocrystalline silica (opal-CT) of
     milky-white color" [@zhang2026, p. 3], the same opal-CT "brown" in section yet
     "macroscopically appearing milky white" [@zhang2026, p. 7] (*verified*). Relict
     plumes are filled with clear chalcedony [@pabian1994, p. 14] (*plausible*). No
     refereed study of white plumes as such, no frequency, no scatterer size, no measured
     strength; trade lists white plume agate from Nevada [@fossilera2026] (*speculative*).
     "Ghost plume" was not found; one popular page calls faint inclusions seen against the
     light "phantom" plumes, not white ones [@geologyin2023] (*speculative*).
   - *Physics (inference).* Opal's index sits near chalcedony's, so the white needs
     scatterers inside it. White in front light and tan-brown in thin section fits
     sub-micron scatterers, which take blue out of the transmitted light (the size rule of
     [@pelto1956]), or a weak stain. No source describes a thick backlit slice: its tan or
     grey shadow is a prediction (*speculative*).
   - *Owner's picks (2026-11-20).* "Let the reading decide" between faint and opaque: the
     reading supports both, so the look sheet shows (A) white opal plumes, one body that is
     solid where thick and faint where thin, and (C) white rims, 0.1-0.7 mm, round coloured
     plumes and green moss; each under both colour readings (sub-micron: bluish white, tan
     backlit; micron: neutral white, grey backlit), the owner's eye to pick. Not veils
     alone, nor colourless relicts. The opal papers [@gaillou2008; @goetze2021] are skipped
     for now. `effective` throughout.
   - *Probe (approved 2026-11-20; probe code stays outside the package until the owner has
     judged the sheet).* The camera already swaps a sample's material by place: where the
     void mask (`Scene.voidf`) passes 1/2, `matid` takes the profile's last entry (s.6.12,
     the milky lining's stand-in hollow). The probe passes a plume mask (A) or a rim mask
     (C) there, and a white opal row as that entry, on stones without milk, hollow or
     shifts: no kernel change. The plume mask comes from the fill's own sub-samples (each
     node's share inside a plume), the rims from a distance transform on the node grid
     (plumes and moss alike; agatesim's exact plume distances are not exposed). For A the
     plume pigment is left out of the bake; for C it stays. White rows from
     `mie.pore_part` (pores in opal; their sizes are assumptions). Controls: the mask at 1
     everywhere against a render of the white row alone; the neutral row must backlight
     grey, never tan. Limits: the mask is hard-edged at the node grid, and fronds thinner
     than a node drop out.
   - *Probe, measured (2026-11-20; runs/white-plumes/probe.py, probe.log; owner sheets
     probe/owner-plumes.png, owner-moss.png).* Sheet 0 stone 12 (black-brown plumes, solid
     centre; 43.0 M nodes at 0.1 mm) and stone 9 (green-moss thunder egg, its milk taken
     off; 27.4 M nodes); full pixels, 256 spp; 1947 s in all, RAM peak 5.37 GB, GPU 2.94
     GiB. White rows (air pores in opal, equal volume per radius; transport mu_s (1 - g) at
     550 nm): sub-micron (radii 0.07-0.14 um) mu_s 11.8/7.6/5.1 per mm at transport 4 and
     47.2/30.3/20.3 at 16 (blue/green/red), g 0.57/0.47/0.39; micron (1-2.5 um) mu_s ~90
     per mm at 16, g 0.82, neutral (water pores there scatter at g 0.98 and would need ~870
     per mm). Lightness of the inclusion pixels over the chalcedony (look): today 0.27;
     faint 1.77; solid 2.68 for both kinds. Backlit red/blue over the chalcedony's:
     sub-micron 1.35 (faint) and 1.45 (solid), the tan shadow; micron 1.11, near neutral
     (the slight warmth likely light diffused through the iron-tinted chalcedony round it:
     inference). Rims 0.3 mm: over the chalcedony 1.59 round plumes, 2.28 round moss.
     Control: the mask at 1 on every node against a table whose every band row is the
     white row: 0.54634 against 0.54636 (ratio 1.0000). Costs: the white row raises the
     majorant, so the look took 164 s (sub-micron) and 303 s (micron) against 90 s
     without. Limits as stated: hard edges at the node grid.
   - *Owner's verdict (2026-11-20), on Claude's recommendations:* per-stone strength from
     faint to solid (tiles 2 to 3: transport 4 to 16 per mm at 550 nm), and white rims on
     plume and moss stones; the bluish kind (sub-micron; tan backlit), which the two
     sources' description matches and which renders quicker; about 1 in 4 plume stones
     with white plumes and about 1 in 4 plume or moss stones with white rims, never both
     on one stone. Rates, strengths, rim width (0.3 mm as shown) and pore sizes are
     `effective`.
   - *The build, after the sheet (proposed; the owner approved the plan 2026-11-20).* A
     per-node white share grid (trilinear), the white row picked with that probability at
     each tentative collision (unbiased for the mixture under delta and ratio tracking),
     so edges and thin fronds fade instead of dropping; the extra random number drawn only
     where the grid exists, so other stones render bit for bit as before; the shift
     lookup skipped for the white row. The share comes from the bake's own sub-samples
     (as the probe), rims from a distance transform on the node grid (no agatesim
     change). Costs: 4 bytes a node; the look ~1.8x slower on white stones (probe).
   - *Built (2026-11-20 evening; `nodule.render.whiteopal`).*
     - *Recipe.* `StoneRecipe.white` (none, plumes, rims) and `white_level` (0 faint to 1
       solid), from a stream spawned after the milk's; every stone takes two uniforms, so
       no other draw moves (sheets 0-11 redrawn: no other field of the 144 stones
       changed). Below 1/4 white plumes (plume stones); the next 1/4 white rims (plume and
       moss stones); never both. A white plume's level is the second uniform, even in the
       logarithm of the strength: `nodule.varietyrender.white_transport` gives 8 x
       2^level per mm since the owner raised the floor (below; built as 4 x 4^level, the
       faint to the solid tile). Rims take level 1, solid as the owner
       saw them (*assumption*: a faint 0.3 mm rim barely shows; a spread would move no
       draw). Sheets 0-11: 4 of 13 plume stones take white plumes (sheet 0 stone 12 at
       0.79, sheet 1 stone 2 at 0.76, sheet 2 stone 5 at 0.28, sheet 7 stone 6 at 0.12)
       and 7 of 37 plume or moss stones white rims (on plumes: sheet 4 stone 1, sheet 5
       stone 1, sheet 11 stone 6; on moss: sheet 2 stone 12, sheet 3 stone 9, sheet 7
       stone 5, sheet 9 stone 10). Summaries read "white plumes 0.79" or "white rims";
       previews draw the plumes from a bluish grey (faint) to white (solid), rims white.
     - *Optics.* `OpticsTable.white` and `white_transport`; the white row, appended last
       (`Materials.white`), is the probe's sub-micron row (`white_optics`) over the
       matrix's absorption, one lobe, taking no shift.
     - *Bake.* With white the bake keeps each node's cover (`GrowthGrid.cover`, its
       share of its 8 sub-points in a plume or moss strand). For white plumes a plume
       sub-point gains nothing: the white row carries it at the matrix's absorption,
       where the probe's row lost the band's own pigment (max(0.13 - band, 0)).
     - *Share* (`white_share`). White plumes: the cover. Rims: (1 - cover) x clip(R / h
       + 1 - d, 0, 1), d a node's distance (nodes) to the nearest node at least half
       covered, R = 0.3 mm, h the spacing: a flat face's rim is 0.3 mm wide on average at
       0.05, 0.1 and 0.2 mm (the probe's hard rim: 0.3 mm at 0.1 but 0.2 mm at 0.2), on
       stone nodes only. The distance is worked in padded chunks of 64 rows (exact).
     - *Camera.* `Scene.white` (float32, trilinear) and `Cam.wrow`: `matid` takes the
       white row with the share as probability at each tentative collision (free flights
       and shadow rays, in both builds), drawing a number only where 0 < share < 1; a
       stand-in hollow wins; the white row keeps the layers' absorption and skips the
       shift. A scene with white and no white row is refused.
     - *Tests*, each with a negative control. tests/test_white_gpu.py: on n2-slice, a
       share of 1/2 equals the exact mixture row (lobe b the white row's, f = s mu_s,W /
       mu_s) under the dome, a directional light, the back light and the hollow-as-air
       build, |z| at most 1.4 (control: the mixture for 1/4, |z| 17-74); a share of 0
       renders as no share to 1e-7 relative (two identical renders differ by ~1e-7, the
       order of the GPU's float additions; control: 1/2 changes it); backlit, in a stone
       otherwise grey, a half share of the white row reads warmer at the same pixels, red
       over blue 3.51 against 1.0000 (control: a white row alike in every channel, 1.0000).
       Off the GPU
       (test_whiteopal, test_plumebake, test_materials): the white row (control: micron
       pores near neutral); the cover kept, pigment dropped for white plumes, the plain
       bake unchanged for rims (control: no cover without white); rims 0.3 mm at three
       spacings (control: the probe's hard rim, 0.2 mm at 0.2), exact in chunks
       (control: unpadded chunks), none inside strands or off the stone; the rates on
       20 000 uniforms (control: stones without plumes or moss take none); refusals;
       previews (control: no white keeps the tint).
     - *As before.* Sheet 0 stones 3 (milk, the hollow as air, the lining's stand-in
       hole backlit) and 12 (plumes), rendered with white off before and after the
       change: equal to 1.2e-7 relative.
     - *Against the probe* (runs/white-plumes/build_check.py, build_check.log; the probe's
       stones, set-up and ratios, 128 spp; stone 9's milk off as there). Stone 12 white
       plumes, faint (level 0) and solid (1): look 1.77 and 2.70 (probe 1.77, 2.68),
       backlit warmth 1.34 and 1.50 (1.35, 1.45). Rims: 1.68 round its plumes and 2.37
       round stone 9's moss (1.59, 2.28); the strands inside them read 0.44 and 0.37
       (0.39, 0.28), and stone 9's rim backlit 1.35 (1.10). Rims read whiter as they now
       take the part of a strand's edge nodes outside it (1 - cover) and the ramp past
       0.3 mm, which round a thin curved strand adds more than on a flat face; the
       owner's look decides whether thin moss stays dark enough (if not: start the white
       one node out, as the probe did). White nodes: 250 676 for the plumes (98 199 of
       them partial, which the probe drew or dropped at 1/2), 414 381 rim nodes round
       them, 865 050 round the moss.
     - *Costs* (measured, same run). The fill with the cover: 97-104 s on stone 12's
       43.0 M nodes (probe 98 s), 190 s on stone 9's. The look at 128 spp: 58 s faint, 85
       s solid, 86 s rims (the white row raises the majorant: faint less); backlit 26-41
       s. RAM peak 5.62 GB (probe 5.37: the cover and the share, 4 bytes a node each);
       GPU 3.10 GiB (2.94).
     - *Look renders for the owner* (runs/white-plumes/looks, `varietyrender
       --whole-only`, 512 spp; sheet owner-looks.png, close-up owner-faint-closeup.png):
       sheet 1 stone 2 (white plumes 0.76, milky hollow as air) 818 s (fill 636 s, look 67
       s, backlit 27 s); sheet 7 stone 6 (faint, 0.12) 161 s; sheet 5 stone 1 (rims on
       plumes, milky hollow as air) 530 s; sheet 3 stone 9 (rims on moss) 403 s; 34 min in
       all; peak RAM 1.9-4.5 GB a stone (sampled). The white coexists with the milk and the
       hollow as air; thin moss stays dark inside its rims; at level 0.12 white plumes,
       which take no pigment, nearly vanish at whole-face scale (a faint pale patch up
       close, nothing backlit): the owner's eye decides the faint end.
   - *Owner's verdict on the looks (2026-11-20 late), on Claude's recommendations:* the
     floor raised to the range's middle, white plumes drawn from 8 to 16 per mm (sheet 7
     stone 6 at 0.12 re-rendered at 8.7 per mm: a clear pale patch; 174 s); rims kept at
     solid strength; the build pushed (e8f46fc). Rims hugging their strand were kept
     (Claude's call: thin moss stayed dark on sheet 3 stone 9). Sheet 5 stone 1's backlit
     slice is nearly black, likely its onyx bands (not checked with white off).
14. **The red fix: probed, read, closed** (track C; 2026-11-20 night; the owner's
   decision). The question: would several wavelengths per channel explain the owner's
   carnelian pick (s.6.4: hematite k(650 nm) 0.05 against the source's 0.2) through a
   window between hematite's bands, as s.6.4 reasoned?
   - *Probe, measured* (runs/red-fix-probe/, scratch; no renderer change; seconds).
     Beer-Lambert transmittance of a pure absorber over one path length (0.5-10 mm), no
     scattering, at carnelian strength (impurity 0.3-0.9 x 4e-4 x 0.5). Full spectrum:
     380-780 nm in 5 nm steps, the CIE 1931 2-degree observer by Wyman et al.'s multi-lobe
     fit [@wyman2013] (coefficients checked against its Table 1), D65 entered by hand, XYZ
     to linear sRGB; ΔE is the CIE 1976 colour difference. Controls: a flat absorber gives
     the same colour in both models (ΔE 0.04); equal energy falls at xy 0.3331/0.3336 and
     D65 at 0.3127/0.3291 (CIE: 1/3, 1/3 and 0.3127/0.3290); a step absorber at 600 nm
     differs (ΔE 13.7, the negative control). With the default hematite (three readings
     off Go et al.'s Fig. 3, interpolated) the full spectrum's red channel acts as k(650)
     0.19-0.26; with Bedidi's curve 0.21-0.22, and carnelian turns olive. Only a
     hypothetical dip to k 0.08 near 615 nm gave the pick (0.03-0.10). *Verified* as
     arithmetic; appearance only.
   - *Reading* (two helpers; notes/n1-reading/item19-red-carnelian-spectra.md and
     item19-red-hematite-k.md, local). **No window, in stones or in hematite.** The
     absorbance of red and orange Beihong agates drops fast in the blue-green and levels
     off toward the yellow [@zhou2022] (*verified*); its eight traces, read off the
     figures, fall steadily past 700 nm, the heated hematite-rich one to a minimum near
     770-800 nm (*speculative*). Red Moqi agates' reflectance rises steeply at 560-620 nm
     with no dip at 640-690 nm [@zhang2023] (figure; *speculative*). Querry's hematite k
     falls steadily through the red in both rays, to a minimum near 780-800 nm
     [@refractiveindex2024; @querry1985] (*plausible*: a non-refereed report read through
     a database); Bedidi's is flat [@bedidi1993].
   - **The sources disagree on how much hematite absorbs in the red.** Read off Go et
     al.'s Fig. 3b (*speculative*, about ±0.02; curves told apart by legend colour), k at
     650 nm for their five retained sets: Vernon ~0.41, Scanza ~0.25, Chen and Cahan ~0.21
     and ~0.13, Querry ~0.07; the default 0.2 is their middle. Two sets they excluded plot
     lower still (Marusak ~0.03, Kerker ~0.015) [@go2022]; their methods were not read.
     [inference] Reflectance methods constrain a small k beside n ~3 poorly, so the high
     values are not secure either. The agate spectra cannot pick a set: their measurement
     mode is not stated [@zhou2022]; read as reflectance, their ratios match Querry's
     (mu_a 615/650 ~1.5, 700/650 ~0.65), read as transmission, Bedidi's (1.1, 0.9).
   - *Querry at full strength* (probe, part 2). Querry's two rays, averaged for small
     random particles ((2 o + e)/3 by absorption), absorb red like k(650) 0.074 and match
     the default in the blue and green to about 7 %. Carnelian with Querry in three channels
     against the owner's pick: ΔE 0.5-7 backlit and 2-13 plain (on displayable colours).
     With Querry's full spectrum the red acts as k(650) 0.022 at 0.5 mm rising to 0.106 at
     10 mm: thin parts glow redder and thick parts darken. That is what a full-spectrum
     build would add, and it is smaller than the sources' sixfold spread. Querry in the
     photo compare's IRON mix would move its bands by ΔE 1.6-35 and need ADR 0014's
     recheck.
   - *Decision (owner, 2026-11-20 night).* **The owner's pick stays** (hematite k(650)
     0.05 and carnelian loading x 0.5, both `effective`). The k is now *plausible*: it
     lies inside the measured spread, at its low end beside Querry. The loading was not
     examined and stays *speculative*. **The window
     reason of s.6.4 is withdrawn. Track C is closed:** no full-spectrum build, three
     channels stay, and the photo compare keeps the default (ADR 0014 stands). **In
     reserve, if the red is ever reopened:** Querry's hematite spectrum (both rays, 10 nm
     steps, 0.30-1.00 µm, copied unchanged from the public-domain database into
     `references/hematite-querry1985.toml`), in three channels or as a full spectrum; the
     probe holds the arithmetic. Reading that
     would raise its grade then: Querry's report (its method) and Marusak et al.'s film
     spectrum.
15. **Crystals in a quartz-filled centre: option D, a probe** (2026-12-08; built, OFF by
   default; default-on not yet decided).
   - *Why.* Filled centres rendered as one even material. The overnight mock-ups
     (runs/overnight-2026-12-08/REPORT.md s.3, painted, not rendered) offered A (as now),
     B (crystal columns off the wall, widening inward, a seam), C (B plus milky bases to
     clearer tips) and D (C plus the amethyst colour stronger toward the middle). The owner
     chose "try D, the combo approach" (2026-12-08 morning).
   - *Sources.* The catalogue says little about a hand-sized agate's quartz centre on a
     cut face. Mostly from big geodes and veins: crystals grow inward from the last band,
     fewer and wider toward the middle, with a mostly sharp contact. No source gives
     crystal size or visible grain at this scale. Every number below is therefore
     `effective` and an ASSUMPTION; the texture is *speculative* and appearance only
     (ADR 0002: no claim about how the quartz grew).
   - *Built* (`nodule.render.crystaltexture`; `OpticsTable.crystal_texture`, off at
     first; on by default since 2026-12-08 evening, below). The crystals are agatesim's own (agatesim ADR 0037: prisms from blue-noise
     sites on the last band, the first to arrive owning each point): the grid fill keeps
     each node's crystal id (`Fields.grain`) and growth time. (a) Milk: the centre's milk
     leaves the step rows for a scatter-only place row (`crystal_optics`: quartz with
     CRYSTAL_MILK_PEAK 2.4 x the stone's milk), each node taking a share that falls from
     a crystal's base to its tip (BASE_MILK 1.6 to TIP_MILK 0.4 x the mean) and differs
     per crystal (x(1 +- GRAIN_SPREAD 0.35)). The shares are scaled to mean 1/2.4 over
     the centre's nodes, so the owner's per-stone milk level (s.6 milky-lining choices)
     is moved around, not added to. (b) Tint: a tinted centre's colour-centre absorption
     gets a gain from TINT_BASE 0.5 at the crystals' bases to TINT_TIP 1.5 at the middle,
     x(1 +- TINT_GRAIN 0.25) per crystal, scaled to mean 1 over the centre. Only for
     `centre == "quartz-filled"` with no white opal and no band fade (they share the
     place row); refused with either. Render only: `preview_rgb`, the browser and the
     library pictures are untouched.
   - *Checks.* tests/test_crystaltexture.py: milk and tint keep their means, base
     milkier than tip, tint stronger inward, per-crystal spread, a direct table off and
     the switch moves the centre's milk to the place row (all passing). Look sheet
     runs/look-leads/centre-d/centre-d.png (local): 102/4 (lilac-grey amethyst centre)
     on and off, rendered; 102/11 (white centre) on and off. Control: the switch left
     the optics of the 16 stones on sheets 102 and 103 without a quartz-filled centre
     unchanged (16/16). Today's full render path (`render_stone`) changes 102/4 as the
     sheet's probe did (on minus off: the same mean, correlation 0.996). Mean milk share
     0.417 = 1/2.4, as built. Full suite with the probe in the tree: 830 passed. Every
     variety stone bakes its layers (`variety.layers.build`), so the tint ramp always
     applies when the switch is on. An untinted centre without milk gets no texture.
   - *Limits.* (1) Look and backlit slice share one grid fill, so they agree. A
     close-up (dust stones only) fills its own grid. The shares are scaled to that grid's
     own mean, and a crystal's base-to-tip place runs to the last quartz step that grid
     sees, so a crystal can look slightly milkier or clearer in a close-up than in the
     whole view. Not measured. (2) Cost, measured alone (2026-12-08, 102/4, whole view only,
     two runs each way): 542-545 s off, 573 s on (+5-6 %; the fill 297-299 s against
     302 s); peak working set 1.65 GB off, 1.77 GB on (+0.12 GB).
   - *The owner's verdict* (2026-12-08 late morning, on centre-d.png): **"looks great."**
     Optional: lighten the build-up toward 102/4's middle by at most 15 % (TINT_TIP 1.5
     to no lower than 1.275). The owner leaned toward leaving it as is, so it is **kept
     as built**, and the 15 % stays open.
   - *Decided: on by default* (owner, 2026-12-08 evening). `OpticsTable.crystal_texture`
     is now `bool | None`, default None. A table built directly reads None as off (plain
     rows, so white-opal, fade and milk tables are unchanged). `optics_for` reads it as
     on and sets True for a quartz-filled centre with a free place row, False otherwise;
     `OpticsTable(crystal_texture=False)` as the base is the off control. Check: before
     and after, `optics_for` on the 38 cabinet stones (sheets 102 and 103, the type and
     fragment stones) differed only in this switch, only on the 8 quartz-filled ones
     (102/4, 8, 9, 11; 103/3, 4, 6, 11). Tests: on by default for a filled centre, and
     off for a solid or lined centre, with white opal, with a fade, with an explicit
     False, and for a direct table. Full suite 831 passed. Those 8 cabinet stones were
     re-rendered with it (runs/cabinet-rerender-d-2026-12-08, local; look and backlit
     before/after sheets there) and swapped into the cabinet. Visible on 102/4 (amethyst
     darker inward, feathery under backlight), 102/11 and 103/6 (radiating crystals in
     the white centres); the other five barely change (small or near-clear centres).
   - *Cost, revised.* The +5-6 % above was measured on 102/4 (milk 0.07) only. On milky
     filled centres it is about double: 103/3 (milk 0.72) 203 -> 392 s and 103/6 (milk
     0.77) 247 -> 490 s, from the backlit (52 -> 115 s, 43 -> 129 s) and look passes; the
     grid fill did not change. These compare tonight's renders, each run alone, with the
     cabinet's earlier renders (older code, conditions not recorded), not a controlled
     on/off run. 102/11 (milk 0.85) took 1541 s against 2912 s before, but its fill
     was faster too (974 against 2569 s; older code), so its D cost cannot be read off.
     Peak memory with D on was not measured on these 8.

## Consequences

- Variety stones render with every ADR 0018 layer; open cavities with a stand-in (s.6.7);
  the host rind and specks are drawn on the look after the render (s.6.8).
- `Layers` implementations must split their work (`per_step` and the call).
- The renderer's record now holds white fade and quartz iron; earlier stones (no
  layers) are unchanged.
- White opal scatters by place (s.13): a per-node share grid and one white row in the
  table; stones without white render as before (to the GPU's float-addition order).
- The renderer keeps three wavelengths (s.14); the carnelian red k stays `effective`, now
  *plausible*, with Querry's hematite spectrum held in reserve.
