"""A drawn stone as a colour volume for the app's 3D cut view (ADR 0024 s.7, ADR 0026).

A stack of stand-in preview slices (`nodule.sheet.preview_rgb`), parallel to the
recipe's own cut, so the viewer's default cut is the recipe's face. The stack is
cropped to the stone plus a two-voxel margin; y runs up, z along the cut's normal.
  rgba  uint8 (nz, ny, nx, 4): stand-in sRGB; alpha a softened inside mask (0.5 on the
        surface)
  t     uint8 (nz, ny, nx): translucency x 255 (0 outside)
The colours are the stand-in's, not the Monte Carlo render's (ADR 0018, ADR 0019).

One copy of this code serves the desktop tool (app/prototype/tools/build_volume.py) and
the browser's stone maker (web/src/maker/app_stone.py), so a stone's volume is the same
bytes in both. Slices are independent of each other, so they may be cut in any order:
`spread_order` cuts them spread over the stone first, which makes the time per slice
so far a fair forecast of the rest from the first few on (each slice's cost depends on
how much stone it crosses).
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass, replace

import numpy as np
from agatesim.grid import FloatArray
from agatesim.volume.slicing import Plane
from numpy.typing import NDArray

from nodule._scipy import blur, nearest_true_index
from nodule.eggball import Ball
from nodule.sheet import preview_rgb
from nodule.specimen import Specimen
from nodule.variety.recipe import StoneRecipe

VOXELS = 192  # voxels across the stone's longest side (the cabinet's volumes)


@dataclass(frozen=True)
class StackPlan:
    """Where the slices lie: the recipe's cut plane, the voxel size (mm) and the slice
    offsets k (slice k lies k voxels along the plane's normal from the recipe's cut)."""

    plane: Plane
    h: float
    ks: NDArray[np.float64]
    ball: Ball | None = None  # a thunder egg's host ball (ADR 0027): its slices take it
    pad: float = 0.0  # the slices' window pad (mm), widening the star's box to the ball's

    @property
    def n(self) -> int:
        return len(self.ks)


def plan(spec: Specimen, rec: StoneRecipe, n: int = VOXELS, ball: Ball | None = None) -> StackPlan:
    """The slices through the whole stone, `n` voxels across its longest side; a thunder
    egg drawn with its ball, through the whole ball, `n` voxels across its diameter
    (`ball`: the stone's ball if already made, else made here)."""
    if ball is None and rec.ball is not None:
        ball = Ball(spec.volume.solid, rec.ball, spec.max_slip_mm)
    plane = spec.plane(rec.cut)
    lo, hi = (np.asarray(a, float) for a in spec.volume.solid.bounds())
    h = float(np.max(hi - lo)) / n
    pad = 0.0
    if ball is not None:
        lo, hi = ball.bounds()
        h = 2 * ball.R / n
        pad = ball.pad_mm(spec.volume.solid, plane)
    corners = np.array(
        [[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    )
    along = np.asarray((corners - plane.origin) @ plane.normal, dtype=np.float64)
    ks = np.arange(np.floor(along.min() / h) - 1, np.ceil(along.max() / h) + 2, dtype=np.float64)
    return StackPlan(plane, h, ks, ball, pad)


@dataclass
class Slice:
    rgba: NDArray[np.uint8]  # (ny, nx, 4), rows bottom to top
    t: NDArray[np.uint8]  # (ny, nx)
    s: FloatArray  # the plane's s axis (mm)
    tt: FloatArray  # the plane's t axis (mm)


def cut_slice(spec: Specimen, rec: StoneRecipe, p: StackPlan, i: int) -> Slice:
    """Slice i of the plan (0 .. p.n - 1). A thunder egg's slice (ADR 0027 s.5, the owner's
    option B): the stone evaluated only near the star, the ball's look drawn only where
    its edge can show, no rhyolite grains (a grain is a voxel or two); the occupied mask
    is the ball (its soft edge at half cover)."""
    plane = replace(p.plane, origin=p.plane.origin + p.ks[i] * p.h * p.plane.normal)
    if p.ball is None:
        cut = spec.cut(plane, p.h)
        rgb = preview_rgb(cut, rec)[::-1]  # rows bottom to top: y up
        occupied = cut.inside
    else:
        cut = spec.cut(plane, p.h, pad_mm=p.pad, only=p.ball.near_star)
        pic, cover = p.ball.dress(cut, preview_rgb(cut, rec), rec.seed, grains=False)
        rgb, occupied = pic[::-1], cover[::-1] >= 128
    inside = cut.inside
    rgba = np.dstack([rgb, (occupied * 255).astype(np.uint8)])
    tr = np.nan_to_num(cut.fields.translucency, nan=0.0)
    trans = (np.clip(tr, 0, 1) * 255 * inside).astype(np.uint8)
    return Slice(rgba, trans, cut.s, cut.t)


def spread_order(n: int) -> list[int]:
    """0 .. n-1 in an order that samples the whole stack evenly from the start (the
    golden-ratio sequence): the middle first, then ever finer between."""
    g = (np.sqrt(5.0) - 1.0) / 2.0
    keys = [((0.5 + j * g) % 1.0) for j in range(n)]
    seen: set[int] = set()
    order: list[int] = []
    for u in keys:
        i = min(n - 1, int(u * n))
        while i in seen:  # the nearest free slice (rare collisions)
            i = (i + 1) % n
        seen.add(i)
        order.append(i)
    return order


def smooth_alpha(vol: NDArray[np.uint8]) -> None:
    """Alpha as a softened inside mask (0.5 on the surface), so the viewer's surface and
    its normals are smooth rather than voxel steps. In place."""
    inside = vol[..., 3] > 127
    # outside voxels take the nearest inside colour, so filtering at the rim adds no black
    idx = nearest_true_index(inside)
    vol[..., :3] = vol[idx[0], idx[1], idx[2], :3]
    a = blur(inside.astype(np.float32), 1.1)
    vol[..., 3] = np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)


@dataclass
class Stack:
    rgba: NDArray[np.uint8]  # (nz, ny, nx, 4)
    t: NDArray[np.uint8]  # (nz, ny, nx)
    voxel_mm: float
    cut_index: int  # where the recipe's own cut (k = 0) sits in the cropped stack
    s0: float  # the plane coordinates (mm) of the cropped stack's first voxel centres
    t0: float

    @property
    def dims(self) -> list[int]:
        nz, ny, nx = self.t.shape
        return [int(nx), int(ny), int(nz)]


def assemble(p: StackPlan, slices: Sequence[Slice]) -> Stack:
    """The slices (in plan order) as one cropped, smoothed stack."""
    vol = np.stack([s.rgba for s in slices])
    tv = np.stack([s.t for s in slices])
    occ = vol[..., 3] > 0
    idx = [np.nonzero(occ.any(axis=tuple(a for a in range(3) if a != ax)))[0] for ax in range(3)]
    sl = tuple(slice(max(0, int(i.min()) - 2), int(i.max()) + 3) for i in idx)
    vol, tv = np.ascontiguousarray(vol[sl]), np.ascontiguousarray(tv[sl])
    vol[vol[..., 3] == 0, :3] = 0
    smooth_alpha(vol)
    s_ax, t_ax = slices[-1].s, slices[-1].tt  # as the tool always took them (the last slice)
    k0 = int(-p.ks[0]) - (sl[0].start or 0)
    return Stack(vol, tv, p.h, k0, float(s_ax[sl[2].start]), float(t_ax[sl[1].start]))


def saw_plane(spec: Specimen, rec: StoneRecipe, offset_mm: float = 0.0) -> Plane:
    """The recipe's cut plane moved `offset_mm` along its normal: where the 3D view's saw
    stands `offset_mm` from the recipe's cut (0: the recipe's own plane, untouched). The
    volume's slice i lies at offset (i - cut_index) x voxel_mm."""
    plane = spec.plane(rec.cut)
    if not offset_mm:
        return plane
    return replace(plane, origin=plane.origin + offset_mm * plane.normal)


def window_map(
    s0: float, t0: float, h: float, nx: int, ny: int, s: FloatArray, t: FloatArray
) -> list[float]:
    """Texture coordinates of a volume (x, y in [0, 1]; first voxel centres at plane
    coordinates s0, t0; voxel h; nx by ny voxels) to those of a face picture whose pixel
    centres lie at the plane coordinates `s` (u, right) and `t` (v, up):
    u = a_s x + b_s, v = a_t y + b_t, as [a_s, b_s, a_t, b_t]. A window parallel to the
    volume's slices has the same map wherever it lies along their normal."""
    hr = float(s[1] - s[0])
    out: list[float] = []
    for v0, n, r in ((s0, nx, s), (t0, ny, t)):
        span = len(r) * hr
        out += [n * h / span, (v0 - 0.5 * h - r[0] + 0.5 * hr) / span]
    return out


def build_stack(
    spec: Specimen,
    rec: StoneRecipe,
    n: int = VOXELS,
    on_slice: Callable[[int, int], None] | None = None,
    order: Sequence[int] | None = None,
) -> Stack:
    """The whole volume. `on_slice(done, total)` after each slice; `order` the order to
    cut them in (default spread_order: the result does not depend on it)."""
    p = plan(spec, rec, n)
    got: list[Slice | None] = [None] * p.n
    for done, i in enumerate(order if order is not None else spread_order(p.n), 1):
        got[i] = cut_slice(spec, rec, p, i)
        if on_slice is not None:
            on_slice(done, p.n)
    if any(s is None for s in got):
        raise ValueError("the order must name every slice once")
    return assemble(p, [s for s in got if s is not None])
