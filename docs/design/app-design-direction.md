# The app's design direction: "the lightbox"

Status: a proposal (Claude, the night of 2026-12-06), shown as a working prototype in `app/prototype`.
The owner judges it by eye; nothing here is settled until then. Companion to
[ADR 0024](../adr/0024-feature-freeze-and-the-app.md) (the options this design serves).

## The idea in one line

**The room is dark and the stone is the light.** Every screen is a darkened room in
which a cut agate is the only thing that glows; the interface is hairlines and small
type at the edges, and all colour belongs to the stones.

Why this idea: the two most beautiful things Nodule makes are the polished face and the
backlit 3 mm slice glowing on black. Collectors already know both gestures: wetting a
face to see it, and holding a slice up to a window. The app is built around those two
gestures and a third that only Nodule can offer: **sawing a stone anywhere and opening
it like a book**, because every stone in it exists whole, in 3D.

## Principles

1. **The stone is the interface.** No decoration competes with a stone. Chrome is set in
   the room's dark tones; the single accent ("lamp", a warm amber) is the colour of light
   passing through chalcedony, and is used only for light, the saw, and focus.
2. **Three gestures, everywhere the same.** *Saw* (a hairline blade on a millimetre
   rail), *light* (a two-way switch: reflected / through light), *open* (the halves part
   like a book). Learned once on the first screen, they work on every stone.
3. **Truth is part of the beauty.** Every drawn stone is labelled as drawn; every photo
   reading carries its own measured record; certainty has a visual grammar (below). The
   design never lets a pretty picture pass for evidence (ADR 0002).
4. **True scale.** Stones in the cabinet are sized true to one another, with a 10 mm bar
   on every image: an 18 mm pebble-shaped stone looks small beside a 64 mm one.
5. **Museum, not dashboard.** The voice is a natural-history cabinet: catalogue numbers,
   specimen labels, plain words. No badges, no gamification, no counters.
6. **Quiet motion with physical timing.** Things move as stones would: slow ease-in for
   heavy actions (opening, lighting), quick settle for light ones (hover, focus). All
   motion respects the reduced-motion setting.
7. **Private by construction.** A user's photo never leaves their device; the app says so
   where the photo is dropped.

## The visual system

**Colour.** The room: near-black with a warm cast (#0b0a09, surfaces #110f0d to #221e1a);
a faint film grain so the black is not flat. Text: bone (#ece4d6), with ash greys for
secondary text. One accent, lamp (#f0b866). Each stone brings its own colours: its page
shows them as a *colour column*, a median-cut palette of its face, darkest to lightest.

**Type.** Three voices.
- *Display serif* for names and headlines, large and tightly set (prototype: Sitka
  Banner, present on Windows). The headline's italic word is set in lamp colour.
- *Condensed grotesk*, spaced capitals, for labels and controls (prototype: Bahnschrift
  Condensed). It reads like the small print on a specimen label.
- *Monospace* with tabular figures for numbers: catalogue numbers, millimetres, records
  (prototype: Cascadia Mono).
- For release, an open-licence pairing should replace the system fonts (to be chosen
  and downloaded with the owner's approval); the roles above stay.

**The emblem.** Five rings, each the one outside it pulled inward and bent, as the bands
of a cut fortification face follow its rim, with a lamp-coloured point at the centre. It
is drawn in code, so it stays crisp at any size.

**The plate.** Images sit in wells with photographic crop marks at the corners, like a
plate in an old mineralogy book.

**The grammar of certainty** (ADR 0002's grades, made visible).
- A filled disc: measured.
- A half-filled disc: likely, not measured.
- A dashed ring: a guess.

Every graded statement in the app carries one of these, with the same words.

**The record bar.** A reader's measured record for a form is twenty small cells, lit for
each right answer per twenty in tests, so a user sees "right 19 times in 20" without
reading a number.

## The screens (as prototyped)

1. **Threshold.** One stone, whole, turning slightly. The saw passes through it and the
   halves open like a book. On the recipe's own cut the faces are the real Monte Carlo
   render. Sawn anywhere else they show the stand-in preview colours, and the label
   says so. The light switch darkens the room and lights the slice from behind. The
   headline: "The light inside stone." Two doors: the cabinet, and read a photo.
2. **Cabinet.** Drawers by form and stone type. Specimens are cut out on velvet at true
   scale; each holds itself up to the light on hover. Below each: catalogue number,
   name, traits, and five colour chips.
3. **A stone's page.** The face large and the label beside it: name, colour column,
   plain facts, the provenance note, and the recipe in small type for the curious.
   "Saw it again" brings the 3D view where one is built.
4. **Read a photo.** A lightbox: "Lay a cut face on the light." The reading draws rings
   closing inward from the rim, then names only the forms that pass their measured test,
   each with its record; forms not seen are listed plainly, without a grade.
   A closing note says what one face cannot tell. It leads back to stones of the same
   kind in the cabinet.

## What was learned building it (2026-12-06)

- The stand-in colours in 3D look flat and stepped beside the renders. Putting the real
  render on the recipe's own cut fixed the first impression. It also makes the honesty
  visible: the face is photo-real at the true cut and plainer elsewhere.
- Banded rinds showed through as moiré on the outer skin. The skin is now its own
  material: weathered, pitted, and tinted like a rind.
- A 3D stone costs about 2 MB compressed (1.75 MB volume, 0.25 MB faces). A cabinet in
  3D is a reasonable web download if stones load as they are opened.
- Thunder eggs are left out of 3D for now: the volume holds the agate star only, so the
  sawn halves float as stars with no rock egg around them. They need the host egg in
  the volume first.
- Driven by hand in Chrome, drag-to-turn was too quick (a short drag spun the stone
  about 80 degrees); it is now damped by about half. Saw, light and open answered as
  meant, and the label switched between "the physical render of this cut" and
  "stand-in colours" as the saw moved.
- The cabinet holds the 12 seed-102 agates and 12 new-type stones; a fresh seed-103
  agate sheet is queued behind the type renders. Seeds 100 and 101 were dropped because
  they predate the last look fixes.

## Next, if the direction is accepted

- An open-licence type pairing, with the owner's approval.
- Motion studies, shown as short screen recordings: the opening, the light switch, and
  the reading.
- A phone layout beyond the first pass (stacked headers, two-column cabinet). Most
  collectors will meet the app on a phone at a rock show; touch replaces hover there.
- 3D volumes for every cabinet stone. Better through-light in 3D away from the true cut,
  perhaps a cheap backlit approximation from the translucency field, labelled.
- Sound is a possible later touch, off by default: a soft saw, a click as the halves
  meet.
