"""Thick clear floor layers are drawn less clear (ADR 0019 s.6.12; owner, 2026-12-03)."""

from __future__ import annotations

from dataclasses import replace

import numpy as np
from agatesim.fields import Phase
from agatesim.grid import FloatArray

from nodule.specimen import Specimen
from nodule.variety import StoneRecipe, build
from nodule.variety.layers import (
    FLOOR_CLEAR_CAP,
    FLOOR_CLEAR_FROM,
    FLOOR_CLEAR_MM,
    FLOOR_COLUMN_MM,
    Growth,
    VarietyLayers,
    clear_floor_stretches,
    lowest_point,
    volume_config,
)


def stone(sheets: list[StoneRecipe], sheet: int, number: int) -> StoneRecipe:
    return sheets[sheet * 12 + number - 1]


def built(r: StoneRecipe) -> tuple[Specimen, VarietyLayers, Growth, FloatArray]:
    """The stone without its roughness (the measure reads the unwarped stone), its
    layers, growth run and gravity."""
    specimen, layers = build(r)
    config, growth = volume_config(r)
    gravity = np.asarray(config.gravity.vector(), dtype=np.float64)
    return replace(specimen, warp=None), layers, growth, gravity


def test_a_thick_clear_floor_layer_is_capped_and_nothing_else(
    sheets: list[StoneRecipe],
) -> None:
    """Sheet 3 stone 8's first floor layer is clear and over 5 mm thick:
    `build` caps it at FLOOR_CLEAR_CAP. Controls on the same stone: the thinner clear
    stretches are the same before and after, and along the measuring column nothing but
    that layer's translucency changes."""
    r = stone(sheets, 3, 8)
    assert r.floor
    specimen, layers, growth, gravity = built(r)
    bare = replace(specimen, layers=replace(layers, floor_caps=()))
    before = clear_floor_stretches(bare, growth, gravity)
    thick = [s for s in before if s[2] >= FLOOR_CLEAR_MM]
    assert max(mm for *_, mm in thick) > 5.0
    assert layers.floor_caps == tuple((a, b) for a, b, _ in thick)
    after = clear_floor_stretches(specimen, growth, gravity)
    assert after == [s for s in before if s[2] < FLOOR_CLEAR_MM]

    solid = specimen.volume.solid
    n = int((solid.support(gravity) + solid.support(-gravity)) / FLOOR_COLUMN_MM)
    up = ((np.arange(n) + 0.5) * FLOOR_COLUMN_MM)[:, None]
    column = lowest_point(solid, gravity)[None, :] - gravity[None, :] * up
    f0, inside = bare.step_fields(column)
    f1, _ = specimen.step_fields(column)
    t = np.nan_to_num(f0.t_dep, nan=-1.0)
    hit = np.zeros(n, bool)
    for a, b in layers.floor_caps:
        hit |= (t >= a) & (t <= b)
    hit &= inside & (f0.phase == Phase.CHALCEDONY)
    assert hit.sum() * FLOOR_COLUMN_MM > 5.0
    assert np.all(f0.translucency[hit] > FLOOR_CLEAR_FROM)
    assert np.allclose(f1.translucency[hit], FLOOR_CLEAR_CAP)
    assert np.array_equal(f1.translucency[~hit], f0.translucency[~hit], equal_nan=True)
    assert np.array_equal(f1.phase, f0.phase)
    assert np.array_equal(f1.impurity, f0.impurity, equal_nan=True)


def test_a_thick_clear_layer_with_pigment_is_capped_too(sheets: list[StoneRecipe]) -> None:
    """Sheet 11 stone 7 (iron): its thick clear floor stretch carries pigment (impurity
    of 0.2 or more on the column). A first version of the rule passed such layers by, and
    one still drew as a gap (owner, 2026-12-04); it is capped like a pigment-free one."""
    r = stone(sheets, 11, 7)
    specimen, layers, growth, gravity = built(r)
    bare = replace(specimen, layers=replace(layers, floor_caps=()))
    thick = [s for s in clear_floor_stretches(bare, growth, gravity) if s[2] >= FLOOR_CLEAR_MM]
    assert thick
    assert layers.floor_caps == tuple((a, b) for a, b, _ in thick)

    solid = specimen.volume.solid
    n = int((solid.support(gravity) + solid.support(-gravity)) / FLOOR_COLUMN_MM)
    up = ((np.arange(n) + 0.5) * FLOOR_COLUMN_MM)[:, None]
    column = lowest_point(solid, gravity)[None, :] - gravity[None, :] * up
    f0, inside = bare.step_fields(column)
    f1, _ = specimen.step_fields(column)
    t = np.nan_to_num(f0.t_dep, nan=-1.0)
    hit = np.zeros(n, bool)
    for a, b in layers.floor_caps:
        hit |= (t >= a) & (t <= b)
    hit &= inside & (f0.phase == Phase.CHALCEDONY)
    assert hit.sum() * FLOOR_COLUMN_MM >= FLOOR_CLEAR_MM
    assert np.nanmax(f0.impurity[hit]) >= 0.2
    assert np.array_equal(f1.translucency[hit], np.minimum(f0.translucency[hit], FLOOR_CLEAR_CAP))
    assert np.array_equal(f1.translucency[~hit], f0.translucency[~hit], equal_nan=True)


def test_negative_controls_take_no_cap(sheets: list[StoneRecipe]) -> None:
    """No cap on: a floor whose clear stretches are all thin (sheet 4 stone 6, the
    thickest about 1.8 mm); a thick floor stretch that is not clear enough (sheet 0 stone
    2, carnelian, 8.9 mm between the cap and FLOOR_CLEAR_FROM); a stone with no floor."""
    thin = stone(sheets, 4, 6)
    specimen, layers, growth, gravity = built(thin)
    stretches = clear_floor_stretches(specimen, growth, gravity)
    assert stretches
    assert max(mm for *_, mm in stretches) < FLOOR_CLEAR_MM
    assert layers.floor_caps == ()

    cloudy = stone(sheets, 0, 2)
    specimen, layers, growth, gravity = built(cloudy)
    assert all(mm < FLOOR_CLEAR_MM for *_, mm in clear_floor_stretches(specimen, growth, gravity))
    assert layers.floor_caps == ()

    plain = next(r for r in sheets if not r.floor)
    assert build(plain)[1].floor_caps == ()
