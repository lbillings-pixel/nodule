"""Fragment layer (ADR 0023 "Fragment layer", step 3): brecciated jasper and puddingstone.

A stone's jasper is broken into pieces: the cells of a 3D Voronoi partition of world
space, its seeds drawn from the recipe's `Fragments.seed` (so a preview and a full run
at any resolution show the same pieces). Space is bent by a few smooth sines before the
partition is read, so piece faces curve a little instead of meeting as flat planes.

Each point finds its nearest seeds; its depth inside its piece is read from the gaps
g_j = (d_j^2 - d_0^2) / (2 |s_j - s_0|), the distances to the planes halfway to the next
seeds. A point belongs to its piece when ||max(rho - g_j, 0)|| <= r, with r the piece's
corner radius and rho = w / 2 + r, w its cement width: an angular piece (r = 0) is the
cell less a cement strip w / 2 wide on its side of each face; a rounded piece has its
corners and edges rounded with radius r, so the matrix opens where pieces' corners meet.
Elsewhere is cement (or matrix).

Pieces shade a little each (impurity x 1 +- shade), and in a puddingstone some take
another colour. Cement is jasper with its pigment removed, white at the stone's own
translucency, or a light grey from a little manganese oxide (`CEMENT_GREY_MN`). The
renderer bakes absorption only (`nodule.render.layerbake`), so cement scatters as the
jasper round it: a white or grey cement, never a clear one (owner, option A, 2026-12-05).

Everything is `effective`, a form chosen for the look (ADR 0002). Couplings, each an
assumption: cement replaces the jasper's pigment; pieces are unbanded (the types carry no
bands) and keep their stone's translucency.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import NamedTuple

import numpy as np
from agatesim.fields import Pigment
from agatesim.grid import FloatArray
from numpy.typing import NDArray

from nodule._scipy import SeedTree, dilate, label_patches
from nodule.specimen import SpecimenCut
from nodule.stonetype import CEMENT_GREY_MN, JASPER_IRON, Fragments

BEND = 0.05  # bend amplitude, a share of the spacing (the probe's 0.08 sheared cells into strips)
BEND_PERIODS = (0.23, 0.29, 0.31, 0.37, 0.41, 0.43)  # sine periods, shares of the spacing
NEIGHBOURS = 6  # seeds read per point (the nearest and the faces of five neighbours)
MARGIN = 2.0  # seeds reach this many spacings past the stone's bounds
WIDTH_SPREAD = 0.5  # sd of each piece's log cement width about the median
CORNER_SPREAD = 0.25  # sd of each rounded piece's log corner radius
# Other pieces' pigments and impurity (puddingstone): jasper's own range; grey-black is
# manganese oxide, dark in the stand-in from about 0.3 (agatesim's ramp).
OTHER_PIGMENTS: dict[str, tuple[Pigment, tuple[float, float]]] = {
    "red": (Pigment.HEMATITE, JASPER_IRON),
    "brown": (Pigment.IRON, JASPER_IRON),
    "green": (Pigment.CELADONITE, JASPER_IRON),
    "grey-black": (Pigment.MANGANESE, (0.35, 0.6)),
}


@dataclass(frozen=True, eq=False)
class FragmentLayer:
    """The partition of one stone (module docstring)."""

    fragments: Fragments
    seeds: FloatArray  # (n, 3) world mm
    tree: SeedTree
    width: FloatArray  # (n,) cement width, mm
    corner: FloatArray  # (n,) corner radius, mm (0: angular)
    shade: FloatArray  # (n,) impurity factor
    other: NDArray[np.int16]  # (n,) pigment of a piece of another colour, -1 if none
    other_imp: FloatArray  # (n,)
    phases: FloatArray  # (6,)

    @classmethod
    def of(cls, fragments: Fragments, lo: FloatArray, hi: FloatArray) -> FragmentLayer:
        """Seeds through the box `lo`-`hi` (the stone's bounds) and MARGIN spacings round it."""
        f = fragments
        rng = np.random.default_rng(f.seed)
        pad = MARGIN * f.spacing_mm
        a, b = np.asarray(lo, float) - pad, np.asarray(hi, float) + pad
        n = max(round(float(np.prod(b - a)) / f.spacing_mm**3), NEIGHBOURS + 1)
        seeds = a + rng.uniform(size=(n, 3)) * (b - a)
        width = f.cement_mm * np.exp(rng.normal(0.0, WIDTH_SPREAD, n))
        rounded = rng.uniform(size=n) < f.rounded_share
        corner = np.where(
            rounded, f.corner * f.spacing_mm * np.exp(rng.normal(0.0, CORNER_SPREAD, n)), 0.0
        )
        shade = 1.0 + f.shade * rng.uniform(-1.0, 1.0, n)
        other = np.full(n, -1, np.int16)
        other_imp = np.zeros(n)
        if f.others:
            pick = rng.uniform(size=n) < f.other_share
            colour = rng.integers(len(f.others), size=n)
            level = rng.uniform(size=n)
            for k, name in enumerate(f.others):
                pigment, (low, high) = OTHER_PIGMENTS[name]
                m = pick & (colour == k)
                other[m] = int(pigment)
                other_imp[m] = low + (high - low) * level[m]
        phases = rng.uniform(0.0, 2 * np.pi, 6)
        return cls(f, seeds, SeedTree(seeds), width, corner, shade, other, other_imp, phases)

    def bent(self, points: FloatArray) -> FloatArray:
        """World points moved by the smooth bend before the partition is read."""
        s = self.fragments.spacing_mm
        amp = BEND * s
        x, y, z = points[:, 0], points[:, 1], points[:, 2]
        p, t = self.phases, [s * q for q in BEND_PERIODS]
        return np.column_stack(
            [
                x + amp * (np.sin(y / t[4] + p[0]) + np.sin(z / t[0] + p[1])),
                y + amp * (np.sin(z / t[3] + p[2]) + np.cos(x / t[1] + p[3])),
                z + amp * (np.sin(x / t[2] + p[4]) + np.cos(y / t[5] + p[5])),
            ]
        )

    def pieces(self, points: FloatArray) -> tuple[NDArray[np.intp], NDArray[np.bool_]]:
        """Each point's piece (its nearest seed) and whether it lies in the piece rather
        than in the cement between pieces."""
        q = self.bent(np.asarray(points, dtype=np.float64))
        d, idx = self.tree.query(q, NEIGHBOURS)
        s0 = self.seeds[idx[:, :1]]
        sj = self.seeds[idx[:, 1:]]
        gap = (d[:, 1:] ** 2 - d[:, :1] ** 2) / (2 * np.linalg.norm(sj - s0, axis=2))
        cell = idx[:, 0]
        r = self.corner[cell]
        rho = self.width[cell] / 2 + r
        over = np.maximum(rho[:, None] - gap, 0.0)
        inside = np.sqrt((over**2).sum(axis=1)) <= r
        return cell, inside

    def apply(
        self,
        points: FloatArray,
        rock: NDArray[np.bool_],
        imp: NDArray[np.float32],
        pig: NDArray[np.uint8],
    ) -> None:
        """Shade, recolour and cement the `rock` points in place."""
        if not rock.any():
            return
        cell, piece = self.pieces(points[rock])
        i, p = imp[rock], pig[rock]
        i = np.clip(i * self.shade[cell], 0.0, 1.0)
        other = self.other[cell] >= 0
        i[other] = self.other_imp[cell[other]]
        p[other] = self.other[cell[other]].astype(np.uint8)
        cement = ~piece
        if self.fragments.cement == "grey":
            i[cement] = CEMENT_GREY_MN
            p[cement] = Pigment.MANGANESE
        else:
            i[cement] = 0.0
        imp[rock] = i.astype(np.float32)
        pig[rock] = p


# The fragment measure: does a cut show separate pieces, and not a crack net? Read from
# the cut's fields, never from the recipe. Cement is where the impurity falls below
# CEMENT_SHARE of the face's 90th percentile (pieces carry jasper's 0.7-0.95, cement 0 or
# CEMENT_GREY_MN). Pieces are the connected rest, LEAST_PIECE_MM2 or larger. A crack net's
# straight traces run across the face, so the pieces' edges line up along several long
# straight lines; a partition's faces end at its corners, so at most a line or two
# reaches half across. Thresholds from measured controls (runs/fragment-probe,
# 2026-12-05; ADR 0023 build notes, step 3): 54 cuts of fragment stones 0-2 long lines,
# 36 cuts of crack nets 4 or more, plain stones one piece. Pebbles under LEAST_STONE_MM
# were not measured and are judged by eye (a piece's edge spans much of so small a face).
CEMENT_SHARE = 0.25
LEAST_PIECE_MM2 = 1.0
LEAST_PIECES = 5  # plain stones show 1; fragment stones 8 or more
MOST_LARGEST = 0.45  # the largest piece's share of the face
MOST_LONG_LINES = 3  # midway between fragment stones' 2 and crack nets' 4
LEAST_STONE_MM = 25.0
RUN_STEP_MM = 0.5  # bins along a line
RUN_GAP_BINS = 2  # gaps a run may jump (a crack's crossing)
RUN_DEG = 0.5  # line directions tried
LONG_SHARE = 0.5  # a long line spans at least this share of the face's width
LINE_DEG, LINE_MM = 5.0, 2.0  # lines closer than this in direction and offset are one


class Face(NamedTuple):
    pieces: int
    largest: float
    edge_run: float
    long_lines: int
    cement: float


def _edge_lines(edge: NDArray[np.bool_], mm: float) -> list[tuple[float, float, float]]:
    """Straight runs of `edge` pixels: (direction in radians, offset in mm, run in mm) of
    the longest run in each line. Pixels are binned one pixel wide across a line and
    RUN_STEP_MM along it; a run may jump gaps of RUN_GAP_BINS (a crack's crossing)."""
    yy, xx = np.nonzero(edge)
    out: list[tuple[float, float, float]] = []
    if len(yy) < 2:
        return out
    x, y = xx * mm, yy * mm
    for th in np.deg2rad(np.arange(0.0, 180.0, RUN_DEG)):
        u = x * np.cos(th) + y * np.sin(th)
        v = -x * np.sin(th) + y * np.cos(th)
        v0 = float(v.min())
        vi = np.floor((v - v0) / mm).astype(np.int64)
        ui = np.floor((u - u.min()) / RUN_STEP_MM).astype(np.int64)
        occ = np.zeros((int(vi.max()) + 1, int(ui.max()) + 3), dtype=bool)
        occ[vi, ui] = True
        for r in np.flatnonzero(occ.sum(axis=1) >= 2):
            idx = np.flatnonzero(occ[r])
            brk = np.flatnonzero(np.diff(idx) > RUN_GAP_BINS + 1)
            starts = np.r_[idx[0], idx[brk + 1]]
            ends = np.r_[idx[brk], idx[-1]]
            run = (int((ends - starts).max()) + 1) * RUN_STEP_MM
            out.append((float(th), v0 + (r + 0.5) * mm, run))
    return out


def _distinct(lines: list[tuple[float, float, float]], least_mm: float) -> int:
    """How many lines at least `least_mm` long differ by LINE_DEG in direction or
    LINE_MM in offset (one trace's two edges and its near-copies count once)."""
    kept: list[tuple[float, float]] = []
    for th, v, run in sorted(lines, key=lambda t: -t[2]):
        if run < least_mm:
            break
        same = False
        for th2, v2 in kept:
            d = abs(th - th2)
            if d > np.pi / 2:  # across 0/180 degrees the offset changes sign
                d, v2 = np.pi - d, -v2
            if d <= np.deg2rad(LINE_DEG) and abs(v - v2) <= LINE_MM:
                same = True
                break
        if not same:
            kept.append((th, v))
    return len(kept)


def fragment_face(cut: SpecimenCut) -> Face:
    """Pieces, the largest's share, the longest straight edge run (share of the face's
    width), how many distinct long straight lines, and the cement's share, read from a
    cut's fields."""
    inside = cut.inside
    imp = np.nan_to_num(cut.fields.impurity, nan=0.0).reshape(inside.shape)
    if not inside.any():
        return Face(0, 1.0, 0.0, 0, 0.0)
    cement = inside & (imp < CEMENT_SHARE * float(np.percentile(imp[inside], 90)))
    lab, n = label_patches(inside & ~cement)
    mm = cut.spacing_mm
    area = np.bincount(lab.ravel(), minlength=n + 1)[1:] * mm * mm
    keep = np.flatnonzero(area >= LEAST_PIECE_MM2) + 1
    face = float(inside.sum()) * mm * mm
    piece = np.isin(lab, keep)
    edge = piece & dilate(cement)
    yy, xx = np.nonzero(inside)
    width = mm * float(max(xx.max() - xx.min(), yy.max() - yy.min()))
    lines = _edge_lines(edge, mm)
    return Face(
        pieces=len(keep),
        largest=float(area.max() / face) if n else 1.0,
        edge_run=max((run for _, _, run in lines), default=0.0) / width,
        long_lines=_distinct(lines, LONG_SHARE * width),
        cement=float(cement.sum() / inside.sum()),
    )


def is_fragmented(face: Face) -> bool:
    """Separate pieces, none dominant, and not lined up along straight traces."""
    return (
        face.pieces >= LEAST_PIECES
        and face.largest <= MOST_LARGEST
        and face.long_lines <= MOST_LONG_LINES
    )
