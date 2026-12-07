# 23. New stone types: carnelian and sard, plain chalcedony, jasper, puddingstone

- Status: accepted (owner, 2026-12-05): the types, their taxonomy and the two new layers
  below. Built in later sessions; the look-sheet numbers here are a throwaway probe's.
- Date: 2026-12-05
- Builds on: [ADR 0018](0018-the-variety-gap-broad-mock-ups.md) (the recipe and its
  parts), [ADR 0019](0019-rendering-the-variety-layers.md) (the renderer),
  [ADR 0002](0002-founding-nodule.md) (graded claims), [ADR 0003](0003-scope-a-3d-specimen-simulator.md)
  (complete 3D nodules).

## Context

On 2026-12-03 the owner chose the stone types to add before a feature freeze: plain
chalcedony, carnelian and sard nodules; opaque jasper with mottle, cracks and dendrites;
brecciated jasper; banded jasper. Orbicular and picture jasper and non-chalcedony stones
are skipped. Each new type was to be built from existing parts where it can be, after a
literature pass and a look sheet by eye.

## The literature pass (2026-12-05)

Eleven sources were read or reread for the new types (catalogue commit 0c5a908). What
they support, by grade (ADR 0002):

**Carnelian and sard.**
- *Verified:* a deposit of unbanded carnelian pebbles, mainly red, much less often
  reddish-orange or yellow; massive, translucent, waxy lustre; banding absent in every
  piece; no macroscopic quartz; pebbles subangular to subrounded, 1.0 to 5.5 cm
  [@volkert2023, pp. 8-9]. Unbanded red carnelian holds about 1.1 wt% Fe2O3
  [@volkert2023, p. 12].
- *Usage only (no refereed boundary found):* carnelian is a red or orange chalcedony;
  "the absence of banding in carnelian distinguishes it from agate" is the authors'
  convention, citing a website [@volkert2023, pp. 1-2]; a definition spanning
  yellow-orange to brown-red traces to a hobby magazine [@carter2016, p. 322]; sard is
  named only as a synonym [@volkert2023, p. 2] or not defined [@kenoyer2025]. Museum
  catalogue words span light orange to dark brown, often patchy ("light orange, yellow
  edge") [@caggiani2023, Table 1].
- *Plausible:* unheated carnelian greyish yellow to light brown, heated deep red-orange
  [@kenoyer2025, LA-ICP-MS and Dongola sections]; nodules 5-7 cm at western Indian mines
  [@kenoyer2025, Banganarti section].
- *Source disagreement, recorded, not reopened:* the pigment is hematite and goethite in
  red agate studies [@wang2025; @powolny2025] but "hydrous iron oxides" in a gemmology
  table resting on a personal communication [@fritsch1988, pp. 87, 95]. The carnelian
  colour fix stays closed (ADR 0019 s.14).

**Jasper.**
- *Usage only:* definitions conflict: an opaque impure chalcedony or chert,
  microcrystalline silica with iron oxide and clay, or a metamorphic material
  [@powolny2017]; "red jasper (chert and hematite)" in figure captions [@heimann2021,
  pp. 12-13].
- *Plausible (figures and outcrop descriptions):* banded iron formation with red jasper,
  white chert and grey hematite bands, often folded, with crosscutting quartz veins
  [@heimann2021, pp. 4, 12-13]; band scales from micrometres to metres with no
  hand-specimen numbers [@heimann2021, p. 1; @egglseder2018]; jasper as beds and as
  centimetre-to-decimetre nodules that bend the layers [@papineau2022]. No source read
  describes jasper filling a cavity. Analogues only: jasperoid red, black, yellow, green or brown, massive
  to brecciated and recemented by younger quartz [@madondo2021]; an opal-rich sinter
  called jasper, white to brown, red, orange and black [@crandell2014].
- *Not found:* breccia fragment sizes, cement fractions, band thicknesses in mm, vein
  widths, outer skins. The one breccia source is ore veins [@jebrak1997] (analogue).

**Puddingstone.** No refereed text could be read (time-boxed search, 2026-12-05); a
conglomerate, not a breccia. Its settings below are assumptions and the owner's
description.

**Owed by the owner (fetch list):** Grenne and Slack 2003 (Mineralium Deposita 38:625,
bedded jasper textures) first; Grenne and Slack 2005 (Economic Geology 100:1511);
Huggett and Longstaffe 2016 (Proc. Geol. Assoc. 127:327, puddingstone petrography);
optionally a 2024 Minerals paper on green jasper. They may refine numbers here; none
blocks the build.
*Read 2026-12-06:* the Minerals paper [@yuzbasioglu2024] is on red, brown and black
jasper, not green (green named once, second hand: chlorite, actinolite, epidote); it
changes nothing here.
*Read 2026-12-06 (the fetch list, all three in full by helpers):* both Grenne and Slack
papers describe sea-floor jasper beds and debris flows, the 2016 paper a silcrete; all are
analogues for stones cut from beds or conglomerates, none a cavity filling. They reopen
nothing by themselves; the options below are for the owner.
- *Plausible (analogue), banded jasper:* laminae seen by eye 1-5 mm, 'variably folded
  and disrupted', pinching and swelling and 'generally cannot be traced for more than
  3-5 cm'; under the microscope 0.1-1.0 mm [@grenne2003, pp. 629-630]. Red laminae hold
  more fine hematite, the dark grey ones more quartz or coarser hematite; lamination is
  typically blurred or broken up by brecciation [@grenne2003, p. 629]. Our bands
  (1.0-2.5 mm) sit inside that range; the owner's thinner flat layers (0.15-0.4 mm,
  chosen by eye) sit in the microscopic range. No fold sizes are given.
- *Plausible (analogue), veins and breccia:* wavy quartz veins in 'many samples', late
  veins up to 3 mm wide [@grenne2003, pp. 629-630, 633]; angular fragments up to
  several centimetres in a dark grey to black matrix, or, in later breccias, red or pale
  grey fragments in white quartz [@grenne2003, p. 629]. No cement fraction is given.
- *Verified (data; analogue for us), iron:* 5-15 vol % hematite [@grenne2003, p. 629];
  Fe2O3 2.7-18.3 wt % [@grenne2005, Table 1]. Our red jasper's iron oxide (0.006 by
  volume, set by eye in renders) is far lower. Colour depends on grain size and the
  renderer's absorption as well as on amount, so the setting stays `effective`.
- *Plausible, puddingstone (Hertfordshire):* 'Pebbles and cobbles are all flint', mostly
  well rounded, clast-supported in quartz sand cemented by quartz; many pebbles have
  rims 'darker or paler than the core', some concentric rings or 'a red or orange
  coating'; pebbles grey to grey-brown, matrix white, unstained or yellowish to orange
  (goethite) [@huggett2016, pp. 1, 3-5]. No sizes in mm; a helper's read-off of its
  Fig. 3 gives mostly 8-20 mm pebbles, 3-6 mm at one site (plausible only). Our pieces
  (about 5 mm, jasper, clear-to-white cement) are smaller and differently coloured.
- *Options for the owner (none built):* (a) banded jasper: let bands reach 5 mm and fade
  out within a few cm; (b) breccia: a dark matrix as a second cement colour; (c)
  puddingstone: larger pebbles (8-20 mm), grey-brown flint pieces with darker or paler
  rims, a granular sandy matrix that may be yellowish; (d) keep all as built.
- *Owner's choice (2026-12-06):* build (a), (b) and (c). The puddingstone of (c) is a
  second kind of puddingstone beside the one already built, not a replacement: 'there
  are a great many types and we needn't have all of them, but having a couple would be
  nice.' Rates and looks to be shown on look sheets before any render (not yet built).
  This is a scope change past the freeze of [ADR 0024](0024-feature-freeze-and-the-app.md)
  s.1, made by the owner.
- *Built (2026-12-07, overnight; looks judged by Claude's eye on look sheets, the owner
  asked for no consultation that night, so every rate and colour below is for the owner
  to judge; all `effective`):*
  - (a) Banded jasper's wall bands are drawn 1-5 mm (were 1.0-2.5), never wider than a
    tenth of the stone (a pebble kept one band across at 5 mm). Every banded jasper
    fades its bands out over patches of smooth world noise 18-30 mm in scale covering
    20-45 % of the stone (`BandFade`, a seventh stream): there red bands even out to
    the stone's iron and white and grey-black bands give way to red at a ragged
    threshold (fine noise 2.5 mm), so they end in uneven tips. Flat layers fade alike.
  - (b) Breccia cement: white 0.45, light grey 0.25, grey-black 0.3 (manganese oxide
    0.45, painted in previews with the renders' grey-black pieces' colour). Puddingstone
    matrix as before.
  - (c) The flint puddingstone: half of all puddingstones (a child of the fragment
    stream decides, so a jasper puddingstone keeps its pieces), pebbles 8-20 mm across
    (capped by the stone's size as before), well rounded and packed (corner 0.14-0.24 of
    the spacing, matrix 0.4-0.9 mm before rounding), every pebble flint: brown (iron
    0.62-0.92, half), grey (manganese oxide 0.32-0.55) or honey (goethite 0.6-0.8).
    50-80 % of pebbles carry a rim 0.6-1.6 mm wide: darker (x1.4-1.8), paler
    (x0.35-0.6, a pale cortex-like ring) or a red or orange coating (15 %). The matrix
    is sand, hashed per 0.3 mm grain in world coordinates: white (40 %; plain iron at
    most 0.06) or yellowish (goethite 0.12-0.35 times 0.55-1.45). Labelled 'flint
    puddingstone'. Two look rounds: the first (pebbles grey-tan and far apart in white
    sand) was too pale and too sparse for a clast-supported rock.
  - Seeds (*verified*, recipes of type and fragment sheets 0-39 and type sheets 101,
    103, 1, 104 and 180 against those drawn before): carnelian, plain chalcedony and
    opaque jasper unchanged (396 stones); jasper puddingstones unchanged (118); 122
    puddingstones are now flint; 106 of 240 breccias changed their cement only; every
    banded jasper moved (its fade; 84 of 132 also their band width). Agate sheets do
    not draw these types.
  - The fragment measure finds dark and sandy cement by the partition, not by low
    impurity (a sandy matrix can be as dark as a pale rim): `fragment_face(cut, cement)`;
    its old fixtures keep light cements. Tests: `tests/test_paper_types.py` (with
    negative controls: the same stone unfaded shows other bands where the fade lies;
    a face with no cement is one piece).
  - *Full renders (2026-12-07, one each, `render_stone`, GPU, 150-576 s; local only):*
    the dark breccia and both flint puddingstones (yellowish and white sand) render as
    their previews show them (sand speckled grain by grain, rims lighter or darker,
    grey-black cement blue-grey). Banded jasper: in renders the fade shows in colour
    only (white and grey-black bands end in red), while the red bands' light and dark
    banding carries on through the faded patches: that banding is scattering, and the
    renderer bakes only absorption from place to place (`nodule.render.layerbake`), so
    the fade is weaker in renders than in previews (*verified* on one wall-banded and
    one flat-banded stone). Making it fade in renders too would need the renderer to
    bake scattering by place: for the owner to weigh.
  - *Render-side scattering tried and reverted (owner, 2026-12-07):* baking the fade's
    scattering made the faded patches go fully flat, flatter than the previews, which
    the owner judged "look much better" (renders then kept the fade in colour only,
    until the partial strength below).
  - *Fade staggered band by band (owner, 2026-12-07; look sheet
    `runs/fade-stagger/`, local):* one smooth edge for every band looked artificial,
    though uniform fades do occur. Each stone draws a stagger in [0, 1] (0 on a quarter
    of stones, FADE_UNIFORM_SHARE), drawn last in the fade's stream so its other numbers
    are unchanged; each band moves its onset by up to stagger x 0.6 standard deviations
    of the patch noise and scales its soft edge by up to stagger x 2.5 times either way
    (owner chose these "medium" limits from mild, medium and strong). Each band's draws
    are a hash of the fade's seed and the band, so every cut and resolution agree. All
    `effective`, a look choice (ADR 0002). Only banded jaspers change.
  - *The fade in renders, at partial strength (owner's pick 0.85, 2026-12-07; renders
    beside previews in `runs/fade-strength/`, local):* the fade scatters by place
    through white opal's place row (ADR 0019 s.13). A banded jasper's optics ask for it
    (`OpticsTable.fade_iron`, the stone's iron, set by `optics_for`; `band_fade=False` is
    the before/after switch); the material table gains one last row, the faded jasper:
    red chalcedony at the stone's iron and tr_fade, the mean translucency of the record's
    seen red steps (an ASSUMPTION, `effective`: the faded rock scatters as its red bands
    do on average). The bake keeps each node's fade, the mean over its 8 sub-points of
    one rule shared with the colour (`VarietyLayers.fade_parts`, with each point's band
    for the stagger: w on a red step, 1 on another past its ragged threshold, else 0),
    on every node whose band's fade reaches its centre; the camera gives a stone sample
    the row with probability `fade_strength` x that share (0.85, `effective`), for its
    scattering and phase function alone (`Flag.PLACE_ROW_SCATTER_ONLY`): its absorption
    stays its own step's plus the baked gain, already the faded red. The majorant covers
    any step's absorption paired with the row's scattering. At strength 1 the faded
    patches went fully flat (3 % of the stripe contrast outside them, on t0-05); 0.7
    left 20 %, 0.85 about the preview's 11 % (*verified* on t0-05 by measurement and by
    the owner's eye; t0-09, whose white and grey bands cross the fade, by eye). A stone
    takes white opal or a fade, not both (`ValueError`; no drawn recipe has both).
    Stones without a fade, a fade switched off and strength 0 build the same scene and
    table as before (no row, share or flag); a non-fading stone renders pixel-identical
    to the code before (t3-09). Tests: `tests/test_fade_render.py`,
    `tests/test_white_gpu.py` (each with its negative control). Limits: a node whose
    centre has no fade keeps none (w is smooth over millimetres); red bands that differed
    in iron and translucency scatter toward one mean.

## The owner's choices (2026-12-05)

From the probe's look sheets and four carnelian renders (`runs/stone-types-probe/`,
local); the jasper renders below came after these choices:

1. **Sard** is an informal word for darker, browner carnelian, not its own type.
2. **Jasper reuses the existing nodule outlines** (vesicle, prolate, irregular, pebble),
   although the papers have jasper mostly in beds.
3. **Carnelian takes the broad colour range**, pale grey-yellow through red to sard; the
   line between carnelian and iron-stained chalcedony is hazy and informal.
4. **Carnelian banding** (the owner's observation): usually none; when present, mostly
   subtle and very tight, seen best with bright light through the stone; obvious
   agate-like banding much rarer. "Unbanded" stones vary stone to stone between no band
   contrast and a low one.
5. **Banded jasper** takes every form tried: bands following the wall, flat bands across
   the stone, and folded flat bands ("all those possibilities occur in nature").
6. **Brecciated jasper** and **puddingstone** get a new 3D fragment layer; folded bands
   are built in 3D too (not the probe's 2D overlays). Puddingstone variants: only
   rounded jasper pieces, only angular pieces, or a mix; light matrix.
7. **Green jasper** stays.

## Decision

### The types

Each type is a recipe preset drawn by a new generator with its own random stream,
spawned after every existing stream, so sheets 0-11 and every named stone keep their
draws. Every number is `effective` unless marked `physical`.

| Type | Centre | Colour | Bands | Off |
| --- | --- | --- | --- | --- |
| Carnelian (incl. sard) | solid | iron oxide, pale grey-yellow to red to dark brown-red | most none (contrast drawn 0 to low per stone); some faint and tight (0.12-0.2 mm); rare agate-like | quartz, floors, plumes, moss, crystals, eyes, tubes, rind |
| Plain chalcedony | solid | grey to bluish-grey, low iron | none or faint | as carnelian |
| Opaque jasper | solid | red, yellow-brown, brown, green; opaque | none | as carnelian; keeps mottle, cracks, dendrites |
| Banded jasper | solid | red / white / grey-black | wall-following, flat, or folded flat | as carnelian |
| Brecciated jasper | solid | jasper pieces in white or clear cement | none | as carnelian; fragment layer |
| Puddingstone | solid | jasper (and other) pieces in a light matrix | none | as carnelian; fragment layer |

- Sizes: carnelian and plain chalcedony 1.0-5.5 cm [@volkert2023, p. 9] (`physical`
  range, one deposit); jasper types take the outlines' own sizes (assumption).
- Palettes set the default iron pigment to zero (agatesim otherwise mixes iron bands into
  every palette; found in the probe).
- Flat bands use the existing settling part (floor near 1 on a solid stone); it
  rendered as flat red, white and grey bands in the probe.

### Two new layers

**Fragment layer** (brecciated jasper, puddingstone). Pieces are cells of a 3D
partition in world coordinates (mm), from their own spawned stream, so a preview and a
full run agree (CLAUDE.md). Angular pieces: Voronoi cells, edges bent a little, jigsaw
fit (Jebrak's hydraulic breccia as the analogue [@jebrak1997], an assumption for
jasper). Rounded pieces: a different construction (packed rounded bodies), checked on
several cuts. Each piece may shade a little or take another colour (mixed puddingstone).
Cement or matrix fills between pieces, white, clear or light grey; how it reaches the
path tracer (perhaps as a crack's clear fill does) is to be confirmed at the build. Starting values from the owner's pick (probe
stone 9, typical breccia): pieces about 7 mm, cement about 0.5 mm, thin; puddingstone
(probe stone 10): pieces about 5 mm, cement wider, about a third of pieces another
colour. All `effective`.

**Folded bands.** Flat settled bands bent by a smooth displacement field in world
coordinates, applied to the points where the bands are sampled, never to the outline.
A height-field displacement cannot overturn a fold, which keeps agatesim's no-fold
rule for its own bands (ADR 0018 s.8) untouched. That nodule can warp the sample points
without an agatesim change is to be confirmed at the build; if not, the change needs the
owner's approval. Gentle (wave about
30 mm, amplitude 2.5 mm) and tight (wave about 12 mm, amplitude 2 mm) as in the probe.

### Checks and negative controls

- Fragment layer: a criterion that a cut shows separate pieces must reject the probe's
  crack net (straight flat cracks, "sticks") and a plain jasper stone.
- Folded bands: a fold measure must read zero on a flat-banded stone and on a
  wall-banded one.
- Unbanded carnelian: its band contrast must sit in the drawn range; a stone at zero
  must show no rings in the stand-in.
- Sheets 0-11: recipes and a few previews saved before any edit under `variety/`,
  checked unchanged after.

### Opaque jasper in the renderer

Probe result (2026-12-05; translucency taken to milky through the band record, no
agatesim change): with carnelian's iron-oxide loading, opaque jasper renders pastel (red
as salmon, yellow as cream) and passes no light in the 3 mm backlit slice. Real jasper
carries more iron oxide than carnelian's 1.1 wt% [@volkert2023, p. 12]; how much is not
in the sources read.

Loadings below are the renderer's iron-oxide volume fraction `phi_iron_oxide`, absolute
(carnelian renders at 0.0002: the base 0.0004 times CARNELIAN_LOADING 0.5).

- **Red:** 0.002 renders orange-red, 0.006 brick red. A starting value of about 0.006
  (`effective`, by Claude's eye; the owner has not yet judged it).
- **Yellow-brown (goethite):** more loading turns it olive green, not ochre (0.002,
  0.006). Observation only; the cause is open (absorption, scattering, or both: the
  pale carnelian's face was already greenish at 0.0002). Found and fixed for opaque
  jasper in step 4 (build notes). The red fix stays closed (ADR 0019 s.14).
- **Brown (the iron pigment) and green (celadonite)** at 0.006: chocolate brown and a
  teal green. So the olive turn is the goethite pigment's alone. Whether the green
  reads as green jasper is for the owner.
- Banded jasper rendered at 0.0002 and half translucency: flat red, white and grey
  bands; at half translucency its red bands pass light in the backlit slice (to settle at
  the build). Untested: the clear-floor cap's effect on it, and a cut parallel to its
  bands.
- On opaque jasper, cracks and dendrites barely show in the quick look; to strengthen at
  the build.

## Costs (measured, 2026-12-05)

- Quick look sheet of 12-14 stones: 20-25 s, peak 0.55 GB.
- Renders (face view plus 3 mm backlit slice, no close-ups): carnelian 51-90 s a stone;
  jasper 80-350 s (63 mm stones and mottle the slowest).
- Drawing a sheet's recipes with `draw_sheet`: about 35 s a sheet.

## Build notes

**Step 1, the type generator (2026-12-05).**

- Recipes carry a new optional field, `stone_type` (`nodule.stonetype.StoneType`; None on
  every agate). It stores each stone's drawn look: palette and iron, band numbers,
  a translucency scale on the chalcedony, and the renders' absolute iron-oxide loading.
  Nothing is re-drawn from the seed later.
- `nodule.variety.types.draw_type_sheet` draws type sheets (`python -m nodule.sheet
  --types`) from a stream under its own spawn key, so `draw_sheet` is untouched. Type
  stones are not mixed into ordinary sheets: how often a type turns up among agates is
  for the feature-freeze record.
- The jasper translucency scale is applied once, where the layers set each band's
  translucency, so the stand-in and the render read the same field (exact-mixture
  control in `tests/test_stonetype.py`).
- Rates and ranges below are assumptions, labelled `effective`, for the owner to judge:
  - carnelian bands none 70 %, faint 25 %, agate-like 5 %;
  - plain chalcedony none 75 %, faint 25 %;
  - unbanded contrast 0-0.06, faint 0.10-0.18 over 0.12-0.20 mm bands;
  - opaque jasper red 40 %, yellow-brown 25 %, brown 20 %, green 15 %;
  - banded jasper flat or wall-following, half each, bands 1.0-2.5 mm;
  - outlines vesicle, prolate, irregular, pebble in equal shares (no thunder eggs);
  - carnelian and plain chalcedony other than pebbles at 25-55 mm.
- Owner, 2026-12-05, on the first look sheets: shares above confirmed; unbanded
  carnelian's faint rings and darker centre acceptable; opaque jasper patches 1 in 4,
  cracks at most 15 % and thinner (chance 0.10 on non-pebbles, no pooled stain, half
  the aperture; with dendrite hairlines about 13 % in all); flat banded jasper more and
  thinner layers (bands drawn 0.15-0.4 mm: a settled layer is several times thicker
  than the wall band of the same growth step).
- Backlit check of faint carnelian (2026-12-05, 7 renders of one stone, contrast
  0.10-0.18 by iron variability 0.03 and 0.10): the faint bands show in the 3 mm
  backlit slice at the drawn numbers, as groups of fine rings; numbers kept. The same
  check found that agatesim's plain iron pigment renders khaki-brown on the face where
  the stand-in shows orange; hematite alone renders orange-red (a two-pigment mix
  alternates band by band, so it is no fix). Owner, 2026-12-05: orange and red
  carnelian take hematite; the iron pigment stays for sard alone.
- Banded jasper takes jasper's 0.006 loading (the probe rendered it at 0.0002); first
  rendered in step 2, below.
- Sheets 0-11: recipes, two preview sheets (seeds 0 and 7), and every stone's volume
  config and render optics were saved before the edit and compared after: identical.
- At this step no type stone had been rendered; the render path was checked only as
  far as the band record (it carries the scaled translucency). Renders followed in the
  backlit check above and in step 2.
- Cost: drawing sheets 0-11 with two preview sheets took 21.6 min, three times the
  estimate above.

**Step 2, folded flat bands (2026-12-05).**

- No agatesim change. Nodule already reads the growth model through a warp of the
  sample points (`nodule.specimen.Warp`, ADR 0018 s.8); `nodule.variety.folds.FoldWarp`
  is a second warp beside band roughness. One warp a stone, so a folded stone has no
  roughness (its flat layers had none to show).
- The form is the probe's, now in 3D world coordinates: each point reads the layers at
  a point shifted along gravity by A (1.4 - 0.8 z') w(x), with w two sines (the second
  0.35 as strong, at 0.43 of the wavelength) along one horizontal direction, and z' the
  height through the stone. A height field cannot overturn a layer: its vertical slope
  is at most 0.35 for any allowed amplitude on a stone over 10 mm (tested).
- Coupling (assumption, pinned by `tests/test_folds.py` on one irregular stone):
  agatesim gives a settled layer's growth time from height alone, also outside the
  cavity (and the first layer below its lowest point); on the six flat stones checked
  every column meets each layer at one height. A fold shifts reads by up to about
  5.7 mm (3.0 x 1.35 x 1.4), so near the wall they land outside the cavity and read the
  layer at that height; layers run into the outline as a cut rock's do. Checked on six
  folded stones (irregular, vesicle, prolate) at 60 000 random points each: no
  undefined reads inside any of them.
- Drawn in the recipe (`StoneRecipe.fold`, `nodule.stonetype.Fold`) from a fifth
  spawned stream of each type stone, so every other draw stays as it was: type sheets
  0-25 redrawn, no stone changed except flat ones that gained folds (14 of 25).
  Assumptions for the owner to judge: half the flat stones folded; gentle (wave 24-36
  mm, amplitude 2-3 mm) and tight (10-14 mm, 1.5-2.5 mm) half each, around the probe's
  two looks; the wave runs within 45 degrees of across the cut face (the cutter shows
  the pattern; a cut along the fold axis shows flat layers, as checked).
- Fold measure (`fold_relief`, from the growth time the stone returns, never from the
  recipe): vertical columns over the stone; the share whose growth time rises all the
  way up (settled), and the spread of the heights at which the settled columns meet a
  layer (a true crossing only: a column re-entering a lobed stone across a gap meets no
  layer there; counting those gave one flat stone 0.23 mm). Measured: six flat stones
  0.03-0.05 mm (the sampling step), six folded 1.1-1.75 mm; six wall-banded stones with
  roughness and three floored agates have no settled columns. Criterion: settled share at least 0.5 and
  spread at least 0.5 mm. Negative controls in the tests: the same stone unfolded, and a
  wall-banded stone with roughness.
- Gentle folds with a 30 mm wave on a stone near 25 mm across show as tilted, gently
  waving layers rather than folds.
- First render of a banded jasper (a tight-fold stone, 144 s, 0.1 mm grid): the folds
  follow the preview in the face and the backlit slice. It is also the first render at
  jasper's 0.006 loading on banded jasper: deep red, orange-red, white and grey-black
  layers; for the owner to judge.
- No folded stone is cracked: cracks fall on opaque jasper only.
- Costs: a folded stone builds in 0.5-4.4 s and cuts in 0.5-1.9 s at 500 px, peak
  110-165 MB (as unfolded stones); the fold measure takes a few seconds a stone; the
  new tests about 30 s.
- Owner's verdict (2026-12-05): all accepted as built: the look, the shares (half the
  flat stones folded; gentle and tight half each), the 0.006 loading on banded jasper,
  and gentle folds reading as tilted layers on small stones.

**Step 3, the fragment layer (2026-12-05).**

- Owner's choices before the build: cement white or light grey only (option A; a
  clear cement would need the renderer to scatter by place, as white opal does); the
  new kinds draw on sheets of their own (`python -m nodule.sheet --fragments`), so the
  type sheets already judged keep their stones; the look sheet comes before renders.
- No agatesim change. `nodule.variety.fragments.FragmentLayer` is a place-to-place
  layer in `VarietyLayers.__call__`: a 3D Voronoi partition in world coordinates
  (seeds from `Fragments.seed`, through the stone's bounds and two spacings round it),
  read through a gentle bend (sines of 0.05 of the spacing; the probe's 0.08 sheared
  cells into strips). A point is in its piece when ||max(rho - g_j, 0)|| <= r over its
  five nearest neighbours' faces (g_j the distance to the face, r the corner radius,
  rho = w/2 + r): angular pieces at r = 0, rounded ones with their corners rounded.
  Pieces are unbanded and keep the stone's translucency; each is shaded (impurity x 1
  +- shade) and, in a puddingstone, some take another colour (red, brown, green or
  grey-black; not yellow-brown, which rendered olive then; step 4 fixed whole jasper only). Cement removes the pigment.
- Drawn from a sixth spawned stream of each type stone (`draw_fragments`); the first
  five, and every other draw, are as before: type recipes 0-25 identical, and type
  sheets 1, 7, 22 and agate sheet 0 identical to the pixel before and after. Fragment
  sheet N shares type sheet N's per-stone streams (a stone in the same place keeps its
  outline and size); harmless for look sheets.
- Render check (a 34 mm red jasper with a monkeypatched prototype, 254 s each): white
  cement renders white (bright, with soft glowing edges: light runs through the
  unpigmented cement), the 6 % shading between pieces faint but visible; the backlit
  3 mm slice is black (opaque jasper). Manganese oxide at impurity 0.05 (no floor)
  renders the cement light grey (189, 190, 192) and softens the glow; 0.01 stays white.
  The stand-in shows so little manganese as white, so the preview paints grey cement
  that colour (`nodule.sheet.CEMENT_GREY_RGB`).
- Sizes, set on the face: a plane shows pieces about 0.72 times the seed spacing wide
  as the square root of the face's area per piece, the probe's 2D size (median 0.74 on
  18 built stones; the median piece alone reads about 0.58). The owner's probe picks, measured the same
  way, had cement on 19 % of the breccia's face and matrix on 68 % of the
  puddingstone's; the first build's fragment stones show cement on 8-21 % (breccia) and
  matrix on 22-64 % (puddingstone; sheets 0-1, stones of 25 mm and up). On small stones pieces shrink to a 3.5th of the
  stone, the cement with them; rounded pieces take half the matrix width (rounding
  opens matrix at corners); corner radius 0.1-0.2 of the spacing (0.25-0.45 shrank
  pieces to blobs).
- Fragment measure (`fragment_face`, from the cut's fields): cement where impurity is
  under a quarter of the face's 90th percentile; pieces the connected rest of 1 mm2 or
  more; and the number of distinct long straight lines (piece edges lined up over half
  the face's width or more, lines within 5 degrees and 2 mm counted once). Criterion:
  5 or more pieces, none over 45 % of the face, at most 3 long lines (midway). Measured at 300
  px a stone, three cuts each: 54 cuts of fragment stones (sheets 0-1, 25 mm and up)
  0-2 long lines, 8-81 pieces; negative controls: the probe's crack net (6, 10, 16
  clear flat cracks through four jasper stones, pebbles included) 4 or more long lines
  in all 36 cuts, plain jasper one piece. Tried first and dropped: the longest straight
  run alone (crack nets 0.69-1.05 of the face, fragments up to 0.68 on stones and 0.94
  on pebbles) and the count of pieces along one line (no separation). Pebbles under
  25 mm are not judged by the measure (a piece's edge spans much of so small a face)
  and are judged by eye.
- Costs: a fragment stone builds in 0.2-4.4 s and cuts in 1-7 s at 600 px, peak
  90-330 MB; a fragment sheet of 12 about 55 s; the measure 1-2.5 s a cut; the tests
  about 25 s. The prototype's renders took 254 s, against about 150 s estimated, likely
  because the shading touches every node, so the bake samples the whole stone finely
  (not timed against the same stone unbroken).
- First render of a built stone (a red rounded puddingstone, grey cement, 293 s): shapes
  and grey cement as in the preview; a green (celadonite) piece renders pale teal against
  the preview's dark green, and a brown (plain iron) piece dark brown against the
  preview's red (the stand-in's limit, as on brown jasper).
- Owner's verdict (2026-12-05): the look sheets (fragment sheets 0-1) accepted as built:
  look, cement shades, matrix share, rounded pieces, pebbles. Asked: make the preview's
  other-colour pieces match the render.
- Preview colour of brown and green jasper (2026-12-05, runs/preview-colour/): four plain
  jaspers rendered (brown at iron 0.725 and 0.92, green at 0.71 and 0.944; 51-286 s each),
  measured on masks taken from the preview's flat colours. Brown renders (118, 82, 48) to
  (117, 77, 46), green (105, 141, 127) to (96, 132, 118). The puddingstone's pieces differ
  from these: brown darker (82, 53, 30), green lighter (120, 163, 147). The cause is the
  look render's exposure, set per stone from the whole face (`cutface.look_exposure`):
  5.8-8.0 on the brown stones, 2.2-2.4 on the green, and the puddingstone's pieces imply
  3.8 in every channel from either pigment. So the preview paints whole brown and green
  jaspers as they rendered (linear light interpolated over impurity) and fragment stones'
  pieces at exposure 3.8 (`nodule.sheet.JASPER_RENDERED`, `PIECE_EXPOSURE`; `effective`).
  On the puddingstone the painted pieces come within 1 level (brown) and 4 (green) of the
  render. Three more fragment renders (brown breccia, white cement; green breccia; brown
  puddingstone; 57-451 s) logged exposures 4.4, 2.2 and 2.9, and their pieces imply the
  same within 3 %. So colour is the material times the stone's exposure, which runs
  2.2-4.4 on fragment stones. At 3.8 the brown pieces come within about 10 levels; the
  green breccia came 30 too light, as green, the brightest, sets a green stone's exposure
  as on a whole green stone. So a green stone's own green pieces take the whole-stone
  colours. Not modelled: the preview does not compute each stone's exposure (it would
  need every material's reflectance). Red and yellow-brown stay as before,
  and so do sard (the same iron pigment at carnelian loading) and banded jasper. White
  cement is the iron pigment at impurity 0, so only impurity 0.5 and above is painted
  (pieces carry 0.6 and more); the tests hold red jasper, sard and white cement unchanged.
- Owner's verdict on the before/after sheet (2026-12-05 late): grey-black pieces should
  match the render too, and green jasper is "too light, not green enough" (open below).
- Grey-black pieces (2026-12-06, runs/green-probe/): the brown puddingstone render shows
  its manganese pieces dark blue-grey, (74, 80, 84) to (56, 61, 62), where the preview
  showed brownish grey. Each piece's impurity was read back from its flat preview colour
  (0.36-0.58, within 0.01 over translucency 0-0.1). Two of them anchor the paint at the
  render's exposure 2.88; the six pieces come within 2.4 levels. Painted only on stones
  with grey-black pieces and at impurity 0.3-0.7 (`MN_PAINT_RANGE`), so grey cement
  (0.05) keeps its grey; fragment stones take no dendrites (0.9). Regenerated sheets:
  fragment sheet 0 moves only on its grey-black pieces, type sheet 0 is identical.
- Green jasper (2026-12-06, runs/green-probe/): the green pebble (type sheet 15 stone 12)
  rendered with celadonite 3, 10 and 30 times stronger turned darker (CIELAB L 52 to 35
  and 33) but no more colourful (chroma 17, 17, 16, 14) and stayed teal (hue 166 to 154
  degrees). Inference, not tested: in a strongly scattering stone the channels' ratio is
  capped by the absorption shape, and the source's 1.5/1.0/1.8 [@bishop2008] is nearly flat
  between blue and red. A shape absorbing
  more blue, 2.5/1.0/1.8, set by eye, gave a true green (hue 137, chroma 26 at ten times).
  The look exposure follows the absorber (2.4 to 4.0, 10.3 and 30.8 on the pebble), so
  darkening shows less than the strength suggests; options were shown on the pebble, a
  paler green stone and the green breccia. Owner's choice: option B, greener and lighter,
  three times the strength (mu_a 9 at 550 nm at impurity 1) with the greener shape, on
  opaque jasper only (`stonetype.JASPER_CELADONITE_MUA`, `_SHAPE`; `OpticsTable.
  celadonite_mua550`, `celadonite_shape`). `effective`, *speculative*: the shape is the
  owner's eye, not a measured spectrum. Agate tints keep the source's; plumes and moss
  never occur on type stones; tests hold agates, carnelian and banded jasper unchanged.
  Built renders match the probe's (look exposures 3.38, 4.01, 3.03). The preview's green
  anchors were re-rendered: (77, 111, 72) at iron 0.71, (72, 105, 67) at 0.944, exposures
  3.38 and 4.01. Whole stones now preview within 1 level. Green pieces: the green breccia
  (exposure 3.03) comes within about 5 levels with its own pieces at the whole-stone
  colours (12 at 3.8), so that rule stays; pieces in the red and brown puddingstones come
  within 2 and 14 (their exposures 3.69 and 2.9 are not modelled). The stand-in's dark
  green now sits within about 6 levels of the render. Open: a source for green jasper's
  pigment colour (MDPI Minerals 14:1072, read 2026-12-06, is not one).
- Red pieces (2026-12-06, owner: "match the puddingstones"): fragment stones' hematite
  pieces render more orange than the stand-in. Impurity read back from each piece's
  stand-in colour (18 pieces on the red and brown puddingstones); render colour over the
  stone's exposure agrees between the two stones within about 1 %. Anchors from two pieces
  of the brown puddingstone (exposure 2.9), painted at 3.8 like the other pieces, on
  fragment stones only (whole red jasper keeps the stand-in's red; tests). Against the
  renders: red puddingstone within 1 level (old stand-in 11 off), brown puddingstone's red
  pieces 14 too light, two red breccias 8 and 17 too dark (exposures 4.25, 4.68; the
  stand-in was 21 and 26 off). Hue now matches; the spread is each stone's exposure, not
  modelled.

**Step 4, yellow jasper's goethite (2026-12-06).** Probe runs/goethite-probe (type
sheet 15 stone 6, a yellow-brown jasper pebble; face hue CIELAB over the central third).

- *Cause (verified on the renderer, not on stones):* absorption. The source's goethite k
  is almost flat from 550 to 650 nm (0.085, 0.08), so green is absorbed only 1.21 times
  red (hematite 2.7). At jasper's loading green and red are both nearly used up and the
  face reads as dark yellow, that is olive: hue 106 deg. Making the chalcedony's
  scattering equal across the channels moved it only to 96 deg; k(650) 0.04 gave 76 deg
  and 0.03 gave 66 deg. Goethite-coloured Xunke agates measure 41-86 deg [@zhou2022]
  (translucent agate, not jasper). 650 nm sits by goethite's
  ligand-field band at 640-665 nm [@sherman1985; @scheinost1998], so the source's value
  need not be wrong, only unrepresentative of the whole red channel [inference].
- *Owner's choice:* the ochre, k(650) 0.04 (`nodule.stonetype.JASPER_GOETHITE_K650`,
  `effective`, within the range above, picked by the owner's eye), on opaque jasper only,
  like green jasper's celadonite. The pigment alone moves: the IRON mixture (brown
  jasper, agates' iron colour, stains, dust) and every other stone keep the source's k.
  Pale yellow carnelian (sheet 11 stone 6, 0.0002) keeps its slight greyish-green: with
  the same change it moved only from 110 to 93 deg, so it was not chosen.
- *Checks:* the built code renders the probe's 0.04 stone pixel for pixel; test
  `test_yellow_jasper_goethite_on_opaque_jasper_only` (negative controls: agate,
  carnelian and banded jasper keep the source; IRON and hematite unchanged on jasper).
  The yellow jasper's preview colour is still the stand-in's (not painted as rendered).
- *Preview colour (2026-12-06, later; runs/yellow-preview):* yellow-brown jasper is now
  painted as rendered, like brown and green (`nodule.sheet.JASPER_RENDERED`, GOETHITE;
  `effective`). Anchors from two plain yellow jaspers, type sheet 30 stone 9 (iron 0.708,
  rendered (139, 104, 57)) and sheet 58 stone 5 (0.949, (132, 97, 52)); sheet 48 stone 9
  renders the same as 30/9, and sheet 50 stone 7 was set aside (a red patch moves its
  exposure). Held out, sheet 15 stone 6 (0.798) is predicted within 1 level; the
  stand-in was up to 36 levels too bright and yellow. A yellow fragment stone's own
  yellow pieces render darker: fragment sheet 0 stones 1 and 8 both imply an exposure
  of 2.5-2.7 against the whole stones' material, so they are painted at 2.6
  (`OWN_YELLOW_PIECE_EXPOSURE`; whole-stone colours would be 8-13 levels too light).
  Sheet diffs (type sheets 1, 11, 15, 50, 58; fragment sheet 0): only yellow-brown stones
  moved; pale yellow carnelian (also goethite) is unchanged. Tests extend the jasper
  preview test and add `test_yellow_stone_pieces_at_their_own_exposure`.

## Consequences

- Six types join the generator; carnelian's colour range and band rates rest on one
  deposit and the owner's observation, and are graded so.
- Two new 3D layers, built in nodule with tests; no agatesim change foreseen (to confirm).
- The fetch list may refine numbers; it reopens nothing above by itself.
- Next: build in a fresh session (save sheet baselines first), then the feature-freeze
  ADR and platform options.
