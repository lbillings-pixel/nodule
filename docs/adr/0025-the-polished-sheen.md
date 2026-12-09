# 25. The polished face's sheen

- Status: **accepted** (owner, 2026-12-07, pick B of the look sheet). Built the same day.
- Date: 2026-12-07
- Builds on: [ADR 0019](0019-rendering-the-variety-layers.md) s.6 (renders drop the face's glare),
  [ADR 0020](0020-the-cut-face-stays-polished.md) (the face stays polished, no finish setting), [ADR 0023](0023-new-stone-types.md)
  (cement and sand of fragment stones), [ADR 0024](0024-feature-freeze-and-the-app.md) (the app)

## Context

The owner found every cut face matte and drab, in renders as in previews, and the
jaspers worst: "simple flat colour fills". They asked for a shiny, polished look on
agate, jasper and chalcedony. Breccia's quartz veins (its cement), a puddingstone's
matrix and the host rock should stay flat, to set the polish off. A toggle was
acceptable, and so was leaving it off on phones, if it cost much.

The renders already leave out the face's mirror reflection (ADR 0019 s.6). A dome
mirrored in a flat face lies evenly over all of it, as a veil, which washed the stones
out, and the owner rejected that. A real polished face reads as polished because it
mirrors a *structured* room: a bright softbox or window over part of the face, and
dark elsewhere, where the colour stays deep.

## The look sheet (runs/polish-look/look-polish.png)

Four cabinet stones (banded jasper, brecciated jasper with white cement, flint
puddingstone, an agate in host rock), four columns:
- A: now;
- B: a soft sheen, one softbox's reflection over the upper left;
- C: a window glint, a crisp barred rectangle;
- D: both.

Each was drawn by adding the reflection in linear light over the finished render, on
the polished parts only. The cement and sand took a faint even glow, and the host
nothing.

**Owner's pick:** B, "looks best overall", on all cut faces. The window glint only
where the face moves or rotates: in still pictures it can hide surface detail.

## Decision

- `nodule.polish` adds the sheen to a finished picture, in linear light, as a
  renderer adds a face's specular part.
  - **Polished:** the stone's chalcedony and quartz, and the inclusions they hold.
  - **Matte:** cement and sand, read from the fragment layer (`stone_masks`). They
    get a faint even lift and a broad dim glow.
  - **Neither:** host, rind, hollows.
  - The patch lies in the picture's own frame. All parameters are `effective`, the
    owner's pick by eye. Appearance only (ADR 0002).
- **Renders** (`varietyrender.views`): `-look.png` carries the sheen. Saved beside it:
  `-look-plain.png` (no sheen) and `-polish.png` (masks: 255 polished, 128 matte). The
  sparkle view takes the sheen too; the backlit slice never does. The photo-compare
  settings are untouched.
- **App stills:** stones made in the browser (`app_stone.make`) and the cabinet
  (`build_gallery.py`, masks for older renders from `polish_masks.py`) get the sheen
  over the cut-out's own frame. The harness's `png` stays without it, so the browser =
  native checks are unchanged.
- **The 3D view** moves its own sheen over the plain face, from the masks. (It showed
  the window glint while the face moved, until the owner removed it on 2026-12-09:
  see below.)
- **Cost:** 0.07-0.09 s natively on a 512-pixel face (the rough glow is blurred on an
  8x coarser grid, within 0.0003 of the full blur). No toggle is needed for cost.

## Consequences

- This supersedes ADR 0020's closure on the shine alone. Saw marks and polishing
  relief stay closed.
- **Same stones:** the stone's own pixels sit unchanged under the sheen, and the plain
  look is kept.
- **Limit:** the patch sits at the same place in every picture's frame. A stone cut
  into an odd shape may have little of its face under it.
- **Limit:** off the recipe's own cut, the 3D view's volume knows no phase, so the
  cement there shines (noted in the shader).

## Addendum, 2026-12-09: no window glint

The owner, after the release blockers' fixes (the hero's idle sway kept the glint on
most of the time): "Let's lose the window glint on the stones." The 3D view's studio
now holds the softbox alone, on the home page and the stone page alike; the glint's
level code (`web/src/gl/glint.ts`) and its test are gone. The stills never had a window,
so no picture changes. The softbox sheen, the matte glow and the masks are unchanged.
