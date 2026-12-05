# 22. Photo to recipe: a probe by hand before any plan

- Status: accepted as a probe (owner, 2026-12-05). The rules below are fixed before any
  photo is opened for it. Result, same day: the probe failed its line, and the owner
  tabled the photo-to-3D look-alike (see The result, Consequences).
- Date: 2026-12-05
- Builds on: [ADR 0021](0021-photo-id-and-look-alikes-measure-first.md) (the reader, its
  cached answers, the limits; part 2's face key),
  [ADR 0018](0018-the-variety-gap-broad-mock-ups.md) (the recipe),
  [ADR 0019](0019-rendering-the-variety-layers.md) (the renderer),
  [ADR 0002](0002-founding-nodule.md) (graded claims).

## Context

ADR 0021 found that nothing sets Nodule's 3D recipe from a photo. Before planning that
work the owner raised two doubts (2026-12-05): whether it is computationally tractable,
and whether its result would be diagnostic of the real specimen's 3D structure.

- **The inside.** ADR 0021's limit stands: one photo shows one face, and a look-alike is
  a stone that could show such a face, not that stone. No probe here tests the inside. A
  photo of a second cut face of the same stone would be the only check; whether the
  friend's 31 photos of 10 stones hold such pairs has not been looked up (a follow-up,
  outside this probe).
- **Tractability** depends on the design. A direct fill-in (read the photo once, set the
  recipe's fields, build and render one stone) costs one reading and one render, 62 to
  3,128 s a stone as measured in ADR 0021 part 2. A search over recipes for the closest
  render needs many builds and an automatic judge of likeness; the one tried preferred
  faded renders (the critic test, 2026-11-06). Search is not probed.
- **What is left to ask** is whether a direct fill-in gives a face the owner reads as
  "that kind of stone", and whether filling in more than the ID's answers shows.

## Decision: six photos, filled in by hand, judged blind by the owner

**Photos, by rule.** The library's 189 test-slice photos (`vision-slices.json`,
`lib_test`; open-licence photos only, no owner's, friend's or private photo), in the
order of a seeded shuffle (seed 22). A photo is eligible when the library tags give
`view_kind = "cut face"` and `outline_check = "yes"` (a whole face with a confirmed
outline), and the cached reader's answers (Opus 5.5, prompt v1) name none of seam,
botryoidal, shadow, iris (Nodule draws none), plume, open void (open look leads, ADR 0021
part 2), tube or stick (the ID cannot judge them). The first eligible photo in order
fills each slot, one specimen group at most once:

| Slot | Reader's answers |
|---|---|
| 1 | fortification; no quartz centre, waterline, eye or moss |
| 2, 3 | fortification and quartz centre; no waterline, eye or moss |
| 4 | fortification with waterline; no eye or moss |
| 5 | eye; no moss |
| 6 | moss |

On opening a photo it may be set aside only when it does not show one whole cut face
(several stones, a detail, a rough surface); the next in order takes the slot, and each
one set aside is listed. A slot with no eligible photo stays empty.

**Kind from the reader, the rest by eye.** The feature set (the stone's *kind*) is the
cached answers, right or wrong: a quartz centre is drawn quartz-filled, a waterline as a
floor, moss and eyes by their own draws; every feature the reader did not name is off
(plumes, crystals, tubes, dendrites, dust). The answers hold nothing else, so the rest is
filled once per photo, by Claude looking at the photo, on a closed form, written to a
file before any render and never revised:

- outline: vesicle, prolate, irregular, pebble, thunder egg, or none fits;
- colour: neutral, iron, onyx, stained, carnelian, or none fits;
- a quartz centre's tint (none, amethyst, smoky) and width (small, medium, large);
- warp: mild, crenulated or lobed;
- bands from wall to centre: few (about 7), some (about 17) or many (about 40); the
  tags' eye count (`C6_eye`) is used where there is one;
- cracks, mottle: yes or no.

"None fits" takes the commonest value (vesicle, neutral) and is reported. Photos carry
no millimetres: the stone's size is the recipe's own draw (an assumption), and band
fineness is matched as a count, not a width. Rind, milk, the graded contact and the cut
are as the sheet's own rules draw them.

**Recipes.** A local script (`runs/photo-to-recipe-probe/`) calls the sheet's own
functions with the form's values and applies the sheet's later steps in the sheet's
order, ending in a validated recipe; no field is patched after the cut is refined. For
each stone it draws 16 seeds and keeps the one whose centre width is in the form's class
and whose band count is nearest the form's, provided part 2's face key reads every named
feature as *shown* on the cut; an eye or moss stone may take up to 200 seeds to find
one. (Amended 2026-12-05 after the photos were opened and the forms filled, before any
recipe was drawn: the first wording put band count first and width second, which would
have left the form's width unused.) The choice is by
these numbers, never by a look. One probe recipe is compared field by field with a sheet
stone of the same kind before any render.

**Negative control: a same-kind generic stone.** For each photo a second stone has the
same kind and nothing else from the photo: outline, colour, warp, tint, cracks and
mottle are drawn at the sheet's shares, the seed is the first whose face shows the kind.
It is what "ID plus any stone of that kind" would give. A stone matched to another kind
would only test the ID again.

**Renders.** Whole-face look only, the renderer as it stands at this commit, no close-up,
sparkle or slice. Nothing is tuned for the probe.

**Judging.** The owner sees each photo beside its two renders, in a seeded left-right
order, without being told which is which, and answers per photo: which is closer (left,
right, neither), and whether the closer one reads as that kind of stone (yes, somewhat,
no). Then one overall answer: worth building, or not.

**What the answers mean, fixed now.**

- Counts on six photos; they support no rate. By coin flips alone the matched stone is
  picked on all six in 1 of 64 tries and on five or more in 7 of 64.
- If the matched stone is not picked on at least five, the by-eye attributes are not
  shown to add anything over the kind alone, and the look-alike has no shown advantage
  over "ID plus a stone explorer".
- A by-eye fill is a best case. A pass says an automatic fill is worth trying, not that
  it works; a fail is not rescued by automation.
- "Reads as that kind of stone" is the owner's judgement of appearance only (ADR 0002).
  Nothing here is evidence about the inside of any specimen or about formation.
- The reader's errors stay in: a wrong kind is drawn wrong, and is noted after the
  judging from the library labels.

**Costs.** No API call (the answers are cached). Draws and builds: minutes, under 1 GB
(part 2's measure). Twelve whole-face renders at part 2's mean for feature stones (662 s)
are about 2.2 hours on the GPU; those estimates ran 1.6 times low, so up to 3.5 hours.
The owner was told 2 to 4 hours; past 4 the run stops and the owner is asked. Six photos
and six short answers of the owner's time.

**Grade.** *Verified* as counts for these six photos, these renders and this judge.

## The run (2026-12-05)

- **Photos.** 189 test-slice photos: 71 are not tagged a cut face, 70 have no confirmed
  outline, 20 have a barred word or fit no slot, 28 are eligible (12 for slot 1, 7 for
  slots 2 and 3, 2 for slot 4, 6 for slot 5, 1 for slot 6). The first in order filled
  each slot; none was set aside. The eye slot's photo is a tumbled, polished surface and
  not a flat cut; it was kept, because the tags call it a cut face and the rule's reasons
  for setting a photo aside do not cover it. The moss slot's photo shows black dendrites,
  which the reader names "moss" and the rule draws as moss.
- **Forms.** Filled once, before any recipe (`forms.json`, local). No "none fits".
- **Recipes.** Every matched stone met its centre-width class; its band count against the
  form's: 16 for 17, 28 for 7, 9 for 7, 39 for 40, 15 for 17, 19 for 7. Two forms asked
  for few bands on stones whose drawn size and band width (0.2 to 1 mm) do not reach so
  few among 16 seeds. Each generic stone was the first, second or fifth seed tried.
- **Field check.** Against sheet 102's stones, the probe's recipes leave at their defaults
  only what the rules turn off (plumes, crystals, tubes, dust), a tint and a sinuous
  thunder egg's arm shape (none came up), and the full-wobble flag, which the probe does
  not draw (one mild stone in 12 on a sheet).
- **Costs, measured.** Drawing the recipes with their face keys took 6 minutes. The 12
  renders took 85 to 720 s a stone, 56 minutes in all, where 2.2 hours was estimated
  (none of these stones has a hollow). No API call.

## The result (2026-12-05)

The owner judged the two sheets blind and gave one pick for each photo.

| Photo | Kind drawn | Owner's pick | That side was |
|---|---|---|---|
| 1 | fortification | left | generic |
| 2 | fortification, quartz centre | right | generic |
| 3 | fortification, quartz centre | left | matched |
| 4 | fortification with waterline | left | matched |
| 5 | eye | left | generic |
| 6 | moss | left | matched |

- **Count.** The matched stone was picked on 3 of 6 photos, the generic stone on 3,
  "neither" on none. Coin flips give exactly three in 20 of 64 tries and three or more in
  42 of 64. That is under the line of five fixed above: the by-eye attributes are not
  shown to add anything over the kind alone, and the look-alike has no shown advantage
  over "ID plus a stone explorer". The by-eye fill was the best case, so an automatic
  fill does not rescue it.
- **Reads as that kind of stone.** The owner gave no per-photo answer. Their first
  overall answer was a remark sent with the picks, before the key or the count was
  shown: "these results suggest we should either just table the 'let's replicate your
  stone in Nodule' or put *lots* more work in, and I suspect that work would be very hard
  to justify." Asked once more for a rough overall reading, after the count was told and
  before the sides were: "somewhat. It gets some things right, but when it's wrong, it's
  *really* glaringly so." The message that asked also carried Claude's guess at the
  answer ("not really") and the reader's two misses below, so this answer was not given
  blind. One overall answer for twelve stones; it does not say which
  stones or which features were wrong. A stone explorer would show stones like the
  generic ones, so this probe does not show that fallback works either.
- **The reader against the library labels** (all six labels are "Claude, proposed", not
  the owner's). The kinds agree on four photos. Photo 2's labels list an open cavity and
  photo 5's a tube; the reader named neither, and either word would have barred the
  photo. So photo 2 was drawn with a filled centre and photo 5 without a tube.
- **Noted after the result, not as causes.** The three photos where the generic stone was
  picked are photo 1 (band count 16 for 17), photo 2 (28 for 7, and the missed cavity)
  and photo 5 (a tumbled surface, and the missed tube). Six photos cannot separate these
  from chance.
- **The owner's notes on what was wrong** (given after the sides were told, so not
  blind; M is the filled-in stone, G the generic one):
  - Photo 1, M: replicates neither the shape nor the rind nor the proper banding.
  - Photo 2, M and G: neither replicates the shape and colour.
  - Photo 3, G: does not capture the shape, banding or colour.
  - Photo 4, M and G: both fail on the structure of the banding; M is slightly better in
    colour.
  - Photo 5, M and G: both "okay", neither very close to the specimen.
  - Photo 6, G: "egregiously wrong in shape, banding, moss, and overall appearance".

  Shape, banding and colour recur, on filled-in stones as well as generic ones. Claude's
  reading, *plausible* and not tested: a handful of classes for outline, colour and band
  fineness is too coarse to reach one specimen's face. The notes are about
  likeness to the photo; they do not say whether a stone looks real on its own.
- **Grade.** *Verified* as counts for these six photos, these renders and one judge. No
  rate, and nothing about the inside of any specimen.

## Consequences

- The summary's "photo to recipe" line points here; the probe runs before the stone-type
  mock-ups.
- The photos, the form, the recipes and the renders stay in `runs/` (local). Results come
  back to this ADR as counts.
- **The photo-to-3D look-alike is tabled (owner, 2026-12-05).** No photo-to-recipe work
  is planned. Reopening it needs new evidence and the owner's say.
- What the app offers beside the photo ID is not decided here; it belongs to the
  feature-freeze ADR. The recipe, the renderer and the planned stone types are needed
  either way.
