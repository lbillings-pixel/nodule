"""Host rind and host specks (ADR 0018 s.16): the deal on the recipes, the distance by
the level's slope (negative control: the raw level), the sub-pixel drawing (negative
control: a thresholded draw), windows, world-coordinate specks and the padded sheet
picture."""

from __future__ import annotations

from collections import Counter

import numpy as np
import pytest
from agatesim.volume.config import SolidConfig
from pydantic import ValidationError

from nodule import rind as rind_mod
from nodule.rind import (
    RHYOLITE_GRAINS,
    RHYOLITE_SHAPES,
    SEDIMENT,
    SHELL_MM,
    THIN_MM,
    VALUE_STD,
    VOLCANIC,
    VOLCANIC_CAP_MM,
    WIDEST,
    Rind,
    coverage,
    draw_rind_rgb,
    grains,
    host_specks,
    rind_width,
    value_noise,
    wall_distance,
)
from nodule.sheet import HOST_RGB, dressed_look, framed_rgb, host_kind, preview_rgb
from nodule.variety import StoneRecipe, build, cut_of, rim_point


def test_shell_rinds_stay_thin_and_even(monkeypatch: pytest.MonkeyPatch) -> None:
    """The owner (2026-11-17): rinds 1.5 mm or less as a rule, 3 mm at most, less
    uneven. On a shell-end rind the width never passes the cap or WIDEST x typical, and
    its spread along the wall (95th / 5th percentile) stays under 3.5. Control: the old
    spread (sigma 0.15 + 0.35 c, 2.5 x) fails it."""
    foot = np.random.default_rng(3).uniform(-30, 30, (100_000, 3))
    rind = Rind(kind="volcanic", thickness_mm=SHELL_MM, character=1.0, tone="brown")

    def spread() -> tuple[float, float]:
        w = rind_width(rind, foot, 7, None)
        return float(w.max()), float(np.percentile(w, 95) / np.percentile(w, 5))

    most, ratio = spread()
    assert most <= min(VOLCANIC_CAP_MM, WIDEST * SHELL_MM) + 1e-9
    assert ratio < 3.5
    monkeypatch.setattr(rind_mod, "WIDTH_SIGMA", (0.15, 0.35))
    monkeypatch.setattr(rind_mod, "WIDEST", 2.5)
    assert spread()[1] > 3.5


def test_value_noise_scale_constant() -> None:
    pts = np.random.default_rng(9).uniform(-50, 50, (200_000, 3))
    assert float(np.std(value_noise(pts, 1.0, 1234))) == pytest.approx(VALUE_STD, rel=0.01)


def test_rinds_follow_the_host(sheets: list[StoneRecipe]) -> None:
    kinds = Counter(
        (r.outline in VOLCANIC, None if r.rind is None else r.rind.kind) for r in sheets
    )
    volcanic = sum(r.outline in VOLCANIC for r in sheets)
    sediment = [r for r in sheets if r.outline in SEDIMENT]
    assert kinds[(True, "volcanic")] == volcanic  # every volcanic stone
    assert all(r.rind is None for r in sheets if r.outline == "thunder-egg")
    pale = [r for r in sediment if r.rind is not None]
    assert all(r.rind is not None and r.rind.kind == "pale" for r in pale)
    assert len(pale) == 11  # "sometimes": about half
    assert len(sediment) == 24
    windows = [r for r in sheets if r.rind is not None and r.rind.window is not None]
    assert len(windows) == 6
    assert all(r.outline in VOLCANIC for r in windows)
    chars = [r.rind.character for r in sheets if r.rind is not None and r.rind.kind == "volcanic"]
    # about two thirds of the stones at the thin end (the owner, 2026-11-17)
    assert 0.55 < np.mean(np.array(chars) < 0.25) < 0.8
    for r in sheets:
        if r.rind is not None and r.rind.kind == "volcanic":
            assert THIN_MM - 1e-9 <= r.rind.thickness_mm <= SHELL_MM + 1e-9
            assert r.rind.reach_mm() <= VOLCANIC_CAP_MM + 0.2 + 1e-9
        elif r.rind is not None:
            assert 0.05 - 1e-9 <= r.rind.thickness_mm <= 1.0 + 1e-9


def test_a_rind_must_fit_its_host(sheets: list[StoneRecipe]) -> None:
    egg = next(r for r in sheets if r.outline == "thunder-egg")
    vesicle = next(r for r in sheets if r.outline == "vesicle")
    volcanic = Rind(kind="volcanic", thickness_mm=1.0, tone="green")
    with pytest.raises(ValidationError):
        StoneRecipe.model_validate(egg.model_dump() | {"rind": volcanic.model_dump()})
    pale = Rind(kind="pale", thickness_mm=0.2, tone="tan")
    with pytest.raises(ValidationError):
        StoneRecipe.model_validate(vesicle.model_dump() | {"rind": pale.model_dump()})
    StoneRecipe.model_validate(vesicle.model_dump() | {"rind": volcanic.model_dump()})
    with pytest.raises(ValidationError):  # the pale rind is tan, and only it
        Rind(kind="pale", thickness_mm=0.2, tone="echo")
    with pytest.raises(ValidationError):
        Rind(kind="volcanic", thickness_mm=1.0, tone="green", window=(0.0, 0.0, 0.0))


def test_the_pale_rind_stays_inside_its_reach() -> None:
    """The drawn width never passes the reach, so the outer edge is the noise's at any
    pixel size (a cut-off would move with the pixel)."""
    rind = Rind(kind="pale", thickness_mm=1.0, tone="tan")
    foot = np.random.default_rng(2).uniform(-100, 100, (200_000, 3))
    w = rind_width(rind, foot, seed=4, window_at=None)
    assert w.max() <= rind.reach_mm() - 0.05 + 1e-9
    assert np.mean(w >= 1.6 - 1e-9) < 0.05  # clipped on a few per cent of the wall


def _wall_points(solid: object, n: int = 200) -> np.ndarray:
    rng = np.random.default_rng(3)
    dirs = rng.normal(size=(n, 3))
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    c = solid.centre()  # type: ignore[attr-defined]
    return np.array([c + rim_point(solid, d) for d in dirs])  # type: ignore[arg-type]


def test_distance_by_slope_and_the_raw_level_rejected() -> None:
    """On an ellipsoid (convex: offsetting a wall point along its normal by D gives a
    point exactly D away) the slope-corrected level matches; the raw level (negative
    control) runs short by up to a fifth."""
    solid = SolidConfig(preset="vesicle-round", size_mm=45.0, yaw_deg=30.0, pitch_deg=10.0).build()
    wall = _wall_points(solid)
    _, g = wall_distance(solid, wall, 1.0)
    for dist in (0.5, 2.0, 6.0):
        p = wall - dist * g
        est, _ = wall_distance(solid, p, 1e9)
        assert np.max(np.abs(est - dist)) < 0.01 * dist + 0.01
        raw = -solid.level(p)
        assert np.max(np.abs(raw - dist)) > 0.15 * dist  # the uncorrected level fails


def test_inside_only_keeps_the_inside_and_drops_the_outside() -> None:
    """inside_only (the dendrites' chalcedony test): the same distance and gradient at
    every point inside the stone, +inf and no gradient outside. Control: without it the
    outside points within the band get finite distances."""
    solid = SolidConfig(preset="vesicle-round", size_mm=45.0, yaw_deg=30.0, pitch_deg=10.0).build()
    wall = _wall_points(solid)
    _, g = wall_distance(solid, wall, 1.0)
    pts = np.concatenate([wall - d * g for d in (-1.5, -0.5, 0.3, 1.0, 2.5)])
    d_all, g_all = wall_distance(solid, pts, 3.0)
    d_in, g_in = wall_distance(solid, pts, 3.0, inside_only=True)
    inside = solid.level(pts) > 0
    assert inside.any()
    assert (~inside).any()
    assert np.array_equal(d_in[inside], d_all[inside])
    assert np.array_equal(g_in[inside], g_all[inside])
    assert np.all(np.isposinf(d_in[~inside]))
    assert np.all(g_in[~inside] == 0)
    assert np.all(np.isfinite(d_all[~inside]))  # the control: outside points were read


class HalfSpace:
    """Inside where x < 0; the level is not a distance (slope 2) unless corrected."""

    def level(self, points: np.ndarray) -> np.ndarray:
        return -2.0 * points[:, 0]


@pytest.mark.parametrize("px", [0.1, 0.03])
def test_a_rind_thinner_than_a_pixel_keeps_its_width(px: float) -> None:
    """Ink across the wall (rind share x pixel) equals the drawn width at any phase of
    the pixel grid; a thresholded draw (negative control) does not."""
    rind = Rind(kind="pale", thickness_mm=0.05, tone="tan")
    for phase in np.linspace(0, 1, 7, endpoint=False):
        x = (np.arange(-20, 40) + phase) * px
        pts = np.stack([x, np.full_like(x, 3.0), np.full_like(x, -2.0)], 1)
        rgb = np.zeros((len(x), 3))
        sel, w, cov = draw_rind_rgb(
            rgb, pts, x < 0, px, HalfSpace(), rind, (255, 255, 255), rgb.copy(), seed=5
        )
        assert np.ptp(w) < 1e-9  # one foot point along the row: one width
        assert float(np.sum(cov) * px) == pytest.approx(float(w[0]), abs=1e-6)
        # negative control: whole pixels where the share passes one half
        if px >= float(w[0]):
            thresholded = float(np.sum(coverage(x[sel], w, px) >= 0.5) * px)
            assert abs(thresholded - float(w[0])) > 0.5 * float(w[0])


def test_a_window_clears_the_rind() -> None:
    rind = Rind(kind="volcanic", thickness_mm=1.5, character=0.3, tone="green", window_mm=2.5)
    at = np.array([[0.0, 0.0, 0.0]])
    foot = np.array([[0.0, 0.5, 0.0], [0.0, 2.2, 0.0], [0.0, 5.0, 0.0]])  # ramp 1.9-2.5
    w = rind_width(rind, foot, seed=1, window_at=at[0])
    free = rind_width(rind, foot, seed=1, window_at=None)
    assert w[0] == 0.0
    assert 0 < w[1] < free[1]
    assert w[2] == free[2]


def test_specks_are_fixed_in_world_coordinates() -> None:
    """Rhyolite specks: the same share of the host at two spacings (world-coordinate
    grains); about 5 % of the host over a large sample (the owner's verdict, measured)."""
    cell, p, r0, r1 = RHYOLITE_GRAINS
    pts = np.random.default_rng(1).uniform(-200, 200, (300_000, 3))
    assert 0.04 < grains(pts, cell, 1, p, r0, r1, RHYOLITE_SHAPES)[0].mean() < 0.06
    shares: list[float] = []
    for px in (0.08, 0.04):
        ss, tt = np.meshgrid(np.arange(0, 60, px), np.arange(0, 6, px))
        pts = np.stack([ss.ravel(), tt.ravel(), np.full(ss.size, 1.7)], 1)
        hit, _, _ = grains(pts, cell, 77, p, r0, r1, RHYOLITE_SHAPES)
        shares.append(float(hit.mean()))
        rgb = np.full((len(pts), 3), 100.0)
        host_specks(rgb, pts, "thunder-egg", 3)
        assert 0.01 < np.mean(np.any(rgb != 100.0, axis=1)) < 0.10
    assert shares[0] == pytest.approx(shares[1], abs=0.003)


GrainCase = tuple[np.ndarray, float, int, float, float, float, list[rind_mod.Shape] | None]


def _grains_reference(
    points: np.ndarray,
    cell: float,
    key: int,
    p: float,
    r0: float,
    r1: float,
    shapes: list[tuple[float, tuple[float, float, float], float]] | None = None,
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """`grains` as it was before ADR 0027 s.5: every point tests all 27 nearby cells."""
    q = points / cell
    base = np.floor(q).astype(np.int64)
    hit = np.zeros(len(q), bool)
    rel = np.full(len(q), np.inf)
    ids = np.zeros(len(q), np.uint64)
    table = shapes or [(1.0, (1.0, 1.0, 1.0), 2.0)]
    cum = np.cumsum(np.array([s for s, _, _ in table], dtype=np.float64))
    axes = np.array([a for _, a, _ in table], dtype=np.float64)
    pns = np.array([pn for _, _, pn in table], dtype=np.float64)
    for off in np.stack(np.meshgrid([-1, 0, 1], [-1, 0, 1], [-1, 0, 1]), -1).reshape(-1, 3):
        c = base + off
        h = rind_mod.hash3(c, key)
        present = rind_mod.unit(h, 1) < p
        centre = (c + 0.15 + 0.7 * np.stack([rind_mod.unit(h, s) for s in (2, 3, 4)], 1)) * cell
        r = r0 + (r1 - r0) * rind_mod.unit(h, 5)
        if shapes:
            pick = rind_mod.unit(h, 9) * float(cum[-1])
            kind = np.minimum(np.searchsorted(cum, pick, side="right"), len(cum) - 1)
            loc = np.abs(np.einsum("nij,nj->ni", rind_mod._frame(h), points - centre))  # pyright: ignore[reportPrivateUsage]
            loc = loc / (r[:, None] * axes[kind])
            pn = pns[kind]
            d = np.power(np.sum(np.power(loc, pn[:, None]), 1), 1 / pn)
        else:
            d = np.linalg.norm(points - centre, axis=1) / r
        better = present & (d < 1) & (d < rel)
        hit |= better
        rel = np.where(better, d, rel)
        ids = np.where(better, h, ids)
    return hit, rel, ids


def test_fast_grains_equal_the_per_point_form(monkeypatch: pytest.MonkeyPatch) -> None:
    """ADR 0027 s.5: the faster `grains` gives the same hit, rel and ids as the per-point
    form on a tilted cut face, on scattered 3D points and on the volcanic holes. Negative
    control: a bounding sphere half as wide skips grain edges and must differ."""
    ax = np.arange(-15.0, 15.0, 0.06)
    ss, tt = np.meshgrid(ax, ax)
    u, v = np.array([0.8, 0.6, 0.0]), np.array([-0.36, 0.48, 0.8])
    face = np.array([3.3, -7.1, 12.7]) + ss.reshape(-1, 1) * u + tt.reshape(-1, 1) * v
    cloud = np.random.default_rng(5).uniform(-30, 30, (60_000, 3))
    key = rind_mod.HOST_KEY * 7919 + 7
    cell, p, r0, r1 = RHYOLITE_GRAINS
    hc, hp, hr0, hr1 = rind_mod.HOLES
    cases: list[GrainCase] = [
        (face, cell, key + 1, p, r0, r1, RHYOLITE_SHAPES),
        (cloud, cell, key + 1, p, r0, r1, RHYOLITE_SHAPES),
        (cloud, hc, key + 2, hp, hr0, hr1, None),
    ]

    def same(a: tuple[np.ndarray, ...], b: tuple[np.ndarray, ...]) -> bool:
        return all(np.array_equal(x, y) for x, y in zip(a, b, strict=True))

    for c in cases:
        ref = _grains_reference(*c)
        assert ref[0].sum() > 100
        assert same(grains(*c), ref)
    assert grains(np.zeros((0, 3)), cell, 1, p, r0, r1, RHYOLITE_SHAPES)[0].shape == (0,)
    monkeypatch.setattr(rind_mod, "_GRAIN_BOUND", 0.5)
    for c in cases:
        assert not same(grains(*c), _grains_reference(*c))


def test_sheet_picture_pads_round_the_cut_and_keeps_the_agate(sheets: list[StoneRecipe]) -> None:
    rec = next(r for r in sheets if r.outline == "pebble" and r.rind is not None)
    specimen, _ = build(rec)
    lo, hi = specimen.volume.solid.bounds()
    spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / 120
    cut = cut_of(specimen, rec, spacing)
    img = framed_rgb(specimen, cut, rec)
    base = preview_rgb(cut, rec)
    assert rec.rind is not None
    k = int(np.ceil((rec.rind.reach_mm() + spacing) / spacing))
    assert img.shape == (base.shape[0] + 2 * k, base.shape[1] + 2 * k, 3)
    core = img[k : k + base.shape[0], k : k + base.shape[1]]
    ss, tt = np.meshgrid(cut.s, cut.t)
    lev = specimen.volume.solid.level(cut.plane.points(ss, tt).reshape(-1, 3))
    deep = (lev.reshape(cut.inside.shape) > 2 * spacing)[::-1]
    assert np.array_equal(core[deep], base[deep])  # agate away from the wall untouched
    # the rind shows: host-side pixels next to the wall differ from the flat host
    assert np.any(np.any(core[~cut.inside[::-1]] != base[~cut.inside[::-1]], axis=1))


def test_look_takes_the_sheet_host_and_rind_and_keeps_the_agate(
    sheets: list[StoneRecipe],
) -> None:
    """dressed_look (owner's pick B): on a flat stand-in render, host pixels take the
    sheet picture's colours (the grain is 1), not the render's tan; agate clear of the
    rind keeps the render."""
    rec = next(r for r in sheets if r.outline == "pebble" and r.rind is not None)
    assert rec.rind is not None
    specimen, _ = build(rec)
    lo, hi = specimen.volume.solid.bounds()
    spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / 120
    cut = cut_of(specimen, rec, spacing, rec.rind.reach_mm())
    look = np.full((*cut.inside.shape, 3), 120, np.uint8)
    look[~cut.inside] = (198, 163, 133)  # the render's tan host
    out = dressed_look(specimen, cut, rec, look)
    sheet = framed_rgb(specimen, cut, rec)[::-1]  # pads by k on each side
    k = (sheet.shape[0] - cut.inside.shape[0]) // 2
    sheet = sheet[k:-k, k:-k].astype(int)
    host = ~cut.inside
    assert np.abs(out[host].astype(int) - sheet[host]).max() <= 1  # rounding only
    ss, tt = np.meshgrid(cut.s, cut.t)
    lev = specimen.volume.solid.level(cut.plane.points(ss, tt).reshape(-1, 3))
    deep = lev.reshape(cut.inside.shape) > 2 * spacing
    assert np.array_equal(out[deep], look[deep])
    # the rind's tan differs from the sedimentary host: some host pixels are not host
    assert np.any(np.any(out[host] != HOST_RGB[host_kind(rec)], axis=1))
