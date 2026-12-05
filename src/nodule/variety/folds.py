"""Folded flat bands (ADR 0023 "Folded bands"): the warp that bends a flat-banded stone's
settled layers, and the measure that tells folded layers from flat ones.

`FoldWarp` is a `nodule.specimen.Warp`: each world point reads the growth model at a
point shifted along gravity by a height field h(x, z) = A (1.4 - 0.8 z') w(x), with x the
distance along the wave's horizontal direction, z' the height through the stone (0 at
its lowest point, 1 at its highest) and w(x) = sin(2 pi x / L + p1) + 0.35 sin(2 pi x /
(0.43 L) + p2) the probe's two-wave form (amplitude larger low in the stone). The
outline is not warped. A height field cannot overturn a layer while dh/dz < 1, and here
dh/dz <= 0.8 * 1.35 A / span (under 0.35 for A <= 3 mm on any stone over 10 mm tall), so
agatesim's no-fold rule for its own bands (agatesim ADR 0018 s.8) stays untouched.

Coupling (assumption): agatesim gives a settled layer's growth time from height alone,
so a point shifted out of the cavity reads the layer at that height, continued past
the wall (below the lowest point, the first layer). Folds near the wall therefore run
into the outline as a cut rock's layers do. tests/test_folds.py pins this behaviour.

Every number is `effective`; the form was chosen for the look on the probe's sheets
(2026-12-05), not from a folding mechanism (ADR 0002).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np
from agatesim.grid import FloatArray
from agatesim.volume.solids import Solid

from nodule.specimen import Specimen
from nodule.stonetype import Fold

SECOND_WAVE = 0.35  # the second wave's share of the first (probe)
SECOND_RATIO = 0.43  # its wavelength over the first's (probe)
LOW_GAIN, GAIN_DROP = 1.4, 0.8  # amplitude factor at the lowest point, and its drop to the top


def horizontal_frame(up: FloatArray) -> tuple[FloatArray, FloatArray]:
    """Two unit vectors across `up`: the world axis most across it, made square to it,
    and their cross product."""
    first: FloatArray = np.eye(3)[int(np.argmin(np.abs(up)))]
    e1: FloatArray = first - float(first @ up) * up
    e1 /= np.linalg.norm(e1)
    e2: FloatArray = np.cross(up, e1)
    return e1, e2


@dataclass(frozen=True, eq=False)
class FoldWarp:
    """Reads the growth model at points shifted along gravity (module docstring)."""

    fold: Fold
    up: FloatArray  # unit, against gravity
    along: FloatArray  # unit, the wave's horizontal direction
    base: float  # height (p . up) of the stone's lowest point
    span: float  # its height, lowest to highest point

    @classmethod
    def of(cls, fold: Fold, solid: Solid, gravity: FloatArray) -> FoldWarp:
        up = -np.asarray(gravity, dtype=np.float64)
        up /= np.linalg.norm(up)
        a = math.radians(fold.azimuth_deg)
        d = np.array([math.cos(a), math.sin(a), 0.0])
        d -= float(d @ up) * up
        if np.linalg.norm(d) < 1e-6:  # gravity along the azimuth: any horizontal will do
            d = horizontal_frame(up)[0]
        base = -float(solid.support(-up))
        return cls(fold, up, d / np.linalg.norm(d), base, float(solid.support(up)) - base)

    def shift(self, points: FloatArray) -> FloatArray:
        """The height field h at world points (mm, along `up`)."""
        f = self.fold
        x = 2 * np.pi * (points @ self.along) / f.wave_mm
        w = np.sin(x + f.phase[0]) + SECOND_WAVE * np.sin(x / SECOND_RATIO + f.phase[1])
        z = np.clip((points @ self.up - self.base) / self.span, 0.0, 1.0)
        return f.amp_mm * (LOW_GAIN - GAIN_DROP * z) * w

    def __call__(self, points: FloatArray, growth_time: object = None) -> FloatArray:
        return points - self.shift(points)[:, None] * self.up


# The fold measure. Thresholds set from measured controls (2026-12-05, type sheets 0-12):
# six flat stones and six folded ones (values in ADR 0023 build notes, step 2);
# wall-banded stones with roughness and floored agates settle 0.
SETTLED_DROP = 0.02  # a column is settled if its growth time falls by at most this share
FOLDED_SETTLED = 0.5  # a folded stone's columns mostly settled...
FOLDED_RELIEF_MM = 0.5  # ...and its layers met at heights spread this much or more
LEAST_SAMPLES = 20  # samples in the stone a column needs to count
LEAST_COLUMNS = 10  # columns a level needs to count
LEVELS = np.linspace(0.2, 0.8, 7)  # levels, as quantiles of the settled columns' growth time


@dataclass(frozen=True)
class Relief:
    """`settled`: share of columns whose growth time rises up the column (flat or folded
    layers; a wall-banded stone's rises then falls). `relief_mm`: across the settled
    columns, the spread (standard deviation) of the height where a layer is met, median
    over levels; NaN with too few settled columns."""

    settled: float
    relief_mm: float
    columns: int


def fold_relief(
    specimen: Specimen, gravity: FloatArray, n: int = 20, step_mm: float = 0.1
) -> Relief:
    """Fold measure from the growth time the stone returns (read through any warp;
    never from the warp or the recipe): vertical columns on an n x n grid over the
    stone's horizontal extent, sampled every step_mm. Flat layers meet each level at
    one height (relief near 0); folded ones at heights spread by the folds."""
    up = -np.asarray(gravity, dtype=np.float64)
    up /= np.linalg.norm(up)
    e1, e2 = horizontal_frame(up)
    solid = specimen.volume.solid
    a = np.linspace(-solid.support(-e1), solid.support(e1), n + 2)[1:-1]
    b = np.linspace(-solid.support(-e2), solid.support(e2), n + 2)[1:-1]
    z = np.arange(-solid.support(-up), solid.support(up), step_mm)
    aa, bb, zz = np.meshgrid(a, b, z, indexing="ij")
    pts = aa.reshape(-1, 1) * e1 + bb.reshape(-1, 1) * e2 + zz.reshape(-1, 1) * up
    fields, inside = specimen.step_fields(pts)
    t = fields.t_smooth if fields.t_smooth is not None else fields.t_dep
    t = np.where(inside, np.asarray(t, dtype=np.float64), np.nan).reshape(n * n, len(z))
    settled: list[FloatArray] = []
    counted = 0
    for col in t:
        ok = np.isfinite(col)
        if ok.sum() < LEAST_SAMPLES:
            continue
        counted += 1
        c = np.where(ok, col, np.nan)
        d = np.diff(c[ok])
        rise = float(np.nanmax(c) - np.nanmin(c))
        if rise > 0 and -float(d[d < 0].sum()) <= SETTLED_DROP * rise:
            settled.append(c)
    share = len(settled) / counted if counted else 0.0
    if len(settled) < LEAST_COLUMNS:
        return Relief(share, math.nan, counted)
    pooled = np.concatenate([c[np.isfinite(c)] for c in settled])
    spreads: list[float] = []
    for level in np.quantile(pooled, LEVELS):
        heights: list[float] = []
        for c in settled:
            k = np.flatnonzero(c >= level)
            # a true crossing: the sample below lies in the stone, under the level (a
            # column re-entering a lobed stone across a gap meets no layer there)
            if len(k) and k[0] > 0 and np.isfinite(c[k[0] - 1]):
                heights.append(float(z[k[0]]))
        if len(heights) >= LEAST_COLUMNS:
            spreads.append(float(np.std(heights)))
    relief = float(np.median(spreads)) if spreads else math.nan
    return Relief(share, relief, counted)


def is_folded(relief: Relief) -> bool:
    """The fold criterion: settled layers met at spread heights (`fold_relief`)."""
    return relief.settled >= FOLDED_SETTLED and relief.relief_mm >= FOLDED_RELIEF_MM
