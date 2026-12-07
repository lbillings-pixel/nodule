"""Banded jasper's fade staggered band by band (owner, 2026-12-07: medium limits, a
quarter of stones uniform)."""

from __future__ import annotations

import numpy as np
from numpy.typing import NDArray

from nodule.sheet import preview_rgb
from nodule.stonetype import FADE_UNIFORM_SHARE, draw_band_fade
from nodule.variety import StoneRecipe, build, cut_of
from nodule.variety.layers import band_uniforms
from nodule.variety.types import draw_type_stone


def test_band_uniforms_are_bounded_repeatable_and_differ_by_band_and_seed() -> None:
    bands = np.arange(-1, 400, dtype=np.int32)
    u = band_uniforms(12345, bands)
    assert u.shape == (len(bands), 2)
    assert (u >= -1).all()
    assert (u <= 1).all()
    assert np.array_equal(u, band_uniforms(12345, bands))
    # each band its own draw; another seed, other draws
    assert len(np.unique(np.round(u[:, 0], 9))) == len(bands)
    assert not np.allclose(u, band_uniforms(12346, bands))
    # roughly uniform: mean near 0, spread near 1/sqrt(3)
    assert abs(u.mean()) < 0.1
    assert abs(u.std() - 1 / np.sqrt(3)) < 0.05


def test_a_quarter_of_fades_are_uniform_and_the_rest_staggered() -> None:
    staggers = np.array([draw_band_fade(np.random.default_rng(s)).stagger for s in range(2000)])
    assert abs((staggers == 0).mean() - FADE_UNIFORM_SHARE) < 0.03
    assert staggers.max() <= 1.0
    assert staggers[staggers > 0].mean() > 0.4


def test_the_fades_other_numbers_are_drawn_as_before() -> None:
    """The stagger is drawn last: the seed, scale and share of a fade are the numbers its
    stream gave before the stagger existed (the first three draws)."""
    rng = np.random.default_rng(7)
    seed, scale, share = (
        int(rng.integers(2**31)),
        float(rng.uniform(18, 30)),
        float(rng.uniform(0.2, 0.45)),
    )
    f = draw_band_fade(np.random.default_rng(7))
    assert (f.seed, f.scale_mm, f.share) == (seed, scale, share)


def _face(r: StoneRecipe) -> NDArray[np.uint8]:
    sp, _ = build(r)
    lo, hi = sp.volume.solid.bounds()
    return preview_rgb(cut_of(sp, r, float(np.max(np.asarray(hi) - np.asarray(lo))) / 96), r)


def test_a_staggered_stone_differs_from_its_uniform_self_only_where_it_fades() -> None:
    """Negative control: the same stone with stagger 0 is the uniform fade; with stagger
    1 its bands end elsewhere, so the faces differ, but only in part of the face."""
    r = draw_type_stone(0, 8)  # t0-09, a flat-banded jasper whose fade crosses the cut
    assert r.band_fade is not None
    flat = r.model_copy(update={"band_fade": r.band_fade.model_copy(update={"stagger": 0.0})})
    full = r.model_copy(update={"band_fade": r.band_fade.model_copy(update={"stagger": 1.0})})
    a, b = _face(flat), _face(full)
    differ = (a != b).any(-1).mean()
    assert 0.005 < differ < 0.6
    assert np.array_equal(a, _face(flat))
