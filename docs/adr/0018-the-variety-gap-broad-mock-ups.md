# 18. The variety gap: broad mock-ups of many features, varied per stone

- Status: accepted (owner, 2026-11-08; drafted from their choices of 2026-11-06).
  Fractures: option C (section 4). Section 11 (dust): accepted 2026-11-09, options
  A3, B1, C1.
- Date: 2026-11-08
- Builds on: [ADR 0008](0008-set-level-render-and-compare.md) section 5a (the
  trial and its notes), [ADR 0006](0006-band-counts-as-censored-records.md)
  section 10 (settled limits), [ADR 0017](0017-c26-tilt-replaces-the-fine-side-slope.md)
  (the slope is closed).

## Context

The small blind trial (ADR 0008 s.5a) ended 16 of 16: the fakes are spotted at a
glance. The fracture lines decided 3 pairs and are now off for look work. The other
notes name what the model lacks rather than what it gets wrong: "random-but-structured,
multidimensional" diversity, a bubbly layer, filigree and tubes, mottled warped bands,
stained fractures that cut features, a cavity, glints.

The owner's reading (2026-11-06) is that realism is the interplay of many features,
each varying, and that no single feature added first would close the gap. Adding one
feature at a time and rerunning the trial after each is therefore not the plan.

**The 5 pairs with no note** (owner, 2026-11-06): they were told by the same kinds of
thing as the noted pairs; there is no hidden tell behind them. *Verified* as the
owner's statement.

## Decision

### 1. Broad first, then tweak

1. Build a representative sample of features at "decent" fidelity, not one at a time
   to full fidelity.
2. Each stone gets its own recipe: a varied subset of features, with varied strength.
   **No stone carries every feature.**
3. Show the owner whole-stone sheets of about 12 stones as look
   cuts, before any statistics. Then tweak features one by one from the owner's notes.
4. No statistical run, critic score or trial rerun before the owner has seen a sheet.
   The photo-vs-render critic is not a realism judge (it preferred faded fakes) and is
   not used.

### 2. The feature list (owner-approved 2026-11-06, as drafted)

| # | Feature | Priority | Note |
|---|---|---|---|
| 1 | Centre: solid, quartz, open cavity | high (approved A) | The modelled stone has none (8 of 8 trial planes at least 99.9 % chalcedony) |
| 2 | Fractures: open, filled, stained | high (approved B) | Needs a real form (width, fill, staining) before it returns; see section 4 |
| 3 | Mottled, warped bands | high (approved B) | |
| 4 | Colour variation | high | Owner: near the top |
| 5 | Differences between stones: outline, band density, overall colour | high | The base of "varied per stone" |
| 6 | Inclusions: moss, filaments, odd ones | middle | |
| 7 | Filigree and tubes | middle | Escape tubes [@howard2018] were already queued as later work |
| 8 | Bubbly layer | middle | |
| 9 | Eyes | middle | |
| 10 | Flat waterline bands | middle | |
| 11 | Glints and finish | last | Owner: lowest |

Order of work follows priority, but the first sheet should already hold a rough form of
most of 1 to 10, as the point is their interplay.

### 3. How features are built

1. **Short reading per feature first** (literature first): enough to fix its form,
   size range and where it sits, read beyond the abstract. Helper agents do the bulk
   reading; claims enter docs only through ADR sections, within each source's
   `checked` level.
2. **Features read each other.** Where one feature depends on another (a cavity sets
   where quartz sits; a stained fracture tints nearby bands; tubes cross bands), the
   coupling is written down with its source or labelled an assumption.
3. **Parameters** are labelled `physical` or `effective`. Random choices use spawned
   streams and world coordinates, so a stand-in preview matches its render.
4. **Frequencies** come from tags, as a guide only. Library tags (261 photos, sampling
   unknown, not rechecked): quartz core 104, open cavity 75, fractures 85 of 199
   countable (offset 2 of 61), moss 55, eye 34, waterline 32, inclusions 23, tube 21,
   botryoidal 16, iridescence 7. The 2026-11-06 Commons harvest (559 distinct photos,
   254 machine-tagged as reflected cut faces, accuracy 0.81) can add counts, but its
   sampling is also unknown and some dyed stones, fordite and displays leak through.
   *Plausible* as rough shares; *not* population frequencies.
5. **Where they live.** Features may start as quick layers in Nodule. Those that earn
   their place move into agatesim (its own tests and ADRs), and Nodule imports them.
6. **Each new criterion** keeps a negative control (CLAUDE.md).

### 4. Fractures: sources disagree, so options

[@howard2018, p. 102] say "fractures through the bands are never seen". The owner's
note names, in a library photo, iron-stained fractures that cut through features. Both
can hold if the authors mean fractures during band growth and the photo shows later
breaks; that reading is *speculative*. Options, for the owner when fractures return:

- **A.** Later fractures only: they cross bands, are open, filled or stained, and leave
  bands unbroken where they formed.
- **B.** Follow the paper: no fracture crosses bands; breaks run only through the
  centre or rind.
- **C.** Both, by recipe: most stones without, a few with later stained breaks (tags
  give 85 of 199 countable with fractures, as a guide).

**Chosen (owner, 2026-11-08): C**, as it keeps variety and matches the photo the
owner noted. Fractures return only once they have a real form (section 2).

### 5. Stopping rule (owner, 2026-11-06)

Variety work stops when **a fresh small trial scores below 14 of 16** (the s.5a rule:
then the full test is worth its cost), **or when the owner calls it**. A fresh trial
uses new cuts and a new seed, and runs only after the owner has seen a sheet.

### 6. Costs (measured earlier; new work is measured as it goes)

`Specimen.build` about 4 s; stand-in cut about 6 s at 900 px (screening only); render
about 5 min a cut; a 12-stone sheet about 1 h on the GPU. Any run over 30 s or 2 GB is
flagged before it starts. `render_cuts` must take the preset for any rerun.

### 7. Reading for features 1 to 5 (2026-11-08)

Five helper agents read the catalogue's notes, local PDFs and open web pages;
claims below stay within each source's `checked` level. No source counts how often
any of these features occurs, so every share in the recipe is `effective`, to be
judged on the owner's sheets. Figure readings are a helper's measurement against a
scale bar on one or two stones: *plausible* at best.

**Centre.**
- Many agates end in macro-quartz, often hollow: "most agates" [@howard2018, p. 99],
  "almost every agate nodule" [@pabian1994, p. 20], "very common" in large Brazilian
  agates [@moxon2014, p. 331], most Chihuahua specimens [@mrozik2023, p. 13]. All
  qualitative (*verified* as statements). The library tags (quartz core 104, open
  cavity 75 of 261) are the only counts.
- The chalcedony–quartz boundary is mostly sharp [@howard2018, p. 99; @moxon2020,
  p. 19]. Quartz is near-colourless and low in iron [@goetze2009; @mrozik2023,
  Table 5], at times amethyst or smoky [@goetze2020, p. 37] (*verified*).
- Grain width follows geometric selection: count falls about as t^-0.5, width grows
  as a power law and, in a closing cavity, levels off and then falls
  [@rodrigueznavarro2000, pp. 611, 613]. A model, not an agate measurement; quartz
  grains in one Chihuahua figure grow from about 0.25 mm to 1–2 mm over 3 mm
  (*plausible*).
- Centre width on 7 figured stones: 0 to about 0.6 of the nodule, most near 0.2
  (*plausible*, a hand-picked set).
- Flat (waterline) floors: in 9 Brazilian agates they fill 30–70 % of the volume, with
  quartz layers allowed in the stack [@moxon2020, pp. 15–16]; shares of banding types
  in 73 stones [@moxon2013] (*verified*). **Order is disputed** (options, not settled):
  floor first, wall lining above [@moxon2020, p. 16]; or concentric and flat packets
  alternating [@kigai2019, p. 872]. Kigai's genesis is a minority view; only his
  descriptions are used.

**Fractures** (option C, section 4).
- Rare, and put down to host-rock movement [@moxon2020, p. 15]; healed by later agate
  or quartz [@goetze2020, §5.1]; secondary cracks refilled with chalcedony or iron
  oxides [@mrozik2023, pp. 14, 27]; stain "discordant to the agate banding" along rims
  and cracks [@goetze2020, p. 37] (*verified*). One figured crack crosses every wall
  band with no visible offset [@moxon2014, Fig. 3 I] (*plausible*; a bought stone, a
  cutting crack not ruled out).
- From figures (*plausible*): traces 0.05–0.4 mm; little halo along the trace (0–0.5
  mm) but stain pools of 2–6 mm where a crack meets the cavity or a porous band; short
  rim-only cracks 1–4 mm. No offset is seen in any figure.
- Breccia: the sources read give data only for ore veins [@jebrak1997], and none for
  nodules [@pabian1994]. **Left out of the first sheet.**

**Mottled and warped bands.**
- Flow or plastic deformation is marked present at all 12 tabulated localities
  [@pabian1994, Table 1]; bands thin and converge at escape tubes [@pabian1994, p. 20;
  @howard2018, p. 99]; hematite lies in lenses along bands [@goetze2020, §4.3]; colour
  can change along a band [@mrozik2023, p. 11] (*verified*). Bands keep width and
  colour across sector boundaries [@howard2018, p. 104], which limits patchiness there.
- From figures (*plausible*): crenulated band edges, wavelength 1–5 mm, amplitude
  0.2–1 mm; kinks or lobes 0.3–1.5 cm; red mottle patches 5–30 mm with rims 0.6–1.2 mm.

**Colour.**
- Iron follows the band's texture: about 600 ppm cryptocrystalline down to about 70
  micro-granular [@zhang2025]; macro-quartz 78–141 ppm against 262–969 in bands
  [@mrozik2023, Table 5]; unbanded carnelian Fe2O3 about 1.1 wt% [@volkert2023, p. 12];
  black from carbon in the pores of fibrous chalcedony [@goetze2012] (*verified*).
- Pigment gathers near each band's growing front; red, yellow and brown bands are more
  even than white; white bands thin out from rim to core [@mrozik2023, pp. 13, 22, 23];
  Coyamito violet is a lattice defect, not iron [@mrozik2023, p. 29] (*verified*).
- Iron correlates only weakly with colour strength [@mrozik2023, p. 23], and some
  stones from iron-rich hosts are uncoloured [@moxon2020, p. 18]: palette is set per
  stone, not from host (*plausible* as a rule for the recipe).

**Differences between stones.**
- Outline follows the host: almond vesicles in basalt and andesite, star cavities in
  rhyolite thunder eggs [@pabian1994, pp. 11, 16]; amygdules flat below and convex
  above [@kigai2019, p. 870] (*verified*). Locality colour tendencies exist but almost
  all colours occur everywhere [@mrozik2023, p. 11].
- Visible band frequency 1 to about 5 per mm, narrowing inward [@goldbaum2019]
  (*verified* as reported; its fit is weak).

**First sheet recipe (all `effective` unless marked).** Twelve stones, each from a
spawned stream, each drawing a subset:
- *Centre:* solid, quartz-filled or quartz-lined cavity, about a third each; centre
  width 0–0.6, mass near 0.2; sharp boundary under 0.2 mm with a saw-tooth inner face;
  grain width w0 (1 + d/Δ)^0.5 from w0 about 0.25 mm, levelling off in a closing cavity
  (form from [@rodrigueznavarro2000]); amethyst or smoky tint in 10–20 % of quartz
  centres. Quartz low in iron (`physical`, sourced above).
- *Floor:* in 2–3 of 12 stones, 30–70 % of the volume (`physical`, small n), floor
  first by default, Kigai's alternation as the option.
- *Fractures:* 1–2 of 12 stones; 1–3 sheets each, high angle to bands; trace 0.05–0.4
  mm; fill clear or iron; stain pools at cavity and porous bands; no offset.
- *Warp and mottle:* on some stones, never all: crenulation 1–5 mm by 0.2–1 mm, 0–2
  kinks, mottle patches 5–30 mm with darker rims.
- *Colour:* per-stone palette, about 6 neutral, 3 iron, 1 onyx (carbon in fibrous
  bands), 1 stained, 1 carnelian-like (Fe2O3 near 1 wt%, `physical` anchor); iron
  weighted by band texture (`physical` ratios); pigment at band fronts; white bands
  fewer inward.
- *Outline:* about 7 basalt vesicles (1–2 lobed), 2 thunder eggs with star cavities,
  1 prolate, 1 irregular, 1 small unbanded pebble.
- **Couplings (assumptions unless cited):** centre sits inside the last band; floors
  perpendicular to a per-stone "down"; fracture stain pools at the cavity and porous
  bands (from figures); white-band share falls inward [@mrozik2023]; quartz takes
  little pigment [@mrozik2023; @goetze2009].
- **Negative controls:** a solid stone reports no cavity; a centre without facets fails
  a faceted-lining check; a curved floor fails a waterline check; an unstained crack
  fails a stained-fracture check.
- **Screening first:** stand-in cuts (about 6 s each) make a preview sheet for the
  owner before any render (about 1 h for 12).

### 8. First layers and preview sheets (2026-11-08)

`nodule.variety` draws a sheet's recipes from one seed (quotas exactly as section 7)
and turns each into an agatesim run plus quick layers in Nodule; `nodule.sheet` cuts
each stone and makes a stand-in preview sheet (`runs/variety-sheet`, gitignored).
Seeds 1 and 2 are drawn. Stand-in colours only: no render yet.

- **From agatesim, chosen per stone:** outline (its solid presets; a drawn star
  prism for thunder eggs, cut across), quartz centre (silica supply drops below
  agatesim's quartz threshold), quartz-lined open centre (the run ends as the lining
  reaches its thickness: agatesim allows no stage after quartz), floor (a settling
  pulse at the start), warp (its slope-capped wobble), palette and iron supply.
- **New layers in Nodule** (`VarietyLayers`, couplings labelled there): quartz iron
  at 0.2 of the bands' (`physical` ratio, [@mrozik2023, Table 5]); white bands fade
  inward; mottle patches with darker rims, milky bands taking more; a patchy rim
  stain; fracture traces (open, clear or iron fill, no offset) whose stain pools at
  milky bands and the cavity. Layers hook into `Specimen.evaluate`, so previews at
  any spacing agree (tested on shared pixels).
- **Checks and negative controls** (`tests/test_variety.py`), measured values:
  cavity (a solid stone reports none); faceted lining, boundary over smoothed
  boundary, 1.36 for a quartz lining against 1.04 for the same cavity lined by
  chalcedony (thresholds 1.15 and 1.08); waterline, level bands across 40 % of the
  width, 5 on a floor stone against 0 on a concentric one (threshold 3); stained
  fracture, impurity near the crack over the median beyond 3 mm, 0.41 against
  -0.01 unstained (thresholds 0.1 and 0.03).
- **Costs:** a 12-stone sheet takes 30 to 37 s at 600 px, peak traced memory under
  0.3 GB a stone. One early probe at 0.25 mm quartz grain spacing took 124 s for a
  45 mm stone (32 s at 0.5 mm), so grains start at 0.5 mm (`effective`).
- **Departures from section 7, for the owner:**
  - Crenulation is clamped to an amplitude of 0.08 × its scale, under agatesim's
    no-fold slope cap of 0.5 (ADR 0005 s.3); figures show steeper crenulation.
    Raising the cap (still below 1, so bands cannot fold) is the owner's call.
    Its scale starts at 2 mm, not 1 mm (cost of the noise lattice).
  - Kinks are not separate: "lobed" warp is a long wobble (8 to 15 mm).
  - Mottle patches are capped at 0.35 of the stone's size, so a face shows several.
  - On red stones most cracks are open or clear, as iron fill hardly shows.
  - Amethyst and smoky tints are in the stand-in colour only.
- **Slope-cap trial (owner's request, 2026-11-08).** The cap is now a per-run
  setting (`max_slope`, below 1; default 0.5) and the clamp scales with it
  (amplitude at most 0.16 × cap × scale). At 0.9 the crenulated stones of seeds 1
  and 2 take about twice the amplitude (0.16 to 0.29 mm, 0.26 to 0.46 mm), yet the
  stand-in pairs look nearly the same. agatesim's wobble moves all bands together
  as one smooth swell. The crenulation in the owner's reference photos is sharp
  chevrons and roughness that differs band by band, so the cap is not what limits
  it (*plausible*, from the pairs and the photos). **Owner: keep 0.5** (it looks
  better overall), and try a per-band roughness form as well.
- **Band roughness trial (2026-11-08).** `Roughness` / `BandRoughness`: the growth
  model is read at points shifted along the local band normal by world noise taken
  at the point's foot on the wall. The noise drifts with depth, so the pattern
  renews over a few mm, and its strength builds inward. Ridged (sharp creases) and
  smooth versions. The outline is not warped. The shift fades out near the centre
  line and over the last bands before quartz (an assumption, for the look; never a
  growth mechanism). Trial sizes (`effective`): 0.4 mm amplitude, 2 mm along the
  band, from one thunder egg's close-ups scaled by fingertips (field about 9-10 mm;
  chevron arms 1.5-3 mm; *plausible*, +-40 %). Checks and negative controls: band
  shift at 0.2-1.5 mm depth 0.035 mm RMS against 0.114 mm at 1.5-8 mm (full
  strength from the wall: 0.207 at both); no fold, 0.4-0.6 % of steps against 36 %
  for an extreme setting (threshold 2 %); quartz contact, 0.13 % stray quartz
  pixels against 3.25 % without the fade. Cost: about 2-4 times the plain cut (6
  more model reads a point for the normal); 18 stand-in cuts at 1200 px took 153 s.
  Comparison sheet: `nodule.sheet --roughness-trial 1 2`. The owner's verdict: s.9.
- **Owner's notes for planning (2026-11-08):** thunder-egg arms are much too
  regular and straight; real ones are sinuous and river-like, as of fluid
  infiltrating an irregular void. Higher fidelity may wait for later stages.
- **New reference photos (owner, 2026-11-08):** one thunder egg (face and three
  close-ups), one green moss agate with plumes (four views), one plume agate whose
  plumes vary in colour. Private: stored with the specimen photos in agatesim, never
  in this repository; notes in its `specimens/observations.md`. Features they show
  for the list: band-following particle dust and larger flakes seen at depth;
  chevron crenulation; healed cracks without stain; plumes growing from a base,
  with pale rims and colour that varies per plume (feature 6).
- **Before any render:** the GPU growth grid (`nodule.render.tgrid`) reads agatesim
  directly and must apply the same layers, and the quartz tint must reach the
  materials. No render or statistics before the owner has seen the sheets (s.1).

### 9. The owner's verdicts: rare, not removed (2026-11-08)

The owner judged the roughness trial and the plain stones: the plain cap-0.5 stones
look most real; smooth roughness beats ridged but was too strong at 0.4 mm. Two
plain stones of seed 2 looked less real: stone 1 (thick waterline bands, a small
nub on the outline) and stone 12 (bands swelling at the bulges). Each such feature
does occur in agates, but rarely, so each is kept and made rare (all `effective`):

- **Floor bands.** Bands are periods of growth time, and the floor rises faster
  than the walls grow, so at full supply floor bands came out about 4-5 times the
  wall bands. Silica supply now drops while the floor settles (agatesim gives
  settling precedence over quartz, so this cannot start quartz), and the run
  lengthens so the floor keeps its height and the walls their growth. Measured on a
  26 mm test stone with 0.5 mm bands: floor 10.9 mm at every supply, mean floor
  band 1.82 mm at supply 1, 0.91 at 0.35, 0.64 at 0.2, 0.34 at 0.12. Recipes draw
  supply 0.12-0.35, and 1 (the thick bands) for 1 floor in 8. Only the floor's
  phase stretches; the rest of the run is as at full supply.
- **Seen, not changed:** large floors (0.64-0.66 on seed 1's stones 8 and 10) rise
  above their target and can crowd out a quartz centre (stone 10 shows none). This
  was so before s.9 too; left for the owner's call. Fixed in s.10.
- **The cutter's choice.** Both stones are overlapping spheres (agatesim's lobed
  vesicle). Stone 1's cut grazed one sphere (offset 0.96 of its radius), leaving a
  nub; stone 12's passed 0.59 of a radius off one lobe's centre, where its shells
  widen toward the middle as in any off-centre cut. Taking the wobble out did not
  change it. Cuts are now redrawn (up to 64 tries) until every sphere they cross is
  cut within 0.3 of its radius from its centre, else the least oblique is kept;
  0-1 stones per 12 keep the first cut drawn. Over seeds 1-6: 28 stones of
  overlapping spheres, 2 above 0.8, both the kept odd cuts. Real slabs are cut for
  the best face, so this mimics the cutter, not growth.
- **Band roughness.** Smooth form only, now drawn into recipes, at most 0.25 mm (a
  limit on the setting): none on half the stones, faint (0.04-0.12 mm) on 35 %,
  marked (0.12-0.25 mm) on 15 %; not on cracked stones or the pebble. Over seeds
  1-6: 29 of 72 stones rough, 13 of them faint. Depth now counts from the walls'
  start, so floors stay flat.
- **Checks with controls:** `floor_bands` (thin at supply 0.2 against the thick
  control at 1, floor height within 25 %); `cut_obliqueness` (a grazing control
  above 0.9; the chosen cut within 0.3; 0 for a single-body solid); sheet shares for
  odd cuts, thick floors and roughness (a 0.4 mm control is refused).
- **Confirmed list:** the owner agreed the missing features to add next are
  band-following particles and dust, plumes and moss, and depth through clear bands.

### 10. Floors keep their centres; cracks heal and bend (2026-11-08)

The owner asked for lower floors (seed 1's 0.64-0.66 floors crowd out quartz) and
judged ruler-straight black cracks fake. All values `effective` unless cited.

- **Floors lost every centre.** Measured over sheets 1-6 before the change: none of
  the 11 floor stones with a quartz centre showed quartz or open space in its cut.
  The walls do not grow while the floor settles (agatesim fills the open space from
  its lowest point), but they were still sized to the whole cavity, so they always
  closed the space left above the floor. Now the walls are sized to that space: in
  a sphere of radius r a floor at a share f of the height leaves room for a sphere
  of radius r (1 - f) exactly (other outlines: an approximation), and the centre's
  width is a share of that. The floor runs first, then the walls' whole run.
- **Floor growth from volume.** The old scaling (6.6 / 16 r per unit share, from one
  probe) made low floors rise well above target once walls no longer shrank to make
  room (0.28 drawn, 0.43 reached). Settling conserves volume, so the floor's cap
  (pi h^2 (3r - h) / 3, h = 2 r f) now equals the shell of the growth it needs,
  which gives the old value at f = 0.5. Floors now reach their target within +0.06.
- **Lower draw:** f from 0.2-0.5 (was 0.3-0.7). Over sheets 1-6, the 15 floors reach
  0.28-0.55 of the cut's height; 10 of the 11 with a quartz centre show quartz or
  open space (0.1-6 % of the face; centres sit in the smaller space above the
  floor). The miss is an irregular outline with a narrow centre (seed 1 stone 9,
  width 0.11), where the sphere rule is only approximate.
- **No open cracks.** The sources describe cracks healed by later agate or quartz
  and refilled with chalcedony or iron oxides [@goetze2020, §5.1; @mrozik2023, pp.
  14, 27]; open cracks were drawn as voids, black in the stand-in. They are no longer
  drawn (the old open share goes to clear fill: red stones 0.9 clear, 0.1 iron;
  others 0.6 clear, 0.4 iron). Open fill stays available as a setting.
- **Bent cracks.** Each crack bends along the normal by smooth world noise (its own
  stream, so previews match full runs): long cracks at a 3-6 mm scale, rim cracks at
  2-4 mm, amplitude 0.35-0.6 of the scale (steepest slope about 0.75). No source
  gives a crack's form; this is for the eye. A first draw at 0.15-0.3 of a 3-8 mm
  scale bent 30 mm traces by only 0.2-0.3 mm RMS: within one face the noise spreads
  less than its full range. Now the median trace bends 0.73 mm RMS from its best
  line (0.11-2.2 over the 12 cracks seen in sheets 1-6), so a few stay nearly
  straight. Positions are drawn as before; bends are drawn after, so the cracks lie
  where they did. Branching is not modelled.
- **Gentler bends (the owner, 2026-11-08: they bend too much; only very slight
  curves, rarely if ever switching direction).** The noise bend is replaced by one
  gentle curvature per crack: a shallow bowl (paraboloid) that rises by a sagitta at
  the crack's edge, 0.03-0.1 of its radius (steepest slope 0.2), so a trace in any
  face is one arc and never an S. Over the 12 cracks seen in sheets 1-6 the median
  trace now bends 0.23 mm RMS from its best line (0.13-0.67; was 0.73), and none
  shows an S-turn: at most 0.014 mm departs from the best parabola. Sheets 1 and 2
  redrawn: runs/variety-sheet-s10b/.
- **Checks with controls:** `crack_bend` (RMS offset of the trace's centre line from
  its best line, in 1 mm bins: a bent test crack, sagitta 1.5 mm, above 0.08 mm, the
  flat control below 0.03); `crack_wiggle`, the no-S-turn check (RMS offset from the
  best parabola, what one curve cannot follow: the bowl crack below 0.03 mm, a control
  bent by sine waves of 16 mm period above 0.2); a floor keeps a quartz-filled or quartz-lined centre (over 20 % of its
  share without a floor), while the same floor on a solid centre shows none;
  sheets draw floors at most 0.5 and no open crack.
- **Half the wobble on mild warps (the owner, 2026-11-08: seed 1 stone 1's
  grey-blue band droops at lower right).** agatesim's wobble is independent noise at
  each depth, so a wide band's two edges drift apart. Measured over sheets 1-6 as
  the 99th percentile of band width over the same stone cut without wobble, pixel by
  pixel (so outline and cut obliqueness cancel; floor stones left out, their flat
  bands defeat the measure): the 28 mild stones swell by a median 1.10 (max 1.22),
  1.03 (max 1.12) at half wobble, all 28 less. Crenulated and lobed warps are left
  as drawn: they sit at the no-fold clamp, and there agatesim's fade-in from the
  wall takes up the slope the wobble leaves unused, so a weaker wobble fades in more
  steeply. Halved, crenulated stones barely change (median 1.09 to 1.10) and lobed
  ones swell more near the wall (1.11 to 1.17, though less beyond 6 mm). A gentler
  fade-in would be an agatesim change, not made. A first measure (band width P99
  over its median, per face) mixed the wobble with the cut's own widening and was
  dropped. Mild wobble is drawn as before (same stream) and then halved
  (`effective`); one mild stone in 12 keeps its full wobble ("full wobble" on the
  sheet), chosen last in the sheet's plan so that all other draws stand.
  Check: `band_swelling`, the same measure: the test stone at half wobble (0.1 mm,
  4 mm scale) below 1.08, the control at the drooping stone's full strength (0.2
  mm) above 1.12 (measured 1.03 and 1.20). Sheets 1 and 2 redrawn:
  runs/variety-sheet-s10c/ The owner (2026-11-08): the bands
  look good enough.
- **Crack form and mix (the owner, 2026-11-08, judging seed 2 stone 5: two long
  cracks of different shades crossing near the centre).** Such cracks occur but are
  rare, since cracking that reaches the centre usually splits the stone; healed
  cracks in one stone usually share a shade; some are straight; many are short. The
  drawing was 1-3 cracks of 0.6-1.5 x the inradius within 0.3 x of the centre, each
  with its own fill, all bent. Numbers proposed and approved (all `effective`, for
  the eye; no source gives crack counts, lengths or fills for agates; shares among
  cracked stones, which stay 1-2 in 12 by the owner's choice): one fill per stone at
  the old odds (clear 0.6 / iron 0.4; on red stones 0.9 / 0.1) and one iron strength
  within 0.1; 1 cracked stone in 12 has one crack of the other fill; 1 crack in 3 is
  straight; partial cracks run in from the rim 0.2-0.5 x the inradius, and the
  1-4 mm rim nicks stay; long cracks (0.6-1.2 x the inradius, centred 0.2-0.6 x off
  the centre) on 4 cracked stones in 12, two of them on 1 in 12. Partial cracks were
  proposed at 1-4 per stone; measured on the cut faces of the 91 cracked stones in
  sheets 1-60 (solid and plane only), 31 % of faces then showed no trace, so the
  count was raised to 3-8 (owner told): 9 % of faces show none, 88 % show 1-4; the
  median trace is 0.14 of the face's width (was 0.72), 79 % under a quarter (was
  8 %); 26 % of faces show a trace over half the width (was 91 %) and 1 % two (was
  55 %). Only the fractures' draw changed, so the cracked stones' other draws and
  every other stone stand (seed 1 stone 10, seed 2 stone 5 changed).
  Checks with controls: `crack_traces` (trace length over the face's widest extent:
  a crack running a third of the way in from the rim gives 0.1-0.3, the control
  through the centre, wider than the stone, over 0.7); `crack_mix` over 600 draws
  (mixed fills within 0.04 of 1/12, iron spread at most 0.2 in a one-fill stone,
  straight within 0.05 of 1/3, long on 0.25-0.42, two long on 0.03-0.15), its
  control the old drawing (mixed over 0.3, spread over 0.2, none straight, long
  over 0.9). Sheets 1 and 2 and a strip of 12 cracked stones from seeds 3-11
  redrawn: runs/variety-sheet-s10d/.
- **The owner on the strip of cracked stones (2026-11-08).** Four changes, all
  `effective`: (1) the cutter avoids cutting along a crack, since a slab would split
  there and a crack near the face's plane shows as a wide stain; a cut now also
  meets no crack at under 30 degrees, counting a crack within its stain's reach of
  the plane (halo + 2 x pool) and less its largest bend (`crack_cut_angle`), chosen
  among the same 64 tries; thunder eggs, cut across the star, move the cut along
  the axis only; cracks the chosen cut still runs along are left out (that stone
  would have split on the saw). (2) Iron stain lowered from 0.4-1.0 to 0.25-0.6,
  and the iron fill's own trace from 0.9 to the stain + 0.2 (at most 0.8). (3) No
  crack enters an open cavity: on quartz-lined stones a crack that comes within
  0.5 mm (plus its largest bend) of the points more than the lining's depth from
  the nearest wall is redrawn, up to 20 times, then left out (`enters_cavity`).
  (4) Two long cracks only on 1 cracked stone in 36 (was 1 in 12); long cracks stay
  on 1 in 3. Measured on the 91 cracked stones of sheets 1-60: traces meeting the
  face at under 30 degrees 0 (13 before at under 20); long cracks entering the
  cavity of the 33 open-cavity stones 0 (5); stones with two long cracks 1 (8);
  faces showing no crack 23 % (9 %), since more cracks are left out; median trace
  0.14 of the face's width, as before. Every uncracked stone is unchanged; cracked
  stones differ only in their cracks and cut. Checks with controls: a crack in the
  cut's plane gives under 1 degree, one across it over 89, and `clean_cut` moves off
  the first; a crack through the centre of a quartz-lined stone enters its cavity
  (the control), a rim nick does not, and no crack drawn for it does; drawn stain
  stays at or under 0.7, the old 0.9 above. Seen: the wide pink and red patches on
  strip stones 2, 7, 9, 11 and 12, first read as crack smears, are mottle patches
  (s.8), not cracks; they stand until the owner judges them. Sheets 1, 2 and the
  strip redrawn: runs/variety-sheet-s10e/.
- **The owner on the cracks after these changes (2026-11-08): "pretty good".**
- **Mottle: rarer, mostly small, rims varied (the owner, 2026-11-08).** Asked: a
  third to a half as often; most patches small, a large one (at least a quarter of
  the face) on 15-25 % of mottled stones; dark rims on about 1 patch in 4, slightly
  lighter on the rest. Built (all `effective`): mottle is kept on 1-2 stones in 12
  (was 4), the first of the first draw's stones, whose other draws stand; measured
  over sheets 1-60, 83 mottled stones (was 240, 0.35 x). Noise scale turned out
  not to be patch size: patches come out about 3-4 x wider than the scale, and at
  the old scales (5 mm to 0.35 x the stone's size, cover 0.15-0.35) the largest
  patch on a face reached a quarter of it in about 30-50 % of faces (solid and
  plane only, 22 stones, 3 noise draws each). Now 1 mottled stone in 5 is drawn
  large (scale 0.2-0.35 x the stone's size, cover 0.35-0.5), the rest small
  (0.04-0.06 x, cover 0.15-0.3); after the cut, the first of up to 16 noise draws
  whose face shows its class is kept (small: largest patch under a quarter of the
  face; large: a quarter to 0.6, beyond which a patch reads as a film over the
  face; one such film was seen). Measured: 14 % drawn large (12 of 83; 20 %
  expected), every small face under 0.22 and every large one 0.26-0.6. Rims: a
  second noise at twice the patch scale marks about a quarter of the stone dark
  (rim darkening as before); elsewhere the rim darkens 0.4 as much. Per stone the
  dark share runs 0.08-0.44 (12 stones). Checks with controls: `largest_patch` (a
  small pattern under 0.25, the control, a large one, above; sheets 1-6 draw 1-2
  mottled stones each, each showing its class, none above 0.6); `rim_darkness` (a
  test stone dark on 0.1-0.4 of points, the control, the first drawing, on all).
  Sheets 1, 2 and a strip of 9 small and 3 large mottled stones:
  runs/variety-sheet-s10f/.
- **Soft and hard mottle edges (the owner, 2026-11-08).** Not every patch should
  have a hard outline: about half of mottled stones soft, graded patches, the rest
  hard, and only about 5 % both. Built (all `effective`): a per-stone edge, hard
  0.475, soft 0.475, mixed 0.05, drawn last in the recipe's refine stream so that
  all else stands. A soft patch has no rim; its stain rises to 0.7 x strength over
  0.5-1.0 noise units centred on the patch's edge (about 0.4-0.8 x the noise scale
  in mm), so it keeps its size. A first ramp that started at the edge left soft
  patches smaller and fainter than hard ones and was dropped. On a mixed stone a
  noise at twice the patch scale makes about half its patches soft. Over 200
  sheets: 296 mottled stones, 150 hard, 124 soft, 22 mixed; nothing else changed.
  Check: `graded_share` (among patch points, the share whose stain lies between
  0.05 and 0.55 x strength): the control, a hard stone, 0; soft over 0.4; mixed in
  between, with 0.25-0.75 of points soft. Full renders read the same layer fields,
  once the renderer applies the layers (the open item on tgrid.py). Strip of 5
  hard, 5 soft and 2 mixed stones, and sheets 1, 2: runs/variety-sheet-s10g/.
- **Seen, open:** a clear-filled crack shows as a dark grey line in the stand-in
  (seed 2 stone 5); whether it reads darker than a real healed crack is for the
  render, not the stand-in.
- **Thunder-egg arms (2026-11-08, owner's note in s.9):** two arm styles, offered as
  options because the sources disagree. *Angular* (the first drawing): straight
  arms, as sections through Ross's rupture model of shear planes [@ross1941, p.
  729]. *Sinuous* (new): lobed, winding arms with rounded embayments, after the
  owner's private reference thunderegg-1 (one specimen; *plausible* as a look,
  never evidence for a mechanism). `nodule.thunderegg` draws a sinuous star as discs
  along winding arm midlines (heading off the radial by a sum of two sines, capped
  at 70 degrees so arms never turn back) around a lumpy body, with swelling widths
  and 0-2 side buds per arm; it is rasterised on a grid fixed in shape units,
  blurred to round the embayments, traced and checked by agatesim's
  `outline_problem`. Share at first 3 in 4 sinuous; the owner then chose sinuous
  for every stone (below). All sizes `effective`. Check:
  `arm_meander`, the upper quartile over arms of the largest sideways offset of an
  arm's midline from its best straight line, over the radial span followed; angular
  0.008-0.031 and sinuous 0.046-0.165 over 80 draws each, threshold 0.04; negative
  control: the angular star. Cost: 0.7 s an outline; stand-in cuts of the 8
  thunder eggs on sheets 1-4 took 1-5 s each, under 0.22 GB. Thunder-egg stones
  draw their other features afresh (the outline uses the stream differently).
  Cuts: runs/thunderegg-arms/ (cuts-1-2-3-4.png, outlines.png). Not yet: a cut
  still crosses an extruded prism, so every section shows the same outline
  ([@ross1941, p. 731]: the star depends on where the cut falls).
- **Owner's verdicts (2026-11-08):** winding arms "look very good"; every thunder
  egg winds, none straight (angular stays only as the check's negative control).
  Mottle (s10g) is "good enough" for now: it should improve with fuller renders
  in later stages, so it is closed for this round.
- **Spread of winding arms (owner, 2026-11-08: moderately more and less bending
  and thickness; a count from one fewer to two more, see the correction below):**
  each stone draws an `ArmShape`: bend x0.7-1.4 and width x0.75-1.3
  (log-uniform); first drawn as side lobes added to each arm's 0-2 by -1 to +2,
  now arms (below); all `effective`. Each arm and each
  lobe draws from its own spawned stream, so changing the lobe count leaves the
  other arms as they were (tested). Extremes stay sinuous: over 40 draws each,
  `arm_meander` 0.048 at least (least bend, thickest arms) against the 0.04
  threshold. Sheets: runs/thunderegg-arms/spread-one-at-a-time.png (one setting
  at a time on two stars), spread-random-12.png; cuts-1-2-3-4.png redrawn.
- **Correction, arms not lobes (owner, 2026-11-08):** the "one fewer to two more"
  was meant for the number of arms. Side lobes are back to 0-2 per arm; a sinuous
  star now has 5-8 arms plus an extra -1 to +2 drawn per stone (4-10, the ends
  rare; `ArmShape.extra_arms`).
- **Jagged mode (owner's choice 2026-11-08, after [@goetze2024]):** the paper's
  text gives no cavity geometry, but its Fig. 2 (p. 26; five Saxon lithophysae,
  checked by Claude) shows irregular, asymmetric cores with angular, stepped walls,
  3 to about 6 arms and bands that keep the wall's corners; no smooth winding arms.
  Sources disagree (the owner's specimen winds), so both are drawn: jagged on 1 in
  3 thunder eggs (`effective`; Claude's suggested share, accepted), sinuous on the
  rest. A jagged core is an irregular 5-8-cornered polygon (radius 0.32-0.52 of
  the reach) with 3-6 kinked wedges (kink up to 35 degrees, broad at the body),
  traced, cut into straight runs of 0.06-0.12, each corner pushed in or out by up
  to 0.02-0.04 (shape units; all `effective`), halving the push if the outline
  would cross itself. Check: `wall_corners`, the share of the wall's turning at
  corners sharper than 15 degrees (outline resampled at 0.005); over 40 draws
  each: jagged 0.70-0.87, sinuous 0.07-0.36, angular 0.40-0.62; threshold 0.66;
  negative controls: the sinuous and angular stars. Cost: 0.2 s an outline; cuts
  1-10 s to build, under 0.22 GB. Sheets: runs/thunderegg-arms/jagged-12.png,
  cuts-1-2-3-4-5-6.png (4 of 12 jagged). Later (owner agreed): the paper's rind,
  host speckle, pigment bleeding into the host, central druse, host crack nets.
- **Owner's verdict (2026-11-08):** the jagged cores "look good"; closed for now.
  For the open 3D cavity, the owner notes that a cavity varying with depth means a
  cut will sometimes gain or lose arms depending on where it falls (as Ross's
  cut-position remark implies [@ross1941, p. 731]); a 3D version must allow that.

### 11. Band-following dust: reading and plan (2026-11-09)

First item of the owner's next list (dust, then plumes and moss, then depth through
clear bands). Reading by helper agents, 2026-11-08/09 (notes/n1-reading/
dust-reading.md, wang2025.md, pabian1994-dust.md; gitignored); grades per ADR 0002.

- **What it is:** fine hematite (red) and goethite (yellow), particles under 10 µm
  in laminated or lenticular agglomerates [@goetze2020, p. 27]; in Nanhong agate,
  aggregates of nano-hematite in silica, mean 4.94 µm, 95 % within 1.0-10.2 µm,
  largest 43 µm [@wang2025, Fig. 7a]; Fe-Ti oxides 2-5 µm in fire agate
  [@natkaniec2020, p. 10] (*verified*).
- **Two populations:** fine dust along the crystallisation front; coarse aggregates
  up to several 100 µm at random in the inner chalcedony [@goetze2009, pp. 680-81;
  @goetze2020, p. 27]; orange-brown bubbles up to 100 µm at random within a band
  [@mrozik2023] (*verified*).
- **Where:** "for the most part, on the band boundaries" [@howard2018, Fig. 5];
  wall-parallel along crystallisation fronts, in only a small part of each band
  [@mrozik2023, p. 13, Fig. 14]; a brown belt 0.06 mm wide in a 0.3 mm layer
  [@wang1990, Fig. 2] (*verified*). White bands are mostly clean [@howard2018,
  Fig. 5; @mrozik2023, p. 23]; the quartz centre nearly so (Fe 7 against 483 ppm in
  chalcedony [@goetze2009]; 78-141 against 262-969 ppm [@mrozik2023, Table 5])
  (*verified*).
- **Along a band:** continuous lines and dotted strings both occur, and the amount
  varies "from band to band and along individual bands" [@howard2018, p. 104]
  (*verified*, qualitative). Red bands with fine, even dust look evenly coloured
  [@mrozik2023, p. 23; @wang2025, Fig. 6c].
- **Colour:** saturation rises with the pigment's projected area (S = 38.04 + 2.57 ×
  area %, R² 0.76, area 2-10 %), not with particle count or size [@wang2025,
  Figs 6-7] (*verified* for one locality; HSB from micrographs, not CIE Lab).
- **Floor:** earthy iron debris may settle on the vesicle floor before banding
  [@pabian1994, pp. 13-14, Fig. 26] (*plausible*; a collectors' book). No source
  describes dust lines in floor bands; Fe is below detection in Brazilian floor bands
  [@moxon2013], while "heavily pigmented" ones are possible [@heaney1993].
- **At render scale** (Claude's inference, *plausible*): a pixel covers about
  50-100 µm, so single particles and most lines (4-30 µm, measured on figures) are
  unresolved and show as a faint tinted line or a tinted band. Visible specks are
  about 25-70 µm on a polished face [@mrozik2023, Fig. 14b] and 0.07-0.4 mm under a
  hand lens [@howard2018, Fig. 5] (sizes measured on figures: *speculative*).
- **Mechanism** (context only, never tested by renders): iron rejected ahead of the
  front [@goetze2009, p. 686], or trapped when growth is fastest [@wang1990,
  p. 1635]; pigment supply varying independently of the micro-zoning
  [@frondel1985, p. 977].

**Gaps, so assumptions** (memory: state assumptions when sourcing stalls): no source
gives the share of bands carrying dust, lines per mm, number density in a section,
the length of dust patches along a band (one figure: at least 10 mm), or which side
of a layer the dust takes.

**Plan: four forms, varied per stone** (all `effective`; the numbers are starting
assumptions for look sheets, to be set by the owner's eye):

1. *Tinted band:* pigment even through a band. The band iron already does this; add
   nothing unless the look needs it.
2. *Dust line:* a thin strip at a band boundary, about 0.03-0.06 mm, drawn by area
   coverage so it can be thinner than a pixel; the stone's pigment, darker and more
   saturated; its strength varies along the band with noise in world coordinates
   (patches about 5-20 mm long).
3. *Speck string:* visible specks 0.03-0.3 mm, oval and drawn out along the band, in
   loose clustered rows on the same boundaries.
4. *Coarse blobs:* rounded aggregates 0.1-0.5 mm at random in the inner chalcedony,
   not on bands.

Rules: no dust on white bands, in the quartz centre or in floor bands; fewer dusty
bands toward the centre; dust colour from the stone's palette (red stones red,
others red, yellow or brown). Starting shares: dust lines on 1 stone in 2, on 20-40 %
of its coloured band boundaries; speck strings on 1 in 4; coarse blobs on 1 in 4.
No source gives these frequencies; coarse host debris is in over 90 % or under 5 %
of stones depending on locality [@pabian1994, Table 1], so a per-stone switch fits.
No stone gets every form (memory: realism is interplay).

**Options for the owner** (sources disagree or are silent):

- **A. Which side of a band boundary.** A1: the end of a layer, its inner, younger
  side (rejection [@goetze2009]). A2: the start of a fibrous layer [@pabian1994,
  Fig. 22] (trapping [@wang1990]). A3: either, drawn per stone. *Recommended: A3*;
  the sources split, and at render scale the side shows only as which shade the
  line borders.
- **B. Pore belts** (faint whitish haze lines in reflected light [@folk1952]). B1:
  leave out, as their nature is disputed (no 0.1 µm pores by TEM [@graetsch1985,
  p. 305]; no visible fluid inclusions in chalcedony [@goetze2020, p. 22]). B2: rare.
  *Recommended: B1.*
- **C. Settled iron debris on the cavity floor.** C1: later, with the floor work.
  C2: now, on 1 stone in 12. *Recommended: C1.*
- **Chosen (owner, 2026-11-09): A3, B1, C1**, as recommended.

**Checks:** `dust_on_bands`, the share of dust within a short distance of a band
boundary. Negative control 1: the same dust at random positions must fail. Negative
control 2: a stone with band contrast but no dust must not be flagged as dusty.
Specks are drawn per world-fixed cell from spawned streams, so previews match full
runs. **Cost:** measured as built; stand-in cuts about 6 s each. The owner sees
look sheets before any statistic or render (memory: owner's eye over statistics).

### 12. Dust built; look sheet to the owner (2026-11-09)

Built as planned in s.11 (`nodule.dust`; wired into `VarietyLayers`). How, where
s.11 left it open (all `effective` or assumptions):

- **Boundaries are exact.** agatesim's bands are periods of growth time; a table of
  each growth step's band, probed once per stone along 26 rays (0.2-0.7 s), gives
  every boundary as a step. A point's distance to it is its step coordinate less the
  boundary's, times the step's thickness (at the walls; wobble's slope cap keeps the
  error under about a third).
- **Area coverage.** Cuts pass their pixel size to the layers (`Specimen.cut`); a
  dust line covers the share of a pixel its strip covers, so a 0.04 mm line shows
  faintly in a 0.07 mm pixel. Dust per unit area agrees within 5 % from 0.02 to
  0.08 mm pixels (test); pixel values differ by design.
- **Specks and blobs** sit in world-fixed cells (0.15 and 0.25 mm), each cell's draws
  a counter-based hash of a spawned stream's seed and the cell: the same in any batch
  or resolution (test). A speck is a ball of its half-length cut to a strip of twice
  its half-thickness on the host side of the boundary: an oval drawn out along the
  band. Clusters thin the cells by smooth noise (1-3 mm).
- **White bands:** pigment white, or milky (translucency < 0.35) with iron < 0.15.
- **Pigment** from the stone's palette: hematite in it, red dust; otherwise hematite,
  goethite or iron at random.
- **A dusty stone shows dust:** with few bands the draw can pick no boundary; then
  the eligible boundary with the lowest draw is kept.
- **Sheet shares:** lines 6, specks 3, blobs 3 per 12 stones; never all three on a
  stone; no lines or specks on the pebble.

**Check** (`dust_on_bands`): dust read from the cut alone (impurity above its band's
median). On sheet 1's stones: share of dust within 0.1 mm of a boundary 0.97-1.0,
enrichment over area 2.4-3.9; negative control 1 (the same dust shuffled) 0.98-1.02,
not flagged; negative control 2 (bands without dust) not flagged.

**Cost** (measured): build +0.2-0.7 s, a 0.07 mm cut +0-0.4 s, peak under 0.4 GB.

**Look sheet** (runs/dust-sheet-s11/, `python -m nodule.sheet --seed 1 --dust`): each
dusty stone whole, then 12 mm without and with dust (0.03 mm pixels) and 4 mm with
dust (0.01 mm), windows where its dust is densest (so not typical views). Dust is
invisible at whole-stone scale, as expected from s.11. Hematite blobs on carnelian
barely show (red on red).

**Owner's verdict (2026-11-09):** "the dust looks good, for now". Kept as built;
closed for now, like mottle (s.10).

### 13. Plumes and moss: reading, choices and a first probe (2026-11-09)

Second item of the owner's list. Reading by a helper agent, 2026-11-09
(notes/n1-reading/plume-moss-reading.md, gitignored); grades per ADR 0002.
Peer-reviewed work on plumes is thin; most of what follows is *plausible* at best.

- **Three forms under two names.** Plumes: tufted or feathery growths rooted on the
  wall, older than the bands that enclose them [@pabian1994, pp. 13, 23], read as
  silica gardens [@goetze2020, §5.5] (*plausible*). Green moss: celadonite or smectite
  filaments, each in its own silica sheath [@akahane2025; @zhang2026; @goetze2020b]
  (*verified*). Black Mn dendrites in band partings, after the bands [@pabian1994,
  p. 23] (*plausible*); "Montana moss" as the example comes from [@kile2002, p. 252],
  not Pabian (corrected 2026-11-17, s.17).
- **Plumes on a face:** from one plume to a crowded row; about 8 x 12 mm in one figure
  [@goetze2020, Fig. 34h] (*speculative*, by eye); orientation shared within a
  locality, horizontal in one basalt, vertical in another (Zarins in [@pabian1994,
  pp. 14-15]) (*plausible*); lab silica gardens lean upward [@mcmahon2019]. Colours
  hematite red and limonite brown-yellow [@pabian1994, Table 1]; green, yellow, red,
  white and orange, several in one stone [@salimi2019] (*plausible*). No source gives
  black plumes.
- **Rims:** a clear halo at a "fairly uniform distance" round each filament, with
  dark-particle rings outside it following its curve [@brown1957, pp. 335-36]
  (*plausible*); sheaths round moss filaments (*verified*, above).
- **Moss:** visible strands are aggregates 0.05-0.5 mm thick, up to about 10 mm long
  [@goetze2020b; @zhang2026] (*verified*); curved, uneven, with warty swellings
  [@brown1957]; from the walls, heaviest on the floor, some hanging from the ceiling,
  none growing upward [@goetze2020b] (*verified*); in clear chalcedony. No source says
  moss agates lack bands; one stone shows moss, then wall-lining bands, then quartz
  [@powolny2024, Fig. 2d].
- **Bands, where sources disagree:** plumes and moss engulfed by later bands
  [@pabian1994; @akahane2025]; filaments cutting flat bands in one thunder egg
  [@brown1957, p. 335].
- **Frequency:** limonite plumes in over 90 % of stones at one locality, rare (under
  5 %) at others [@pabian1994, Table 1] (*plausible*); no peer-reviewed figure.
- **Gaps, so assumptions:** no size distribution, count per stone, branching
  statistics, halo width, moss area share or strand-length distribution. Asked of the
  owner: [@kile2002] and [@hofmann2008] (full texts).

**Owner's choices (2026-11-09):**
- A3: plumes and moss come before wall-lining bands, which wrap them; in stones with
  flat floor bands, moss may cut through those.
- C2: plume direction per stone, upward most often.
- B1: plumes and green moss first; black Mn dendrites later.
- Render: baked colour first (the layers' route, ADR 0019); own material later only
  if white plumes are wanted.

**Probe (measured; synthetic only):** agatesim's own dendrite stage (agatesim ADR
0025, 0061) placed before the bands in one sheet-10 stone, its plume settings
(upward 0.9, from the lower 45 %). The bands wrap each plume with a pale rim, as the
reading has it. At the default 4 M-cell lattice (0.27 mm cells): build 13 s, peak
0.5 GB, but about 20 plumes cover 8 % of the face and drown the bands. At 32 M cells,
spacing 14 mm, amount 0.02: three plumes, 3 % of the face, plume-agate-like, but
build 99 s and peak 0.9 GB; the plumes show as loose speckle, not dense tufts.
Limits found: agatesim's bias is upward only (sideways plumes, C2, need an agatesim
change, which waits on GitHub); one stage per stone, so plume colour is one per stone.

**Owner's verdict on the probe pair (2026-11-09):** L (density 0.15, sticking 0.5; at
8 M cells 33 s, 0.61 GB) is the default; R (density 0.02, sticking 0.15; 17 s,
0.58 GB) is a per-stone variant. The reading barely separates them: tufted and
feathery plumes are both reported, and higher particle concentration gives bulkier,
merged branches [@hou2023; @hou2025, s.5] (*plausible* as an analogue). Kile's plates
show dense fans of feathery fronds from a narrow base [@kile2002, Figs 27-28]
(*plausible*; magazine plates, our reading of them).

**Full texts read (2026-11-09; helper notes in notes/n1-reading/kile2002-reading.md,
hofmann2008-reading.md).** Kile is a magazine paper with editorial review, so its
claims stay *plausible* at most.
- Plumes: "typically 1-2 inches long", up to 5 inches; arborescent or feathery,
  "diffuse wispy" to "discrete arborescent" under the microscope; they start at the
  wall, often near an apex [@kile2002, p. 259, 266]. Truly three-dimensional, so one
  egg gives one or two good slabs and a cut across a plume top looks "mosslike"
  [@kile2002, p. 266]. Nothing on gravity or direction.
- Plume colour: black-brown dominate, orange-gold common, red rare; one plume is often
  "variegated orange-to-black"; orange = non-crystalline Fe oxide, black = Fe-Mn oxides,
  white = opal [@kile2002, p. 259-260].
- Halos: clear chalcedony halos commonly enclose plumes and moss, sometimes several
  [@kile2002, p. 259, 263]; reported (after Staples 1965) to erase earlier Uruguay
  bands [@kile2002, p. 263]. Kile's own sequence puts plumes before all bands and he
  calls it "largely conjecture" [@kile2002, p. 265].
- Frequency: plumes in "fewer than 1 percent" of Del Norte eggs (personal
  communication), moss "much more commonplace" [@kile2002, p. 259, 266].
- Moss colour: Kile's moss is white, yellow, brown or black, never green [@kile2002].
- Filaments (Hofmann, *verified*, Table 2): median width 1.6 µm, far below render
  scale, so the visible look comes from strands. Fabrics: irregular masses, flat mats
  (sometimes layered), and drapes hanging from the roof, with gravity-sagged U-loops;
  no radial sprays [@hofmann2008, p. 94, Table 8]. Filaments are crusted with yellow-
  brown Fe hydroxide (goethite; hematite at some sites), later partly replaced by
  celadonitic clay [@hofmann2008, p. 99-100]; the paper itself never says "green".
- Timing: filaments come before the cavity fill [@hofmann2008, p. 105] (*plausible*);
  they "partly stick out of layered ('Uruguay-type') agate", the flat layers filling
  round them [@hofmann2008, p. 110] (*verified*). This supports A3's floor-band case.
- Mineral (abiogenic) fibres look different: straight, radial sprays, widths that vary
  [@hofmann2008, p. 107, Table 8]. A straight radial spray is therefore the negative
  control for any moss-shape check.
- Still no source for: plume or strand counts per stone, area share, branching
  statistics, halo width. Those stay assumptions.

**Consequences (open, for the next probe):** within-plume orange-to-black and clear
halos both need per-plume colour, which one dendrite stage cannot give (nodule-side
colour pass, or an agatesim change that waits on GitHub). Moss should hang from the
roof and lie in mats on the floor, wiggly and of even width, never as straight sprays.
Moss colour is put to the owner: green only, or green mixed with yellow-brown.
Owner's answer (2026-11-09): mostly green, some yellow-brown.

**agatesim change (2026-11-09; owner's one-time approval, then "change the agatesim
growth code to allow more color variation in a single stone"):** agatesim ADR 0079,
commit 6dad2c2, pinned locally. Each plume is traced after aggregation (the loops are
unchanged), so a stone can carry: tint changing from base to tips; tints differing
plume by plume; a favoured direction tilted from up, snapping to one of six lattice
axes (so up or sideways, never in between); clear halos of a set width on a drawn
share of plumes. All `effective`, off by default; defaults byte-identical. Halo width,
the linear tint change and full erasure of band colour inside a halo are assumptions;
Kile supports only that halos erase bands and that one plume can run orange to black
[@kile2002, pp. 259-263] (*plausible*). Nodule's recipes do not use them yet.

**Owner's choices for plumes in the recipes (2026-11-09):**
- Frequency: about 1 stone in 4 on mock-up sheets while the plume look is honed, then
  down to about 1 in 8 to 1 in 10 (a showing choice; sources range from under 1 % to
  over 90 % by locality). Done 2026-11-16: 1 in 9 (s.15, owner's decisions).
- Direction: 3/4 up, 1/4 sideways, on condition that moss gets a broadly similar
  ability to grow downward (drapes from the roof). agatesim's tilt already allows down
  (`dendrite_tilt_deg` = 180), so the moss probe can use it.
- Colour: Kile's mix [@kile2002, pp. 259-260] (*plausible*): about half black-brown,
  a third orange base to black tips, the rest orange-gold, red about 1 in 20; plumes in
  one stone differ a little.
- Halos: about 3 in 4 plume stones, width 0.3-1 mm drawn per stone (assumption), on a
  drawn share of their plumes.

**Colour is the mineral, not the form (the owner, 2026-11-09).** The owner asked why
green was kept for moss alone. The sources agree it should not be: green plumes are
reported, with several colours in one stone ("autumn" stones) [@salimi2019]
(*plausible*), and moss agates are "black, green, or red" [@akahane2025] (*verified*
as stated) or white, yellow, brown and black [@kile2002] (*plausible*). Plumes and
moss differ in form and growth, not colour; Kile's mix is one locality's. Chosen: one
colour ramp for both (green, orange-gold, red, brown, black), each form with its own
mix. Plumes: Kile's mix scaled to 0.9, plus green and autumn stones, 1 in 20 each.
Moss (for the moss probe): mostly green, some yellow-brown, about 1 moss stone in 10
each red and black. The added shares are assumptions. White (opal) waits for its own
render material; black Mn dendrites in band partings stay a later, separate item.

**Step 3, plumes in the recipes (2026-11-09; `nodule.plumes`).** All `effective`.
- About 3 stones in 12 per sheet, never the pebble, drawn from their own stream after
  every other draw, so all earlier draws stand. Checked: the 144 recipes of sheets 1-12
  and their growth configs are byte-identical without their plumes.
- Look L on 2 in 3 plume stones, R on 1 in 3 (assumption, accepted by the owner).
  Settings as the probe: spacing 14 mm, amount 0.02, upward 0.9, from the lower 45 %,
  8 M cells.
- Timing: agatesim's dendrite stage over the first 2 of 400 time steps, before any
  floor and all bands. No silica is laid during it, so the run is lengthened by the
  same share and its times shifted (`Growth.with_plumes`): floors and walls keep their
  thickness. Floor stones settle after the plumes, so floor bands cut through them, as
  filaments stick out of flat layers [@hofmann2008, p. 110] (A3).
- Colour per stone: base tint and base-to-tip change drawn per colour class on
  agatesim's tint scale; plumes in a stone differ by up to 0.05 (autumn: 0.15). Nodule
  reads the tint through its own ramp (`plumes.INCLUSION_RAMP`), which puts orange-gold
  at 0.3 (by eye).
- The preview paints plumes by their tint (they were drawn as open space before).
- Fixed on the way: a cut is evaluated in chunks, and halos give only some chunks a
  step's own values (`band_impurity`, agatesim ADR 0078). Joining them failed, or, when
  the first chunk had none, dropped them for the whole cut. Missing step values now
  take the point's own values, as agatesim's `Fields` defines them.
- Measured: a sideways sparse stone built in 16 s at 0.52 GB peak; a floor stone with
  dense plumes in 36 s at 0.55 GB (cut 2-13 s at 0.06 mm).
- Not yet: the render. `record.py` still refuses plumes; the plan is to bake plume
  colour and halos as absorption in the layers' route (ADR 0019).

**Look sheet 1 and the wrap rate (2026-11-09).** A sheet of 12 plume stones
(runs/variety-sheet-plumes, 18 min; dense stones about 100 s each under the sheet's
memory tracer) showed two faults. In agatesim, bands grew round plumes as fast as from
the wall, so plumes reaching into the cavity filled it: no quartz-lined plume stone
showed its centre (stone 1 measured: 58 mm² of cavity and 60 mm² of quartz on the cut
without plumes, none with them; stone 2 shows none even without plumes, the wait-list
question). And each plume crossed by the cut carried its own set of rings, reading as
orbicular agate. Options put to the owner: A, plumes on solid centres only; B, slower
band growth round plumes (an agatesim change); C, accept. **Owner: B**, with agatesim
work granted for the session. Done as agatesim ADR 0080 (`dendrite_wrap_rate`, default 1,
byte-identical). Measured on stone 1: at rate 0.3 the cavity shrinks to 22 mm²; at 0.15
it keeps 54 mm² of cavity and 64 mm² of quartz, the bands run concentric again and the
plume sits in a thin coat. The owner then asked for a spread "for a helpfully wider
diversity of emergent forms": the rate is drawn per stone in 0.15-0.3, leaning low
(0.15 + 0.15 u^1.5, median 0.20; `plumes.WRAP_RATE`), for plumes and later moss. An
assumption; no run-time cost (one number per stone). Rates differing between plumes of
one stone would need a further agatesim change.

**Look sheet 2 and the plume reach (2026-11-09).** With drawn wrap rates the owner judged
the sheet "pretty good" except for "weird artifacts towards and at the center" of stone 1:
quartz islands in its open cavity and a tongue of coat rings curling toward it. In 3D
nothing floated: a plume rose close to the centre, its coat bulged past the point where
the wall's bands leave the centre, and quartz grew on the bulge. Owner: fix it. Done as
agatesim ADR 0081 (`dendrite_reach_mm`, default 0 = anywhere, byte-identical): plumes
grow only within reach of the wall. Nodule sets it in stones with a quartz or open
centre: a tip at wall distance d gets a coat reaching the centre if d > (1 - wrap) T,
with T the wall growth before quartz, so reach = (1 - wrap) T - 1 mm - the stone's
wobble, at least 0.5 mm (`plumes.reach_mm`; the margin is an assumption). Solid stones
keep no limit. Stone 1 (T 12.7 mm, reach 9.0 mm): islands and tongue gone, edge clean.

**Stop short of the centre (owner, 2026-11-09; may be revisited).** On the next sheet a
plume tip sat beside stone 9's centre in its own set of thin coat rings, an eye against
the wide central band (stone 9 is quartz-lined; the cut misses its quartz). The owner:
"stop plumes short of the center". Now in every plume stone the reach is also at most
two thirds of the way to the centre (`plumes.CENTRE_SHARE`): wall growth to where quartz
starts or, in a solid stone, to where the last band lies down (about 1/1.3 of the
walls' run). Reaches on sheet 1's plume stones: 6.7-13 mm; stone 9's centre now matches
the stone without plumes.

**Step 4, plumes in the renderer (2026-11-09; owner: go).** Appearance only.
- The band record leaves plume points out, like open cavities (`record.plume_points`:
  INCLUSION with a growth time; tubes have none). The plume stage's steps hold no silica,
  so a plume renders as the nearest seen step's chalcedony.
- Its colour is baked as absorption with the layers (ADR 0019): agatesim's tint read
  through celadonite (0), goethite (0.3), hematite (0.5) and Mn oxide (1), linear between
  (the stops of `plumes.INCLUSION_RAMP`), each scaled so its strongest channel absorbs
  `layerbake.PLUME_MUA` = 10 mm^-1. `effective`, an ASSUMPTION by eye: over a ~0.2 mm
  branch the hue still shows; far higher would turn every plume black.
- A halo depends on place, so `Specimen.per_step` lifts it back to its step's values
  (otherwise chunks with and without halos would disagree on the record), and the bake
  adds it back as lost colour. Where agatesim varies materials along the bands (lenses,
  drift; no variety stone does), halos stay unbaked.
- Limits: scattering is not baked, so a halo loses colour but not milkiness, and a
  plume scatters as the chalcedony round it (a stain, not an opaque mineral body);
  branches finer than the grid (0.1 mm whole face) blur. Measured with a coarse 0.2 mm
  grid, 0.6 mm deep: fill and bake 3-11 s, 0.54-0.64 GB peak. Tests:
  tests/test_plumebake.py, each with its negative control.

**Step 4, the owner's colour pick (2026-11-15).** Orange-gold plumes rendered olive to
black (goethite absorbs red about as much as green; 10 mm^-1 was too strong). The owner
chose option C (weaker and warmer, 2026-11-09), then pick B of four 12 mm close-ups of
sheet 1 stone 3 (`runs/plume-closeups/variants.png`: as it was; 4 mm^-1 with a quarter
hematite; 4 with half; 6 with half): `PLUME_MUA` = 4 mm^-1 and the 0.3 stop half
goethite, half hematite by absorption shape. Both `effective`, set by eye. It weakens
every plume colour, so black-brown plumes may read dark grey-brown: to check on the
re-rendered stones.

Re-render of the three plume stones (2026-11-15, 607 s; sheet 1 stones 2 and 3, sheet 3
stone 4): black-brown stayed black-brown and orange-gold reads gold-brown, but the owner
judged the green "a little too faint" and asked for a small nudge up. The green stop
alone now absorbs `GREEN_STRENGTH` = 1.5 x `PLUME_MUA` (6 mm^-1; `effective`, by eye,
between the pick's 4 and the first 10, which was "maybe a little dark").

**Step 4a, costs measured and a cache for the roughness frame (2026-11-15).**
Engineering only: no claim about stones.
- Measured on sheet 1: band roughness (s.8) costs 8.6 x an unwarped read per point
  (stones 3 and 6; 7.6 x on stone 2), because its frame reads the growth model seven
  times a point; plumes themselves add little. Plume halos are not the cost: nodes
  touched by a halo alone are 0.3 % of a close-up's grid, so no halo shortcut is built.
- `variety.FrameLattice`: growth time and its gradient kept on a world-fixed 0.5 mm
  lattice (nodes at whole multiples of the spacing, so previews and full runs agree),
  filled where points ask and read trilinearly. Cells where the gradient turns by more
  than a fifth of itself (`FRAME_TURN`; beside plumes and centre lines), or with a node
  without growth time, are read the direct way. Both constants are `effective`.
- Against the direct frame, 99.9 % of points land within 0.003 mm and the worst seen is
  0.037 mm (sheet 1 stones 2, 3, 6; 300,000 points each); without the turn test the
  worst is 0.15-0.25 mm, which the test's negative control rejects.
- Whole-stone grid fill with bake, 0.1 mm grid: stone 3 (plumes) 218 s -> 103 s;
  stone 6 (no plumes) 88 s -> 62 s. Lattice memory 6-12 MB a stone.
- A 12 mm close-up of a plume stone on a 0.03 mm grid fills 37.6 M nodes: about 27 min
  before the cache, not the 1-2 min first assumed. Colour trials now read the stone
  once and share the fill between variants (`runs/plume-closeups/closeups.py`, 0.05 mm
  grid: one fill 417 s before the cache, then 75 s a variant).

**Halos keep faint bands (the owner, 2026-11-16 evening).** Seeing a plume stone beside
a moss stone (s.15, combinations), the owner asked whether plumes, too, sit in clear,
faintly banded chalcedony. Kile's halos are clear chalcedony that commonly enclose
plumes [@kile2002, p. 259] (*plausible*); the faint bands, as for moss (s.14), are the
owner's eye (an assumption). Picked: halos on the same stones as before (about 3 in
4 plume stones, a drawn share of their plumes, 0.3-1 mm), each now clearing 40-60 % of
the band colour (`HALO_CLEARING`, drawn last of a stone's plume values, so nothing else
moves; sheets 0-11 checked: only the 10 halo stones change, and only in this value).
Recipes saved before keep full clearing (`clearing` defaults to 1). Look sheet before
and after: `runs/crystal-probe/halo_probe.py` (local). The owner: "the faint bands look
good" (2026-11-16 evening); fixed.

**Plume clumps in thunder eggs: cause and a probe (Claude, overnight 2026-12-08, under
the owner's grant for look changes; built, judged by Claude, reverted; nothing
changed).** On sheet 102 a thunder egg's plumes drew as round clumps at the wall (ADR
0021, sheet-102 notes).
- *Cause* (*verified* on that stone by stand-in cuts, `runs/look-leads/plume_axis.py`):
  a thunder egg is cut flat across its star (tilt 0), but plumes grow upward, so the
  face meets each one end-on. Vesicle stones are cut at 70-90 degrees, so their upward
  plumes lie along the face. In an upright cut the same plume is a column, taller than
  it is wide.
- *Probe* (`plume_sideways.py`, stand-ins; `plume_renders.py`, look renders of three
  thunder eggs): grown sideways, in the cut's plane, at a direction picked per stone
  from the stand-ins, the plumes draw as long branched shapes, not clumps, though fewer
  of them reach the face.
- *Built, then reverted:* a thunder egg's plumes always grew sideways (tilt 90), their
  direction (one of four) drawn last of the plume values. Recipes checked on sheets 0,
  1, 101, 102, 1119028 and 1283283 (72 stones): only the three thunder-egg plume stones
  changed, and only in direction. But rendered at their drawn directions
  (`plume_built.py`), two of the three nearly lost their plumes (102/7, 1119028/12);
  only 1283283/5 showed one long plume. On 102/7 at that direction the plumes did grow,
  but away from the cut's height: 298 plume pixels in the cut, 2,422 in a cut 4 mm
  below, 2,677 in one 6 mm above (`plume_heights.py`; *verified* for this stone).
  *Inferred* from that and the three renders: a sideways plume shows only if it lies
  near the cut's height, while an upward one crosses the cut wherever it starts, so a
  drawn direction leaves it to luck whether a plume stone shows plumes at all. (That a
  thin star arm also caps how tall a plume grows is inferred too.)
- *Open for the owner:* keep the clumps; no plumes in thunder eggs; or sideways plumes
  seeded near the cut's height (would need control of where agatesim seeds them).
- **Owner's choice (2026-12-08 morning): no plumes in thunder eggs, "for now".** Built
  the same day: a thunder egg dealt plumes gets none (`nodule.plumes.DROPPED_PLUMES`,
  applied in `finish_stone` after the deal, unlike `NO_PLUMES`, which pebbles never
  enter). So no other stone's draws move: on sheets 0-11, 102 and 103 (168 stones) the
  only recipes that changed are the three plume thunder eggs (3/12, 7/6, 102/7); 7/6
  also loses its white plumes, as white rims and plumes need an inclusion stone.
  Test `test_thunder_eggs_dealt_plumes_get_none_and_no_other_stone_moves` (negative
  control: with the drop undone the same sheets give three plume thunder eggs). The
  phone library's 19 plume thunder eggs were redrawn (ADR 0024 s.11); one of them,
  a6069074-04, made live in Chrome gave the native picture to the pixel. Sideways
  plumes seeded near the cut stay a later option.
- A look question only: no claim about how plumes grow in thunder eggs (ADR 0002).

### 14. Moss: probe, look sheets and the recipes (2026-11-15)

Work plan item 8. No new reading: s.13 covers it. Appearance only (ADR 0002); every
value below is `effective`, chosen by eye on the owner's look sheets
(`runs/moss-probe/`, local) unless a source is cited.

**Probe (looks A-G).** Moss is agatesim's dendrite stage tilted to grow down
(`dendrite_tilt_deg` 180), so roof drapes hang from the walls, as in [@goetze2020b]
(*verified*: some hanging from the ceiling, none growing upward). The owner liked short
look C (strong downward lean, small tufts at the wall) best of the short looks, E (long
drapes) as the default long look and G (dense, bulky) as an occasional variant; moss
belongs in ordinary banded agates too, not only in "moss stones".

**Look sheets 1-4, the owner's verdicts.**
- Sheet 1: rings of wrapping bands round every strand looked busy. Moss now sits in a
  clear sheath (s.13: sheaths round moss filaments, *verified*). The owner asked that it
  keep faint bands: agatesim ADR 0085, `dendrite_halo_clearing`, drawn 0.4-0.6 of the band
  colour cleared ("good").
- Sheet 2: short moss was too even. C now grows toward E as the centre shrinks,
  k = clip((0.5 - centre width) / 0.4, 0, 1), with plain C kept on 1 stone in 5; fewer,
  patchier starts (spacing 3 x 3^u mm, start height 0.35-1).
- Sheet 3: moss was the same size in a small side lobe as in the main one, and above a
  floor as in the floor region. agatesim ADR 0086: reach a share of the local depth (the
  half-width of the lobe or pocket a place lies in), measured above a floor in the
  cavity left there; share 0.9 in solid stones, 0.6 x (1 - centre width) otherwise.
- Sheet 4: the owner asked for stronger lobe contrast. `dendrite_reach_contrast`
  (ADR 0086) scales the share by (depth / deepest)^p. Compared at p = 0, 1, 2 on six
  lobed stones (`runs/moss-probe/out/moss-lobe-contrast-compare.png`); the owner chose
  p = 2. Stones whose moss is short everywhere (sheet 3 stone 5) change little, since
  their moss rarely grows long enough to meet the limit; the owner left them so.
- Moss look sheet (`sheet --moss`, 2026-11-16): in both thunder eggs, contrast 2 crowded
  the moss into the centre and left the narrow arms almost bare; the owner judged the
  divide "very unphysical/artificial". Compared at p = 0, 0.5, 1, 2
  (`runs/moss-probe/out/thunderegg-contrast.png`): even 0.5 empties the arms. Thunder
  eggs now take p = 0 (`moss.THUNDER_EGG_CONTRAST`), so each arm keeps moss in
  proportion to its own width; other outlines keep 2.

**In the recipes (`nodule.moss`).** About 1 stone in 6 on a sheet (2 of 12), never the
pebble and never a plume stone: agatesim runs one dendrite stage a stone
(`MOSS_SHARE`, an ASSUMPTION while the look is honed; work plan item 11 then lowers
plumes to 1 in 8-10). Solid stones take E, or G on 1 in 3, reaching the centre
(centre share 1); quartz-lined or quartz-filled stones take short moss, C toward E as
above, stopping at two thirds of the way in (as plumes). Colour as chosen in s.13:
green 0.7, yellow-brown, red and black 0.1 each. Sheath 0.5-2 mm in solid stones,
0.3-1.5 mm otherwise (wider as k grows); wrap rate as plumes. Moss is drawn from its own
stream after the plumes', so every earlier draw stands.

**Check (`variety.vertical_share`, `moss_vertical`).** Of elongated inclusion patches on
the side walls of a vertical cut (where the inward normal lies within 45 degrees of
level), the share whose long axis runs closer to vertical than to the normal. Negative
control, after [@hofmann2008, p. 107, Table 8] (mineral fibres are straight radial
sprays): a synthetic radial spray scores 0, hanging strands 1. A built moss stone
scores 1.0 (29 patches); sideways plumes across the cut score 0.0. The axis has no
sign, so the check does not tell hanging from rising: the tilt does that.

**Costs.** Probe stones (moss alone) built and cut in 12-32 s at 0.06 mm (CPU); the
local depth adds about 1 s. With every other feature of their recipes, the first 8
moss stones from sheet 0 on built in 11-172 s (median ~100 s, like plume stones),
peak 0.40-0.41 GB; the look sheet took 803 s (`sheet --moss`).

**Open.** Floor mats, which [@goetze2020b] makes heaviest, are not drawn: with the
start heights above, moss grows from the upper walls only. Not rendered yet through the
renderer (ADR 0019); the preview dulls moss inside its sheath.

### 15. Early crystals: blades and needles the bands wrap (2026-11-16)

Work plan items 9 (white patches) and 10 (needles), merged by the owner (2026-11-16)
into one layer of crystals grown on the wall before the bands. Appearance only (ADR
0002); every value is `effective` unless a source is cited. Reading:
`notes/n1-reading/white-needle-reading.md` (local; helper report).

**Sources and grades.**
- In large Deccan cavities, wall calcite and zeolites were "always overgrown" by a
  chalcedony crust 0.5-20 mm thick [@ottens2019, s. 4.2.3] (*verified* there); early
  zeolites are under 1 mm (s. 4.2.5, 4.2.7) (*verified*). The paper describes crusts in
  one lava flow's large cavities, not banded nodules, so concentric agate bands draping
  early crystals in nodules is *plausible* only.
- Silica pseudomorphs after calcite, zeolites and other minerals are frequent in agate,
  the originals mostly replaced and known by crystal shape alone [@goetze2020, p. 27]
  (*verified*); early scalenohedral calcite, partly dissolved, is shown by [@powolny2026, Fig. 2D] (*verified*), the nearest source for hollow moulds.
- A late kind also exists: calcite replacing banded chalcedony across the bands
  [@goetze2020, Fig. 21b-c] (*verified*, one figure). It is not drawn here. Claude told
  the owner it is rarer than the early kind: that was an overstatement, since no source
  gives either frequency (an ASSUMPTION at most).
- White colour of a remnant: no source gives it (an ASSUMPTION, set by the owner's eye).
  Ottens does not state the colour of calcite I or zeolite I.
- Paraná basalt geodes (read 2026-11-16 night, owner-supplied PDFs; helper report
  `notes/n1-reading/item13-downloads-brazil.md`, local). From wall to centre: green
  celadonite clay rim, banded agate, quartz and amethyst, whitish calcite
  [@gilg2014, pp. 864-865; @morteani2010, p. 933] (*verified*, amethyst geodes at two
  localities); at Ametista only, gypsum and rare barite come last [@gilg2014, p. 865]
  (*verified*; no sulphates at Artigas, [@morteani2010, pp. 933, 941]). Anhydrite is
  "rare" and comes after the agate, in the amethyst stage, as tiny tabular inclusions or
  large partly silicified bodies [@gilg2014, p. 865] (*verified*). Neither paper's text
  reports casts, moulds or needles of any mineral inside the chalcedony (figures not
  viewed; Gilg's Fig. 3e shows the silicified anhydrite). On calcite the two disagree, so both readings stand: calcite seen beside
  the rim and agate is late, by its luminescence and fluid inclusions [@gilg2014,
  pp. 864-865] (*verified*); or "in some cases the lower part of the calcite crystals is
  included in the celadonite rim and the banded agate" [@morteani2010, p. 933]
  (*verified* as one sentence, no figure), which would be early calcite the agate grew
  round (*plausible*). The early-crystal layer above rests on [@ottens2019] and
  [@goetze2020]; these papers neither add to it nor rule it out, and the owner's choice
  stands.

**Probe and the owner's look sheet 1** (`runs/crystal-probe/`, local). agatesim's stick
stage (rods of length L and radius L / elongation from points on the wall, then wrapped
by the bands at the wall's full rate) run in nodule's plume slot. The owner judged all
six rows realistic: small blades (spacing 2.5 mm, length 1.5 mm, elongation 6, axis
scatter 30 degrees) left white, turned to clear silica or dissolved to hollow moulds;
fine needles (1.0, 0.9, 12, 45) white or hollow; large blades (4, 3, 8, 30) white. The
owner kept agatesim's full-rate wrap (no agatesim change).

**In the recipes (`nodule.crystals`).**
- About 1 stone in 6 (2 of 12), never the pebble and never with plumes or moss
  (`CRYSTAL_SHARE`, an ASSUMPTION; to the owner; 1 in 9 since the owner's decisions
  below). One early stage per stone: agatesim
  could run a stick and a dendrite stage in turn, but nodule's `Growth` takes one, and
  the two together are untried (option for the owner).
- Habit: small blades 0.4, fine needles 0.4, large blades 0.2 (ASSUMPTION). Fill only
  among those the owner saw: blades white 0.5, clear 0.25, hollow 0.25; needles white or
  hollow, even; large blades white (ASSUMPTION).
- Size: a log-uniform factor 0.8-1.25 on spacing and length together (ASSUMPTION); and
  crystals reach at most a quarter of the chalcedony's thickness (`MOST_REACH_SHARE`),
  shrinking spacing with length so the look stays.
- Drawn from a stream spawned after the moss's: every earlier draw stands (checked on
  sheets 0-3, all other stones identical).
- White remnants: the crystal points become milky chalcedony (translucency 0.04-0.10 per
  crystal, about the probe's chalky white), take no mottle, rim stain or dust, but a
  crack may cross them. Clear: agatesim's quartz pseudomorph as it stands. Hollow:
  agatesim's moulds.

**Centre and floor compensation (measured).**
- The bands' front runs along the crystal tips, so a quartz or open centre shrinks by
  about the crystals' reach. Sheet 0 stone 0 (quartz-filled, cut at 0.06 mm): centre
  equivalent radius 9.05 mm, 7.37 with small blades, 8.15 with fine needles, 5.66 with
  large blades: shifts of 1.12, 1.00 and 1.13 x L, close to L (1 + 1 / elongation).
  The chalcedony now grows that much less (`CENTRE_SHIFT`): 8.84-8.85 mm with either
  blade; drawn stones without floors 1.25 against 1.23 mm and 5.62 against 5.55 mm.
- A floor settles after the crystal stage, and agatesim sizes a settling floor as
  growth times the open surface, which crystals enlarge: on stone 0-7 a floor drawn at
  0.40 of the height rose to 0.60-0.69 (on stone 0-1 needles filled the whole stone
  with floor, and the quartz centre vanished). The floor's growth is now divided by a
  measured factor (`FLOOR_VOLUME`: 1.8 small blades, 2.1 needles, 1.85 large blades):
  floors at 0.41 for 0.40, 0.51 for 0.49, 0.49, 0.51 and 0.28 as drawn, on five stones.
  The look sheet 1 floor stone (probe stone 7) had this too-high floor.
- Above a floor, whose top carries no crystals, half the centre shift
  (`FLOOR_SHIFT_SHARE`): centre areas 0.8-1.5 x the stone without crystals on the four
  floor stones it was chosen on (0-1, 0-9, 1-9, 2-8; these centres are small, 0.8-2.7
  mm), against 0-7 x at full or no shift; checked on two it was not chosen on, 5-8 and
  9-12: 1.27 and 0.96 x.
- Thunder eggs: the length cap uses the inradius, which does not see the arms' width.
  Large blades forced onto a quartz-lined thunder egg (capped to 2.5 mm) stick out
  across the narrow arms and fill them with bumps (looked at 2026-11-16; not changed).
  Seeds 0-11 drew three thunder-egg crystal stones (correction, 2026-11-16 afternoon:
  this line first said one): 4-9 with fine needles, which look right, but also 6-6 with
  large blades and 8-8 with small blades (0-based), so the fault was live on dealt
  stones. Options for the owner: needles only in thunder eggs, or a cap by arm width.
  The owner chose the cap, with needles only as the fallback if it knocked on
  (2026-11-16). Measured: arm half-width (median distance to the wall along the ridge
  of the mid-depth section; a 6 mm strip gives 2.90 mm) 1.1-3.1 mm, median 1.7, over
  the 48 thunder eggs of sheets 0-23, so the cap tried (a quarter of it, the same
  `MOST_REACH_SHARE` as elsewhere) caps every habit at 0.2-0.7 mm. Untried: a looser
  cap, about half the half-width (some 0.85 mm), for the owner to ask for. On the two thunder-egg crystal stones of sheets 0-11 (6-6 jagged with large
  blades, 8-8 winding with small blades; `runs/crystal-probe/thunderegg_cap.py`,
  local, `out/thunderegg-cap/`): capped blades are specks on the whole face, 113-128 s
  to build against 12-16 s, up to 1.28 GB, and on 6-6 too thin for the wrap check.
  Uncapped blades lump across the arms; fine needles at their own size (0.9 mm) show
  as fine ticks and leave the arms' form (wrap 1.000, 35-53 s, up to 0.59 GB). So the
  fallback: thunder eggs take fine needles only (`NEEDLES_ONLY`), turned from the
  stone's own draw (same size factor; white unless drawn hollow), so no stream moves;
  only 6-6 and 8-8 change on sheets 0-11.
- The moss floor finding below was checked by pixels: on 6-5, 0.92 of the face is floor
  with moss against 0.47 without, the whole face in level layers. Floored moss stones
  sit on sheets 5-11 (5-7, 6-5, 8-11, 10-9, 10-10, 11-10), none on the moss look sheet
  the owner judged (sheets 0-3).
- Smaller (capped or jittered) crystals add relatively more surface, so their floors
  sit a little high; not corrected.
- The same happens with plumes and moss (measured 2026-11-16, not changed: those looks
  are the owner's): floor share with and without the inclusions, plume stones 2-1 0.35
  against 0.33 and 5-4 0.42 against 0.37; moss stones 5-7 0.66 against 0.55, and 6-5
  1.00 against 0.47 (the floor fills the whole stone). Moss has much surface and no
  constant factor fits. Options for the owner: a per-stone correction, the early stage
  after the floor (exact, but nothing then hangs into the floor region), or an agatesim
  change sizing a settling floor by the wall's surface alone (needs approval).

**Check (`variety.crystal_wrap`, `wrap_share`).** Of the wall-band pixels within two
pixels of a crystal, the share laid down within the ring's width plus 0.15 mm of the
start of banding: bands that grew round a crystal touch it with their first layers.
Negative control (from the reading's rule): the same crystal outline pasted on finished
bands. A built solid stone with small blades scores 1.0; the same stone without
crystals, the outline pasted on, 0.19 (0.16-0.24 for rings of 1-3 px); synthetic blades
score above 0.9 wrapped and below 0.5 pasted. On the 8 stones of look sheet 2 and the
first thunder-egg crystal stone (sheets 0-11; floors, lobed and rough bands, cracks;
the hollow stone on its clear twin) every score is 1.000, at 0.06 mm (needles 2-3 px
wide). Floor pixels are left out (a floor buries
crystals). Crystals under two pixels wide are not judged (NaN). Hollow moulds carry no
growth time: judge their clear twin (same points).

**Costs.** Stones with blades build and cut in 20-30 s at 0.06 mm; fine needles up to
130 s (sheet 0 stone 0), as in the probe. Look sheet 2 (`sheet --crystals --seed 0
--n 8`, the first 8 crystal stones with all their other features): 256 s, 16-99 s a
stone, peak traced memory 0.18-0.39 GB (`runs/variety-sheet-crystals/`, local). Needles
are 1-2 px wide on the sheet, so 8 mm close-ups at 0.03 mm where crystals are densest
sit beside it (`close/crystal-close-ups.png`).

**Owner's decisions (2026-11-16, morning, on look sheet 2).** Crystals "look okay";
the habit and fill mixes stay. White crystals that barely show on neutral stones are
accepted (real stones have subtle features). Shares: crystals and plumes about 1 in
8-10, moss stays 1 in 6. Done as 1 in 9 each (`CRYSTAL_SHARE`, `PLUME_SHARE`): a sheet
of 12 takes 1 stone, or 2 with a chance of 1 in 3 (`share_count`). Both thin the
earlier deal (the first 1 or 2 of its shuffle; `thinned`), and moss and crystals are
still dealt around the whole earlier plume pool, so every stone that keeps an early
stage keeps it exactly, moss is unchanged, and no other draw moves (checked on sheets
0-11: plumes 36 to 13 stones, crystals 24 to 17, moss 24, all else identical).
Owner also asked for: a small share of stones with crystals and plumes or moss
together, a cap on crystal length by a thunder egg's arm width (needles only there
if that knocks on: it did, so needles only, under Centre and floor compensation
below), and approved an agatesim fix for floors over early stages.

**Floors over early stages: agatesim fix (ADR 0087, 2026-11-16; pushed with the
owner's OK, pin b9fb198; `FLOOR_VOLUME` removed).** agatesim now sizes a settling floor by the wall's surface alone,
leaving inclusions out. Floor rows share on the same stones (0-based; nodule's
`FLOOR_VOLUME` off; `runs/crystal-probe/floor_fix.py`, local), bare / old agatesim /
fixed: needles 0-1 0.49 / 1.00 / 0.51; blades 0-9 0.49 / 0.77 / 0.49, 1-9 0.51 / 0.82
/ 0.51, 2-8 0.28 / 0.40 / 0.28; plumes 2-0 0.33 / 0.35 / 0.34, 5-3 0.37 / 0.42 / 0.38;
moss 5-6 0.55 / 0.66 / 0.57, 6-4 0.47 / 1.00 / 0.51. Every stone within 0.04 of its
bare twin, so `FLOOR_VOLUME` goes when the pin moves.

**Combinations: crystals, then plumes or moss (2026-11-16, evening).** No agatesim
change: agatesim lets sticks override dendrites, so a combination stone runs the stick
stage over the first `PLUME_STAGE` (2 of agatesim's 400 steps), the dendrite stage over
the next, then the walls (`Growth.with_plumes(2 x PLUME_STAGE)`); the walls grow as on
the crystal-only stone. Plumes and moss together stay barred (one dendrite stage).
agatesim seeds a dendrite stage on the growth surface so far, which includes the
crystals, so plumes or moss may root on a crystal; crystals are a small share of that
surface, and on the probe's cuts none did. Rooting on crystals is an assumption (no
source read gives it). Probe (`runs/crystal-probe/combos.py`, local; 0-based keys):
4-3 (large white blades) + plumes and 1-5 (small white blades) + moss, each beside its
crystal-only twin; bands wrap every crystal (`crystal_wrap` 1.000 on all four); 4-3 +
plumes built and cut in 145 s, the rest in 16-45 s, peak under 0.45 GB. The owner: B
(moss) looked better than A (plumes); combinations on **1 in 100-200 crystal stones**
(asked and confirmed: of crystal stones, not of all stones); floors and thunder eggs
left out for now. Done as `COMBO_CHANCE` 1 in 75 per qualifying crystal stone (no floor,
not a thunder egg: about half, 8 of 17 on sheets 0-11), so about 1 in 150 crystal
stones; plumes or moss half each (assumption). Drawn from a stream spawned after the
crystals', every stone drawing its numbers whether it qualifies or not (`combo_plan`),
so no earlier draw moves (sheets 0-11 checked identical; at this rate they deal none).
Render limit, checked on the step indices (`runs/crystal-probe/nearest_check.py`, local;
no stone rendered): the stage is 2 of 400 steps, and `BandRecord.nearest_seen` gives the
first of the 2 plume steps (the plumes' roots) the crystals' material, not the first
band's; to fix before a combination stone is rendered. Fixed 2026-11-17 in nodule's
renderer (`BandRecord.plume`): the steps plumes or moss fill, and the whole unseen run
round them, take the next seen step, the first band (index check now 0 of 2; tests with
the unmarked record as negative control). Stones without crystals are unchanged: on
synthetic records, and on three real ones (a plume stone at 120 and 240 px, by the
independent review; a moss thunder egg and a moss vesicle with a floor, 400,000 points
each: 0 steps changed). No combination stone has been rendered yet.

**Open, for the owner.** The fill and habit mixes (accepted as they are); the white in renders (the renderer takes white remnants
as milky chalcedony, through the layers: rendered 2026-11-16, `runs/variety-render-moss/`,
local; on a neutral stone, sheet 1 stone 6, small blades merge with the milky first
bands, showing only as the bands' bumps; fine needles, 0.15 mm wide, vanish on the
0.1 mm render grid of a whole face, sheet 0 stone 2. Corrected 2026-11-17 (work plan item
11, `runs/needle-grid-probe/`, local): the grid was the lesser cause. The white came
from the layers' place-to-place part, which the renderer bakes as absorption only, so
its record held the remnants as clear quartz, unseen at any grid (0.05 mm too). White
remnants are now milky chalcedony in the per-step part (`VarietyLayers.per_step`, one
shade, WHITE_STEP_TRANSLUCENCY 0.07; the per-crystal spread stays in the previews,
which are unchanged pixel for pixel on the 7 white-crystal stones of sheets 0-5). Then
a 12 mm close-up shows the needles; a whole face shows them faintly at 0.05 mm, not at
0.07 or 0.1 mm. `nodule.varietyrender.whole_grid_mm` gives white fine needles 0.05 mm
within a voxel budget (owner's eye pending); hollow needles are untested); late patches that
cut across bands; true radial needle sprays (would need agatesim).

### 16. Host rind and host specks: reading and the owner's choices (2026-11-16)

Work plan item 13. Appearance only (ADR 0002). Reading by a helper
(`notes/n1-reading/item13-rind-host-bleed.md`, local), from sources already in the
catalogue.

**Rind.** Basalt geodes are each rimmed by a few millimetres of green clay
(celadonite), which helps free them from the host [@proust2007, pp. 732-734]
(*verified*, one locality); in Botswana the green coat erodes easily [@jain2013]
(*plausible*). Thunder eggs: almost all carry adhering pitchstone with perlitic
cracks, set in clay [@goetze2024, p. 30, Fig. 4e/f] (*verified*); the shell is
the spherulite itself, with a cauliflower-like outside [@ross1941, p. 731]
(*verified*), mottled brown with tints of green [@kile2002, p. 255] (*plausible*:
the helper's reading, not yet in the catalogue notes). No source gives the pitchstone
rind's thickness, how often a rind is present, or whether it meets the bands sharply.
In a thunder egg the brown-green shell and the adhering pitchstone lie on the outside
of the rhyolite ball, which Nodule does not model (its thunder-egg host is that
rhyolite); a rind at the star cavity's wall is the owner's eye, an assumption, not
these sources.

**Host next to the agate.** Rhyolite: a yellowish-white groundmass with 5-20 %
phenocrysts about 1 mm across [@goetze2024, pp. 27-29] (*verified*, for the
lithophysa body and massive rhyolite). Basalt: vesicles of mean radius 0.7-1.2 mm
(11-28 % by area) in the vesicular zones, but the geode level itself is massive and
vesicle-free [@proust2007a, Table 2; @proust2007, p. 732] (*verified*, one flow).
No source gives basalt groundmass grain or colour beside an agate, nor the fill of
vesicles there: sparse filled holes (white or green) beside the agate are an
assumption (the question put to the owner said papers give white or green fills;
they do not). Later reading found green-rimmed vesicles in a geode-bearing flow (see
"Reading of the owner's downloads" below).

**Pigment bleed into the host.** No agate source describes staining that spreads
outward into the host; the only analogue is sea-floor basalt fracture halos (ODP
shipboard reports; *speculative* for agate). The owner: skip it.

**The owner's choices.**
- Rind: one model for basalt and thunder-egg stones alike, spanning the thin green
  clay rim, the mottled brown-green shell with patches of adhering host, and the
  gradations between, intermixed across those stone types rather than two fixed
  kinds. Windows: on about 1 nodule in 12-15 (the owner's experience), small patches
  of the agate reach the nodule's outside, where the rind is missing.
- Host specks: both, from the papers (rhyolite specks; sparse filled vesicles in
  basalt; sediment hosts lightly mottled, an assumption).
- Look sheet before any value is fixed.

**Amended by the owner (2026-11-16, late).**
- Thunder eggs: no rind at the star cavity's wall (the assumption above is dropped).
  A rind belongs on the ball's outside, which Nodule does not model, so it is deferred
  until that surface is modelled. Thunder-egg stones keep the rhyolite host specks.
- Volcanic stones (vesicle, prolate): the full range above, from the thin green clay
  rim to the mottled brown-green shell with adhering host. The owner finds basalt rinds
  more complex and more varied than the sediment rind below. Keeping the shell end on
  basalt is Claude's reading of the owner's note, to be confirmed on the look sheet.
  The sources above give the shell end
  only for thunder-egg outsides, so on basalt it is the owner's eye (an assumption). The
  look sheet decides. Windows apply to these stones only.
- Sediment stones (irregular, and the small pebble, both drawn in a sediment host):
  sometimes a very thin rind, under 1 mm and as thin as 0.05-0.1 mm, light tan to
  almost beige, with none of the basalt rind's inner structure. This is the owner's
  observation (*plausible* as a look). A time-boxed search (2026-11-16, helper report
  `notes/n1-reading/item13-sediment-rind.md`, local) found no source for a thin,
  structureless tan skin. The nearest sources point two ways, offered as options:
  - *A, pale host zone.* Chalk flints often have a paler, porous cortex of partly
    silicified host, "porcellaneous to gritty", from "practically nothing" to wider
    than the core, its outer edge "transitional to, or sharply defined from" the host;
    present or not by flint group [@jeans2025, pp. 6-10] (*verified*; flint, not agate;
    no mm figures). Young chert nodules: "a several mm thick rim" [@zijlstra1987, p. 343]
    (*plausible*, quoting an older source).
  - *B, a distinct first layer.* In Dryhead agate (shale and siltstone) the outermost
    layer is grey chalcedony up to about 800 µm with hematite needles found only there
    [@goetze2009, pp. 677, 680] (*verified*; the PDF text layer prints "mm", but the
    owner checked the printed page 677 on 2026-11-16: it reads µm). Iron oxides often sit at the host contact or in the outermost layer
    [@goetze2020, p. 26] (*plausible* here: general, not sediment-specific).
  Keokuk geodes have a chalcedony shell making up most of the geode, with no outer
  skin described [@mahaffey2022] (*verified*, one specimen). The tan colour, the
  0.05-0.1 mm end and how often the rind appears stay the owner's observation.
  The owner fetched the papers that might give numbers; what they add is under
  "Reading of the owner's downloads" below. How often the rind appears and how thick it is are left for the look sheet; Claude
  proposes defaults there.
- Drawing: the thin end of the sediment rind is narrower than one whole-face sheet
  pixel (about 0.06-0.1 mm on irregular stones). It is drawn by the share of each
  pixel it covers, from distance in world coordinates (so previews match full runs),
  and shown in a close-up as well.
- Distance outside the wall (probe, 2026-11-16, local `runs/host-probe/`): the solids'
  level runs short of or beyond true distance by its slope at the wall, which varies by
  place (0.80-1.00 on ellipsoids, 1.02-1.40 on prolate solids of revolution, 1.00 on
  sphere unions, over every such stone on sheets 0-1). Uncorrected, a rind would be
  up to 25 % thicker at an egg's long ends. Rinds therefore use level divided by its
  slope, which matched an exact distance transform within 0.01-0.05 mm on the patches
  tested (four a stone, sheet 0).

**Reading of the owner's downloads (2026-11-16, night).** Helper reports
`notes/n1-reading/item13-downloads-{sediment,brazil}.md` (local). Hayes 1964 (Keokuk)
was not obtained: the download was blank (owner). Milliken 1979 was not obtained; her
1977 thesis covers the same nodules.
- *Basalt rind.* At Artigas (Uruguay) the geodes are "surrounded by a dark green rim
  consisting of massive, but rather soft, celadonite", which "barely reaches 5 mm in
  thickness and only in very rare cases 2 cm", and is "much smaller" than at Ametista do
  Sul, Brazil [@morteani2010, p. 933] (*verified*, one district). That sits uneasily
  with "a few millimetres" at Ametista [@proust2007]: two readings, not one range. At
  Ametista the rim is greenish clay, celadonite with saponite and nontronite, thickness
  not given [@gilg2014, p. 864] (*verified*). Neither paper says whether the rim is
  mottled or even, or sharp or graded. No halo in the basalt round the geode is
  described; the authors note "the absence of reactions rims around the geodes"
  [@morteani2010, p. 942] (*verified* as a statement, Artigas; not a measurement); the
  reddening and green celadonite in the host run through the whole flow.
  Broken wall pieces of basalt with the rim still attached lie inside some geodes
  [@morteani2010, p. 933], so the rim can stay on the host (*plausible*). The freed
  geode's outside is not described, so the brown-green shell end on basalt is still the
  owner's eye.
- *Basalt host face.* Intersertal, glassy basalt with plagioclase, pyroxene and opaque
  oxide phenocrysts; interstitial light to dark green celadonite; slightly red;
  small vesicles rimmed by dark to very pale green celadonite with agate or iron
  hydroxide cores [@morteani2010, p. 931] (*verified*, Artigas; no sizes in mm). These
  vesicles are in the host flow; their position relative to the geodes is not stated,
  and the geode level elsewhere is massive and vesicle-free [@proust2007, p. 732]. So
  green-rimmed filled holes beside the agate are *plausible*; white fills stay an
  assumption.
- *Sediment rind, option B.* Quartz geodes from replaced anhydrite have an outer layer
  of fibrous silica: length-slow spherulitic chalcedony, spherules 2-5 mm, grading
  inward to megaquartz [@maliva1987, p. 1056] (*verified*, southern Indiana); "a rind
  of fibrous quartz which grades inward to megaquartz", quartzine spherules, from
  "10% or less of the volume" to nearly all of it [@milliken1977, pp. 40-42]
  (*verified*, Kentucky and Tennessee). At 10 % that is about 1-2 mm on 5-10 cm nodules,
  and "or less" goes thinner (*plausible*, arithmetic); structured, not plain. Colour
  not given.
- *Sediment rind, option A.* Chalk-flint cortex by type: "very thin (under 1 mm) and
  whitish" with an "abrupt transition to the flint", or 1 mm, or 2-3 mm and thicker,
  often with a white zone under it [@degrooth2017, pp. 2-4 of the appendix PDF]
  (*verified*, flint). One type's cortex is "very thin (under 1 mm) and either white (on
  material from a primary geological position) or beige (on material from residual
  loams)" [@degrooth2017, p. 12 of the PDF]; at another, iron from sands in the clays
  stained the outer part brown [@degrooth2017, p. 5 of the PDF] (*verified*, flint).
  This is the nearest source to the owner's thin tan rind, on flint, not agate.
- *Other thin layers seen.* A zone of coarse calcite about 0.3-0.6 mm wide between host
  and nodule in some geodes [@milliken1977, p. 63, Fig. 46] (*verified* that it exists;
  width measured on the micrograph by the helper, *plausible*); likely pale, not tan.
  Soil-derived crusts of iron oxides and clay on weathered-out nodules, no thickness
  [@milliken1977, p. 34] (*verified*).
- *So:* tan or beige on a sediment stone fits a weathering or iron-stained surface
  (*plausible*, by analogy with flint); no source puts a plain tan skin on agate. Both
  options stay on the look sheet as the owner asked, with the tan colour as the owner's
  observation. No source gives specks or mottle in the sediment host beside a nodule
  (only bedding draped round it), so light mottle there stays an assumption.

**Rind colour (the owner, 2026-11-16, late night).** Agate rinds come in a wide range of
colours, usually muted, often echoing the stone's interior colouring: shades of red,
yellow, brown and green (the owner's observation from collecting and from a friend's
videos; *plausible* as a look). The papers above describe green celadonite only because
they cover a few basalt districts; that is a gap in the reading, not a limit on rind
colour. So rind colour is no longer restricted to green and brown-green: each stone's
rind draws a muted colour, often taken from its own palette (coupling: the owner's
observation), and the look sheet shows the range. The thin tan-to-beige sediment rind
stays as the owner described it unless the look sheet says otherwise.

**Look sheet and the owner's verdict (2026-11-17).** Probe (local
`runs/host-probe/look_sheet.py`, 60 s, 0.45 GB for three stones): the rind is drawn
outside the wall from level divided by its slope (checked by offsetting along the
normal: under 0.05 mm short at 10 mm on a vesicle, 0.18 mm at 5 mm on a prolate
stone), with width and textures from hashed noise and hashed grains in world
coordinates; a rind thinner than a pixel is drawn by the share of the pixel it covers
(within 0.003 mm of its width). The owner accepted every proposal but the specks:
- Volcanic stones: the full range, from the thin green clay rim (about 0.6 mm) to the
  mottled brown-green shell (typical about 3.5 mm) with host-coloured bites at its
  outer edge (in-situ view), most stones towards the thin end (the end the sources
  describe). Width capped at 6 mm [@morteani2010]. The shell end on basalt is
  confirmed as the owner's eye. Windows as before.
- Rind colour: about half the stones echo their own colour class, the rest draw from
  five muted colours (green, brown-green, brown, red-brown, yellow-ochre); all
  `effective`.
- Sediment stones: option A (pale host zone) in the owner's tan, on about half the
  stones, thickness spread over 0.05-1 mm, typically about 0.2 mm.
- Host specks: rhyolite specks were too big and too dense on the first sheet (about
  1 mm, 15 % of the host); the owner asked for 10-15 % smaller and 25-35 % fewer.
  Now grains 0.5-1.0 mm across (blocky feldspar, rounded quartz, a few dark flakes),
  about 7 % of the host face, inside the 5-20 % of [@goetze2024]. (Corrected under
  "Built" below: the shares were measured on a small patch; over a large sample they
  are about 10 % before and 4.8 % now.) The rhyolite ground colour stays unsourced. Basalt: sparse filled holes, green rims (*plausible*),
  white cores an assumption; sediment host lightly mottled (assumption).

**Built (step e, 2026-11-17; `nodule.rind`).** The probe's drawing moved into `src/` as
the owner accepted it; `StoneRecipe.rind` holds each stone's rind, drawn from a stream
spawned after the combinations' (every stone draws its numbers, eligible or not). The
recipes of sheets 0-11 are otherwise unchanged (hashes of every recipe and volume config
identical with the new field left out, `runs/crystal-probe/snapshot.py`). Sheets draw the
rind and host specks round the cut (`sheet.framed_rgb`): the picture is padded by as far
as the rind can reach, not re-evaluated. Renders draw neither yet. Choices the verdict
left open, all assumptions (`effective`), for the owner to check:
- *How many stones sit near the thin end:* character = u², u uniform, so half the
  volcanic stones fall below 0.25 (about 0.9 mm); sheets 0-11 give a median of 0.29.
- *Width by character:* log-linear from 0.6 mm (character 0) to 4 mm (character 1),
  as on the look sheet; no extra spread per stone beyond the noise along the wall.
  **Amended 2026-11-17 (the owner, on sheet 1 stone 6's render):** thick, uneven
  rinds occur but are rare edge cases, and drawn this often they look unrealistic. Now
  0.6 to 1.5 mm, capped at 3 mm at any point (was 6 mm, after [@morteani2010]); along
  the wall sigma 0.15 + 0.15 x character (was 0.35) and at most 2x the stone's typical
  width (was 2.5x). The owner's experience, an assumption (`effective`). Look sheet
  `runs/rind-thinner/` (local): the shells read as even rims; thin rims barely change.
  Rare thick rinds are not drawn at all for now.
- *Windows:* 1 volcanic stone in 13.5; radius 1.5-4 mm (log-uniform), fading over
  0.6 mm at the edge, at a random place on the wall. A cut shows a window only when it
  passes near that place, so far fewer faces than 1 in 13 show one (6 windows on sheets
  0-11; sheet 1, stone 1 has one, but it lies 4.5 mm off the cut with a 3.6 mm radius,
  so the face does not show it).
- *Sediment:* the pale rind on half the sediment stones (11 of 24 on sheets 0-11),
  0.05-1 mm log-uniform (median 0.22 mm); its width along the wall is clipped at 1.6
  times the typical (1-3 % of the wall), so its outer edge does not move with the pixel
  size (found by an independent review, 2026-11-17). `draw_sheet` now validates each
  recipe with its rind, so sheets 0-11 draw in 13 s instead of 10 s.
Checks (local `runs/host-probe/src_check.py`, every stone of sheets 0-1 at 600 px):
level > 0 matches the cut's inside on every pixel, slip is 0, and no agate pixel more than
1.5 px from the wall changes; the padded picture costs 1-7 s and under 0.21 GB a stone.
Tests (`tests/test_rind.py`) keep the distance by slope on an ellipsoid within 0.01 mm
per mm out (negative control: the raw level, short by over 15 %), the sub-pixel width
exact at any phase of the pixel grid (negative control: a thresholded draw, off by over
half), and the specks fixed in world coordinates. On a prolate stone (a solid of
revolution) the level's slope is 1.02-1.40 at the wall but 1.00 by 2 mm out, so the
correction acts on thin rinds only; further out the distance runs short of the offset by
up to 0.20 mm at 2 mm (p5 0.12) and 0.51 mm at 6 mm (p5 0.28). The one-sided offset
test cannot tell whether that is the level or a concave stretch of the profile. Where it
is the level, a pixel truly at w + d is taken to lie at w, so the widest shells may reach
up to a tenth wider than drawn on such stones. Port check (local
`runs/host-probe/port_check.py`): `framed_rgb` matches the probe's picture within one
grey level on two volcanic stones, and on a sediment stone once the clip below is
switched off.
*The owner's follow-up (2026-11-17).* About two thirds of the volcanic stones at the
thin end (character u^3.42, so two thirds below 0.25; was u^2); windows stay at random
places; the pale rind on about half the sediment stones and the specks at 4.8 % kept.
The rind should go into renders, and the specks too if the cost is small, but never into
backlit transmission slices.
*Correction:* the rhyolite specks cover 4.8 % of the host on average (1,000,000 random
points, three keys), not the 7 % recorded above, and the first sheet's about 10 %, not
15 %: the probe measured them on the small patch of host round one stone. The look the
owner judged is unchanged; 4.8 % sits at the low edge of the 5-20 % of [@goetze2024]
(*verified*). Raising the chance from 0.7 to 1.0 gives about 6.8 %, if the owner wants
the share inside the sourced range.

### 17. Black manganese dendrites: reading and options (2026-11-17, proposed)

Work plan item 14. Reading by a helper (`notes/n1-reading/item14-mn-dendrites.md`,
local). Appearance only (ADR 0002). **No peer-reviewed study of Mn dendrites in agate
was found**; research on dendrites in agate "remain[s] remarkably limited" [@hou2025,
s. 2.3], and [@goetze2020] never uses the word. What follows comes from a collectors'
circular, one nodule, and dendrites in other rocks used as analogues.

**Where they sit: the sources differ, so options for the owner.**
- *A, band partings.* Planar dendrites "often confined to the tiny space between the
  bands", oriented by them, formed after the bands [@pabian1994, p. 23] (*plausible*);
  Montana "moss" agate as the example [@kile2002, p. 252] (*plausible*).
- *B, three-dimensional shrubs* in clear chalcedony, "shrub-like deposits in moss agates"
  of a different origin from planar ones [@swartzlow1934, p. 403] (*plausible*: one
  sentence).
- *C, from the rind inward*: dendrites grow from the nodule's outer surface towards its
  centre in one dendritic agate nodule [@bayirli2017] (*verified*, one stone).
- *D, cracks*: on joints and fractures in other rocks they start at a crack edge
  [@swartzlow1934; @ngteh2009] (*verified*, not agate); in agate only by analogy.
- Pabian's Montana example is a dense radiating "sunburst" about 12 mm across, which the
  authors call common in Montana agates (Figs 46-47; *plausible*), not a thin fern.

**Look.** Black to brown; in other rocks romanechite or hollandite-group oxides, never
pyrolusite, with only traces of iron [@potter1979] (*verified*, not agate). No halo: the
Mn stays inside the dendrite, edge sharp [@hou2025, s. 4.1.1] (*verified*, other
hosts). Box-counting dimension 1.57-1.88 (mean 1.75), fill factor 0.18-0.87 (mean 0.48)
[@ngteh2009, Table 2] (*verified*, vein quartz); 1.63 on the one agate [@bayirli2017];
side branches at 35-55 degrees (Van Straaten 1978 via [@hou2025]; *plausible*); tips
mostly rounded; narrow gaps give complex forms, wide ones solid deposits
[@swartzlow1934] (*verified*, not agate).

**What a cut shows: a gap that decides the build.** No source describes a section
through a dendrite plane. On a flat cut, a dendrite on a parting the cut crosses would
show only as a short dark line along a band (an inference, *speculative*). The fern or
tree look in collectors' photos is seen face-on through translucent chalcedony
[@pabian1994, Figs 44, 47] (*speculative*, by eye), which needs depth in the render
(work plan item 16), or a cut laid along a parting (the cutter's choice). No source gives
how often agates carry dendrites, by locality or overall.

**Questions for the owner before a probe.**
1. Which sites: A (partings), B (3D shrubs), C (from the rind), D (cracks), or a mix?
2. Which view matters most: the trace on a flat cut (cheap, a layer like dust), or the
   fern seen through the stone (needs item 16's depth first), or a cut along a parting?
3. How often, from the owner's experience (no source gives a rate)?
Fetch list (for the owner, if wanted; nothing downloaded): Van Straaten 1978 (J. Geol.
Soc. 135, 137-151; the fullest description of planar dendrites), Chopard et al. 1991
(Nature 353, 409), Garcia-Ruiz et al. 1994 (Springer), Xu et al. 2010 (Am. Mineral. 95,
556), Tharalson et al. 2023 (Miner. Deposita; may be open: a helper can try).

*The owner's choices (2026-11-17).* A mix of sites, with growth inward from the rind and
on or from cracks the large majority (over 90 %), band partings and 3D shrubs the rest;
the thin-line trace a flat cut shows is enough for now (the see-through view after item
16); dendrites are uncommon in the owner's experience, so at most 5 % of stones. Next: a
probe and look sheet.

*Correction (2026-11-17, night).* "No source describes a section through a dendrite" is
too strong. The one agate nodule in [@bayirli2017] was cut through its middle, and its
dendrites, seen on that cut, grow from the outer surface inward as branched forms (box
dimension 1.63 on the section). That rests on the catalogue's full-text note of
2026-10-20; the figure was not re-seen. For planar dendrites the thin-line trace stays
an inference (*speculative*).

*Probe (2026-11-17, local `runs/dendrite-probe/`).* Dendrites grown by agatesim's 3D
aggregation (`agatesim.volume.dendrites.grow`, after [@hou2023]) on a lattice fixed in a
local world frame, so any cut at any spacing shows the same dendrite. Four carriers were
tried: 3D growth inward from the wall; flat sheets standing on the wall; a shell just
inside it; a crack disc. On a flat cut the three planar carriers show a dashed dark line,
and face-on a fern. The 3D growth shows specks on a cut and a dark mass seen through 2 mm
(max over 41 planes, no optics). A smaller `amount` only shortens it. With the grower's
plume bias turned inward it reaches in as fingers, but they are ruled along the lattice
axis (an artefact). Costs: 3D 16-33 s and about 1.2 GB host RAM per dendrite; planar
1.5-12 s. The preview's manganese is black, so no agatesim change was needed. All sizes
`effective`; appearance only (ADR 0002).

*The owner's choices after the probe (2026-11-17, night).* Half of dendrite stones take
3D growth inward from the wall, made much sparser; the other half take dendrites on
cracks. The owner judged flat sheets and cracks alike and left the pick to Claude, who
chose cracks: they rest on sources from other rocks and reuse the crack discs. No
partings, no shell. "At most 5 % of stones" counts stones that carry dendrites; no
steering towards the cut.

*Sparser wall growth: the owner's pick (2026-11-17, night).* Lowering the grower's
`amount` only shortened the growth, and turning its plume bias inward ruled the fingers
along the lattice axis. What worked: grow once at the probe's defaults, then keep only
the largest trees (agatesim traces which seed each cell grew from). The owner picked
"the largest eighth" (round(trees / 8) of the trees of at least 5 cells) and closed the
wall carrier's look on a cut: specks near the wall. Seeing branches through the stone
waits for item 16. *The owner (2026-11-18): every kind of stone may carry dendrites.*

*Built (2026-11-18; `nodule.dendrites`, `nodule.variety.dendrites`).* A recipe field
drawn from its own stream, spawned after the tubes', so no other stone changes (sheets
0-11 re-hashed: all 144 recipes and volume configs otherwise identical). Claude's
choices, all `effective`, for the owner to change: 4 % of stones (under the cap); half
wall, half crack; a wall stone grows from 1-3 random wall patches (5 mm reach, the
largest eighth kept); a crack stone carries dendrites on 1-2 of its cracks that reach the
wall, unthinned (as shown to the owner). A crack stone with no such crack gets one healed
hairline crack (0.05 mm, clear, unstained, running in from the rim, clear of an open
cavity and at 30 degrees or more to the cut, so the cut stands), pebbles included; if
none fits, its dendrites grow from the wall. The hairline may lie on a stone with band
roughness, which drawn cracks never do: that rule guarded against slipping fractures,
and a layer crack never slips (16 crack-carrier stones on sheets 0-99 are rough; without
this many would fall back to the wall and tilt the owner's half and half). Dendrites are drawn last among the layers,
in chalcedony only, as Mn black: impurity raised towards 0.9 by pixel coverage, and the
Mn pigment where the Mn added outweighs the impurity already there (so a part-covered
edge on a pale band reads grey, not rust: no halo). Growth is lazy: a dendrite is grown
whole, from its own stream, the first time points come near its box.
Measured: 5 of the 144 stones of sheets 0-11 carry dendrites (3 with a hairline); only
1 of the 5 cuts meets one; on sheets 12-85, 8 of 28 (the scan stopped at its eighth
hit, so that share leans high); on sheets 0-99, 42 of 1200 stones carry dendrites. So
about 1 stone in 100 or fewer shows dendrites on its cut, the price of no steering.
No crack carrier on sheets 0-99 lands on a stone with drawn cracks (both draws are
rare), so that path is tested on a forced stone (1-9, two cracks, one bent). A crack
over about 24 mm in radius coarsens its lattice past 0.05 mm (agatesim's 4 M-cell cap). Growing what a cut meets: a crack 2-7 s;
a wall patch 13-51 s for two (GPU), peak traced memory 670 MB; stones whose cut misses
pay nothing. Look sheet: local `runs/dendrite-probe/look/recipes-12-100.png` (cut stones
picked because their cut meets a dendrite).
*Check (`nodule.dendrites.dendritic`).* Measured first (`runs/dendrite-probe/boxcount.py`,
0.02 mm pixels): crack dendrites face-on (on the crack's own surface) have box dimension
1.70 on both stones, inside 1.57-1.88 [@ngteh2009, Table 2]. But random specks at 5 %
cover also give 1.66, so the dimension alone cannot reject dust. The check adds that at
least 80 % of the pixels lie in connected patches of 50 or more (crack dendrites 0.98;
random specks at 1-20 % cover 0). Negative controls: a line (1.00), a filled disc (1.96),
random specks; all fail. *Limit:* on sections through a wall patch (as Bayirli's cut)
the box dimension is 1.26-1.45 (16 sections, 4 patches), under the 1.63 of the one agate
section [@bayirli2017], and random specks give similar values, so no check is set on
sections. The look is the owner's closed choice, so it is not retuned; how Bayirli
measured (resolution, area) was not re-read.
*Render check (2026-11-18; local `runs/dendrite-probe/render/render-check.png`).* 12 mm
look and backlit windows at the close-up settings (0.03 mm pixels and grid), with and
without the dendrites (the control shows none). The Mn reaches the render. Wall
dendrites render as soft dark branching smudges seen into the slice (more branch-like
than the preview's specks, as the renderer looks into the stone; item 16). A crack
dendrite renders as a faint grey line, much softer than the preview's black dashes (the
bake gives absorption, not an opaque body: layerbake limits). Cost: 10-11 min per stone
for the pair of windows (fills 190-250 s each). Whole faces as `varietyrender` makes
them (0.1 mm grid; stones 84-1 and 80-8, 2-2.5 min each, local
`runs/dendrite-probe/whole-84/`, `whole-80/`): both carry through, the crack dendrite as
a faint grey line, the wall dendrite as soft grey branching shadows inside the stone.
Not tuned: for the owner's verdict.
*The owner's verdict (2026-11-18): steer to the cut, crack dendrites darker.* The owner
confirmed Claude's picks (4 %, 1-3 wall sites, 1-2 cracks, the hairline carrier on
pebbles and rough stones) and allowed moss with dendrites, but reversed "no steering":
dendrites should show on the cut. The figures in "Built" above (1 of 5 cuts, about 1 in
100) are those of the unsteered draw. Now (`draw.with_dendrites`, same draws, extra
draws only from the stone's own dendrite stream): every wall site is moved onto the
cut's outline (the drawn direction put into the cut's plane, from the plane's origin to
the wall; redrawn up to 20 times where the ray from the centre would land on another
lobe); a crack stone takes cracks that the cut crosses within 1 mm of where they meet
the wall, else a hairline centred on the cut's outline (same angle and cavity rules),
else wall sites on the cut. Measured: sheets 0-11 unchanged but for the dendrites (144
re-hashed); on sheets 0-99 all 42 dendrite stones lie on their cut (every crack carrier
a hairline: none of them is a cracked stone). Check: wall sites within 0.5 mm of the
cut's plane, carrier cracks crossed at the wall; negative controls: random wall
directions on the same stones (under 10 % land there) and a crack moved 5 mm off the
cut (fails). Cost: every dendrite stone's cut now grows its dendrites (a crack seconds,
a wall patch tens of seconds, as above).
*Darker: the cause was the optics, not the geometry.* At a 0.1 mm pixel a crack's trace
covered about a third of each pixel it touched (84-1: mean 0.39; 9-1: 0.32), but even
a fully covered film was faint: Mn took the shape pigments' 3 mm^-1, so a 0.1 mm film
passed about three quarters of the light, whereas Mn oxides are opaque. Mn now has its
own strength, `OpticsTable.mua550_mn` (`effective`), 30 mm^-1: the crack dendrite renders
as a black branching line and the wall dendrites as black-grey clusters (local
`runs/dendrite-probe/mn/mn-crops.png`, 84-1 and 80-8 at 3 and 30; plumes keep their own
normalised strength). Mn is the dendrites' only pigment, so the wall carrier darkens too:
for the owner's eye. Also a crack's film shows 0.2 mm thick across the crack
(`CrackGrowth.seen_mm`, `effective`; grown about 0.15 mm), its pattern within the crack
unchanged (the face-on check is measured on the grown film; a test holds both).
*The owner's verdict on the wall darkness (2026-11-18): keep 30 for both carriers.* One
Mn strength for crack and wall dendrites; no per-carrier lever. Item 14 is closed.

### 18. Eyes and escape tubes: reading and options (2026-11-17, proposed)

Work plan item 15. Reading by a helper (`notes/n1-reading/item15-eyes-tubes.md`, local).
Appearance only (ADR 0002); the mechanism is context, never chosen.

**Eyes.** Only Pabian describes them: "concentrically arranged bands that form a
hemisphere with its flat surface showing usually on the exterior of the agate nodule"
(p. 21), "normally confined to the surface" (Fig. 38), most common in amygdaloidal
agates, "very few" in thunder eggs and none in sedimentary agates [@pabian1994, pp.
21-22] (*plausible*, collectors' circular). On Fig. 38 (a face-on Lake Superior stone,
X2) eyes are 4-8 mm across with a dark core about 3 mm and 4-8 pale rings about 0.4 mm
apart; neighbours touch and merge (*plausible*, by eye). What an eye is, as options:
an early wall spherulite (described by [@frondel1978; @heaney1993; @goetze2020, Fig. 29;
@thewalt2014], none of which calls it an eye: the link is an inference); agate replacing
a zeolite; or a chemical wave front (Pabian's two views). No source shows an eye in
section or says whether later bands drape over it, and Nodule's cuts pass through the
stone, where eyes (surface features) would show only near the rim. **Proposed: no probe
until the owner says which view (a face-on rim view, or the section) to show.**

**Escape tubes and infiltration channels.** How often is disputed: "present and common"
at all 12 localities of Pabian's Table 1 and "a common feature" [@howard2018, p. 99],
against "not observed more frequently" and often missed by random sections
[@walger2009, pp. 127-128] and many sections without any [@moxon2020, p. 14] (all
*verified* as each source's words). Walger's size rule: none below cherry size, often
one at fist size, several above 1 dm³ (*verified*). Shape: an onion-shaped section a few
mm to 2-2.5 cm deep, the wall layers thinning "to zero" toward a focus at a fissure
through a first layer about 2.5 mm thick [@walger2009, pp. 117, 125] (*verified*);
an opening at the wall of 1-1.5 cm with unbanded chalcedony and red specks
[@howard2018, Fig. 6] (*plausible*, by eye); a keyhole across a whole radius
[@goetze2020, Fig. 34a] (*plausible*). The sources disagree on geometry (focus at the
wall [@walger2009]; channels that never reach the outer boundary [@kigai2019, p. 872];
inner bands piercing outer ones [@pabian1994, p. 20]) and on mechanism (inflow, outflow,
squeezed gel, deformation); all are options. agatesim already builds Walger's form (wall
channels, agatesim ADR 0077; ADR 0015 s.6), so a look sheet needs no agatesim change;
Howard's and Kigai's forms would.

*Probe (2026-11-17, local `runs/tube-probe/look_sheet.py`, 159 s, 0.37 GB; look sheet
`runs/tube-probe/look/channels.png`).* Four variety stones (two vesicles, a prolate, an
irregular stone), each with one wall channel (its own stream: no other draw moves),
lateral 8 mm, length 10 mm (as on n2-slice), at stack depths 3, 8 and 15 mm, cut across
the channel's line. Findings:
- At 3 and 8 mm the bands arch and thin to a focus at the wall, Walger's form.
- At 15 mm three of the four stones open a black void at the channel; Walger's onion
  fills with clear quartz instead. That the thinned stack runs out of chalcedony there is
  Claude's reading, not checked; if so, a depth cap by the chalcedony's thickness (as for
  crystals, s.15) would avoid it.
- On the prolate stone the channel shows only as small black flecks at 8 and 15 mm.
- One channel is crossed within 2 mm by 19-48 % of random cuts through the centre (2,000
  planes a stone), in line with Walger's "random sections" often missing them.
Proposed defaults, all assumptions, for the owner's verdict: no channel on pebbles
(Walger: none below cherry size); one channel on about 1 stone in 2 otherwise (Walger:
"often one" at fist size; Nodule's stones are 30-70 mm); stack depth 3-10 mm
(log-uniform), capped at half the chalcedony's thickness; thunder eggs left open:
Pabian's Table 1 marks tubes common at Richardson Ranch, a thunder-egg locality, while
channels "predominantly occur in agates of mafic volcanic rocks" [@goetze2020, p. 38],
and the star's narrow arms may hold no channel (not tried).

*The owner's choices (2026-11-17).* Tubes: none on pebbles; about 1 in 6 of the other
stones (cut from the proposed 1 in 2); stack depth 3-10 mm. Built the same day
(`nodule.tubes`, `StoneRecipe.channel`, a stream spawned after the rinds'; the depth
capped at half the chalcedony's thickness; thunder eggs included, as Claude's reading of
the owner's reply, shown to them on `runs/tube-probe/look/recipe-tubes.png`). A fault in
agatesim's placement: on 2 of 23 tube stones of sheets 0-11 (a vesicle and a thunder
egg) a piece of the channel's line cuts a chord across a concave stretch of wall, its
midpoint outside the cavity where the level's gradient is zero, so the piece's side
direction is NaN and the stone opens a void of about 15 % (100,000 random points;
local `runs/tube-probe/void_check.py`). The other 21 gain at most 55 void points (of
about 37,000-52,000 inside), where a tube meets an open centre, at depths up to 8.1 mm:
the depth cap holds. Nodule checks placement alone when dealing (`channel_fits`, about
0.7 s a tube stone, no growth) and deals no tube where it fails; a fix in agatesim
waits for the owner's approval. Over sheets 0-99 (local `runs/tube-probe/
placement_scan.py`, placement only): 174 tube stones, no placement failure, 18 with such
a piece (vesicles 5 of 105, irregular 3 of 16, thunder eggs 10 of 36), every one with its
midpoint outside the cavity and a zero gradient; 0.8 s median a stone. Fixed the same day
in agatesim with the owner's approval (agatesim ADR 0088, 6d46d9d; pin moved): such a
piece takes the mean slope at its two ends; sound channels are unchanged. Both stones
now keep their tubes and gain no void (100,000 points: 36 -> 36 and 0 -> 0). The
placement check stays as a guard (all 23 tube stones of sheets 0-11 pass); tubes on
thunder eggs were judged "okay" by the owner (2026-11-17).
Eyes: shown as a sketch of the two views (local `runs/eye-sketch/`): A, a slab through
the stone cuts each dome through its middle (stacked half-rings at the rim); B, a cut
just under the skin looks down on it (full rings, as Pabian's Fig. 38). The owner's
choice (2026-11-17): cut B when eyes are what is being evaluated, cut A as usual whenever
eyes are incidental.

*Eye probe (2026-11-18, local `runs/eye-probe/`; no agatesim change).* Eyes drawn as
agatesim's spherulitic stage (agatesim ADR 0023, 0024, 0031): banded domes of radius R
grow from blue-noise sites on the wall from time 0, then the bands drape over them.
Four plain stones (vesicles 4-10, 11-1, 7-3; irregular 8-6), each without eyes, with
touching eyes (R 2 mm, spacing 5 mm) and isolated ones (R 3 mm, spacing 15 mm), rate
variability 0.2 (all `effective`). Previews (`look/eyes.png`, 124 s, 0.74 GB): cut B
(a plane parallel to the wall at 0.4 R, centred on a dome) shows bullseyes; cut A shows a
row of scallops at the rim that later bands copy and smooth inward (the scalloped band
starts of the image study, *speculative* as the same thing); no void on 100,000 random
points in any stone. The eye's rings are the stone's own bands, so a 0.65 mm-banded
stone shows one or two rings per eye, against Pabian's 4-8. Quick renders of 4-10 and
11-1 (`render/eyes-renders.png`, 11 min): cut B's 3 mm backlit slice is black (the slice
reaches the host), so cut B is shown as the look only.
*The owner's choices (2026-11-18).* Look: "good, build them". About 1 vesicle stone in
10 has eyes, about 1 thunder egg in 50, none on sediment stones or pebbles (Pabian's
distribution, the rates an assumption). Radius and spacing drawn per stone: 4-8 mm across,
from touching to well apart. Any banded stone may have eyes, but heavily weighted to
finer bands, so eyes with 1-2 rings on coarse stones are quite rare.
*Built (2026-11-18; `nodule.eyes`, `StoneRecipe.eyes`, a stream spawned after the
dendrites').* Outlines: vesicle and prolate (the volcanic hosts, Claude's reading of
"vesicles" as Pabian's amygdaloidal agates) and thunder eggs; none on irregular stones
or pebbles. No eyes with crystals, plumes or moss: those hold the wall's first stage
(an assumption). Floor stones take eyes (the owner's choice, 2026-11-18, accepting
domes on the floor's top): the floor settles first, then the eye stage, then the bands
(agatesim's settling overrides the spherulitic mode, so the order holds). Eligible are
over half of volcanic stones (38 % without floors) and 62 % of thunder eggs, so the chance on an eligible
stone is 0.307 and 0.054, set from the expected share over sheets 0-59 (1 in 10, 1 in
50). Radius uniform 2-4 mm, capped at half the chalcedony's thickness (as tube depths);
where the cap falls under 2 mm (walls under 4 mm, some floor stones) the stone takes
none. Spacing 2.2-6 radii (touching to well apart), rate variability 0.2. Few rings: cut B
(0.4 R in) crosses only the outer 0.6 R of a dome, so it shows about 0.6 of the bands
across the radius as rings; on the first built sheet, eyes with 3.3-4.9 bands across
showed 1-3 rings and those with 6.5-7 about 3-4 (by eye). An eye with fewer than 6
bands across its radius takes 0.08 of the chance. Over sheets 0-59: 55 of 480 volcanic
stones (1 in 8.7, against 48 expected; prolates 8 of 60) and 2 of 120 thunder eggs have
eyes, 4 of the 57 with fewer than 6 bands across. The eye stage runs where the walls
start (time 0, or after the floor) for R of the run.
Growth budget: the domes take R of the run but move the later bands inward by 1.2 R
(touching) to 1.0 R (6 radii apart) where the centre forms (measured: the push grows
with depth, from 0.3-1.0 R at 6 mm to 1.0-1.4 R at 15-18 mm, on 7-3 and 11-1); on a
thunder egg, whose centre lies far from most of its wall, 0.35 R (16-4: 0.35 kept its
quartz-lined centre, 1.0 opened a void; one stone); above a floor, where the centre
faces the floor's top and few domes, 0.45 R (20-2 and 23-6, quartz-lined: 0.35 kept
81-83 % of their quartz, 0.7 gave 120 % and 430 %; at 1.0-1.2 R both opened wide and
solid 13-7 a void). The run changes by R minus the push. Centre width (cube root of the
quartz and open centre's volume, 100,000 points) against the same stones without eyes,
every quartz-centre eyed stone of sheets 0-11, both eyed thunder eggs and the six eyed
floor stones of sheets 0-29: 0.98-1.17, except two tiny centres: 5-5's (0.2 % of the
stone) at 1.6, and 5-7's (floor, 0.3 %) closed. The push depends on where the domes
fall, so it is a mean, not a per-stone value. No stone gains void beyond its open
centre. All values `effective`. Sheets 0-11: 9 eyed stones (two with floors); every
recipe otherwise unchanged and every other stone's config unchanged (snapshot against
the pre-eye baseline). Build 2-10 s a stone. On the floor stones' slabs few domes
show on the floor's top (local `runs/eye-probe/look/floor-eyes.png`).
A check with its negative control (`tests/test_eyes.py`): under the skin (0.4 R in),
part of the face lies in domes and part between them (4-10: 8 %); the same stone
without eyes is one band there. On a floor stone the settling steps all come before
the eye stage's.

Fetch list: Shaub 1955 (Am. J. Sci. 253, 117-120), Landmesser 1984, 1988 and 1992,
Pabian 1978 (Gems & Gemology 16, 16-28), two zobodat/Stuttgart PDFs the helper could not
open (see the report).

### 19. Thunder-egg cavities in 3D: probe and the owner's choices (2026-11-18)

Item 17 of the work plan. Until now a thunder egg's star is a 2D outline extruded into a
prism, so every cut shows the same star (s.10). The owner asked (2026-11-08) that a cut may
gain or lose arms with where it falls.

*Sources (already read in full or in sections; no new reading).* Ross: stars are sections
across a modified pyritohedron whose faces project inward as pyramids, made by "30
triangular shear planes"; the best star comes from a cut "about one-third above or below
the equator" [@ross1941, pp. 729, 731]. Kile, for Del Norte: the centre "may range from
simple lensoidal to a less commonly seen and more complex star pattern", the section
depending partly on the cutting orientation [@kile2002, p. 256] (one locality, magazine
with editorial review: *plausible* at most). Breitkreuz: central cavities are often
lenticular; stars grow from sickles by radiating cracks [@breitkreuz2013, pp. 11-12;
figures read by caption only]. Ross's model is geometry observed plus the author's
mechanism (*plausible*); the 3D drawings below are looks only, never evidence for how
cavities form (ADR 0002).

*Probe (local `runs/thunderegg-3d/`).* Shapes on a 192-cell grid fixed in shape units
(resolution-independent), cut at heights about 4 mm apart on a 55 mm cavity.
- *Winding:* the approved 2D arms (`thunderegg._arm`), each now a fin (after Ross's
  shear planes) with its own height (half-height 0.12-0.45 shape units, narrowing 40 % to
  the tip), centre height, lean and twist; all `effective`. Cuts gain and lose arms with
  height; cuts far from the middle show separate pockets. Middle cuts keep `arm_meander`
  0.06-0.16 (traced approved 2D stars: 0.036-0.164; angular 0.009-0.019). Arms come out
  somewhat stubbier than the 2D stars.
- *Jagged:* convex wedges with fins plus flat facets pushed in or out (3D analogue of the
  2D straight runs): cuts are ragged blobs with specks. Not usable yet.
- *Check found wanting:* traced from a 192 grid, `wall_corners` no longer separates
  approved jagged (0.09-0.23) from sinuous (0.06-0.27) drawings; the 3D build needs a new
  corner check (with the sinuous star as its negative control).
- *Negative control:* today's prism shows the same star at every height.
- *Cost:* 0.5-3.5 s a cavity, peak 0.6 GB (numpy, CPU).

*Owner's choices (2026-11-18).*
- Winding stars in 3D: "build it" (arms lengthened to match the approved 2D look).
- Lens centres on about 1 in 50-75 thunder eggs (`effective`), not the sources' larger
  share: the owner limits them because a lens-shaped thunder egg is hard to tell from an
  ordinary agate nodule. (By the sources the difference is the spherulitic shell round
  the cavity [@ross1941, p. 731; @breitkreuz2013, p. 7], not the cavity's shape.)
- The cutter cuts near the middle, as now (within 0.1 r).
- Jagged: reworked in the build; a new sheet before it is built.

*Build needs.* agatesim's pipeline uses solids only through generic calls, but its
`SolidConfig` accepts only a preset or a 2D outline, so a 3D cavity needs one agatesim
change (asked separately; agatesim changes need the owner's approval each time). Nodule
code that assumes the prism will be revisited: the cut, `depth_fraction`, `inradius`,
`rim_point`, crack placement, `cut_site`, `channel_fits`, eyes, needles, rind. All
thunder-egg stones will be redrawn (on a spawned stream so other stones stay put). The
solid is to be checked by 3D sampling, not one cut.

### 20. Winding thunder-egg stars built in 3D (2026-11-18)

Item 17, first part (`nodule.thunderegg3d`; agatesim ADR 0089, pin 051b552). Winding
stars only: jagged stars stay prisms until the owner has seen a reworked sheet, and lens
centres follow after that.

- *Drawing.* The probe's winding star: a lumpy flattened body and the approved 2D arms
  (`thunderegg.arm_path`, side buds included), each raised into a fin with its own height,
  centre height, lean and twist, as a union of balls on a 192-cell grid fixed in shape
  units, blurred as in 2D (0.025). All `effective`; a look only (ADR 0002).
- *Arm length (owner: "lengthen arms to match the 2D look").* Measured, not guessed: arms
  crossing circles about the core at 1.5 / 2 / 2.5 / 3 core radii, on the cut through the
  deepest point, mean of 16 cavities: probe fins 6.1 / 4.4 / 2.1 / 0.6, chosen fins 6.6 /
  5.7 / 2.6 / 0.9, approved 2D stars (40) 6.5 / 5.4 / 2.8 / 0.6. The lever was the fins'
  height profile, not the reach: centre height and lean within ±0.1 (probe ±0.2) and the
  tip keeping 0.7 of the root's height (probe 0.4). Cuts still change with height: about
  one arm 4 mm off the middle and three 8 mm off, on all 16 cavities. Middle cuts keep
  `arm_meander` 0.061-0.146 (median 0.091; approved 2D 0.036-0.164). Owner sheet
  `runs/thunderegg-3d/out/thunderegg-3d-build-owner.png` (local).
- *Hand-over to agatesim.* The level is the signed distance in cells to the blurred wall,
  measured to the tangent plane at the nearest wall crossing of a grid edge (crossings by
  linear interpolation, so they fall anywhere along an edge, as agatesim requires), on the
  grid cropped to the wall's box plus 6 nodes. agatesim counts pieces on its stored 8-bit
  level, where a node just inside the wall rounds to zero; with the chosen fins 2 draws in
  20 broke at such one-node bridges, so the level keeps only the largest piece as stored
  (stray bits turned outside): then 20 of 20 accepted (a refused drawing would be redrawn
  from the same stream, up to 8 times). Checked by sampling the whole cavity (chosen
  fins, 20 draws): agatesim's solid and the drawing disagree on 0.24-0.36 % of random
  points in the box, all within 0.3 cells of the wall; the solid's centre lies inside
  every cavity, at least 4.3 mm deep.
- *Cost (CPU).* Drawing 0.7-1.1 s, level 0.7-1.7 s, peak 0.21 GB; agatesim's first query
  2.5-5.6 s; stored 119-250 kB a cavity (in the recipe JSON). Drawn cavities are remembered
  by their stream's seed within a run; agatesim keeps the last 4 built. Tests that draw
  sheets slowed most (the shared sheets 0-11: about 9 s before, 126 s now); the full suite
  took 15 minutes locally (not timed before the change; an estimated 5 more), and two
  share tests now reuse the shared sheets instead of drawing their own.
- *Streams.* The yaw, the old 2D arm count and the style are drawn as before, so jagged
  stones come out exactly as they were (a test checks this); a winding star draws from a
  stream spawned from the stone's own.
- *Prism assumptions revisited.* The cutter aimed at the box's middle; the deepest point
  now lies up to 2.8 mm (0.14 r) above or below it (probe fins: 4.9 mm, 0.31 r), so the
  cut, and the cutter's crack dodging, aim within 0.1 r of the deepest point's height
  (`recipe.body_height`, found on a 48-point grid). `inradius` (half the box's smallest
  side, an upper bound) is 0.27-0.36 of the size against the prism's 0.3; the true
  deepest point (5.5-10 mm) is under half of it. `depth_fraction` no longer applies to winding stars.

### 21. Jagged cores built in 3D (2026-11-18)

Item 17, second part (`nodule.thunderegg3d`, `jagged_union`, `jagged_solid`). The
probe's jagged attempt (s.19: voxel walls roughened by nearest-seed facets) cut as
ragged blobs with specks; it was redrawn and shown to the owner first.

- *Drawing.* The 2D jagged method [@goetze2024, Fig. 2] carried into 3D as a union of
  flat-sided (convex) pieces, after Ross's planar shear faces [@ross1941, p. 729]. The
  figure gives sections only, so the 3D form is an assumption. A faceted core (the 2D
  core's irregular 5-8-cornered ring, radius 0.32-0.52, with smaller rings above and
  below, half-height 0.44-0.72 of the mean radius) and 3-6 kinked wedge arms as in 2D,
  each a fin of six-sided section (half-height 0.15-0.4 at the centre, the tip keeping
  0.7 of it, centre and lean within ±0.1, as the winding fins). Zigzag walls as the 2D
  outline: points about one run apart (0.06-0.12) pushed in or out by up to 0.02-0.04,
  flat between; on the core as sector pieces over the core shrunk so inward pushes
  show (pushes smaller where the core narrows), on the arms at stations along the arm
  (both sides, top and bottom). Pieces run on about one cell past their joints, so the
  union has no seams. All `effective`; a look only (ADR 0002).
- *Level.* Exact, not blurred: the largest, over pieces, of the least distance to a
  piece's face planes (slope at most 1, wall exact), in cells, clamped and cropped as
  the winding stars, with stray stored pieces turned outside.
- *Owner's sheet (2026-11-18).* Four zigzag cavities (unselected) and two with blocky
  steps (offset segments and wall chips), cut at five heights through agatesim's
  stored solid, under approved 2D jagged cores
  (`runs/thunderegg-3d/out/jagged-3d-owner.png`, local). Owner: "zigzag, build it".
  The build draws the sheet's cavities exactly (same values on its four streams).
- *Arm length (measured, middle cut of the stored solid).* Arms crossing circles at
  1.5 / 2 / 2.5 / 3 core radii, 20 cavities: 5.0 / 3.4 / 1.2 / 0.1; approved 2D jagged
  cores (40): 4.75 / 3.0 / 0.9 / 0. A core 1.1x as large gave 4.2 / 2.1 / 0.3, so the
  2D radii were kept.
- *Specks.* Pieces under 1 mm² on cuts at -8 / -4 / 0 / +4 / +8 mm, 20 cavities: 3 / 2 /
  1 / 2 / 1 cuts. The middle one is a 2-pixel crumb at a hooked arm tip.
- *Corner check (new; the 2D `wall_corners` does not carry over).* On traced cuts of
  the stored solid, the grid's staircase swamps the turning: 60 variants of step,
  smoothing and threshold, and `arm_meander` (jagged arms kink), all overlapped. The
  check that works (`cut_corners`) orders the wall by tracing but takes its direction
  from the stored level's gradient. It pools cuts at -4 / 0 / +4 mm about the deepest
  point and gives the share of turning at turns tighter than 3 lattice cells. Seeds
  2117 (20 + 20): jagged 0.446-0.607, winding 0.202-0.418; threshold `CORNER_MIN` 0.43.
  Fresh seeds 2118: jagged 0.394-0.658 (median 0.53, 19 of 20 above), winding
  0.280-0.405 (all below). It holds for a set, not stone by stone, so the test asks it
  of four jagged eggs of the shared sheets (median above, at least three of four
  above), with four winding eggs as the negative control (every one below).
- *Streams.* The style is drawn as before; a jagged core now draws from the stone's
  first spawned stream (as a winding star), then the size from the stone's own, so
  winding stones are unchanged and jagged stones are redrawn (a test checks the
  bookkeeping).
- *Prism assumptions.* Jagged eggs now use the same 3D paths as winding ones (cut aimed
  at the deepest point, `body_height`). Swept on the six jagged eggs of sheets 0-11:
  cracks reach the cavity, cuts open 27-48 % of the box (winding 20-47 %), two carry
  escape tubes.
- *Cost (CPU).* Drawing 0.3-1.1 s, peak 0.13 GB, stored 124-214 kB; agatesim's first
  query 2.5-4.6 s. Drawing the shared sheets 0-11 went from 126 s to 146 s; the
  corner test takes about 30 s.

### 22. Lens-shaped centres built in 3D (2026-11-18)

Item 17, third part (`nodule.thunderegg3d`: `Lens`, `lens_size`, `lens_field`,
`lens_solid`, `cut_elongation`). About 1 thunder egg in 60 (`LENS_SHARE`, inside the
owner's 1 in 50-75; s.19) has a lens centre instead of a star.

- *Form (sources and assumptions).* One equatorial rib means "a single lensoidal agate
  interior", and lapidaries cut so as to expose the lens [@kile2002, pp. 255-256, 266];
  central cavities are often lenticular, and sickles are a cavity class
  [@breitkreuz2013, pp. 11-12]. So the lens is a lentil standing across the cut plane
  (thin along y), and the cut shows a pointed lens. No source gives its proportions,
  so these are assumptions, all `effective`: half-length a 0.85-1.0 shape units,
  height 0.6-0.9 a, centre half-thickness t (1 - rho²) with t 0.12-0.35 a, low lumps
  (outline and thickness; the thickness lumps vary smoothly across the centre, since
  angle-based lumps pinched the first sheet there), and a sickle bend on some. A look
  only, never evidence for how cavities form (ADR 0002).
- *Owner's sheet (2026-11-18).* Six lenses cut at five heights through agatesim's
  stored solid, winding stars beside them (`runs/thunderegg-3d/out/lens-3d-owner.png`,
  local): thin (deepest 4.0-4.4 mm), fuller (7.4-7.8 mm), bent (4.9-6.5 mm). Owner:
  a mix, thin to fuller leaning fuller, about 1 in 4 bent. Built as t/a = 0.12 +
  0.23 u^0.5 (median 0.28 over 2000 draws) and 510 of 2000 bent. The build's
  streams differ from the sheet's, so it does not redraw the sheet's six.
- *Check.* Elongation of the middle cut (long over short axis, from second moments):
  40 lenses 2.42-5.34; negative controls 20 winding stars 1.02-1.76 and 20 jagged
  cores 1.05-1.66. Threshold `LENS_ELONGATION_MIN` 2.0. (Arms crossing twice the core
  radius did not separate them: lenses 2-3, stars 3-10.)
- *Streams.* The style, the first spawned stream and the size are drawn as before; the
  lens is chosen on the stone's second spawned stream and drawn from a stream spawned
  from that, before any star is drawn. Control: recipes of sheets 0-11, old code
  against new: 143 of 143 non-lens stones identical; one lens (sheet 0, stone 6) of 24
  thunder eggs. A test checks the bookkeeping and the share over 3000 streams.
- *agatesim and cost (CPU).* 20 fresh lenses all accepted at the first draw; drawing
  0.1 s, level and agatesim's first query 3.9-8.5 s, peak 0.21 GB; deepest point
  3.1-9.9 mm (median 6.5; winding stars 5.5-10). Sampling the whole cavity agrees with
  the drawing as for the stars (test).
- *Prism assumptions.* Swept on every thunder egg of sheets 0-5 forced to a lens (12):
  crack centres land on or inside the wall, cuts pass through the lens, two carry
  escape tubes. `inradius` (half the box's thinnest side) is 3.4-11.3 mm against
  roughly 15-20 mm for stars, and here it is close to the true depth. Band growth and
  the quartz centre scale with it, as they should; cracks scale with it too, so on a
  lens egg they come out about half as long as on a star egg of the same size.
- *Cracks sized to the egg (owner, 2026-11-19).* On a forced lens render (sheet 0,
  stone 9) the cracks barely showed; the owner chose to size them to the egg. On a
  lens egg, crack sizes (long cracks' radius and offset, partial cracks' and hairlines'
  reach) are now shares of `LENS_CRACK_SHARE` x size, 0.3 (`effective`: a star egg's
  inradius over its size is 0.25-0.40 for winding stars, median 0.33, and 0.21-0.32
  for jagged cores, median 0.27, 40 eggs; lenses 0.11-0.19). Nicks stay 1-4 mm, and
  how far cracks keep from an open centre still uses the true inradius
  (`recipe.crack_scale`). No draws change, so other stones stand: recipes of sheets
  0-11, old code against new, 144 of 144 identical (the one natural lens has no
  cracks). A test checks the scale passed on a lens and, as negative control, a star.
  With an open (quartz-lined) centre, 12 lenses x 40 draws keep 97 % of their cracks
  (98 % at the old size); only the thinnest (depth 2.8 mm) loses a third. No crack
  centre lies beyond its reach of the stone.

### 23. 3D thunder eggs: bands sized by depth; eyes and needles (2026-11-19)

Item 17's sweep of eyes and needles on 3D eggs (owner asleep; overnight work, local
scripts `runs/thunderegg-3d/eye_needle_sweep.py`, `eye_push_3d.py`, `eye_push_check.py`).
Stones are named sheet-index (0-based, as in the recipes); the owner's render sheets
name them by stone number (index + 1). The eye-push curve and `DEPTH_GAP` were
*proposed*, for the owner's verdict on renders; approved 2026-11-19 (end of section).

- *Fault found: no quartz centres on 3D stars.* Bands grew to (1 - w) x `inradius`, half
  the box's thinnest side. On a winding star that is 2.0-2.7 x the deepest point's
  distance from the wall (5 eggs: inradius 12.7-21.7 mm, depth 6.5-9.6 mm), on jagged
  cores 1.3-1.6 x, on lenses 1.03-1.06 x. So chalcedony filled the centre of any star
  whose w was below about 1 - depth/inradius (all winding stars, w being at most 0.6;
  jagged ones up to w 0.23-0.38): 0 quartz among 100,000 points on all four quartz-centred stars swept
  (w 0.08-0.27), though their recipes (and sheet labels) said quartz. A jagged core with
  w 0.43 would have kept some. The prism stars of before were not checked this way. Fix: `recipe.cavity_depth`, the deepest point's wall distance on a drawn
  3D cavity (48-point grid, then refined; 0.03 s), and `inradius` on other solids as
  before. It sizes the bands (`layers.volume_config`), the open centre that cracks keep
  clear of, and `chalcedony_mm` (the caps on eyes, crystals and tube depth). Crack sizes
  and the cut's spread stay on `inradius`. After: e.g. jagged 6-5 (w 0.27) 981 quartz
  points, winding 0-8 (w 0.17) 219. A star's centre is small (w is a share of the
  depth, and the deepest region is narrow). Control, sheets 0-11 old against new: 140
  of 144 recipes identical, every non-egg among them; 3 eggs change tube depth and one
  quartz-lined egg its cracks. Test: depth against random points; quartz on a
  quartz-filled star; negative control sized by `inradius`, no quartz.
- *Eye push re-measured.* The push that keeps a centre as without eyes (s.18's
  criterion) had been set to 0.35 R on one prism star. On six 3D eggs (2 winding, 2
  jagged, 2 lens; filled and lined), per spacing: medians 0.73 at 2.2 R, 0.57 at 3.5 R,
  0.13 at 6 R (lenses higher at 2.2 R, 0.75-0.93). Proposed and built (a separate
  commit; dropping it needs a small edit of this section): interpolated by spacing as
  the vesicles' push, 0.75, 0.55, 0.15 (`effective`). Held out (5 winding and 2 lens eggs,
  not used to set it; no jagged egg qualified): open centre with eyes over without, at
  2.2 R old 0.01-0.35, new 0.54-2.5; at 6 R old 1.2-4.5, new 0.44-1.3; median over all
  spacings old 0.79, new 1.00; within 0.5-2 x, old 54 %, new 64 %. A rule of thumb,
  as before: the push varies with where domes fall.
- *Needles.* Fine needles grow on all three styles (100-350 needle points per 100,000
  on a solid egg, as on prism eggs); build 1.6-7.4 s against 0.4-1.4 s plain. No
  change made; looks on renders.
- *Irregular (sediment) nodules too.* Their measured depth is 0.82-0.85 of
  `inradius` (round, lobed and almond vesicles 0.96-1.0), and none of sheets 0-11's
  four quartz-lined irregular stones had any open centre in 3D. `cavity_depth` now
  measures every solid (0.05-0.11 s) and uses the depth where it falls below
  `DEPTH_GAP` 0.95 of the inradius (`effective`, proposed), so vesicles build as
  before. After:
  void in all four (0.12-0.42 % of the cavity), on 3 of 4 cuts. Control: one recipe
  of 144 changes (an irregular stone's tube depth); all 108 other non-egg stones of
  sheets 0-11 (tilted almonds included) keep depth = inradius exactly.
- *Scope.* Recipes barely move, but every 3D egg and every irregular stone now builds
  differently, solid centres and floors included (band growth, floor growth and timing
  all scale with the depth). Over sheets 0-59 (120 eggs), old sizing against new: eyed
  eggs 1 and 1 (18-1; fewer than 1 in 50, unchanged by this fix), tube eggs 27 and 27,
  tube depth 3.0-7.6 mm (median 4.7) against 1.8-5.0 (median 3.4). The tube cap (half
  the chalcedony, `tubes.DEPTH_CAP_SHARE`) now sees the stars' true 3-5 mm of
  chalcedony, so egg tubes fall below the owner's 3-10 mm; deeper ones would cross the
  whole band stack, as the cap was set to prevent. Drawing a sheet takes 14.8 s
  against 13.4 s (the depth search runs several times a stone).
- *Why quartz-lined cuts rarely show a cavity (the owner's low-wait question, ADR
  0019).* Over the 48 quartz-lined stones of sheets 0-11: the cut passes a median
  1.2 mm from the open centre's middle and shows void on 40 (more than 0.2 % of the
  cut). The open centre is small by recipe: radius (1 - lining) w x depth, median 1.3
  mm (w is drawn with mean 0.2, lining 0.3-0.7), covering about 1-5 % of the cut
  (largest 10 %). So the cutter is not at fault; the recipe's proportions are. Wider
  open centres would be an owner's choice (sources in `notes/n1-reading/
  item18-druse.md` disagree on how often a void is left: "most", "sometimes").
- *Eyes on lenses.* A lens deeper than about 4 mm takes eyes (radius cap half the
  chalcedony); at about 1 in 3,000 eggs (1 in 60 lenses x 1 in 50 eyed) not tuned
  apart.

*The owner's verdicts (2026-11-19).* The restored centres and the new eye push "look
good" (both render sheets, the irregular stone's new open centre among them), so the
depth sizing, `DEPTH_GAP` 0.95 and the eye-push curve stand. Tube depth on eggs was left
to Claude: **the cap stays** (half the chalcedony, every stone alike), so egg tubes run
1.8-5.0 mm and the owner's 3-10 mm holds where the chalcedony allows it. Reasons: the cap
was set so a tube's stack never crosses every band, a geometry agatesim's placement was
not checked for; an egg-only exception would be a special case for 27 tube eggs in 120;
and renders can reopen it if egg tubes look stunted (*assumption*).

### 24. Druse centres (item 18): the owner's choices (2026-11-19, building next)

Reading: `notes/n1-reading/item18-druse.md` (local helper report; the catalogue notes
carry the pages). Centres already grow pointed quartz with agatesim's crystal growth
(`QUARTZ_GRAIN_MM` 0.5).

- *Wider open centres on some stones* (owner). How many and how wide: to be proposed on a
  look sheet, from s.23's finding that the recipe draws open centres small (median radius
  1.3 mm).
- *Chalcedony to quartz: a mix per stone, leaning sharp* (Claude's choice; the owner left
  it open). Sources disagree: sharp "nearly always" [@heaney1993, p. 72], "mostly"
  [@howard2018, p. 99]; graded in [@goetze2009, p. 677], [@goetze2020, p. 35],
  [@conte2022, p. 8]. Proposed split about 2 sharp to 1 graded (`effective`,
  *assumption*), shown on the look sheet before it is fixed.
- *Faces in the void* (owner: "they should look realistic, and presumably should
  perhaps sparkle a bit in some views due to light reflecting off their angular
  faces"). Today the void renders black and the crystal tips are not lit as facets.
  Next: measure what a facet glint needs in the renderer (it ties to item 19, air and
  refraction, and to the no-glare look of 2026-11-09, so glints stay small and only
  on faces in open voids), report, and show a look before building.

*Wide open centres, built (2026-11-19).* A look sheet (`runs/druse-centres/width_sheet.py`;
two quartz-lined stones, today's centre against open shares 0.20, 0.35 and 0.50 of the
cavity depth, quartz at 0.12) showed hollows of radius about 4, 7 and 10 mm, 2-31 % of
the cut. The owner chose **1 in 3 quartz-lined stones, open share 0.20-0.50 drawn per
stone**; with thunder eggs left out that is 6 of 72 stones on sheets 0-5 (about 1 in
12). Thunder eggs keep their small centres ([@kile2002, p. 255]: microcrystals in
a small central cavity; *assumption* that this holds for the sheet's eggs). A wide stone
is set by two shares of the cavity depth above any floor, open and quartz (0.08-0.16,
at least 1.5 mm, three nucleation spacings): `centre_width` = open + quartz, `lining` =
quartz / `centre_width` (`variety.draw.wide_plan`, `wide_centre`; all `effective`,
*assumption*). The plan draws it after every earlier draw, and a stone's own draws
are made before the override, so every other stone keeps its recipe. The black, ragged
void on these cuts is the stand-in that the faces work (below) replaces.

*Faces in the void: what glints need (measured 2026-11-19, `runs/druse-centres/
glint_probe.py`; nothing built).*
- *The void is not lit.* The look renders a hollow as its lining's material under a
  stand-in absorption (`cutface.VOID_MUA`), so nothing inside it is seen; air with
  refraction at the lining is item 19 (ADR 0019 A2).
- *No flat faces.* agatesim's 3D crystals are round prisms with a cone tip
  (`agatesim/volume/growth.py`, `across` is the radial distance), at quartz's 38°
  half-angle. A cone mirrors a small lamp as a thin streak, not a whole face; six flat
  faces per tip would need an agatesim change.
- *The look's light gives no glints.* It is an even dome without the face's mirror
  reflection (the owner's no-glare look, ADR 0019 B3). Under an even dome every
  surface direction sees the same light, so sparkle needs a small lamp.
- *Measured.* Looking straight into one wide stone's hollow (sheet 4 stone 5, open
  ~9 mm; depth map by marching 0.06 mm pixels into the stone to 14 mm and bisecting to
  0.0001 mm, 9.5 M points, 107 s, 0.5 GB): the far wall lies a median 9.2 mm below the
  face, tilted 11-81° from the view (10-90 %). A lamp of 3° half-angle puts 0.03-0.09 %
  of wall pixels in the mirror cone at 15°, 30°, 45° and 60° off the view (three
  azimuths each): 30-74 separate glints per view, mostly specks on the cone tips.
  Control: a smooth spherical bowl gives its analytic share (0.066-0.084 % against
  0.073-0.084 % expected). Negative control: depths on a 0.0125 mm lattice (a first
  run's 3 bisections) put slopes ~6° apart, coarser than the cone, and gave false
  zeros at three angles and a false 0.39 % at 45°; that run's numbers were withdrawn.
  A mock-up (diffuse stand-in shading, lamp at 50°, glints bloomed to 0.3 mm) is
  `runs/druse-centres/glint-probe.png`.
- *The owner's choice (2026-11-19).* Hollows stay black for now. Item 19 makes the hollow
  air, so its crystal wall shows, and adds an optional small-lamp view for sparkle (the
  soft look stays the default). It also gives the crystals six flat faces in agatesim
  (the owner approved that agatesim change), so faces flash rather than speck.

*Chalcedony to quartz, sharp or graded (2026-11-19).* Today every transition is sharp:
agatesim switches to crystal growth in one step, and the renderer reads all quartz as
one clear material (grain ids unused), so finer crystals could not show. A graded
transition is therefore a clearing of the last chalcedony (`per_step`): translucency
rises toward clear by up to 0.8 and iron falls toward quartz's, linearly over the zone,
so the layering stays faintly visible at the contact [@conte2022, p. 8]. Look renders
of two stones, sharp against 3 mm graded (`runs/druse-centres/transition_render.py`,
46 min for four whole faces), showed it under both lights. The owner approved **1 in 3
quartz centres graded, zone 2-4 mm per stone, the rest sharp** (`effective`,
*assumption*; the 2 : 1 split from the sources' lean toward sharp, above).

*Graded transition, built (2026-11-19).* `StoneRecipe.grade_mm` (0 = sharp), drawn in
`variety.draw.graded_mm` from a stream spawned after the eyes', every stone taking its
draws, so no other recipe field moves (sheets 0-5: 0 of 72 changed otherwise; 13 of 48
quartz centres graded). `VarietyLayers.graded` clears the zone per step; its width in
growth time is grade_mm over the run's growth at full supply (the silica base until
quartz), capped at half the chalcedony's time (`GRADE_MAX_SHARE`). A sharp stone takes
no new code path. Thunder eggs take grading too (*assumption*: no source on their
transition).
- *The zone is at most the centre's thickness* (`draw.centre_mm`: `centre_width` of the
  depth above any floor). Without this, a first check found clear cores several times
  the centre: on 10 of 13 graded stones of sheets 0-5 the drawn 2-4 mm exceeded the
  centre (up to 6.1 x, on narrow centres at `centre_width` 0.08), and the zone's last
  2-4 mm of growth spread over flat centres (a lens above a floor, a thunder egg's star
  body) as a clear core 10-14 mm across. The owner judged 3 mm on centres about 6 mm
  thick, which the cap leaves as they were; narrow centres now grade over 0.6-1.5 mm.

### 25. Each irregular and lobate stone's own lumps (2026-11-20 night, built)

The owner's choice (2026-11-19 night, ADR 0019 s.6.12 "Diagnosis": 4/4's square hollow):
agatesim's `nodule-irregular` is one fixed union of seven balls and `vesicle-lobate` one of
four, so every such stone had one outline (size and turn only), and wall-distance bands
turned its lobes into the same corners inward. Now each irregular stone and each lobate
vesicle draws its own union of balls (`nodule.variety.lumps`), handed to agatesim as a
drawn 3D cavity (agatesim ADR 0089), as thunder eggs are. Round vesicles, almonds, pebbles
and thunder eggs are unchanged; the shares of outlines too. Corner rounding toward the
centre (in agatesim) stays unchosen.

- *The balls* (all `effective`, an assumption: no source gives lump counts or sizes; the
  presets' own numbers are the anchor). Irregular: a core of radius 0.56-0.68 and 4-8
  lumps (6 most often, as the preset) of 0.28-0.44 at 0.38-0.52 from the core's centre, in
  directions at least 40 deg apart (the preset: 0.30-0.42 at 0.43-0.47). Lobate: a core of
  0.56-0.66 and 2-4 lobes (3 most often, as the preset) of 0.34-0.46 at 0.52-0.68, spread
  round one plane (within 12 deg of it; the preset's within 11) at even turns with jitter
  (the preset's about 120 deg apart). Lopsided lobes are rare in real agates (the owner,
  2026-11-08), so the spreads stay moderate. Units: the stored cavity is scaled so its
  longest side is the drawn size; host sedimentary or volcanic as the presets.
- *The level and its grid.* The union's level (the largest over balls of radius less
  distance) is exact outside and near the wall; agatesim measures the true distance inside
  from the wall, so the bands follow the wall as with the presets' exact unions. The grid
  is 128 nodes across the 2.5-unit box (`runs/lumps/grid_cost.log`, 6 stones, 50 mm,
  timed beside other work so slow): first distance query 3.4-6.8 s at 128 against
  9.5-21 s at 192 (the thunder eggs' grid) and 1.7-3.3 s at 96; wall-distance error
  against the exact union median 0.010-0.013 mm, p99 0.11-0.14 mm, largest 0.24-0.32 mm
  (in the creases where balls meet, which the stored level rounds over about a cell),
  against 0.005 / 0.07-0.09 / 0.15-0.22 at 192 and 0.02 / 0.17-0.19 / 0.36-0.48 at 96.
  Drawing takes 0.2-0.4 s a stone. A drawn cavity's depth (`cavity_depth`) is now
  remembered by its stored level (the same value; drawing a sheet asked for it several
  times a stone, and agatesim keeps only a few drawn solids' distances).
- *Streams.* The lumps come from a stream spawned off the stone's own (`Generator.spawn`
  leaves its draws as they were), so every stone keeps its seed, colour, bands, warp,
  wobble, tint and centre (tested against the presets on sheets 0-2). Choices made from the
  stone's shape are redrawn with it, as planned: the cut (the cutter's choice is a
  rejection loop whose draws depend on the shape, so the roughness drawn after it on the
  same stream changes too; 4/4 lost its 0.06 mm roughness), crack placement, wide centres
  and mottle sizes. Sheets 0-11: 12 irregular and 42 lobate of 144 stones, among them
  stones behind closed verdicts (the owner saw "4 of 144" when choosing).
- *The cutter's rule* (s.9: cross every ball within 0.3 of its radius of its centre, so
  no nub) needs the balls, which agatesim's drawn cavity does not keep: lumps register
  them in the solid's own mm (`lumps.balls_of`, by a hash of the stored level; tested to
  sit on the stored wall). Drawn first without this (an independent review caught it the
  same night). Random lumps are harder to cross cleanly than the preset's arranged balls
  (about 1 random plane in 150 for six lumps), so lumpy stones try 512 cuts, not 64
  (`CUT_TRIES_LUMPS`; analytic, a few ms). Sheets 1-6, 28 lumpy stones: with 64 tries 8
  cuts missed the rule (0.33-0.99, more than one a sheet); with 512, 5, of which three
  (0.75-0.99) are the deliberate odd cuts (`ODD_CUTS`, at most one a sheet: with them
  off only 0.33 and 0.36 remain). 4/4's cut is now clean (0.17; it was 0.33), 1/9's 0.33,
  10/8's unchanged (0.20).

## Limits

- One judge and one stone stand behind the trial; the list is what that judge named,
  not a complete account of agate appearance (*plausible*).
- Settled limits stand (ADR 0006 s.10): photos give no counts, size distributions or
  connectivity, so features are judged by whether renders reproduce what photos show.
- Appearance only: none of this is evidence for a formation mechanism (ADR 0002).

## Alternatives considered

- **One feature at a time, trial after each.** Rejected by the owner: no single
  feature closes the gap, and each trial costs the owner's time.
- **Every feature on every stone.** Rejected: real stones vary; a full set on each
  would be its own tell.
- **Raise the render sample cap first.** Not now: no note names grain or noise
  (ADR 0008 s.5a).

## Consequences

- The roadmap's N3 generators (inclusions, defects, colour) start now, alongside N2's
  open blind test. The full test (ADR 0008 s.5) waits for the stopping rule.
- Next: reading for features 1 to 5, then the first rough sheet.
