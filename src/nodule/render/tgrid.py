"""The cached growth-time grid under a cut face (ADR 0007 section 1, choice 7c).

The grid lies in RESTORED (pre-fracture) coordinates, in the cut plane's frame:
point = origin + s u + t v - w n, with w the depth below the face (w > 0 inside
the slab). It holds agatesim's smooth growth time `Fields.t_smooth` (agatesim
ADR 0076 section 6), NaN outside the stone and in tubes. The renderer maps a
present point back through the fractures and reads t here by trilinear
interpolation; the stone and tube edges are tested exactly (scene.cuh), so the
NaN cells are filled outward first (`fill_nan`) to define t up to those edges.
An open cavity's nodes (`void`) take the growth time of the nearest filled node, its
lining's, so the camera reads the lining's material there under the void's stand-in
absorption (`fill_void`; ADR 0019 A1).

Axes sit at integer multiples of the spacing in plane coordinates (as
`Specimen.window`), so grids at different spacings share nodes. Known error
(notes/n2-proto/RESULTS.md, 0.2 mm): |dt| p50 0.0016, p99 0.037, max 0.21
band periods; the tail is band corners where fronts from different wall lobes
meet, rounded within about one cell [inference].

Cost (n2-slice, 0.2 mm, 10 mm deep): 4.6 M points, 18 MB float32, fill
~9 s (~2 s per million points, CPU). 0.1 mm is ~36 M points, ~75 s: over the
30 s flag.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING

import numpy as np
from agatesim import _scipy as agatesim_scipy  # pyright: ignore[reportPrivateUsage]
from agatesim import progress
from agatesim.grid import FloatArray
from agatesim.volume.slicing import Plane
from agatesim.volume.solids import SphereUnion
from numpy.typing import NDArray

from nodule.render.record import BandRecord, void_points
from nodule.specimen import Specimen

if TYPE_CHECKING:
    from nodule.render.materials import OpticsTable

VOID_PAD = 3  # nodes around a void's box searched for its lining (`fill_void`)
CHUNK_POINTS = 500_000  # points per evaluation call; bounds peak memory
FILL_SECONDS_PER_MPOINT = 2.1  # measured 2026-11-01 (n2-slice, RTX 4070 PC, CPU fill)

F32 = NDArray[np.float32]


Window = tuple[tuple[float, float], tuple[float, float]]  # (s0, s1), (t0, t1) in mm


def grid_axes(
    specimen: Specimen,
    plane: Plane,
    spacing_mm: float,
    depth_mm: float,
    window: Window | None = None,
) -> tuple[FloatArray, FloatArray, FloatArray]:
    """(s, t, w) node coordinates (mm): the cut window padded by total slip + h
    (`Specimen.window`), or the given part of the plane padded likewise (a close-up),
    and depths from -pad to depth + pad."""
    if not (spacing_mm > 0 and depth_mm > 0):
        raise ValueError("spacing_mm and depth_mm must be positive")
    pad = specimen.max_slip_mm + spacing_mm
    if window is None:
        s, t = specimen.window(plane, spacing_mm)
    else:
        s, t = (
            np.arange(math.floor((lo - pad) / spacing_mm), math.ceil((hi + pad) / spacing_mm) + 1)
            * spacing_mm
            for lo, hi in window
        )
    k0, k1 = math.floor(-pad / spacing_mm), math.ceil((depth_mm + pad) / spacing_mm)
    return s, t, np.arange(k0, k1 + 1) * spacing_mm


def fill_cost(
    specimen: Specimen, plane: Plane, spacing_mm: float, depth_mm: float
) -> tuple[int, float, float]:
    """(points, estimated fill seconds, float32 megabytes) before filling, to flag
    fills over ~30 s (CLAUDE.md)."""
    s, t, w = grid_axes(specimen, plane, spacing_mm, depth_mm)
    n = len(s) * len(t) * len(w)
    return n, n / 1e6 * FILL_SECONDS_PER_MPOINT, n * 4 / 1e6


def to_world(plane: Plane, s: FloatArray, t: FloatArray, w: FloatArray) -> FloatArray:
    """World points (n, 3) at plane coordinates s, t and depth w (each (n,))."""
    return (
        plane.origin
        + np.asarray(s)[:, None] * plane.u
        + np.asarray(t)[:, None] * plane.v
        - np.asarray(w)[:, None] * plane.normal
    )


def to_plane(plane: Plane, points: FloatArray) -> tuple[FloatArray, FloatArray, FloatArray]:
    """Inverse of `to_world`: (s, t, w) of world points (n, 3)."""
    rel = points - plane.origin
    return rel @ plane.u, rel @ plane.v, -(rel @ plane.normal)


@dataclass(frozen=True)
class GrowthGrid:
    plane: Plane
    s: FloatArray  # (ns,) mm along plane.u
    t: FloatArray  # (nt,) mm along plane.v
    w: FloatArray  # (nw,) mm depth below the face
    values: F32  # (nw, nt, ns) t_smooth; NaN outside the stone and in tubes
    bands: BandRecord | None = None  # what fills each growth step, from the same nodes
    # The solid's signed level (> 0 inside, near the signed distance at the wall) at the
    # nodes, for outlines the GPU cannot test exactly (all but sphere unions; ADR 0019)
    level: F32 | None = None
    # The layers' added absorption (3, nw, nt, ns), baked in the same pass when the fill
    # is given optics (`nodule.render.layerbake`); None: not baked or no layers
    absorb: F32 | None = None
    # Nodes in an open cavity or hollow crystal (ADR 0019 A1); None: the grid has none
    void: NDArray[np.bool_] | None = None
    # Each node's share of its bake sub-points inside a plume or moss strand (nw, nt, ns),
    # baked when the optics ask for white opal (ADR 0019 s.13, `nodule.render.whiteopal`)
    cover: F32 | None = None
    # Each node's fade (0..1, nw, nt, ns), the mean of its bake sub-points' fade, baked
    # when the optics ask for a banded jasper's fade (ADR 0023, `nodule.render.layerbake`)
    fade: F32 | None = None
    # Each node's share of a filled centre's milky crystal row (0..1, nw, nt, ns), when the
    # optics ask for the crystals' texture (`nodule.render.crystaltexture`, a probe); None
    # otherwise or without milk
    crystal: F32 | None = None
    # Every node is filled down to this depth (slip pad aside); below it only the nodes a
    # `keep` test chose (under a hollow drawn as air, ADR 0019 s.6.12 step 4), the rest NaN
    full_depth_mm: float = math.inf

    @property
    def spacing_mm(self) -> float:
        return float(self.s[1] - self.s[0])

    @classmethod
    def fill(
        cls,
        specimen: Specimen,
        plane: Plane,
        spacing_mm: float,
        depth_mm: float,
        window: Window | None = None,
        optics: OpticsTable | None = None,
        deep_mm: float | None = None,
        keep: Callable[[FloatArray], NDArray[np.bool_]] | None = None,
    ) -> GrowthGrid:
        """Evaluate agatesim at every node (CPU; ~2 s per million points), keeping
        what fills each growth step (`bands`) for the materials table. With `deep_mm`
        (> depth_mm) the grid reaches that deep, but below depth_mm's nodes only where
        `keep` (world points) is True; the rest stay NaN (`full_depth_mm`)."""
        deep = deep_mm is not None and deep_mm > depth_mm
        if deep and keep is None:
            raise ValueError("a deeper grid needs the keep test for its lower nodes")
        reach = deep_mm if deep_mm is not None and deep else depth_mm
        s, t, w = grid_axes(specimen, plane, spacing_mm, reach, window)
        shape = (len(w), len(t), len(s))
        n = math.prod(shape)
        # nodes [0, full) are the grid depth_mm alone would have (same axes, w a prefix)
        full = n if not deep else len(grid_axes(specimen, plane, spacing_mm, depth_mm, window)[2])
        full = full if not deep else full * len(t) * len(s)
        out = np.full(n, np.nan, np.float32)
        solid = specimen.volume.solid
        level = None if isinstance(solid, SphereUnion) else np.full(n, np.nan, np.float32)
        bake = None
        if optics is not None and specimen.layers is not None:
            from nodule.render.layerbake import Baker  # imports this module

            bake = Baker.of(specimen, optics, spacing_mm, n)
        # each node's crystal, for a filled centre's texture (a probe; off by default)
        grain = None if optics is None or not optics.crystal_texture else np.full(n, -1, np.int32)
        bands = BandRecord.empty()
        void = np.zeros(n, bool)
        for a in range(0, n, CHUNK_POINTS):
            progress.report(a / n, "filling the growth-time grid")
            idx = np.arange(a, min(a + CHUNK_POINTS, n))
            k, j, i = np.unravel_index(idx, shape)
            p = to_world(plane, s[i], t[j], w[k])
            if a + len(idx) > full and keep is not None:  # below the full part: kept nodes only
                chosen = (idx < full) | keep(p)
                idx, p = idx[chosen], p[chosen]
                if not len(idx):
                    continue
            raw, inside = specimen.restored_fields(p)  # any warp
            f = specimen.per_step(raw)  # one material per step: no halos; layers' per-step part
            if f.t_smooth is None:
                raise ValueError("the model gives no smooth growth time (agatesim ADR 0076 s. 6)")
            out[idx] = f.t_smooth
            if level is not None:
                level[idx] = solid.level(p)
            bands = bands.merge(BandRecord.of(f, inside))
            void[idx] = void_points(f, inside)
            if bake is not None:
                bake.chunk(idx, p, raw, f, inside)
            if grain is not None:
                grain[idx] = np.where(inside, raw.grain, -1)
        progress.report(1.0, "filling the growth-time grid")
        lv = None if level is None else level.reshape(shape)
        absorb = None if bake is None else bake.out.reshape(3, *shape)
        cover = None if bake is None or bake.cover is None else bake.cover.reshape(shape)
        fade = None if bake is None or bake.fade is None else bake.fade.reshape(shape)
        crystal = None
        if grain is not None and optics is not None:
            from nodule.render import crystaltexture as ct

            g = grain.reshape(shape)
            centre, u = ct.centre_depth(out.reshape(shape), g, bands, optics.milk_from)
            if centre.any() and optics.milk_mus > 0:
                crystal = ct.milk_share(centre, u, g)
            if centre.any() and absorb is not None:
                absorb += ct.tint_gain(centre, u, g, optics.quartz_tint_mua)
        return cls(
            plane=plane,
            s=s,
            t=t,
            w=w,
            values=out.reshape(shape),
            bands=bands,
            level=lv,
            absorb=absorb,
            void=void.reshape(shape) if void.any() else None,
            full_depth_mm=depth_mm if deep else math.inf,
            cover=cover,
            fade=fade,
            crystal=crystal,
        )

    def filled(self, passes: int = 3, linear: bool = True) -> F32:
        g = self.values if self.void is None else fill_void(self.values, self.void)
        return fill_nan(g, passes=passes, linear=linear)

    def lookup(self, restored: FloatArray, values: F32 | None = None) -> FloatArray:
        """Trilinear t at RESTORED world points (n, 3) on the CPU; NaN where any
        corner is NaN or the point is off the grid. A check on the GPU lookup."""
        g = self.values if values is None else values
        ps, pt, pw = to_plane(self.plane, restored)
        h = self.spacing_mm
        f = np.stack([(pw - self.w[0]) / h, (pt - self.t[0]) / h, (ps - self.s[0]) / h])
        i0 = np.floor(f).astype(np.intp)
        a = f - i0
        out = np.zeros(len(restored))
        off = np.zeros(len(restored), dtype=bool)
        for axis, size in enumerate(g.shape):
            off |= (i0[axis] < 0) | (i0[axis] >= size - 1)
        i0 = np.where(off, 0, i0)
        for dk in (0, 1):
            for dj in (0, 1):
                for di in (0, 1):
                    wt = (
                        (a[0] if dk else 1 - a[0])
                        * (a[1] if dj else 1 - a[1])
                        * (a[2] if di else 1 - a[2])
                    )
                    out += wt * g[i0[0] + dk, i0[1] + dj, i0[2] + di]
        return np.where(off, np.nan, out)


def _shift(g: F32, axis: int, k: int) -> F32:
    """g shifted so out[i] = g[i - k] along axis, NaN where that falls off the grid."""
    r = np.roll(g, k, axis=axis)
    idx: list[slice] = [slice(None)] * 3
    idx[axis] = slice(0, k) if k > 0 else slice(k, None)
    r[tuple(idx)] = np.nan
    return r


def fill_void(grid: F32, void: NDArray[np.bool_]) -> F32:
    """`grid` with each void node given the value of the nearest node that has one
    (Euclidean, on the nodes): the cavity's lining. Worked in the void's bounding box
    widened by VOID_PAD nodes, so it costs the cavity's size, not the grid's; the
    lining surrounds the void, so the nearest filled node lies within that box."""
    g = grid.astype(np.float32, copy=True)
    idx = np.nonzero(void)
    box = tuple(
        slice(max(int(i.min()) - VOID_PAD, 0), min(int(i.max()) + VOID_PAD + 1, n))
        for i, n in zip(idx, void.shape, strict=True)
    )
    sub = g[box]
    missing = np.isnan(sub)
    if missing.all():
        raise ValueError("a void with no filled node near it")
    near = agatesim_scipy.nearest_true_indices(~missing)  # works in 3D as in 2D
    take = void[box]
    sub[take] = sub[tuple(k[take] for k in near)]
    return g


def fill_nan(grid: F32, passes: int = 3, linear: bool = True) -> F32:
    """Extend valid t into NaN cells, `passes` cell layers deep; NaN left after
    that becomes 0. Each NaN cell takes the mean over the 6 axis directions of the
    linear extrapolation 2 v1 - v2 from its two nearest cells in that direction
    (v1 alone where v2 is missing). Exact for linear t, so the error near an edge
    is ~h^2. `linear=False` (plain averaging) is the negative control: edge error
    max 0.41 band periods against 0.086 (RESULTS.md part 2b)."""
    g = grid.astype(np.float32, copy=True)
    for _ in range(passes):
        bad = np.isnan(g)
        if not bad.any():
            break
        tot = np.zeros_like(g)
        cnt = np.zeros_like(g)
        for axis in range(3):
            for sh in (1, -1):
                v1, v2 = _shift(g, axis, sh), _shift(g, axis, 2 * sh)
                est = v1 if not linear else np.where(np.isnan(v2), v1, 2 * v1 - v2)
                ok = ~np.isnan(est)
                tot[ok] += est[ok]
                cnt[ok] += 1
        upd = bad & (cnt > 0)
        g[upd] = tot[upd] / cnt[upd]
    return np.nan_to_num(g, nan=0.0)
