"""The paper features let past the freeze (owner, 2026-12-06; ADR 0023 'Read 2026-12-06'):
banded jasper's wider, fading bands; breccia's grey-black cement; the flint puddingstone."""

from __future__ import annotations

from collections.abc import Callable

import numpy as np
import pytest
from agatesim.fields import Phase, Pigment
from agatesim.grid import FloatArray
from pydantic import ValidationError

from nodule.sheet import preview_rgb
from nodule.specimen import SpecimenCut
from nodule.stonetype import (
    BANDED_BAND_MM,
    BANDS_ACROSS,
    CEMENT_DARK_MN,
    FLINT_COLOURS,
    FRAGMENT_KINDS,
    KINDS,
    SAND_GRAIN_MM,
    Kind,
)
from nodule.variety import StoneRecipe, build, cut_of
from nodule.variety.fragments import OTHER_PIGMENTS, fragment_face, is_fragmented, sand_grain
from nodule.variety.layers import VarietyLayers
from nodule.variety.types import draw_type_sheet

PX = 300


def _first(kinds: tuple[Kind, ...], pred: Callable[[StoneRecipe], bool]) -> StoneRecipe:
    for seed in range(40):
        for r in draw_type_sheet(seed, 12, kinds):
            if pred(r):
                return r
    raise AssertionError("no such stone on sheets 0-39")


def _cut(r: StoneRecipe) -> tuple[SpecimenCut, VarietyLayers]:
    specimen, layers = build(r)
    lo, hi = specimen.volume.solid.bounds()
    return cut_of(specimen, r, float(np.max(np.asarray(hi) - np.asarray(lo))) / PX), layers


def _points(cut: SpecimenCut) -> FloatArray:
    """World points of a cut's pixels, in the fields' row order (flattened)."""
    ss, tt = np.meshgrid(cut.s, cut.t)
    return cut.plane.points(ss, tt)


def _banded(r: StoneRecipe) -> bool:
    return r.stone_type is not None and r.stone_type.kind == "banded-jasper"


def _flint(r: StoneRecipe) -> bool:
    return r.fragments is not None and r.fragments.cement == "sand" and r.outline != "pebble"


def _dark(r: StoneRecipe) -> bool:
    return r.fragments is not None and r.fragments.cement == "dark" and r.outline != "pebble"


def test_only_the_chosen_kinds_take_the_new_looks() -> None:
    seen = {"fade": 0, "flint": 0, "jasper-pudding": 0, "dark": 0}
    for seed in range(4):
        for r in draw_type_sheet(seed, 12, KINDS) + draw_type_sheet(seed, 12, FRAGMENT_KINDS):
            assert r.stone_type is not None
            kind = r.stone_type.kind
            assert (r.band_fade is not None) == (kind == "banded-jasper")
            if kind == "banded-jasper" and r.stone_type.bands == "wall":
                assert BANDED_BAND_MM[0] - 1e-9 <= r.band_mm or r.band_mm == pytest.approx(
                    r.solid.size_mm / BANDS_ACROSS
                )
                assert r.band_mm <= min(BANDED_BAND_MM[1], r.solid.size_mm / BANDS_ACROSS)
            seen["fade"] += r.band_fade is not None
            if r.fragments is None:
                continue
            if r.fragments.cement == "sand":
                assert kind == "puddingstone"
                assert set(r.fragments.others) == set(FLINT_COLOURS)
                assert r.fragments.other_share == 1.0
                assert r.stone_type.shade == "flint"
                seen["flint"] += 1
            elif kind == "puddingstone":
                assert r.fragments.rim_share == 0
                seen["jasper-pudding"] += 1
            if r.fragments.cement == "dark":
                assert kind == "brecciated-jasper"
                seen["dark"] += 1
    assert all(v > 0 for v in seen.values()), seen


def test_a_fade_belongs_to_banded_jasper_alone() -> None:
    banded = _first(KINDS, _banded)
    jasper = _first(KINDS, lambda r: r.stone_type is not None and r.stone_type.kind == "jasper")
    assert banded.band_fade is not None
    with pytest.raises(ValidationError, match="fade"):
        StoneRecipe.model_validate(
            jasper.model_dump() | {"band_fade": banded.band_fade.model_dump()}
        )


def test_bands_fade_to_red_where_the_fade_lies_and_alike_at_any_grouping() -> None:
    r = _first(KINDS, lambda r: _banded(r) and r.outline != "pebble")
    cut, layers = _cut(r)
    pts = np.random.default_rng(4).uniform(-15, 15, (3000, 3))
    w = layers.band_fade(pts)
    assert np.array_equal(w[1000:2000], layers.band_fade(pts[1000:2000]))
    assert 0.0 < (w > 0.5).mean() < 1.0  # faded patches, and bands kept elsewhere
    chal = cut.inside & (cut.fields.phase == Phase.CHALCEDONY)
    # each band's own fade (the stagger, ADR 0023 2026-12-07)
    faded = layers.band_fade(_points(cut)[chal.ravel()], cut.fields.band[chal]) >= 1.0
    pig = cut.fields.pigment
    assert pig is not None
    # Wholly faded points are red (no white or grey-black band survives there)...
    assert faded.any()
    assert np.all(pig[chal][faded] == Pigment.HEMATITE)
    # ...and the negative control: unfaded, the same stone shows other bands there.
    plain, _ = _cut(r.model_copy(update={"band_fade": None}))
    assert plain.fields.pigment is not None
    assert np.any(plain.fields.pigment[chal][faded] != Pigment.HEMATITE)


def test_dark_cement_is_grey_black_and_painted_dark() -> None:
    r = _first(FRAGMENT_KINDS, _dark)
    cut, layers = _cut(r)
    assert layers.fragments is not None
    inside = cut.inside & (cut.fields.phase == Phase.CHALCEDONY)
    _, piece = layers.fragments.pieces(_points(cut)[inside.ravel()])
    imp = cut.fields.impurity[inside]
    assert cut.fields.pigment is not None
    assert np.all(cut.fields.pigment[inside][~piece] == Pigment.MANGANESE)
    assert np.allclose(imp[~piece], CEMENT_DARK_MN)
    grid = np.zeros(inside.shape, dtype=bool)
    grid[inside] = piece
    rgb = preview_rgb(cut, r).astype(float)  # rows top to bottom: flip the masks
    cement = rgb[(inside & ~grid)[::-1]].mean(axis=0)
    pieces = rgb[grid[::-1]].mean(axis=0)
    assert cement.max() < 100  # dark
    assert np.ptp(cement) < 15  # grey, not brown
    assert np.abs(cement - pieces).sum() > 60  # and it reads against the pieces


def test_flint_pebbles_rims_and_sand() -> None:
    r = _first(FRAGMENT_KINDS, _flint)
    assert r.fragments is not None
    cut, layers = _cut(r)
    frag = layers.fragments
    assert frag is not None
    assert frag.rim_kind is not None
    inside = cut.inside & (cut.fields.phase == Phase.CHALCEDONY)
    pts_in = _points(cut)[inside.ravel()]
    cell, piece, depth = frag.partition(pts_in)
    pig = cut.fields.pigment
    assert pig is not None
    p, imp = pig[inside], cut.fields.impurity[inside]
    # every pebble core is flint (its pigment one of flint's) ...
    flint = {int(OTHER_PIGMENTS[c][0]) for c in FLINT_COLOURS}
    core = piece & (depth > r.fragments.rim_mm)
    assert set(np.unique(p[core]).tolist()) <= flint
    # ... the rims differ from their cores ...
    rim = piece & (depth < r.fragments.rim_mm) & (frag.rim_kind[cell] >= 0)
    assert rim.any()
    assert not np.allclose(imp[rim], frag.other_imp[cell[rim]])
    # ... and the sand is grained: hashed by world cell, the same at any grouping
    sand = ~piece
    assert sand.any()
    assert np.unique(np.round(imp[sand], 6)).size > 5
    pts = pts_in[sand][:500]
    g = sand_grain(pts)
    assert np.array_equal(g, sand_grain(pts + 0.0))
    assert np.array_equal(sand_grain(np.floor(pts / SAND_GRAIN_MM) * SAND_GRAIN_MM + 1e-6), g)


def test_flint_cut_reads_as_pieces_by_the_partition_and_a_crack_net_does_not() -> None:
    """The fragment measure on a flint stone, its cement taken from the partition (sand
    can be as dark as a pale rim, so impurity alone cannot find it)."""
    r = _first(FRAGMENT_KINDS, _flint)
    cut, layers = _cut(r)
    assert layers.fragments is not None
    _, piece = layers.fragments.pieces(_points(cut))
    cement = cut.inside & ~piece.reshape(cut.inside.shape)
    assert is_fragmented(fragment_face(cut, cement=cement))
    # negative control: the same face with no cement is one piece
    assert not is_fragmented(fragment_face(cut, cement=np.zeros_like(cut.inside)))
