"""The thunder egg's host ball (ADR 0027): a ball of spherulitic rhyolite round the star.

The ball is a knobby oblate spheroid joined smoothly to the star swollen by a tip
thickness, so the shell is never thinner than that at an arm's end and bulges broadly
where an arm nears the rim (the bumps at the star's points: [@ross1941, p. 731],
[@staples1965, Fig. 2B], *verified* as observed; the smooth join is an assumption). It
is flattened along the star's thinnest direction (the papers tie the flattening to the
foliation the lens follows: [@kile2002, p. 254], [@breitkreuz2013, p. 11]).

Everything is defined in world mm and drawn with world-coordinate noise
(`nodule.rind.value_noise`), so previews, full faces and 3D slices agree (CLAUDE.md). The
star's distance comes from a 1 mm world grid of its inside that covers the whole ball
and the blend's reach (the cavity's own `level` is exact only within about 1.25 mm of
its wall; a shorter grid left a crease on the ball, look sheet 3).

The owner's choices (2026-12-10, ADR 0027 s.3, s.5): the ball on the background; a thin
pale skin on about half the eggs; shell look D (each egg its own shell colour, faint
radial fibres, mottle, a darker zone round the core); knobs and the arm bumps only, no
ribs; the shell colours' shares. Every parameter is `effective` (by eye from the papers'
figures, or the owner's pick); none is a measured statistic. Appearance only: never
evidence for how a thunder egg forms (ADR 0002).
"""

from __future__ import annotations

import math
from typing import TYPE_CHECKING, Literal, Protocol

import numpy as np
from agatesim.grid import FloatArray
from agatesim.volume.slicing import Plane
from agatesim.volume.solids import BoolArray
from numpy.typing import NDArray
from pydantic import BaseModel, ConfigDict, Field

from nodule._scipy import distance_inside, trilinear
from nodule.rind import value_noise

if TYPE_CHECKING:
    from nodule.specimen import SpecimenCut as Cut

Shell = Literal["brown", "red-brown", "pink-brown", "tan", "grey-brown", "cream", "green-brown"]

BALL_KEY = 0xBA11  # spawn key of the ball's stream: no other stream of a stone takes it
# Shell colours by eye from the papers' figures (sRGB; `effective`), with the shares the
# owner chose on Claude's proposal (2026-12-10; "usually brown" [@staples1965, p. 203]):
# not from a count in the sources.
SHELLS: dict[Shell, tuple[int, int, int]] = {
    "brown": (118, 92, 70),
    "red-brown": (128, 76, 60),
    "pink-brown": (150, 112, 98),  # the egg host's tint before the ball
    "tan": (166, 140, 110),
    "grey-brown": (126, 118, 108),
    "cream": (194, 180, 156),
    "green-brown": (112, 106, 82),
}
SHELL_SHARES: dict[Shell, float] = {
    "brown": 0.30,
    "red-brown": 0.20,
    "pink-brown": 0.15,
    "tan": 0.15,
    "grey-brown": 0.10,
    "cream": 0.05,
    "green-brown": 0.05,
}
# The star's 3D longest extent / the ball's. The papers' 0.6-0.85 is on cut faces, where a
# star spans less than its 3D box; drawn on the 3D extent this gave 0.72-0.81 on the four
# cabinet faces (`effective`; the 30-egg check was deferred by the owner).
RATIO = (0.72, 0.95)
FLAT = (0.78, 1.0)  # the ball's short axis / long
TIP_MM = (2.0, 4.0)  # the shell left at the star's tips
SKIN_CHANCE = 0.5  # the owner: a pale skin on about half the eggs
SKIN_MM = (1.2, 3.0)  # eye estimate 1-4 mm on half of one set of cut eggs
KNOB = 0.035  # knob relief, share of the ball's radius (by eye)
KNOB_SCALES = (0.28, 0.09)  # knob sizes, shares of the radius (broad, fine)
BLEND = 0.4  # the smooth join's width, share of the radius: broad, low bumps at the arms
OFFSET = 0.04  # the ball's centre off the star's box centre, share of the radius
STAR_GRID_MM = 1.0
SKIN_RGB = np.array([182.0, 166.0, 142.0])
GREEN_RGB = np.array([108.0, 112.0, 88.0])  # the shell's green tints
HALO_RGB = np.array([112.0, 100.0, 112.0])  # the darker zone round the core
HOST_TINT = np.array([150.0, 112.0, 98.0])  # `sheet.HOST_RGB["thunder-egg"]`, the specks' base
EDGE_MM = 0.25  # the ball's soft edge on a face
# |fbm| is at most the sum of its octaves' weights: 0.5 + 0.25 + 0.125 and 0.5 + 0.25
KNOB_BOUND = 0.875 + 0.5 * 0.75


class EggBall(BaseModel):
    """One thunder egg's ball: its draws (ADR 0027 s.2); the size follows the star."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    ratio: float = Field(ge=RATIO[0], le=RATIO[1], description="Star's 3D extent / ball's.")
    flat: float = Field(ge=FLAT[0], le=FLAT[1], description="Short axis / long.")
    tip_mm: float = Field(ge=TIP_MM[0], le=TIP_MM[1], description="Shell left at the tips.")
    skin_mm: float = Field(ge=0, le=SKIN_MM[1], description="The pale skin; 0 for none.")
    shell: Shell
    key: int = Field(ge=0, description="The ball's noise key.")
    offset: tuple[float, float, float] = Field(description="Unit: the centre's offset.")

    def summary(self) -> str:
        skin = f", skin {self.skin_mm:.1f} mm" if self.skin_mm else ""
        return f"shell {self.shell}{skin}"


def draw_ball(seed: int) -> EggBall:
    """A thunder egg's ball from its own stream keyed on the stone's seed, so no other
    draw of the stone moves (ADR 0027 s.2)."""
    rng = np.random.default_rng(np.random.SeedSequence(seed, spawn_key=(BALL_KEY,)))
    ratio = float(rng.uniform(*RATIO))
    flat = float(rng.uniform(*FLAT))
    tip = float(rng.uniform(*TIP_MM))
    skin = float(rng.uniform(*SKIN_MM)) if rng.uniform() < SKIN_CHANCE else 0.0
    names = list(SHELL_SHARES)
    weights = np.array([SHELL_SHARES[n] for n in names])
    shell = names[int(rng.choice(len(names), p=weights / weights.sum()))]
    off = rng.normal(size=3)
    off /= np.linalg.norm(off)
    return EggBall(
        ratio=ratio,
        flat=flat,
        tip_mm=tip,
        skin_mm=skin,
        shell=shell,
        key=int(rng.integers(0, 2**30)),
        offset=(float(off[0]), float(off[1]), float(off[2])),
    )


def fbm(points: FloatArray, scale: float, key: int, octaves: int = 3) -> FloatArray:
    """Octaves of world-coordinate value noise, weights 0.5, 0.25, ...; |fbm| < 1."""
    out = np.zeros(len(points))
    a, s = 0.5, scale
    for o in range(octaves):
        out += a * value_noise(points, s, key + 101 * o)
        a, s = a * 0.5, s * 0.5
    return out


class Solidlike(Protocol):
    """What the ball reads of the star's solid: its box and which points it holds."""

    def bounds(self) -> tuple[FloatArray, FloatArray]: ...
    def contains(self, points: FloatArray) -> BoolArray: ...


class Ball:
    """A thunder egg's ball round its star; level > 0 inside the ball (about mm)."""

    def __init__(self, solid: Solidlike, egg: EggBall, slip_mm: float = 0.0) -> None:
        lo, hi = (np.asarray(a, np.float64) for a in solid.bounds())
        self.egg = egg
        self.R = 0.5 * float(np.max(hi - lo)) / egg.ratio
        self.flat = egg.flat
        self.tip = egg.tip_mm
        self.skin = egg.skin_mm
        self.key = egg.key
        self.slip_mm = slip_mm  # the stone's total fracture slip (the grid is unslipped)
        self.shell_rgb = np.array(SHELLS[egg.shell], np.float64)
        self.star_lo, self.star_hi = lo, hi
        self.c = (lo + hi) / 2 + OFFSET * self.R * np.asarray(egg.offset)
        # the star's signed distance on a fixed world grid covering the ball and the
        # blend's reach, read a slab at a time
        g = STAR_GRID_MM
        reach = self.tip + BLEND * self.R + 2
        self.g0 = np.minimum(lo - reach, self.c - 1.25 * self.R)
        top = np.maximum(hi + reach, self.c + 1.25 * self.R)
        n = [math.ceil(float(top[i] - self.g0[i]) / g) + 1 for i in range(3)]
        ax: list[FloatArray] = [
            self.g0[i] + g * np.arange(n[i], dtype=np.float64) for i in range(3)
        ]
        ins = np.zeros((n[0], n[1], n[2]), bool)
        yy, zz = np.meshgrid(ax[1], ax[2], indexing="ij")
        for i in range(n[0]):
            pts = np.stack([np.full(yy.size, float(ax[0][i])), yy.ravel(), zz.ravel()], 1)
            ins[i] = solid.contains(pts).reshape(yy.shape)
        sd = distance_inside(ins).astype(np.float32) - distance_inside(~ins).astype(np.float32)
        self.sd: NDArray[np.float32] = sd * np.float32(g)
        # the flattening's axis: the star's thinnest direction
        idx = np.argwhere(ins).astype(np.float64)
        _, vecs = np.linalg.eigh(np.cov((idx - idx.mean(0)).T))
        self.short: FloatArray = vecs[:, 0] / np.linalg.norm(vecs[:, 0])

    # ---------------------------------------------------------------- geometry

    def star(self, p: FloatArray) -> FloatArray:
        """Signed distance to the star (mm, + inside), trilinear on the grid; -1000
        outside the grid."""
        return trilinear(self.sd, np.asarray((p - self.g0) / STAR_GRID_MM, np.float64), -1e3)

    def _sphere(self, p: FloatArray) -> FloatArray:
        """The bare spheroid's level (R - its stretched radius)."""
        d = p - self.c
        along = d @ self.short
        perp = d - np.outer(along, self.short)
        r = np.sqrt(np.sum(perp**2, 1) + (along / self.flat) ** 2)
        return self.R - r

    def knobs(self, p: FloatArray) -> FloatArray:
        broad, fine = KNOB_SCALES
        return (
            self.R
            * KNOB
            * (fbm(p, broad * self.R, self.key) + 0.5 * fbm(p, fine * self.R, self.key + 7, 2))
        )

    def _union(self, sphere: FloatArray, star: FloatArray) -> FloatArray:
        """The smooth union of the spheroid and the swollen star (nondecreasing in both)."""
        k = BLEND * self.R
        h = np.clip(0.5 + 0.5 * (star - sphere) / k, 0, 1)
        return sphere * (1 - h) + star * h + k * h * (1 - h)

    def level(self, p: FloatArray, knobs: bool = True) -> FloatArray:
        """The ball's level at world points (n, 3): > 0 inside."""
        s = self._sphere(p) + (self.knobs(p) if knobs else 0.0)
        return self._union(s, self.star(p) + self.tip)

    def face_level(self, p: FloatArray, slack: float = 1.0) -> FloatArray:
        """`level` with the knobs read only where they can change a drawn value (ADR 0027
        s.5's trim): not where the pixel is background whatever the knobs, not where it
        lies past both the skin and the soft edge whatever the knobs, and not where the
        star alone decides. Equal to `level` wherever `shade` reads it; slack < 1 only for
        the negative control."""
        s0 = self._sphere(p)
        star = self.star(p) + self.tip
        bound = slack * self.R * KNOB * KNOB_BOUND
        hi, lo = self._union(s0 + bound, star), self._union(s0 - bound, star)
        # background below -EDGE_MM / 2 (alpha 0); past the skin and EDGE_MM / 2 alpha is 1
        # and the skin is spent
        need = ~((hi < -EDGE_MM / 2) | (lo >= max(self.skin, EDGE_MM / 2)) | (hi == lo))
        knobs = np.zeros(len(p))
        knobs[need] = self.knobs(p[need])
        # elsewhere union(s0) lies between lo and hi, on the same side of every threshold
        return self._union(s0 + knobs, star)

    def near_star(self, p: FloatArray, reach_mm: float = 2.0) -> BoolArray:
        """Points that may lie in the stone: the star's grid distance above -reach (its
        trilinear error is under a cell), widened by the stone's fracture slip."""
        return self.star(p) > -(reach_mm + self.slip_mm)

    def bounds(self) -> tuple[FloatArray, FloatArray]:
        """A world box that holds the whole ball, knobs and arm bumps included. The
        smooth union is at most the larger part plus BLEND R / 4, so inside the ball
        either the knobbed spheroid exceeds -BLEND R / 4 (|p - c| < R (1 + BLEND / 4 +
        KNOB KNOB_BOUND): its stretched radius is never below |p - c|) or the star lies
        within tip + BLEND R / 4 (plus a grid cell for the grid's error)."""
        r = self.R * (1 + BLEND / 4 + KNOB * KNOB_BOUND)
        near = self.tip + BLEND * self.R / 4 + STAR_GRID_MM
        lo = np.minimum(self.c - r, self.star_lo - near)
        hi = np.maximum(self.c + r, self.star_hi + near)
        return lo, hi

    def pad_mm(self, solid: Solidlike, plane: Plane) -> float:
        """The `Specimen.cut` pad that makes a cut's window (the star's box seen on the
        plane) cover the ball's box seen on it."""
        corners = [
            np.array([[x, y, z] for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])])
            for a, b in (solid.bounds(), self.bounds())
        ]
        pad = 0.0
        for d in (plane.u, plane.v):
            star, ball = ((c - plane.origin) @ d for c in corners)
            pad = max(pad, float(star.min() - ball.min()), float(ball.max() - star.max()))
        return pad

    # ---------------------------------------------------------------- the face

    def dress(
        self, cut: Cut, rgb: NDArray[np.uint8], seed: int, grains: bool = True
    ) -> tuple[NDArray[np.uint8], NDArray[np.uint8]]:
        """A cut's preview picture (`sheet.preview_rgb`, rows top to bottom) dressed with
        the ball: the host's rhyolite specks (`grains`: the owner's pick for faces;
        never in the volume, ADR 0027 s.5), the shell's look and skin. Returns the
        picture and its alpha (the ball's cover; 255 on the stone), rows top to bottom;
        background pixels keep the picture's host colour under alpha 0."""
        from nodule.rind import host_specks

        ss, tt = np.meshgrid(cut.s, cut.t)
        pts = cut.plane.points(ss, tt).reshape(-1, 3)
        ins = np.asarray(cut.inside).reshape(-1)
        flat = rgb[::-1].reshape(-1, 3).astype(np.float64)
        lev = self.face_level(pts)
        show = np.flatnonzero(lev > -EDGE_MM / 2)  # what the soft edge can show
        f = flat[show]
        if grains:
            host = np.flatnonzero(~ins[show])
            part = f[host].copy()
            host_specks(part, pts[show][host], "thunder-egg", seed)
            f[host] = part
        out, a = self.shade(f, pts[show], ins[show], lev[show])
        flat[show] = out
        alpha = np.zeros(len(flat))
        alpha[show] = a
        alpha[ins] = 1.0
        h, w = cut.inside.shape
        pic = np.clip(np.rint(flat), 0, 255).astype(np.uint8).reshape(h, w, 3)[::-1]
        cover = np.clip(np.rint(alpha * 255), 0, 255).astype(np.uint8).reshape(h, w)[::-1]
        return pic, cover

    # ---------------------------------------------------------------- look

    def shade(
        self, rgb: FloatArray, pts: FloatArray, inside: BoolArray, lev: FloatArray
    ) -> tuple[FloatArray, FloatArray]:
        """The shell's look D and skin on a face's pixels (rgb (n, 3) float, sheet colours
        0-255; host pixels carry the egg host's tint and any specks), and each pixel's
        cover by the ball (the soft edge, EDGE_MM). Returns (rgb, alpha); agate pixels
        keep their colour."""
        out = rgb.copy()
        shell = ~inside
        q = pts[shell]
        if len(q):
            o = out[shell]
            m = fbm(q, 0.22 * self.R, self.key + 3)
            g = fbm(q, 0.12 * self.R, self.key + 5)
            tone = o * (self.shell_rgb / HOST_TINT) * (1 + 0.16 * m[:, None])
            tone = tone + (GREEN_RGB - tone) * np.clip(0.25 * g, 0, 0.25)[:, None]
            d = q - self.c
            u = d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)
            fib = value_noise(u * self.R, 0.012 * self.R, self.key + 9)  # along radii
            tone = tone * (1 + 0.07 * fib[:, None])
            halo = np.clip(1 + self.star(q) / (0.10 * self.R), 0, 1)
            tone = tone + (HALO_RGB - tone) * (0.45 * halo)[:, None]
            if self.skin > 0:
                lv = lev[shell]
                a = np.clip(1 - lv / self.skin, 0, 1) ** 0.7
                sk = SKIN_RGB * (1 + 0.08 * fbm(q, 1.5, self.key + 11, 2))[:, None]
                on = lv > 0
                tone[on] = tone[on] + (sk[on] - tone[on]) * a[on, None]
            out[shell] = tone
        alpha = np.clip(lev / EDGE_MM + 0.5, 0, 1)
        alpha[inside] = 1.0
        return out, alpha


# -------------------------------------------------------------------- checks


def shell_thinnest(ball: Ball, n: int = 4000, seed: int = 0, step_mm: float = 0.1) -> float:
    """The shell's least thickness (mm) over the star's surface, sampled in 3D over the
    whole star (not one cut): from each surface point, the distance along the star's
    outward normal to the ball's edge. At least the tip thickness when the shell wraps
    every arm's end."""
    rng = np.random.default_rng(seed)
    # the grid's cells next to the surface (the EDT gives +-1 cell there; zero between)
    cells = np.argwhere(np.abs(ball.sd) <= 1.01 * STAR_GRID_MM)
    pick = cells[rng.choice(len(cells), size=min(4 * n, len(cells)), replace=False)]
    pts = ball.g0 + STAR_GRID_MM * (pick + rng.uniform(-1, 1, pick.shape))
    pts = pts[np.abs(ball.star(pts)) < 0.1][:n]
    e = 0.5 * STAR_GRID_MM
    grad = np.stack([ball.star(pts + e * a) - ball.star(pts - e * a) for a in np.eye(3)], 1)
    out = -grad / np.maximum(np.linalg.norm(grad, axis=1, keepdims=True), 1e-9)
    steps = math.ceil(2 * TIP_MM[1] / step_mm)
    thick = np.full(len(pts), steps * step_mm)  # "at least": marched no further
    alive = np.arange(len(pts))
    for k in range(1, steps + 1):
        if not len(alive):
            break
        gone = ball.level(pts[alive] + k * step_mm * out[alive]) <= 0
        thick[alive[gone]] = k * step_mm
        alive = alive[~gone]
    return float(np.min(thick))


def knob_relief(ball: Ball, n: int = 4000, seed: int = 0, knobs: bool = True) -> float:
    """The ball surface's radial relief (mm, std) about the bare spheroid, over n random
    directions clear of the star's influence: 0 for a ball without knobs."""
    rng = np.random.default_rng(seed)
    dirs = rng.normal(size=(n, 3))
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    along = dirs @ ball.short
    stretch = np.sqrt(1 - along**2 + (along / ball.flat) ** 2)
    r_bare = ball.R / stretch  # the bare spheroid's radius along each direction
    surf = ball.c + dirs * r_bare[:, None]
    clear = ball.star(surf) + ball.tip < -BLEND * ball.R  # the union is the spheroid here
    lo_r, hi_r = 0.85 * r_bare, 1.15 * r_bare
    for _ in range(40):  # bisect the level's zero along each direction
        mid = 0.5 * (lo_r + hi_r)
        inside = ball.level(ball.c + dirs * mid[:, None], knobs=knobs) > 0
        lo_r = np.where(inside, mid, lo_r)
        hi_r = np.where(inside, hi_r, mid)
    rel = 0.5 * (lo_r + hi_r) - r_bare
    return float(np.std(rel[clear])) if clear.any() else math.nan
