"""Folded flat bands (ADR 0023 "Folded bands"; nodule.variety.folds)."""

from __future__ import annotations

import numpy as np
import pytest
from agatesim.grid import FloatArray
from pydantic import ValidationError

from nodule.stonetype import FOLD_ACROSS_DEG, FOLD_AMP_LIMIT_MM, FOLD_STYLES, Fold
from nodule.variety import StoneRecipe, build
from nodule.variety.folds import FoldWarp, fold_relief, is_folded
from nodule.variety.types import draw_type_sheet

DOWN = np.array([0.0, 0.0, -1.0])
N = 12  # columns a side: enough to tell the controls apart, quick


@pytest.fixture(scope="module")
def flat() -> StoneRecipe:
    r = draw_type_sheet(2)[2]  # sheet 2 stone 3: an irregular flat-banded jasper
    assert r.stone_type is not None
    assert r.stone_type.bands == "flat"
    assert r.fold is None
    return r


@pytest.fixture(scope="module")
def wall() -> StoneRecipe:
    r = draw_type_sheet(0)[4]  # sheet 0 stone 5: wall-banded jasper with roughness
    assert r.stone_type is not None
    assert r.stone_type.bands == "wall"
    assert r.roughness is not None
    return r


def folded(r: StoneRecipe, style: str) -> StoneRecipe:
    (w0, w1), (a0, a1) = FOLD_STYLES[style]
    fold = Fold(
        style=style,  # type: ignore[arg-type]
        wave_mm=(w0 + w1) / 2,
        amp_mm=(a0 + a1) / 2,
        azimuth_deg=r.cut.azimuth_deg + 90,
        phase=(0.3, 1.1),
    )
    return r.model_copy(update={"fold": fold, "roughness": None})


def test_fold_measure_and_its_negative_controls(flat: StoneRecipe, wall: StoneRecipe) -> None:
    # negative controls: the same stone flat, and a wall-banded stone with roughness
    plain = fold_relief(build(flat)[0], DOWN, N)
    assert plain.settled > 0.9
    assert plain.relief_mm < 0.1
    assert not is_folded(plain)
    rough = fold_relief(build(wall)[0], DOWN, N)
    assert rough.settled < 0.1
    assert not is_folded(rough)
    for style in FOLD_STYLES:
        rel = fold_relief(build(folded(flat, style))[0], DOWN, N)
        assert rel.settled > 0.9  # layers still rise up every column: no overturn
        assert is_folded(rel), (style, rel)


def test_fold_height_field_never_overturns() -> None:
    """dh/dz < 1 everywhere, for the largest amplitude on a short (10 mm) stone."""
    fold = Fold(style="tight", wave_mm=10.0, amp_mm=FOLD_AMP_LIMIT_MM, azimuth_deg=0.0,
                phase=(0.0, 0.0))  # fmt: skip
    warp = FoldWarp(fold, np.array([0.0, 0, 1]), np.array([1.0, 0, 0]), -5.0, 10.0)
    p = np.random.default_rng(0).uniform(-6, 6, (5000, 3))
    dz = 1e-3
    slope = (warp.shift(p + np.array([0.0, 0.0, dz])) - warp.shift(p)) / dz
    assert np.abs(slope).max() < 0.5


def test_settled_layers_read_by_height_outside_the_cavity(flat: StoneRecipe) -> None:
    """The coupling a fold relies on (folds module docstring): a settled layer's growth
    time depends on height alone, also outside the cavity, and below the lowest point
    is the first layer's."""
    volume = build(flat)[0].volume
    lo, hi = (np.asarray(b, dtype=np.float64) for b in volume.solid.bounds())
    c: FloatArray = (lo + hi) / 2
    x: FloatArray = np.linspace(float(lo[0]) - 3, float(hi[0]) + 3, 61)
    for frac in (0.3, 0.5, 0.7):
        z = lo[2] + frac * (hi[2] - lo[2]) + 0.013  # off any layer boundary
        pts = np.stack([x, np.full_like(x, c[1]), np.full_like(x, z)], axis=1)
        inside = volume.solid.contains(pts)
        assert inside.any()
        assert not inside.all()
        f = volume.evaluate(pts, np.ones(len(x), bool))
        t = np.asarray(f.t_smooth if f.t_smooth is not None else f.t_dep)
        assert np.isfinite(t).all()
        assert np.ptp(t) < 1e-5  # float32
    below = np.array([[c[0], c[1], lo[2] - 2.0]])
    f = volume.evaluate(below, np.ones(1, bool))
    t = np.asarray(f.t_smooth if f.t_smooth is not None else f.t_dep)
    assert t[0] == pytest.approx(0.0, abs=1e-3)


def test_fold_needs_flat_bands_and_no_roughness(flat: StoneRecipe, wall: StoneRecipe) -> None:
    fold = folded(flat, "gentle").fold
    with pytest.raises(ValidationError):
        StoneRecipe.model_validate(wall.model_dump() | {"fold": fold, "roughness": None})
    rough = wall.roughness
    with pytest.raises(ValidationError):
        StoneRecipe.model_validate(flat.model_dump() | {"fold": fold, "roughness": rough})


def test_drawn_folds() -> None:
    recipes = [r for seed in (1, 3, 7, 11) for r in draw_type_sheet(seed)]
    folds = [r for r in recipes if r.fold is not None]
    assert folds
    for r in folds:
        assert r.fold is not None
        assert r.stone_type is not None
        assert r.stone_type.bands == "flat"
        assert r.roughness is None
        (w0, w1), (a0, a1) = FOLD_STYLES[r.fold.style]
        assert w0 <= r.fold.wave_mm <= w1
        assert a0 <= r.fold.amp_mm <= a1
        off = (r.fold.azimuth_deg - r.cut.azimuth_deg - 90 + 180) % 360 - 180
        assert abs(off) <= FOLD_ACROSS_DEG + 1e-9
        assert "folds" in r.summary()
