"""The layers' place-to-place part, baked as absorption on the growth-time grid (ADR 0019).

Nodule's quick layers (`nodule.variety.VarietyLayers`: mottle, rim stain, crack
stains and fills, dust) vary along a band, so a growth step's record cannot hold them.
Their per-step part (white bands thinning inward, quartz low in iron) goes in the
record (`Specimen.step_fields`); the rest is baked here once per cut, as the extra
absorption (mm^-1, three channels) it gives at each node of the cut's growth-time grid,
which the camera adds to each sample's own (`camera.cu` matid, trilinear).

Absorption, not impurity, is averaged: the optics give iron pigments no absorption
below an impurity floor (ADR 0014 4l), so averaging a thin dust line's impurity over a
cell would drop it under the floor and lose it. Nodes the layers touch (read with area
coverage at the grid's spacing) are sampled at SUB^3 sub-points with the layers at the
sub-point spacing, and their absorption gains averaged; other nodes gain nothing.

Plumes (ADR 0018 s.13) are baked the same way. A plume point renders as the nearest
step's chalcedony (`record.plume_points`) and gains its mineral's absorption: agatesim's
tint (0 green Fe-silicate, 0.5 red-brown Fe oxide, 1 black Mn oxide) read through
PLUME_STOPS, the pigment mixes at the stops of `nodule.plumes.INCLUSION_RAMP`, each scaled
so its strongest channel absorbs PLUME_MUA. A plume's clear halo (agatesim ADR 0079) is
lost colour: the band's own absorption minus the halo's (`Specimen.per_step` gives the
grid the band's values; `Specimen.placed` the halo's).

A banded jasper's fading bands (ADR 0023 "Built 2026-12-07") also scatter by place: with
the fade in the optics (`OpticsTable.fades`) the bake keeps each node's fade, the mean
over its SUB^3 sub-points of `VarietyLayers.fade_share` (w on a red step, 1 on another
step past its ragged threshold, else 0: the rule `VarietyLayers.faded` colours by), and
the camera gives a stone sample the faded jasper's scattering with that probability,
its absorption unchanged (`Flag.PLACE_ROW_SCATTER_ONLY`). So the red bands' light and
dark striping, which is scattering, evens out where their colour does. Nodes whose
centre has no fade (w = 0) keep none, so a fade starting within a node of it is lost
there (w is smooth over millimetres); the absorption gain stays on the nodes the layers
touch, as without the fade.

Limits (ADR 0019): scattering is not baked otherwise, so a clear-filled crack trace is
clearer in colour but not in haze, a halo loses its band's colour but not its milkiness,
and a plume scatters as the chalcedony round it, so it reads as a stain, not an opaque
mineral body (white opal plumes and rims, s.13, and a jasper's fade scatter by place
instead: the bake keeps each node's cover or fade for them, `nodule.render.whiteopal`);
a pigment change takes the new pigment's absorption at the point; plume branches thinner
than the grid spacing blur. Appearance only (ADR 0002).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import product
from typing import Protocol, runtime_checkable

import numpy as np
from agatesim import progress
from agatesim.fields import Fields, Phase, Pigment
from agatesim.grid import FloatArray
from numpy.typing import NDArray

from nodule.render.materials import OpticsTable
from nodule.render.record import plume_points
from nodule.render.tgrid import CHUNK_POINTS, GrowthGrid, to_world
from nodule.specimen import Specimen

F32 = NDArray[np.float32]
F64 = NDArray[np.float64]
SUB = 2  # sub-samples per node along each axis
LEVELS = 2000  # impurity steps in the absorption table (nearest; the floor is a step)
# A plume's mineral over agatesim's tint: celadonite (green), goethite with hematite
# (orange-gold, yellow-brown), hematite (red), manganese oxide (black); between stops the
# absorptions mix linearly (0.75: half hematite, half Mn, the ramp's dark brown).
# `effective`. The 0.3 stop is half goethite, half hematite by absorption shape: goethite
# alone absorbs red about as much as green and rendered olive (owner's pick B of the
# close-ups, 2026-11-15; ADR 0018 s.13 step 4).
PLUME_STOPS: tuple[tuple[float, tuple[tuple[Pigment, float], ...]], ...] = (
    (0.0, ((Pigment.CELADONITE, 1.0),)),
    (0.3, ((Pigment.GOETHITE, 0.5), (Pigment.HEMATITE, 0.5))),
    (0.5, ((Pigment.HEMATITE, 1.0),)),
    (1.0, ((Pigment.MANGANESE, 1.0),)),
)
# Absorption (mm^-1) of a plume's strongest channel: `effective`, set by the owner's eye
# (pick B, 2026-11-15; 10 before, which rendered the plumes near black). Over a ~0.2 mm
# branch it passes ~e^-0.8 of that channel and more of the others, so the hue shows.
PLUME_MUA = 4.0
# The green stop's strength over PLUME_MUA: `effective`. At 1 the owner judged green
# plumes a little too faint (2026-11-15, the re-render with pick B); at 2.5 (the old 10)
# "maybe a little dark".
GREEN_STRENGTH = 1.5


def absorption_table(optics: OpticsTable) -> F64:
    """(pigment, impurity level, channel) -> pigment absorption, impurity in
    [0, 1] at LEVELS + 1 levels."""
    x = np.linspace(0.0, 1.0, LEVELS + 1)
    return np.array([[optics.pigment_mua(int(p), float(v)) for v in x] for p in Pigment])


def absorption(table: F64, f: Fields) -> F64:
    """Pigment absorption (n, 3) at each point of `f`, as the optics give a band of
    that pigment and impurity (quartz as IRON: `OpticsTable.band`); 0 elsewhere."""
    imp = np.clip(np.nan_to_num(f.impurity, nan=0.0), 0.0, 1.0)
    k = np.rint(imp * LEVELS).astype(np.intp)
    pig = (
        np.full(len(imp), int(Pigment.IRON), np.intp)
        if f.pigment is None
        else f.pigment.astype(np.intp)
    )
    pig = np.where(f.phase == Phase.QUARTZ, int(Pigment.IRON), pig)
    out = table[pig, k]
    keep = (f.phase == Phase.CHALCEDONY) | (f.phase == Phase.QUARTZ)
    return np.where(keep[:, None], out, 0.0)


def plume_stops(optics: OpticsTable) -> F64:
    """(stop, channel): each PLUME_STOPS mix's absorption shape (its pigments' shapes,
    each with its strongest channel at 1, in their shares), its strongest channel at
    PLUME_MUA (the green stop's at GREEN_STRENGTH times that)."""
    rows: list[F64] = []
    for at, mix in PLUME_STOPS:
        r = np.zeros(3)
        for p, share in mix:
            shape = np.asarray(optics.pigment_mua(int(p), 1.0), np.float64)
            r += share * shape / shape.max()
        rows.append((GREEN_STRENGTH if at == 0.0 else 1.0) * PLUME_MUA * r / r.max())
    return np.array(rows)


def plume_absorption(stops: F64, f: Fields, inside: NDArray[np.bool_]) -> F64:
    """A plume's mineral absorption (n, 3) at its points (`record.plume_points`) from
    their tint; 0 elsewhere."""
    at = plume_points(f, inside)
    tint = np.clip(np.nan_to_num(f.impurity[at], nan=1.0), 0.0, 1.0)
    xs = [x for x, _ in PLUME_STOPS]
    out = np.zeros((len(at), 3))
    out[at] = np.stack([np.interp(tint, xs, stops[:, c]) for c in range(3)], axis=-1)
    return out


@runtime_checkable
class Fading(Protocol):
    """Layers whose bands fade out (`nodule.variety.VarietyLayers`, ADR 0023)."""

    @property
    def fades(self) -> bool: ...

    def band_fade(
        self, points: FloatArray, band: NDArray[np.int32] | None = None
    ) -> FloatArray: ...

    def fade_share(
        self,
        points: FloatArray,
        pigment: NDArray[np.uint8],
        band: NDArray[np.int32] | None = None,
    ) -> FloatArray: ...


def fade_share(fading: Fading, points: FloatArray, step: Fields, inside: NDArray[np.bool_]) -> F64:
    """Each point's fade (0..1) on its step's own chalcedony (`step`: `Specimen.per_step`
    of the fields there), 0 elsewhere."""
    out = np.zeros(len(points))
    chal = inside & (step.phase == Phase.CHALCEDONY)
    if not chal.any():
        return out
    pig = (
        np.full(len(points), int(Pigment.IRON), np.uint8) if step.pigment is None else step.pigment
    )
    band = step.band[chal]  # each band's own fade (the stagger)
    out[chal] = fading.fade_share(points[chal], pig[chal], band)
    return out


def _touched(a: Fields, b: Fields) -> NDArray[np.bool_]:
    out = (a.impurity != b.impurity) | (a.translucency != b.translucency) | (a.phase != b.phase)
    if a.pigment is not None and b.pigment is not None:
        out |= a.pigment != b.pigment
    return out


@dataclass
class Baker:
    """The bake, chunk by chunk, from the fields the grid fill reads anyway
    (`GrowthGrid.fill` with optics), so each node is read once. With white opal in the
    optics (ADR 0019 s.13) it also keeps each node's cover, its share of sub-points inside
    a plume or moss strand (`record.plume_points`; `nodule.render.whiteopal`), and for white
    plumes leaves the plume pigment out: a plume point gains nothing, the white row
    carrying it. With a fade in the optics, on layers that fade (ADR 0023), it keeps each
    node's fade (`fade_share`) for the faded jasper's row."""

    specimen: Specimen
    table: F64
    stops: F64
    spacing_mm: float
    out: F32  # (3, n)
    cover: F32 | None = None  # (n,); None without white opal
    white_plumes: bool = False
    fade: F32 | None = None  # (n,); None without a fade
    fading: Fading | None = None

    @classmethod
    def of(cls, specimen: Specimen, optics: OpticsTable, spacing_mm: float, n: int) -> Baker:
        if specimen.layers is None:
            raise ValueError("no layers to bake")
        if specimen.fractures:
            raise ValueError("a layered specimen takes no slipping fractures")
        table, stops = absorption_table(optics), plume_stops(optics)
        cover = None if optics.white == "none" else np.zeros(n, np.float32)
        out = np.zeros((3, n), np.float32)
        layers = specimen.layers
        fading = layers if isinstance(layers, Fading) and layers.fades else None
        fading = fading if optics.fades else None
        fade = None if fading is None else np.zeros(n, np.float32)
        white = optics.white == "plumes"
        return cls(specimen, table, stops, spacing_mm, out, cover, white, fade, fading)

    def gain(
        self,
        p: FloatArray,
        raw: Fields,
        inside: NDArray[np.bool_],
        h: float,
        placed: Fields | None = None,
    ) -> F64:
        """Absorption (n, 3) of what lies at each point less that of its step's own
        material, which the camera gives it: `raw` the growth model's fields there
        (`Specimen.restored_fields`), layers drawn at pixel h (`placed`, if given, the
        layers' fields there, `Specimen.placed`)."""
        sp = self.specimen
        step = sp.per_step(raw)
        placed = sp.placed(p, raw, inside, h) if placed is None else placed
        if not self.white_plumes:
            lies = absorption(self.table, placed) + plume_absorption(self.stops, placed, inside)
            return lies - absorption(self.table, step)
        out = absorption(self.table, placed) - absorption(self.table, step)
        out[plume_points(placed, inside)] = 0.0
        return out

    def chunk(
        self,
        start: int | NDArray[np.int64],
        p: FloatArray,
        raw: Fields,
        step: Fields,
        inside: NDArray[np.bool_],
    ) -> None:
        """Nodes start .. start + len(p) (or the node indices `start`): their places, the
        growth model's fields there and their per-step view (`Specimen.per_step`, which the
        grid holds)."""
        h = self.spacing_mm
        placed = self.specimen.placed(p, raw, inside, h)
        touched = inside & (_touched(placed, step) | plume_points(placed, inside))
        todo = touched
        if self.fading is not None:  # and nodes the fade reaches, touched or not
            todo = touched | (
                inside
                & (step.phase == Phase.CHALCEDONY)
                & (self.fading.band_fade(p, step.band) > 0)
            )
        if not todo.any():
            return
        q = p[todo]
        gain = np.zeros((len(q), 3))
        cover = np.zeros(len(q))
        fade = np.zeros(len(q))
        offsets = list(product((np.arange(SUB) + 0.5) / SUB - 0.5, repeat=3))
        for off in offsets:
            sub = q + np.asarray(off) * h
            fr, ib = self.specimen.restored_fields(sub)
            if self.fading is not None:
                fade += fade_share(self.fading, sub, self.specimen.per_step(fr), ib)
            if self.cover is None:
                gain += self.gain(sub, fr, ib, h / SUB)
                continue
            pl = self.specimen.placed(sub, fr, ib, h / SUB)
            gain += self.gain(sub, fr, ib, h / SUB, pl)
            cover += plume_points(pl, ib)
        at = np.flatnonzero(todo)
        idx = start + at if isinstance(start, int) else start[at]
        if self.fade is not None:
            self.fade[idx] = (fade / len(offsets)).astype(np.float32)
        # the gain (and cover) on the touched nodes alone, as without the fade
        keep = touched[todo]
        idx = idx[keep]
        self.out[:, idx] = (gain[keep] / len(offsets)).T.astype(np.float32)
        if self.cover is not None:
            self.cover[idx] = (cover[keep] / len(offsets)).astype(np.float32)


def bake_absorption(specimen: Specimen, grid: GrowthGrid, optics: OpticsTable) -> F32 | None:
    """The layers' added absorption (3, nw, nt, ns) at the grid's nodes (RESTORED
    coordinates, as the grid; layered specimens carry no slipping fractures); None
    for a specimen without layers. A separate pass over a filled grid; the camera
    bakes during the fill (`GrowthGrid.fill` with optics), reading each node once."""
    if specimen.layers is None:
        return None
    shape = (len(grid.w), len(grid.t), len(grid.s))
    n = math.prod(shape)
    baker = Baker.of(specimen, optics, grid.spacing_mm, n)
    for a in range(0, n, CHUNK_POINTS):
        progress.report(a / n, "baking the layers")
        idx = np.arange(a, min(a + CHUNK_POINTS, n))
        k, j, i = np.unravel_index(idx, shape)
        p = to_world(grid.plane, grid.s[i], grid.t[j], grid.w[k])
        raw, inside = specimen.restored_fields(p)
        baker.chunk(a, p, raw, specimen.per_step(raw), inside)
    progress.report(1.0, "baking the layers")
    return baker.out.reshape(3, *shape)
