# Photo ID and look-alikes: where things stand (2026-12-05)

One page for the owner. The figures come from
[ADR 0021](adr/0021-photo-id-and-look-alikes-measure-first.md) and, for the probe in
section 2, ADR 0022; they hold the rules and the conditions. All of it is about appearance only; nothing here is evidence for how a
stone formed (ADR 0002). Unless marked otherwise a figure is *verified* as a count on the
photos or renders named, and is not a rate for photos in general.

## 1. Naming what a photo shows

Two readers were scored against the owner's labels: today's tool (agatesim's trained
classifier) and a vision model (Claude Opus 5.5 with one prompt, never tuned). "Works now"
means: at least 8 in 10 of its reports are right, it finds at least half of the labelled
stones, and it beats scrambled answer keys. The ADR's verdict for every row under "not
yet" is "no" (moss: unsettled between "no" and "partly").

| | What | Figures (vision model, 189 library photos kept out of the prompt's writing) |
|---|---|---|
| **Works now** | fortification | 160 right of 162 reported; 160 of 165 found |
| | waterline | 18 right of 22; 18 of 26 found |
| **Not yet** (real signal, under the 8-in-10 bar) | fortification with waterline | 16 right of 21; 16 of 22 found |
| | botryoidal | 10 right of 14; 10 of 14 found |
| | quartz-geode | 35 right of 60; 35 of 51 found |
| | eye | 20 right of 35; 20 of 22 found |
| | moss | 10 right of 13, but only 10 of 36 found |
| **Not yet** (at the edge of the chance test) | tube | 6 right of 12; 6 of 16 found |
| **Cannot be judged** | seam, plume, shadow, stick, iris | too few labelled stones |

- **Part of the shortfall is the answer key.** 21 of the 25 "false" quartz-geode reports
  are on photos the key itself marks "quartz core" (counted after the results, outside
  the fixed rules). That the model is better than these figures say is *plausible*, not
  measured.
- **Centre and edge questions** (20 photos the owner audited; counts only): the model
  agreed with the owner on host rock or rind for 17 of 18, on open void for 13 of 15 and
  on quartz centre for 10 of 14 (no false yes, 4 missed). The general "inclusions"
  question was dropped: the owner could not tell on 16 of 20 photos.
- **Vision model against today's tool** (compared after the results, outside the fixed
  rules). On the same 189 photos the vision model finds more of every form except
  fortification (160 against 164) and moss (10 against 18 of 36). For quartz-geode, eye,
  tube and waterline its reports are about as often right or more often; for
  fortification with waterline (16 of 21 against 14 of 16) and botryoidal (10 of 14
  against 6 of 6) it finds more and is less often right. On stones neither had seen the
  gap is wider: on the friend's 31 photos it found 14 of 14 quartz-geodes (2 false) where
  the tool found 3 (4 false). Today's tool passed four forms (fortification, waterline,
  both together, botryoidal) in a test on the photos its settings were chosen on, which
  is somewhat optimistic. The small model (Haiku 5.5) passed fortification only.
- **Cost:** about 2 US cents a photo on Opus 5.5.
- **Limits.** The 189 test photos are spent: a better prompt needs freshly labelled
  photos to be scored honestly. Photos hide fine bands (ADR 0006 section 10).

## 2. The drawn stones, and the look-alike (tabled)

**Exists**

- A recipe with many varied features and a renderer (ADR 0018, ADR 0019), each feature
  judged by the owner's eye. There is no realism score (deferred).
- Measured from a photo: outline shape, and band count and spacing down to the photo's
  resolving limit. The outline is used only after a helper agent's yes, or the owner's
  (agatesim ADR 0075; the rim finder followed the rim on 75 of 88 photos).
- agatesim's browser app (photo upload, today's tool) and its flat 2D replica fitted to
  a photo's band statistics. How well those replicas match was never recorded.

**Measured, no firm answer: can the vision model name the features in our own drawings?**

Part 2 was stopped at the counts (owner, 2026-12-05). Three sheets of 12 drawn stones
were read, each under a different look, so they are not added together and no feature
has a verdict. The last sheet's tallies: fortification named on 12 of 12, waterline 2 of
2, quartz centre 4 of 6, eye 1 of 1, moss 1 of 2, tube 0 of 1, plume 0 of 2, hollow 0 of
4 (all four were called a quartz centre). A miss may be the reader's error or the
drawing; this test cannot tell which. Twelve stones support no rate.

**Tabled: turning a photo into a look-alike (owner, 2026-12-05)**

One photo shows one face, so a look-alike is a stone that could show such a face, not
that stone (ADR 0021, Context); its inside is not checked against the specimen. A probe
by hand ([ADR 0022](adr/0022-photo-to-recipe-a-probe-by-hand.md)) put six photos beside
two drawn stones of the kind the vision model named, one filled in from the photo by eye
and one drawn at random. Judging blind, the owner picked the filled-in stone on 3 of 6,
which is what coin flips give; the line fixed in advance was 5. Asked whether the drawn
stones read as the same kind as the photos, the owner said "somewhat": some things
right, and glaringly wrong where wrong. The owner tabled the look-alike. What the app
offers beside the ID is for the feature-freeze record.

**Not built**

- **Words the ID lacks.** With the look-alike tabled these matter only for what the ID
  can name. The prompt has no word for cracks or for a thunder egg. Plumes have a word but too few labelled photos to judge; so does "stick", which
  is read as wall crystals by assumption. Dendrites are asked under "moss".
- **New stone types** (plain chalcedony, carnelian, sard; opaque, brecciated and banded
  jasper): not drawn yet.
- **Open look leads**, noted by eye and not fixed: hollows draw as grey crystal patches;
  plumes draw as small clumps at the wall; two filled centres (smooth lilac-grey, white)
  went unnamed.

**Open choice (for the platform options record)**

Which reader the app uses: today's tool, which is free and runs offline, or the vision
model, which finds more and costs about 2 cents a photo through an online service (who
pays, and where the key lives).

## 3. Next

1. Done: the photo-to-recipe probe (ADR 0022). The look-alike is tabled.
2. Stone-type mock-ups by eye (literature pass and look sheet first; their own ADR).
3. A feature-freeze ADR with the platform options, and with what the app offers beside
   the ID.
