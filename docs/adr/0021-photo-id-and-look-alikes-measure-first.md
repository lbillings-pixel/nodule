# 21. Photo ID and look-alike stones: measure today's tools first

- Status: proposed. The owner chose "measure first" (2026-11-21); the rules of part 1 are
  fixed here before anything runs. Part 1's verdict rule was amended post hoc on
  2026-11-21, before the rerun; the amendment and its results are at the end of Decision.
- Date: 2026-11-21
- Builds on: [ADR 0003](0003-scope-a-3d-specimen-simulator.md) (goals),
  [ADR 0002](0002-founding-nodule.md) (graded claims),
  [ADR 0006](0006-band-counts-as-censored-records.md) section 10 (photo band counts are
  censored), [ideas doc](../ideas-2026-11.md) section 4 item 3 (photo to recipe),
  agatesim ADR 0067 (the form classifier), agatesim ADR 0073 section 4 (tier-2 photos are
  never tuned on).

## Context

After item 20 closed, the owner set a new direction (2026-11-21). Nodule should become a
stand-alone package that others can run (an executable on supported hardware and
systems), polished and presented, with features for its users. Above all, a user should be
able to upload a photo and have Nodule try to identify it and build a look-alike 3D stone.
Bands as signals, the fresh blind trial (ADR 0018 section 5) and the realism score (N3) are
deferred, not dropped. Platforms are open (owner: "not sure yet"); an options record
follows.

What exists (read in the code, 2026-11-21):

- agatesim's browser app: photo upload; a quality gate (agatesim ADR 0064); forms named by
  the archetype criteria (`specimen/identify.py`: a pass is reliable, a fail says little)
  and by a learned classifier (DINOv2-small through ONNX Runtime, one logistic regression
  per form; agatesim ADR 0067); a 2D replica whose band statistics are fitted to the
  photo's inside its outline (`specimen/fit.py`, agatesim ADR 0011).
- Nodule: outline shape (C1-C3) and band counts and spacing with their resolving limit
  (C6, C10) measured on the library photos (`nodule.tags`); a recipe of many varied
  features (ADR 0018) and a renderer (ADR 0019).
- Nothing sets Nodule's 3D recipe from a photo. Most of its features (cracks, rind,
  crystals, dendrites, plumes in Nodule's sense) have no detector.
- agatesim's roadmap marks its replication stage (M35: procedural look-alikes, with
  mechanistic fits as fidelity tests) "moved" to Nodule (agatesim ADR 0072). It was never
  started in agatesim, and Nodule has no module for it (its module list, 2026-11-21). A
  survey of agatesim's ADRs found no record of how well the 2D fit's replicas match.
  agatesim's rim finder drew outlines that followed the rim on 75 of 88 held-out photos
  (85 %, below its 90 % bar), so an outline is measured only after a helper's yes
  (agatesim ADR 0075).

Limits that hold whatever is built:

- One photo shows one face. A look-alike is a stone that could show such a face, not that
  stone, and never evidence of how it formed (ADR 0002).
- Photos censor fine bands (ADR 0006 section 10).
- The image model behind the classifier told renders from photos at AUC 0.999 (the critic
  test, 2026-11-06), so a test on renders alone can flatter it.

## Decision: measure first

Score today's tools against answer keys that already exist, before building anything. Part
1 runs first. Parts 2 and 3 are designed after it.

### Part 1. ID on real photos

The answer key is the owner's labels of the library photos in agatesim
(`references/library-labels.toml`, forms and features, labelled in agatesim's labelling
screen on 2026-10-24 and 2026-10-29). Only photos labelled as showing forms count.

- **1a. Forms, cross-validated.** agatesim's `cross_validate` with ADR 0067's settings
  unchanged: 5 folds by specimen group, seed 0, simulated slabs at weight 0.1. It runs on
  today's tuning labels, which leave out the never-tuned tier-2 photos as agatesim does,
  and without the owner's own photos. These are open-licence photos only, so this is the
  figure a shipped app could claim. ADR 0067 chose its settings on such folds, so the
  figure stays somewhat optimistic.
- **1b. Forms, held out.** The saved classifier (2026-10-24) on the friend's 31 photos of
  10 stones, against the owner's labels (agatesim 55b30c7). It was saved before those
  photos joined the library, and agatesim never tunes on them.
- **1c. Features, a new probe, reported apart.** The same embeddings and regression
  settings, one regression per library feature label, cross-validated as in 1a, with no
  simulated slabs. The labels are quartz core, open cavity, host rock, rough, inclusions,
  polished and iridescence. It asks whether this cheap route can name the centre type and
  host rock at all. It is not one of today's tools.

**Rules, fixed now:**

- **Scores.** For each form or feature: precision (right / reported) and recall (found /
  labelled), each set against its base rate (its share of the photos). The overall top
  answer is set against always naming the most common form, recomputed on the same photos.
  Over all 261 photos labelled with forms, fortification is on 220 (84 %).
- **Minimum.** A verdict needs at least 10 specimens (groups) that show the form or
  feature. Fewer reads "too few to judge".
- **Verdicts.** "Works now": held-out precision at least 0.8 and above the base rate, and
  recall at least 0.5. "Partly": the same precision with lower recall. Otherwise "no".
  Answering "yes" to every photo scores a precision equal to the base rate, so precision
  must beat it; recall needs no such baseline. These thresholds are an assumption, and the
  owner may change them. (This wording was corrected before any run: the first draft also
  asked recall to beat the base rate, which tests nothing.)
- **1b.** With 10 stones it gives counts, not verdicts.
- **Negative control.** 1a and 1c rerun with the label sets shuffled among specimen groups
  (seed 1). Precision must fall to about the base rate. If a shuffled run "works", the
  scoring is broken and no verdict stands. (This control failed; the amendment below
  replaces it and the base-rate clause.)
- **Grade.** *Verified* as counts, for these photos under these conditions. Appearance
  only (ADR 0002).
- **No writes into agatesim.** The saved classifier and the embeddings cache are copied
  into `runs/photo-id-measure/` and used from there. No photo or crop is written.

### Part 2. Read-back on Nodule's own stones (rules below, 2026-12-03)

The answer key is the recipe. Part 2 uses stones whose recipe was stored with them, or
else fresh stand-in cuts from a new draw (time flagged first). Each is measured through
the photo-like path at a photo's resolution, and band counts are scored as counts coarser
than the limit (ADR 0006 section 10). It is designed after part 1, once agatesim's recorded
results (the ADR 0011 fit, the rim finder) are collected.

### Part 3. A private photo set (a fresh test, then training)

The owner supplies these photos privately (2026-11-21). They never enter a repository, a
commit or a distribution, and the records give only aggregate figures, never names or
descriptions. Claude may view them. What they teach may shape what is published (the
owner's deliberate intention, 2026-11-21), though the photos themselves never are.
Nothing has seen them yet, so they are scored first as a fresh test of today's tools.
Then they are split by stone: part becomes training material, and the rest stays a
sealed test that nothing is tuned on.

### Part 1 results (2026-11-21)

The run took 6.4 s on the processor, with a peak of 0.28 GB. agatesim was left untouched:
its status is clean, and both model files are unchanged since 2026-10-24 16:13. The
record is `runs/photo-id-measure/part1.json` (local).

**The negative control failed, so no verdict of part 1 stands** under the first rules.
(The verdicts that stand come from the amended rerun, below.) With the label sets
shuffled, fortification still "worked": precision 188/218 (0.862) against a base rate of
197/230 (0.857). The verdict rule failed, not the scoring. Fortification is on more than 4
photos in 5, so the 0.8 floor is no bar, and "above the base rate" was passed by less than
one photo. The counts show the skill that the rule cannot see: the real run leaves
fortification off 30 of the 41 photos without it, the shuffled run off only 3 of 33. The
counts below stand, *verified* as counts for these photos.

Next comes a dated post-hoc amendment. It replaces only the base-rate clause, with a null
from many shuffles that move whole specimens, since photos of one stone move together. A
shuffle changes each form's photo count (eye went from 27 to 38 photos in the seed-1
run), so each form's margin over its own base rate is compared with the margins the
shuffles reach. The amendment also settles how forms marked unsure are scored (below).
The 0.8 and 0.5 floors and the 10-specimen minimum stay. The amendment is committed before
the rerun. (The amendment as written, below, keeps each form's photo count fixed
instead.)

**1a, forms (230 photos, 178 specimens).** The top answer is among the labels for 0.909
of photos, against 0.822 for always naming fortification. This is not comparable with
ADR 0067's 87 % against 70 %: the labels have changed since (below), and the owner's own
photos are left out here.

| Form | Specimens | Right / reported | Found / labelled |
|---|---|---|---|
| fortification | 154 | 186 / 197 | 186 / 189 |
| waterline | 25 | 16 / 19 | 16 / 32 |
| fortification-waterline | 21 | 14 / 14 | 14 / 26 |
| botryoidal | 14 | 8 / 9 | 8 / 16 |
| moss | 38 | 31 / 40 | 31 / 53 |
| quartz-geode | 38 | 23 / 45 | 23 / 56 |
| eye | 23 | 9 / 18 | 9 / 27 |
| tube | 18 | 1 / 8 | 1 / 21 |
| iris, plume, shadow, stick, seam | 2 to 6 each | iris 3 / 4, stick 0 / 1, the rest never reported | too few to judge |

Waterline (16 of 32) and botryoidal (8 of 16) sit exactly on the recall line: one photo
would flip either.

**1b, held out (31 photos, 10 stones).** All 31 are labelled fortification, so the top
answer, always right, says nothing. The secondary forms:

- quartz-geode, on 14 photos of 4 stones: reported 7 times, right 3;
- eye, on 7 photos of 3 stones: reported 2 times, right 0;
- moss, on 2 photos of 1 stone: never reported.

**1c, the feature probe (230 photos).** Right of reported, then found of labelled:

| Feature | Right / reported | Found / labelled |
|---|---|---|
| rough | 17 / 21 | 17 / 25 |
| polished | 12 / 17 | 12 / 21 |
| quartz core | 49 / 85 | 49 / 85 |
| open cavity | 24 / 47 | 24 / 51 |
| host rock | 10 / 18 | 10 / 25 |
| inclusions | 4 / 12 | 4 / 21 |
| iridescence (6 specimens, too few) | 0 / 2 | 0 / 7 |

In the shuffled run, open cavity scored 17 of 38 against a base rate of 0.25. One seed
cannot show the null's spread; the amendment's many shuffles will.

**Forms marked unsure.** The scoring reads only each photo's forms and features, so one
the owner marked unsure counts as absent, as agatesim's classifier reads it (agatesim ADR
0071). Of the 230 photos, 11 carry unsure entries: tube 3, inclusions 3, plume 2, moss 2,
quartz core 2, host rock 2, open cavity 1. Up to 3 of the 7 wrong tube reports may
therefore fall on photos marked "unsure: tube", and the other counts may shift by up to
their unsure entries.

**The key's history, corrected.** The saved classifier's training counts match the
labels as of agatesim 67b0246 (2026-10-24: tube 26, moss 55, plume 9). Today's tuning
labels have tube 21, moss 53 and plume 5, because the labels were edited on 2026-10-25
(agatesim 443af3f, ADR 0071). The key is therefore the owner's labels of 10-24 and 10-29
as edited on 10-25, and the saved classifier saw the earlier version.

### Amendment to the part 1 rules (2026-11-21, post hoc)

Written after the failed control above and before any new shuffle was run. It replaces
only "and above the base rate" in **Verdicts**, and the single-seed **Negative control**.
The 0.8 precision and 0.5 recall floors and the 10-specimen minimum stay. N, alpha and the
statistic below are assumptions the owner may change.

- **The null.** N = 499 shuffles (seeds 1 to 499). A shuffle moves each specimen's whole
  list of photo labels, unsure marks included, onto another specimen with the same number
  of photos, so every form keeps its photo count and its base rate. The real labelling is
  then one of the possible shuffles, which makes the test exact for this family. Specimens
  whose photo count is unique cannot move: today four of them (4, 6, 10 and 15 photos, 35
  photos in all) keep their own labels in every shuffle. Each shuffle is cross-validated as
  in 1a (forms) and 1c (features), with the same folds, seed and settings.
- **The statistic: excess hits**, right minus reported times the base rate. It is the
  number of right reports beyond what saying "yes" at random as often would score. It is
  defined when a form is never reported (zero) and does not reward one lucky report the way
  precision does (1 right of 1 is precision 1.0 but excess hits under 1).
- **The pass rule.** For each form or feature, p = (1 + shuffles whose excess hits are at
  least the real run's) / (N + 1); ties count against. Alpha is 0.05 for the whole family,
  split evenly (Bonferroni) over the forms and features in 1a and 1c that reach 10
  specimens on the real labels with unsure read as absent. With k of them, a pass needs
  p at most 0.05 / k. With N = 499 the smallest p is 0.002, enough for k up to 25.
  "Works now" then needs: 10 specimens, p at most 0.05 / k, precision at least 0.8 and
  recall at least 0.5. "Partly": the same without the recall floor. Otherwise "no".
- **Forms marked unsure.** agatesim's cross-validation returns only totals, so a report on
  an unsure photo cannot be dropped from the score without changing agatesim or copying
  its fold loop here. Instead everything (real run, null and control) is run twice: once
  with unsure read as absent, as agatesim trains, and once with unsure read as present, in
  training and scoring alike. A verdict stands only when both readings give it; where they
  differ, the form reads "unsettled by unsure labels".
- **Negative control for the new rule.** 20 further shuffles (seeds 10001 to 10020), and
  the seed-1 shuffle that broke the old rule, are each scored as if they were the real
  labels, against the same null. With the family alpha of 0.05, about 1 of these 21 runs
  may pass something by chance. If 4 or more of the 21 runs pass any form or feature (under
  2 % likely by chance alone), the rule is broken and no verdict stands.
- **Cost.** One shuffle takes about 0.66 s (1a 0.47 s, 1c 0.19 s, measured on the real
  labels), so both readings of the null and the control take about 12 minutes, under 0.3
  GB. The rerun writes a new record, `runs/photo-id-measure/part1-amended.json`; the
  original `part1.json` stays as it was.

### Part 1 results under the amendment (2026-11-21)

The run took 825 s (the estimate of about 12 minutes was 15 % low), with a peak of 0.22
GB; the record is `runs/photo-id-measure/part1-amended.json` (local). k is 14, so a pass
needs p at most 0.0036. Every shuffle kept each name's photo and specimen counts (checked
in the run).

**No scrambled key passed.** None of the 21 control runs passed anything, under either
reading of unsure labels; the line set in advance was 4. (The record keeps neither the
control runs' p values nor the null itself, so it cannot show whether the shuffle test or
the 0.8 floor stopped each one.) The verdicts below therefore stand, *verified* for these
photos under these conditions, appearance only (ADR 0002). 1a is cross-validated on folds
that ADR 0067 chose its settings on, so it stays somewhat optimistic. Both readings of
unsure gave the same verdict for every name. Counts are with unsure read as absent; read
as present, they shift by the unsure entries.

**1a, forms (today's tool).**

| Form | Specimens | Right / reported | Found / labelled | p | Verdict |
|---|---|---|---|---|---|
| fortification | 154 | 186 / 197 | 186 / 189 | 0.002 | works now |
| fortification-waterline | 21 | 14 / 14 | 14 / 26 | 0.002 | works now |
| waterline | 25 | 16 / 19 | 16 / 32 | 0.002 | works now |
| botryoidal | 14 | 8 / 9 | 8 / 16 | 0.002 | works now |
| moss | 38 | 31 / 40 | 31 / 53 | 0.002 | no (precision 0.78) |
| quartz-geode | 38 | 23 / 45 | 23 / 56 | 0.002 | no (precision 0.51) |
| eye | 23 | 9 / 18 | 9 / 27 | 0.002 | no (precision 0.50) |
| tube | 18 | 1 / 8 | 1 / 21 | 0.36 | no |

Iris, plume, shadow, stick and seam have too few specimens to judge.

**1c, the feature probe (reported apart; not one of today's tools).**

| Feature | Specimens | Right / reported | Found / labelled | p | Verdict |
|---|---|---|---|---|---|
| rough | 18 | 17 / 21 | 17 / 25 | 0.002 | works now |
| polished | 21 | 12 / 17 | 12 / 21 | 0.002 | no (precision 0.71) |
| quartz core | 72 | 49 / 85 | 49 / 85 | 0.002 | no (precision 0.58) |
| host rock | 18 | 10 / 18 | 10 / 25 | 0.002 | no (precision 0.56) |
| open cavity | 45 | 24 / 47 | 24 / 51 | 0.002 | no (precision 0.51) |
| inclusions | 15 | 4 / 12 | 4 / 21 | 0.012 | no |

Iridescence has too few specimens to judge.

What this says, without new verdicts: 7 of the 8 forms and 5 of the 6 features beat every
shuffle (p 0.002), but three of those forms and four of those features miss the 0.8
precision floor. "No" for them means real signal below the floor, not no signal. Tube is
not above chance in either reading (p 0.36 and 0.16). Inclusions clear the corrected line
(0.0036) only with unsure read as present (p 0.012 absent, 0.002 present); its precision
fails either way. Waterline (16 of 32) and botryoidal (8 of 16) sit exactly on the 0.5
recall line, so one photo would turn either to "partly". Fortification "works" partly
because it is on 4 photos in 5; the shuffles allow for that, which the old rule did not.

### Part 3 rules (2026-12-03, fixed before any run)

Written before anything has scored the private set. The set is 20 photos, one stone each;
the key is `labels.json` in the private folder. **The key was proposed by Claude from
viewing and confirmed by the owner as proposed** (2026-11-21), so it is the owner's key
but not an independently drawn one. N, alpha and the split rule are assumptions the owner
may change.

- **3a. Forms.** The saved classifier of 2026-10-24 (the copy in
  `runs/photo-id-measure/`), unchanged and not retrained, answers each photo as in 1b
  (a form is reported at probability 0.5 or more).
- **3c. Features, the probe, reported apart.** One regression per feature label with 1c's
  settings and no simulated slabs, trained once on all of today's tuning photos of the
  library, then applied to the 20. It is not one of today's tools.
- **Scores.** For each name: right / reported, found / labelled, and the amendment's
  excess hits (right minus reported times the base rate among the 20). The top answer is
  set against always naming the most common form. A labelled form the saved classifier
  cannot name is listed as "cannot be named" and counts as missed.
- **Verdicts only at 10 stones.** The 10-specimen minimum stays, so most names give counts
  only, as in 1b. A name on all 20 photos cannot be judged: its excess is zero whatever is
  reported. Where a name reaches 10 stones, the amendment's test applies: "works now"
  needs p at most 0.05 / k, precision at least 0.8 and recall at least 0.5; "partly" the
  same without the recall floor; otherwise "no". k is the number of 3a and 3c names with
  10 to 19 stones (unsure read as absent).
- **The null.** The answers are fixed, so the test is exact and cheap: 9999 shuffles
  (seed 0) move each photo's whole label list, unsure marks included, onto another photo.
  p = (1 + shuffles whose excess is at least the real one) / 10000; ties count against.
- **Unsure.** Scored twice, unsure read as absent and as present. A verdict stands only if
  both readings give it.
- **Negative control.** 20 further shuffles (seed 10001) are each scored as if real
  against the same null. If 4 or more pass any name, the rule is broken and no verdict
  stands.
- **The split, drawn after the scores and before anything is tuned.** 10 stones for
  training, 10 sealed. Shuffles of the 20 names (NumPy generator, seeds 0, 1, 2, ...) are
  tried in order; the first whose two halves each hold every form that is on at least 2
  stones (unsure read as absent) is the split. No redraw. A form on one stone falls where
  it falls. The sealed half is sealed from tuning, not from the developer: Claude has
  viewed all 20.
- **Records.** Per-photo rows stay in gitignored folders. This record gives aggregates
  only. The private photos' embeddings are not saved to the cache.
- **Grade.** *Verified* as counts, for these 20 photos under these conditions. Appearance
  only (ADR 0002).

**Sending the private set to the Claude API (owner, 2026-12-03).** The owner approved
sending the private photos to the Claude API for private development (for example a trial
of a vision model as the ID tool). This is an exception to "never to any external service"
for that service and purpose only. Image bytes only are sent, with no file names. The
photos still never enter a repository, a commit, an artifact or a distribution. Because
the key was drafted by Claude, a Claude model scored against it measures agreement with a
Claude-drafted key; the library photos, which the owner labelled independently, are the
main test bed for any such trial, and the private 20 a secondary figure. That trial's
rules are written before it runs.

### Part 3 results (2026-12-03)

The rules above were committed (ec50f01) before the run. The run took 8 s with a peak of
0.30 GB; the records are `runs/photo-id-measure/part3.json` and `part3-split.json`
(local). k is 3 (fortification, host rock, inclusions), so a pass needs p at most 0.0167.
No control shuffle passed anything (0 of 20, both readings). Counts are with unsure read
as absent; *verified* as counts for these 20 photos, appearance only (ADR 0002).

**3a, forms (today's tool).** The top answer was right on 18 of 20 photos, against 16 of
20 for always answering "fortification". Every photo got an answer.

| Form | Right / reported | Found / labelled | Verdict |
|---|---|---|---|
| fortification | 16 / 18 | 16 / 16 | unsettled by unsure labels (no, p 0.033 / works now, p 0.017) |
| plume | 2 / 2 | 2 / 3 | counts only |
| botryoidal | 1 / 1 | 1 / 3 | counts only |
| quartz-geode | 1 / 1 | 1 / 4 | counts only |
| moss | 1 / 3 | 1 / 1 | counts only |
| eye | 0 / 0 | 0 / 2 | counts only |

Tube is only ever unsure in the key (5 photos) and was never reported.

**3c, the feature probe (reported apart; not one of today's tools).**

| Feature | Right / reported | Found / labelled | Verdict |
|---|---|---|---|
| host rock | 1 / 1 | 1 / 13 | no (p 0.65) |
| inclusions | 0 / 0 | 0 / 11 | no |
| quartz core | 4 / 6 | 4 / 5 | counts only |
| open cavity | 2 / 9 | 2 / 4 | counts only |
| polished | 0 / 0 | 0 / 20 | cannot be judged (on every photo) |

What this says, without new verdicts: the form tool finds fortification on every stone
that has it, but with fortification on 16 of 20 these photos cannot separate that from
always saying so (the two readings of unsure fall either side of the line). Of the 13
labels of other forms it found 5, with 2 false reports (both moss). 20 stones give
counts, not rates.

**3c is inconclusive: the two keys use the feature labels differently.** The probe names
host rock on 1 of 13, inclusions on 0 of 11 and polished on 0 of 20, but those are the
three features the private key marks far more often than the library labels do:

| Feature | Library tuning photos (230) | Private key (20) |
|---|---|---|
| polished | 21 (9 %) | 20 (100 %) |
| host rock | 25 (11 %) | 13 (65 %) |
| inclusions | 21 (9 %) | 11 (55 %) |
| quartz core | 85 (37 %) | 5 (25 %) |
| open cavity | 51 (22 %) | 4 (20 %) |

The two features marked at similar rates are the two the probe does report (quartz core
4 of 5 found with 2 false; open cavity 2 of 4 with 7 false). So these counts cannot
separate a probe that fails on new photos from a key that applies "polished", "host rock"
and "inclusions" more freely than the owner's library labelling did (the private key was
drafted by Claude). A check after the run rules out a pipeline fault: applied to its own
230 training photos the probe reports each feature about as often as it is labelled
(polished 22 against 21, host rock 26 against 25, inclusions 21 against 21, open cavity
54 against 51, quartz core 84 against 85), and a library photo embedded
directly matches its cached vector exactly. Before features are scored again, by this
probe or a vision model, each feature needs one written definition (open). The run used
the venv as it stood before the 2026-12-03 dependency updates (numpy 2.5.4).

**The split.** Seed 0 was the first to pass: 10 training stones and 10 sealed, each side
holding fortification (8 and 8), quartz-geode (2 and 2), botryoidal (2 and 1), plume (1
and 2) and eye (1 and 1). Moss is on one stone and fell where it fell.

### Vision trial rules (2026-12-03, fixed before any call)

A trial of a general vision model (the Claude API) as the ID tool, paid from the owner's
API credits (budget 40 USD, a hard stop in the script). The owner approved sending the
library photos, the friend's 31 and the private 20 (2026-12-03). The thresholds, N, alpha
and the slice rule are assumptions the owner may change.

- **What is sent.** One photo per call, resized to at most 1568 px on its long side and
  re-encoded in memory as JPEG, so no metadata and no file name leave the PC. Not the
  Files API (which stores uploads). Anthropic's published terms on 2026-12-03: API inputs
  and outputs are deleted within 30 days, flagged content may be kept for up to 2 years,
  and they are not used for training by default.
- **Models and settings.** `claude-opus-5-5` and `claude-haiku-5-5`, each at effort
  `medium`, with a fixed answer schema: one required true or false for every one of
  agatesim's 13 trainable forms, and for four features (quartz centre, open void, host
  rock or rind, inclusions). No fallback model: the model that answered is recorded and
  must be the one asked. These models take no sampling settings, so an answer cannot be
  reproduced exactly. One call per photo, model and prompt version; the first answer
  stands. Only transport errors are retried. A refusal or a cut-off reply is "no answer"
  and scores as nothing reported.
- **The prompt.** `docs/adr/0021-vision-prompt-v1.txt` (SHA-256 starts fd49ca212cc89498), written from agatesim's registry
  definitions (appearance wording only) and from how the library key combines labels,
  counted before writing: all 26 fortification-waterline photos also carry fortification
  and waterline, and 51 of 56 quartz-geode photos also carry fortification. It gives no
  frequencies. At most three versions; each is committed before its first call, and every
  call records the prompt's SHA-256.
- **Slices.** *Library tuning slice:* specimen groups in a seeded order (seeds 0, 1, 2,
  ...), taken whole until at least 40 photos; the first seed that leaves every form that
  part 1 judged (10 specimens or more) with at least 10 specimens in the rest. *Library
  test slice:* the rest of the 230 tuning-label photos. Prompt versions are compared only
  on the tuning slice and the private training half. The frozen prompt then answers the
  test slice, the friend's 31 and the private sealed half once. The first 5 photos of the
  tuning slice give the measured cost per photo. Drawn before any call: seed 0 passed,
  with 41 photos in the tuning slice and 189 in the test slice.
- **Forms on the library test slice (the main figure).** The amended part 1 rule, per
  model: excess hits; 9999 count-preserving shuffles of whole label lists among specimens
  of equal photo count within the slice (seeds 1 to 9999); p with ties against; alpha
  0.05 split over the k forms with at least 10 specimens in the slice; "works now" at p,
  precision 0.8 and recall 0.5; both readings of unsure, and a verdict stands only when
  both give it. Control: 20 further shuffles (seeds 10001 to 10020) scored as if real; 4
  or more passing anything breaks the rule.
- **Friend's 31 and private 20.** Counts only, forms only. The private key was drafted by
  Claude, so that figure measures agreement with a Claude-drafted key.
- **Features: counts only, no verdicts.** Part 3 showed the feature labels were applied
  without one definition, and the library key marks quartz core on 85 photos but only 36
  of the 56 quartz-geode photos. So the answers are tabled against the library key as
  counts, and the key for features is an owner audit: the first 20 photos of a seeded
  order (seed 0) of the library test slice, drawn before any answer exists, on which the
  owner answers the same four questions without seeing the models' answers. "Polished"
  and the part 1c probe are dropped (owner, 2026-12-03).
- **Beside 1a.** Any comparison with 1a is loose: the photo sets differ (1a is
  cross-validated over all 230; this is a held slice), and the vision model sees up to
  1568 px where today's tool sees 224 px.
- **Records.** Answers are cached in `runs/photo-id-measure/` (gitignored) and never paid
  for twice. This record gives aggregates only for the private set.
- **Grade.** *Verified* as counts for these photos, this prompt and these model versions
  on this date. Appearance only (ADR 0002).

### Vision trial results (2026-12-03)

The rules and prompt v1 were committed (80e2dc9) before the first call. Prompt v1 was
frozen after one look at the tuning slice, with no revision (versions 2 and 3 unused).
Every photo got an answer from the model asked (562 calls: 281 photos, two models). The
whole trial cost 5.52 USD: 0.019 USD a photo on Opus 5.5 (about 3,500 tokens in, 250
out) and 0.0006 USD on Haiku 5.5. Records: `runs/photo-id-measure/vision-answers.jsonl`
and `vision-score-fd49ca212cc89498-test.json` (local).

**Forms on the library test slice (189 photos, never used for the prompt).** k is 8, so
a pass needs p at most 0.0063. No control shuffle passed anything (0 of 20, both models,
both readings). Counts are with unsure read as absent; *verified* as counts.

| Form | Specimens | Opus 5.5: right / reported | found / labelled | verdict | Haiku 5.5: right / reported | found / labelled | verdict |
|---|---|---|---|---|---|---|---|
| fortification | 134 | 160 / 162 | 160 / 165 | works now | 160 / 164 | 160 / 165 | works now |
| waterline | 21 | 18 / 22 | 18 / 26 | works now | 15 / 24 | 15 / 26 | no (0.63) |
| fortification-waterline | 18 | 16 / 21 | 16 / 22 | no (0.76) | 13 / 19 | 13 / 22 | no (0.68) |
| botryoidal | 12 | 10 / 14 | 10 / 14 | no (0.71) | 9 / 16 | 9 / 14 | no (0.56) |
| moss | 30 | 10 / 13 | 10 / 36 | unsettled by unsure (no, 0.77 / partly, 0.85) | 10 / 15 | 10 / 36 | no (0.67) |
| quartz-geode | 34 | 35 / 60 | 35 / 51 | no (0.58) | 36 / 65 | 36 / 51 | no (0.55) |
| eye | 19 | 20 / 35 | 20 / 22 | no (0.57) | 18 / 36 | 18 / 22 | no (0.50) |
| tube | 14 | 6 / 12 | 6 / 16 | no (0.50) | 1 / 1 | 1 / 16 | no (cannot be tested) |

The figure in brackets is the precision that missed the 0.8 floor. Every "no" beat the
shuffles (p 0.0002 or less): real signal below the floor. Tube is the exception: Opus's
sits on the line (p 0.0054 and 0.0068 in the two readings, against 0.0063), and Haiku's
cannot be tested (its one report is on a specimen that cannot move in a shuffle; 25 of
the 189 photos, from three specimens with a unique photo count, cannot). Seam, plume,
shadow, stick and iris have too few specimens to judge.

**Friend's 31 photos (counts).** Opus: fortification 31 of 31 with no false report,
quartz-geode 14 of 14 found with 2 false, eye 5 of 7 with 3 false, moss 1 of 2. Haiku:
fortification 31 of 31, quartz-geode 12 of 14 with 5 false, eye 6 of 7 with 1 false.

**Private sealed half (10 photos, counts; agreement with a Claude-drafted key).** Opus
reported 19 forms, 14 of them in the key, and so found all 14 of the key's form labels
(unsure read as absent). Haiku reported 24, also with all 14 found.

**Features, counts against the library key (189 photos; no verdicts).** Opus: quartz
centre 57 right of 70 reported (74 labelled), open void 35 of 50 (46 labelled), host
rock or rind 21 of 135 (21 labelled), inclusions 12 of 70 (18 labelled). Haiku: 59 of
77, 35 of 61, 20 of 139 and 15 of 120. As expected from part 3, the models report host
rock and inclusions several times more often than the key marks them. The owner's audit
of 20 photos (drawn in advance) is the key for these and is still to be done.

**Beside today's tool, like for like (run after the results; not in the rules).**
Today's tool cross-validated on the same 189 photos (ADR 0067's settings; it trains on
four fifths of them each time, the vision model on none), as right / reported, then
found of labelled:

| Form | Labelled | Today's tool | Opus 5.5 |
|---|---|---|---|
| fortification | 165 | 164 / 173, 164 found | 160 / 162, 160 found |
| waterline | 26 | 15 / 21, 15 found | 18 / 22, 18 found |
| fortification-waterline | 22 | 14 / 16, 14 found | 16 / 21, 16 found |
| botryoidal | 14 | 6 / 6, 6 found | 10 / 14, 10 found |
| moss | 36 | 18 / 28, 18 found | 10 / 13, 10 found |
| quartz-geode | 51 | 22 / 41, 22 found | 35 / 60, 35 found |
| eye | 22 | 7 / 16, 7 found | 20 / 35, 20 found |
| tube | 16 | 3 / 7, 3 found | 6 / 12, 6 found |

On stones neither had seen, the gap is wider. Friend's 31 (part 1b): the tool found 3
of 14 quartz-geode (4 false) and 0 of 7 eye (2 false); Opus 14 of 14 (2 false) and 5 of
7 (3 false). Private 20 (part 3; both halves for Opus; Claude-drafted key): the tool
found 5 of the 13 labels of forms other than fortification, with 2 false; Opus all 13,
with 9 false.

**Model or key? Two counts from the cached answers (post hoc).** Of Opus's 25 "false"
quartz-geode reports, 21 are on photos the key itself marks with the feature "quartz
core". Of the 26 moss photos it missed, it answered "inclusions" on 16. So part of what
scores as error is the key applying quartz-geode and moss by a narrower or different
rule than the prompt's definitions.

What this says, without new verdicts. By the fixed rule Opus passes two forms and
today's tool passed four in 1a, but the counts say more than the verdicts. With one
untuned prompt and no training, Opus finds clearly more than today's tool at about the
same or better precision for quartz-geode, eye, tube and waterline; it trades precision
for finds on fortification-waterline and botryoidal; and it is behind only on moss,
where it is careful but finds few. The lead is largest on stones the tool never trained
on. Most forms still miss the 0.8 precision floor, and some of that is the key. Haiku
5.5, at a thirtieth of the price, passes fortification only and over-reports more. The
test slice is now spent: a revised prompt scored on it would be tuned on it, so a
tuned-prompt figure needs freshly labelled photos.

### The owner's feature audit (2026-12-03)

The owner answered the four feature questions (yes, no or can't tell) on the 20 photos
drawn in advance, with the prompt's definitions and without the models' answers
(`runs/photo-id-measure/vision-audit.json`, local). Counts on the photos where the owner
gave a yes or a no; 20 photos give counts, not rates. *Verified* as counts.

| Question | Owner: yes / no / can't tell | Opus 5.5 agrees | Haiku 5.5 agrees | Old library key agrees |
|---|---|---|---|---|
| quartz centre | 11 / 3 / 6 | 10 of 14 (0 false yes, 4 missed) | 11 of 14 (0 false, 3 missed) | 10 of 14 |
| open void | 5 / 10 / 5 | 13 of 15 (1 false, 1 missed) | 13 of 15 (1 false, 1 missed) | 14 of 15 |
| host rock or rind | 16 / 2 / 2 | 17 of 18 (0 false, 1 missed) | 17 of 18 (0 false, 1 missed) | 8 of 18 |
| inclusions | 2 / 2 / 16 | 4 of 4 | 3 of 4 | 2 of 4 |

- **Host rock or rind:** both models agree with the owner on 17 of 18, where the old key
  agrees on 8 of 18 (it marks 6 of the 20). The "false" reports against the old key were
  the key's omissions, as part 3 suggested.
- **Quartz centre and open void:** the models make no or few false reports; Opus misses
  4 of the owner's 11 quartz centres.
- **Inclusions cannot be scored:** the owner could not tell on 16 of 20 photos, so the
  question as worded is not answerable from a photo, by the owner or by a model (Opus
  said yes on 4 of those 16, Haiku on 11). The owner dropped the general question
  (2026-12-03): the kinds the look-alike needs (moss, plume, tube) are asked as forms.

### Part 2 rules (2026-12-03, fixed before any render is made or read)

These rules amend the part 2 paragraph above (owner, 2026-12-03). The minimum shares, the
caps, N and alpha are assumptions the owner may change.

- **Reader (the amendment).** The vision trial's reader: `claude-opus-5-5` with prompt v1
  unchanged (SHA-256 starts fd49ca212cc89498), the same settings and answer schema, one
  call per image, the first answer stands. Today's tool (the classifier saved on
  2026-10-24) answers the same images as a side column, counts only. Band counts, and
  collecting agatesim's recorded results (the ADR 0011 fit, the rim finder), wait with the
  band work (deferred with the product direction, 2026-11-21).
- **What is sent.** Each stone's whole-face look image as `nodule.varietyrender
  --whole-only` saves it: about 600 px across the stone, with host and rind drawn on; not
  the sparkle view or the backlit slice. It goes through the photos' path (re-encoded in
  memory as JPEG), with no file name and no word that it is a render; the prompt still
  says "a photograph". No photo is involved. The owner approved sending Nodule's renders
  and up to 3 USD for part 2 (2026-12-03); the answers have their own file and the script
  stops at that sum.
- **Stages.**
  0. *Dry run.* The three stored renders that today's code made (source files changed
     only in comments since): `runs/white-plumes/looks/seed3` stone 9, `seed5` stone 1 and
     `looks-floor/seed7` stone 6. They were picked by eye for look sheets, so they test
     the plumbing and are never scored.
  1. *Pilot.* Sheet 100, all 12 stones as drawn. Sheets 0 to 11 shaped the look by eye;
     no sheet from 100 on appears in this project's scripts, run folders or records.
     Counts only.
  2. *Picked stones.* Sheets 101, 102, ... in order. Each stone's key is computed before
     any render. A stone is rendered when its key shows a word that still has fewer than
     10 shown stones (the pilot's count), taken in sheet and stone order, never by eye.
     It stops when every word below has 10, or at 40 picked stones or 30 sheets. Stage 2
     starts only after the owner has seen the pilot. A rule changed after the pilot is an
     amendment, and the pilot's stones then leave the verdict count.
- **The key is what the cut face shows, not the recipe.** A recipe can hold moss, an eye
  or a tube that the cut misses or barely grazes, and this record has already lost two
  results to keys that did not say what the picture shows (part 3's features, the geode
  reports in the vision trial). Each word has a measure: a share of the face's pixels
  inside the stone, read from the same cut the renderer draws
  (`runs/photo-id-measure/part2.py`, `face_key`; local). A word is *shown* when the
  recipe has the feature and the face holds it at or above its minimum. It is *absent*
  only when the recipe has no source for it. Everything between is *marginal* and left
  out of that word's score, as "unsure" was: the look image sees some millimetres into
  the stone, so a feature just under the face may still show. The minimums are
  `effective`, and assumptions; they were set after seeing sheet 100's face shares and
  before any reader's answer.

  | Word | Nodule feature | Measure on the face | Minimum |
  |---|---|---|---|
  | fortification | wall bands | chalcedony laid down after the floor, eye and early stages | 10 % |
  | waterline | floor | chalcedony of the floor stage, with at least 2 level bands (`flat_bands`) | 2 % |
  | fortification_waterline | both | both shown | |
  | quartz_centre | quartz-filled or quartz-lined centre | coarse quartz, early crystals left out | 2 % |
  | quartz_geode | the same, under the prompt's wording | quartz centre and fortification both shown | |
  | open_void | hollow | the largest connected open patch (so open cracks do not count) | 2 % |
  | eye | spherulitic domes | chalcedony of the eye stage | 0.5 % |
  | tube | channel | where the bands arrive a band or more later than in the same stone built without the channel | 0.5 % |
  | moss | moss, or manganese dendrites (the prompt names both) | branched inclusions in a moss stone, or the dendrites' cover | 0.5 % |
  | plume | plumes | branched inclusions in a plume stone | 0.5 % |
  | stick | early wall crystals (blades, needles), white, clear or hollow moulds | crystal-stage silica, or the open moulds | 0.5 % |

  Reading "stick" as Nodule's early crystals is an assumption; a stone with hollow moulds
  and an open crack is marginal for it, since the two cannot be told apart on the cut.
  Quartz centre and quartz-geode share one key by the prompt's own wording; they are one
  question tabled twice. The two new measures were checked on sheet 100 before use: the
  eye stage's mask, drawn over stone 12's preview, lies on separate domes along the wall;
  the tube measure reads 1.3 % on a cut laid across stone 10's tube (bands up to 3.8
  band-widths late) and 0 on that stone's own cut, which the tube does not cross.
- **Words without a key.** Nodule draws no seam, botryoidal surface, shadow or iris;
  reports of these are tabled as counts and not called false (a lobed stone's bands may
  fairly read as botryoidal). The vocabulary has no word for a thunder egg. Every look
  image paints host round the stone, so "host rock or rind" is tabled against whether the
  recipe has a rind, counts only. "Inclusions" stays dropped.
- **Scores and verdicts.** As in the vision trial, per word: reported, right, shown and
  found; excess hits; 9999 shuffles of whole key rows among the stones (seeds 1 to 9999);
  p with ties against; alpha 0.05 split over the words with at least 10 shown stones;
  "works now" at p, precision 0.8 and recall 0.5. Verdicts come only after stage 2.
  Picking raises the rare words' share above the rate at which they are drawn, so the
  precision here is not a rate for stones as drawn.
- **Negative controls.** *Paired:* for each of waterline, quartz centre, open void, eye,
  tube, moss, plume and stick, the first 3 stage-2 stones that show it are rendered again
  with that feature switched off in the recipe (the recipe validated again, so the twin's
  key reads absent by the rule above). Switching a feature off moves the bands, except for a tube, so a
  twin is the same stone drawn without the feature, not the same picture. A word that the
  reader reports on 2 or 3 of its 3 twins gets no verdict: its "yes" does not depend on
  the feature. Twins stay out of the main score. *The rule:* 20 further shuffles (seeds
  10001 to 10020) are each scored as if real; 4 or more passing anything breaks the rule.
- **What a result means.** A miss mixes two things this part cannot separate: the
  reader's error, and a render that does not read as the form. The result is counts, for
  appearance only (ADR 0002). It is not a realism score (deferred), and a pass on renders
  is no evidence about photos: the renders are smaller and cleaner than photos, and the
  host is painted. Nothing here is evidence for a formation mechanism.
- **Costs, measured first.** Drawing sheet 100 took 44 s; building its 12 stones and cuts
  0.6 to 122 s a stone, about 5 minutes in all, under 1 GB. A whole-only render took 161
  to 818 s on the four logged stones, so the pilot is 1.5 to 3 hours on the GPU;
  estimates here have run up to twice too low. The API costs about 2 cents an image:
  about 0.30 USD for the pilot and under 3 USD for all stages.
- **Grade.** *Verified* as counts for these renders, this prompt and this model version on
  this date.

### Part 2 pilot results (2026-12-03)

Stages 0 and 1 are done; the rules above were not changed. These are counts on 12 stones
and carry no verdict.

- **Dry run (stage 0, never scored).** The three stored renders went out and came back
  for 0.03 USD. The images are sent at their own size (603 to 873 px on the long side),
  upright, with no metadata. Today's tool marked nothing "likely" on these three.
- **Pilot (stage 1).** Sheet 100, 12 stones as drawn; look images 603 to 843 px on the
  long side. All 12 calls answered. The key was computed, and its minimums fixed, before
  the first answer. "Reported" counts the shown and absent stones only; marginal stones
  are tabled apart.

  | Word | Shown | Marginal | Absent | Reader reported | Right | Missed | Reported on absent | Tool reported | Tool right |
  |---|---|---|---|---|---|---|---|---|---|
  | fortification | 12 | 0 | 0 | 12 | 12 | 0 | none absent | 4 | 4 |
  | waterline | 2 | 0 | 10 | 2 | 2 | 0 | 0 | 1 | 1 |
  | fortification_waterline | 2 | 0 | 10 | 2 | 2 | 0 | 0 | 1 | 1 |
  | quartz_centre | 5 | 3 | 4 | 3 | 3 | 2 | 0 | no such word | |
  | quartz_geode | 5 | 3 | 4 | 3 | 3 | 2 | 0 | 0 | 0 |
  | open_void | 3 | 1 | 8 | 3 | 2 | 1 | 1 | no such word | |
  | eye | 1 | 0 | 11 | 2 | 1 | 0 | 1 | 1 | 1 |
  | tube | 0 | 2 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
  | moss | 2 | 0 | 10 | 2 | 2 | 0 | 0 | 1 | 1 |
  | plume | 2 | 0 | 10 | 1 | 1 | 1 | 0 | 0 | 0 |
  | stick | 0 | 1 | 11 | 0 | 0 | 0 | 0 | 0 | 0 |

  On the marginal stones the reader said yes to quartz centre on 2 of 3, to open void on
  1 of 1, to tube on 0 of 2 and to stick on 0 of 1. Neither reader reported a seam,
  botryoidal surface, shadow or iris on any stone.
- **Fortification cannot be tested here.** Every stone Nodule draws has wall bands, so no
  stone is absent for the word and a reader that always said "fortification" would score
  the same 12 of 12. It has no twin control either. The same will hold in stage 2, where
  it and the two doubled words (quartz_geode, fortification_waterline) still take a share
  of alpha.
- **Host rock or rind.** The reader reported it on 11 of 12 stones: 7 of the 8 with a
  rind in the recipe and all 4 without. Every look image paints host round the stone, as
  the rules said, so the recipe's rind is not a key for what the picture shows; these
  stay counts.
- **Today's tool.** It marked something "likely" on 5 of 12 stones, 8 reports in all, and
  every report was right by the key. It reported nothing on 7 stones, and nothing for
  quartz-geode or plume.
- **Stones near the minimums.** The minimums were set after seeing these face shares, and
  several stones sit close to them: the hollow is 2.14 % of the face on stone 6 and
  2.05 % on stone 8 (minimum 2 %); stone 6's quartz is 1.98 % (marginal); stone 7's early
  crystals are 0.41 % (minimum 0.5 %, marginal); stone 6's plumes are 0.88 % (minimum
  0.5 %). The one missed open void and the one missed plume are both on stone 6. Both
  tubes are marginal at 0 %: neither crosses its stone's cut.
- **Looked at afterwards, by eye (not part of the counts; the key stays as computed).**
  Stone 1's quartz centre, amethyst in an onyx stone, draws near black like its dark
  bands. Stone 4's quartz centre draws as smooth grey, much like the chalcedony round it.
  Stone 6's small hollow draws as a dark crystal patch, which the reader called a quartz
  centre and not a void. Stone 7's lowest floor layer draws as dark as the background;
  it is bright in the backlit slice, so it is clear silica over the dark backing and not
  a hole, and it is where the reader reported an open void. Stone 11's moss sits in
  ringed sheaths, where the reader also reported an eye. These are leads for the owner's
  eye, not explanations: a miss still mixes the reader's error with how the render
  reads.
- **Owner's decisions after the pilot (2026-12-03).** *Fix the look first.* The leads
  on stones 1 and 7 are looked into and, where they are faults, fixed before stage 2;
  the owner judges each change on a look sheet, by eye and not by the reader's answers,
  so the renders are not tuned to the reader. This is an amendment under the rules
  above: the pilot is repeated on a new unseen sheet once the look is settled, and
  sheet 100's 12 stones leave the verdict count (they have been seen, and they remain
  in this record as counts). No render code changes between that second pilot and the
  end of stage 2. *Tube and stick:* the caps stay; if either word ends below 10 shown
  stones it is reported as counts with no verdict.
- **The two look leads, followed up (2026-12-03 and 12-04; ADR 0019 s.6.12).** Neither
  was a fault of the code: the look approved on 2026-11-18 (sheet 0 stone 11) redraws to
  the same pixels. Stone 1: a tinted quartz-filled centre was drawn perfectly clear, and
  where the cut only grazes it over black bands nothing sends light back. Stone 7: the
  floor's first layer is 6.0 mm high at the deepest point, clear and free of pigment, so the look shows its
  whole depth. The owner chose both changes by eye from probe sheets, before any reader
  saw them: tinted filled centres take a little milk, each stone its own level; a clear,
  pigment-poor floor stretch of 3 mm or more is drawn half as clear. On sheet 100 only
  stones 1 and 7 change. The reader has not been asked about the changed renders, and
  will not be: sheet 100 has left the verdict count.
- **Sheet numbers from here.** The repeat pilot takes sheet 101, all 12 stones as drawn;
  stage 2's picked stones start at sheet 102. Neither sheet has been drawn or built. The
  repeat pilot starts only when the owner calls the look settled.
- **Outlook for stage 2 (arithmetic, not a result).** The eight words that are picked for
  (waterline, quartz centre, open void, eye, tube, moss, plume, stick) hold 15 shown
  stones after the pilot and need 65 more to reach 10 each. The 40-stone cap will
  probably stop the stage first; tube and stick, with no shown stone from three carriers,
  are the likeliest to end below 10 and stay counts.
- **Costs, measured.** The pilot render took 62 to 959 s a stone, 82 minutes in all (the
  estimate was 1.5 to 3 hours). The 12 calls cost 0.14 USD, about 1.1 cents an image;
  part 2 has spent 0.17 of its 3 USD.
- **Grade.** *Verified* as counts for these 12 renders, this prompt and this model
  version on this date. Twelve stones support no rate and no verdict.

### Part 2 repeat pilot results (2026-12-04)

The owner called the look settled on 2026-12-04, with the two look rules above in place.
The repeat pilot ran on sheet 101, all 12 stones as drawn, by the same rules, prompt and
model as the first. These are counts on 12 stones and carry no verdict; they are not
pooled with sheet 100.

- **Order kept.** The key for sheet 101 was computed before any of its stones was
  rendered, and the renders were made before any answer. Look images are 603 to 873 px
  on the long side. All 12 calls answered.

  | Word | Shown | Marginal | Absent | Reader reported | Right | Missed | Reported on absent | Tool reported | Tool right |
  |---|---|---|---|---|---|---|---|---|---|
  | fortification | 12 | 0 | 0 | 11 | 11 | 1 | none absent | 3 | 3 |
  | waterline | 3 | 0 | 9 | 3 | 3 | 0 | 0 | 3 | 3 |
  | fortification_waterline | 3 | 0 | 9 | 3 | 3 | 0 | 0 | 1 | 1 |
  | quartz_centre | 6 | 2 | 4 | 4 | 4 | 2 | 0 | no such word | |
  | quartz_geode | 6 | 2 | 4 | 4 | 4 | 2 | 0 | 0 | 0 |
  | open_void | 4 | 0 | 8 | 1 | 1 | 3 | 0 | no such word | |
  | eye | 0 | 0 | 12 | 0 | 0 | 0 | 0 | 2 | 0 |
  | tube | 1 | 1 | 10 | 1 | 1 | 0 | 0 | 0 | 0 |
  | moss | 2 | 0 | 10 | 0 | 0 | 2 | 0 | 2 | 1 |
  | plume | 0 | 1 | 11 | 0 | 0 | 0 | 0 | 0 | 0 |
  | stick | 1 | 0 | 11 | 0 | 0 | 1 | 0 | 0 | 0 |

  On the marginal stones the reader said yes to quartz centre on 0 of 2, to tube on 0 of
  1 and to plume on 0 of 1. Neither reader reported a seam, botryoidal surface, shadow
  or iris on any stone.
- **Host rock or rind.** The reader reported it on 11 of 12 stones: 9 of the 10 with a
  rind in the recipe, and both thunder eggs, which have none but are painted into host
  like every look image. Counts only, as before.
- **Today's tool.** It marked something "likely" on 9 of 12 stones, 11 reports in all;
  8 were right by the key and 3 were not (an eye on stones 3 and 9, moss on stone 2).
  "Every report right" held on sheet 100 only.
- **The two new look rules did not act on this sheet.** Its four quartz-filled centres
  are all untinted, and none of its three floor stones (4, 11, 12) took a cap. The
  repeat pilot is therefore no test of those two changes.
- **Looked at afterwards, by eye (not part of the counts; the key stays as computed).**
  Three of the four hollows (stones 7, 10, 11) draw as grey crystal patches, and the
  reader called them a quartz centre without an open void. The two missed quartz centres
  (stones 4, 8) are smooth grey fillings, like sheet 100 stone 4. Stone 2's bands are
  0.12 mm and faint; it is the one stone without a fortification report. On stone 1 the
  reader reported the tube and not the moss; the moss hangs in from the wall in strands,
  and one stone cannot tell which of the two the report answers. The early crystals on
  stone 3 and the moss on stone 12 went unreported. Leads, not explanations, as before.
- **A thick clear floor layer still draws as a gap (stone 11).** Its lowest floor layer
  is 5.66 mm high at the cavity's lowest point, with translucency 0.82 and impurity 0.23,
  in a neutral stone. On the look it draws at grey 56, darker than the backdrop (67):
  the look the owner asked to change on sheet 100 stone 7. The rule passed it by because
  its impurity is over the 0.2 limit, which is Claude's assumption and not the owner's
  pick (ADR 0019 s.6.12); the measure itself worked. Stone 12, an iron stone, has 4.6 mm
  of clear floor with impurity 0.30 to 0.55 at its bottom and draws it dark brown
  (31, 18, 7). Counted over the 33 floor stones seen so far (sheets 0 to 11, 100, 101):
  4 hold a clear stretch of 3 mm or more under the pigment limit and are capped; 8 more
  hold one only when pigment is not looked at. Of those 8, three are known on a render:
  one draws light (sheet 100 stone 10, impurity 0.31), these two draw dark. So impurity
  over 0.2 does not by itself keep a thick clear layer from drawing dark. The owner
  settled the look before this sheet existed; whether to reopen it is theirs to decide.
  If it is reopened, sheet 101 leaves the verdict count under the rule above and a third
  pilot is due.
- **Owner's decision (2026-12-04): one last look round.** The owner chose to reopen the
  look for this one rule, saw the plain rule (every clear floor layer of 3 mm or more,
  whatever its pigment) before and after on stones 101/11, 101/12 and 100/10, by eye and
  with no reader answer on the changed renders, and chose it; it is built (ADR 0019
  s.6.12) and the look is called settled again. This is an amendment under the rules
  above: sheet 101's 12 stones leave the verdict count and stay here as counts. The
  owner also accepted a closing rule: from here until stage 2 ends, a new look lead is
  written down and not fixed. The third pilot takes sheet 102, all 12 stones as drawn;
  stage 2's picked stones start at sheet 103. Neither was drawn or built before this
  decision.
- **Costs, measured.** The render took 70 to 1,058 s a stone, 90 minutes in all. The 12
  calls cost 0.14 USD; part 2 has spent 0.31 of its 3 USD.
- **Grade.** *Verified* as counts for these 12 renders, this prompt and this model
  version on this date. Twelve stones support no rate and no verdict.

### Part 2 third pilot results (2026-12-04)

Sheet 102, all 12 stones as drawn, under the look as settled and closed on 2026-12-04;
same rules, prompt and model. Counts on 12 stones, no verdict, not pooled with sheets
100 and 101.

- **Order kept.** Key before any render of the sheet, renders before any answer. Look
  images are 553 to 867 px on the long side. All 12 calls answered.

  | Word | Shown | Marginal | Absent | Reader reported | Right | Missed | Reported on absent | Tool reported | Tool right |
  |---|---|---|---|---|---|---|---|---|---|
  | fortification | 12 | 0 | 0 | 12 | 12 | 0 | none absent | 5 | 5 |
  | waterline | 2 | 0 | 10 | 2 | 2 | 0 | 0 | 0 | 0 |
  | fortification_waterline | 2 | 0 | 10 | 2 | 2 | 0 | 0 | 1 | 1 |
  | quartz_centre | 6 | 2 | 4 | 4 | 4 | 2 | 0 | no such word | |
  | quartz_geode | 6 | 2 | 4 | 4 | 4 | 2 | 0 | 0 | 0 |
  | open_void | 4 | 0 | 8 | 0 | 0 | 4 | 0 | no such word | |
  | eye | 1 | 0 | 11 | 1 | 1 | 0 | 0 | 0 | 0 |
  | tube | 1 | 1 | 10 | 0 | 0 | 1 | 0 | 0 | 0 |
  | moss | 2 | 0 | 10 | 1 | 1 | 1 | 0 | 1 | 0 |
  | plume | 2 | 0 | 10 | 0 | 0 | 2 | 0 | 0 | 0 |
  | stick | 0 | 2 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |

  On the marginal stones the reader said yes to quartz centre on 0 of 2, to tube on 0 of
  1 and to stick on 0 of 2. Neither reader reported a seam, botryoidal surface, shadow
  or iris on any stone.
- **Host rock or rind.** The reader reported it on 11 of 12 stones: all 9 with a rind in
  the recipe and both thunder eggs. Counts only.
- **Today's tool.** Seven reports on 6 stones; 6 were right by the key and 1 was not
  (moss on stone 7, which shows plumes).
- **Both look rules acted on this sheet.** Stones 4 and 9 have amethyst filled centres
  and took milk 0.07 and 0.10; stone 3's lowest floor layer took the cap; stone 12's
  floor has no clear stretch of 3 mm and took none.
- **Looked at afterwards, by eye, and written down only** (the look is closed until
  stage 2 ends; the key stays as computed). All four hollows (stones 2, 6, 10, 12) draw
  as grey crystal patches, and the reader called each a quartz centre without an open
  void; with sheet 101 that is 7 of 8 hollows read so. The two missed quartz centres are
  a smooth lilac-grey filling (stone 4) and a white one (stone 11, milk 0.85). Stone 7's
  plumes draw as small brown clumps at the wall, and its tube went unreported like its
  plumes. Stone 12's moss was reported, stone 10's was not.
- **Outlook for stage 2 (arithmetic, not a result).** Sheet 102 is the first sheet in
  the verdict count. It gives the eight picked words 18 shown stones (waterline 2,
  quartz centre 6, open void 4, eye 1, tube 1, moss 2, plume 2, stick 0); 62 more are
  needed to reach 10 each, so the 40-stone cap will probably stop the stage first.
- **How the stage 2 rules read from here** (fixed before any key of sheet 103 exists).
  Sheet 102 stands where the rules say "the pilot": its shown stones count toward each
  word's 10. Its 12 stones are not picked stones and do not count toward the 40-stone
  cap. Picking starts at sheet 103, and the paired twins come from picked stones only.
- **Stage 2's render time, estimated again.** Over the three pilot sheets the 26 stones
  that show a picked word took 662 s on average (median 379 s, longest 3,128 s); the 10
  others took 164 s. Forty picked stones and up to 24 twins at those means are 8.5 to
  12 hours on the GPU. The last estimate ran 1.6 times low, so up to 19 hours is
  possible.
- **Costs, measured.** The render took 82 to 3,128 s a stone, 148 minutes in all, where
  1.5 hours was estimated. The 12 calls cost 0.14 USD; part 2 has spent 0.45 of its
  3 USD.
- **Grade.** *Verified* as counts for these 12 renders, this prompt and this model
  version on this date. Twelve stones support no rate and no verdict.

### Part 2 stopped at the counts (2026-12-05)

The owner paused part 2 after the third pilot (2026-12-04) and stopped it on 2026-12-05.
The choice offered was: stop at the counts, run stage 2 (8.5 to 12 GPU hours, up to 19,
and about 0.8 USD), or stay paused.

- **Not run.** Stage 2: no key of sheet 103 was computed, no stone was picked, no twin
  was rendered and no shuffle was scored. Neither negative control ran (the paired
  twins, the 20 further shuffles).
- **What stands.** The three pilots' tables above, each as counts for its own 12 renders.
  They are not pooled: each sheet was drawn under a different look. No word has a
  verdict, a rate, a precision or a recall, and none is called "works now" or not. The
  eye's notes under each table stay leads, not results.
- **The closing rule ends with part 2.** The look is no longer closed by this record.
  The leads written down under sheets 101 and 102 (hollows drawn as grey crystal
  patches, the smooth lilac-grey and the white filled centres, plumes drawn as small
  clumps at the wall) are open again. They are judged by the owner's eye on look sheets,
  as before, and never by a reader's answers.
- **If the read-back is taken up again.** It starts as a new run under the rules above,
  on sheets no one has seen (103 on). Once the look changes, sheet 102's stones leave
  the verdict count as 100's and 101's did.
- **Costs.** Part 2 spent 0.45 of its 3 USD and about 5.3 hours of GPU time on the three
  sheets (82, 90 and 148 minutes). The rest of the 3 USD is unspent.
- **Grade.** Unchanged: *verified* as counts for those renders, that prompt and that
  model version on those dates.

## Consequences

- A one-page summary goes to the owner: which parts of ID and look-alikes work now, which
  work partly, and which need building. The plan follows, with an options record on
  platforms, where the app lives and signing. (Written 2026-12-05:
  [the summary](../photo-id-summary-2026-12.md).)
- Nodule's own features have no real-photo key, except its eye labels (C5 rind, C22
  fracture traces). Helpers proposed those labels, so a score against them is agreement,
  not accuracy.
