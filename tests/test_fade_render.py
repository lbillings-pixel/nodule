"""A banded jasper's fade in full renders (ADR 0023 "Built 2026-12-07"), off the GPU: the
fade's share rule (one with the colour's), the faded jasper's material row, its bake on the
grid and the place row's switch. Each check with its negative control: a stone without a
fade, and a fade stone with the fade switched off, build what they built before."""

# pyright: basic

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import replace

import numpy as np
import pytest
from agatesim.fields import Phase, Pigment
from agatesim.volume.config import SliceConfig, SolidConfig

from nodule.render import tgrid
from nodule.render.camera import Flag, Materials, majorant
from nodule.render.cutface import place_row
from nodule.render.materials import OpticsTable
from nodule.render.record import STEPS, BandRecord
from nodule.stonetype import FADE_RAGGED
from nodule.variety import StoneRecipe, build
from nodule.variety.layers import VarietyLayers
from nodule.variety.types import draw_type_stone
from nodule.varietyrender import optics_for

H, DEPTH, HALF = 0.2, 0.6, 2.0  # a small window: HALF mm each side of a fading place


@pytest.fixture(scope="module")
def jasper():
    """The cabinet's fading banded jasper (type sheet 0, stone 5) and its layers."""
    r = draw_type_stone(0, 4)
    assert r.band_fade is not None
    assert r.stone_type is not None
    specimen, layers = build(r)
    assert isinstance(layers, VarietyLayers)
    return r, specimen, layers


def agate() -> StoneRecipe:
    return StoneRecipe(
        index=0,
        seed=11,
        outline="vesicle",
        solid=SolidConfig(preset="vesicle-round", size_mm=14),
        centre="solid",
        centre_width=0.0,
        lining=0.5,
        floor=0.0,
        colour="iron",
        band_mm=0.5,
        warp="mild",
        wobble_mm=0.1,
        wobble_scale_mm=4.0,
        white_fade=0.3,
        rim_stain=0.0,
        cut=SliceConfig(tilt_deg=80, azimuth_deg=30, offset_mm=0.5),
    )


def stone_points(specimen, n: int = 4000) -> np.ndarray:
    lo, hi = (np.asarray(b) for b in specimen.volume.solid.bounds())
    return np.random.default_rng(5).uniform(lo, hi, (n, 3))


# --- the share rule -------------------------------------------------------------------------


def test_the_share_is_the_fade_on_red_and_a_ragged_step_on_the_rest(jasper) -> None:
    """Red (HEMATITE) steps take the fade w; other steps 1 past the ragged threshold,
    else 0; and the colour (`faded`) changes exactly there. Control: a stone without a
    fade has no share."""
    r, specimen, layers = jasper
    p = stone_points(specimen)
    w = layers.band_fade(p)
    assert 0.0 < (w > 0).mean() < 1.0
    assert ((w > 0) & (w < 1)).any()
    red = np.full(len(p), Pigment.HEMATITE, np.uint8)
    assert np.array_equal(layers.fade_share(p, red), w)
    grey = np.full(len(p), Pigment.MANGANESE, np.uint8)
    share = layers.fade_share(p, grey)
    assert layers.fade_noise is not None
    ragged = 0.5 + FADE_RAGGED * np.clip(layers.fade_noise[1](p), -1.0, 1.0)
    assert np.array_equal(share, (w > ragged).astype(np.float64))
    assert (share == 0).any()
    assert (share == 1).any()
    # one rule with the colour: grey turns red where its share is 1, red evens out by w
    chal = np.ones(len(p), bool)
    imp, pig = np.full(len(p), 0.2, np.float32), grey.copy()
    layers.faded(p, chal, imp, pig)
    assert np.array_equal(pig == Pigment.HEMATITE, share == 1)
    imp_r, pig_r = np.full(len(p), 0.9, np.float32), red.copy()
    layers.faded(p, chal, imp_r, pig_r)
    iron = r.stone_type.iron
    assert np.allclose((imp_r - 0.9) / (iron - 0.9), w, atol=1e-6)
    plain = build(r.model_copy(update={"band_fade": None}))[1]  # control
    assert isinstance(plain, VarietyLayers)
    assert not plain.fades
    with pytest.raises(ValueError, match="do not fade"):
        plain.fade_share(p, red)


# --- the faded row ----------------------------------------------------------------------------


def record(bands: Sequence[tuple[int, float]]) -> BandRecord:
    """Chalcedony steps in equal runs, one (pigment, translucency) a run, all seen but
    the last tenth (unseen steps take their nearest seen)."""
    rec = BandRecord.empty()
    edges = np.linspace(0, int(STEPS * 0.9), len(bands) + 1).astype(int)
    for (pig, tr), a, b in zip(bands, edges[:-1], edges[1:], strict=True):
        rec.seen[a:b] = True
        rec.phase[a:b] = Phase.CHALCEDONY
        rec.pigment[a:b] = pig
        rec.impurity[a:b] = 0.5
        rec.translucency[a:b] = tr
    return rec


BANDS = [(Pigment.HEMATITE, 0.1), (Pigment.WHITE, 0.9), (Pigment.HEMATITE, 0.3),
         (Pigment.MANGANESE, 0.6)]  # fmt: skip


def test_the_faded_row_scatters_as_the_mean_red_band() -> None:
    """With a fade the table gains one last row, the place row: red chalcedony at the
    stone's iron and the mean translucency of the seen red steps (0.2 here). Controls:
    no fade, and a fade switched off, give the table as before; a record with no red
    step gives no row."""
    rec = record(BANDS)
    plain = OpticsTable().materials(rec)
    with_fade = OpticsTable(fade_iron=0.6)
    m = with_fade.materials(rec)
    assert len(m.mua) == len(plain.mua) + 1
    assert m.white == len(m.mua) - 1
    want = OpticsTable().band(Phase.CHALCEDONY, Pigment.HEMATITE, 0.6, 0.2)
    k = m.white
    assert np.allclose(m.mus[k], want.mus)
    assert np.allclose(m.g[k], want.g)
    assert np.allclose(m.f[k], want.f)
    assert np.allclose(m.gb[k], want.gb)
    assert np.allclose(m.mua[k], want.mua)
    assert np.array_equal(m.profile, plain.profile)
    for name in ("mua", "mus", "g", "f", "gb"):
        assert np.array_equal(getattr(m, name)[:k], getattr(plain, name))
    # the red bands' own rows differ from it (0.1 and 0.3 against 0.2)
    reds = [OpticsTable().scattering(Pigment.HEMATITE, 0.5, t).mus for t in (0.1, 0.3)]
    assert all(not np.allclose(m.mus[k], s) for s in reds)
    # controls
    off = replace(with_fade, band_fade=False)
    assert not off.fades
    assert off.fade_optics(rec) is None
    m_off = off.materials(rec)
    assert m_off.white == -1
    assert plain.white == -1
    for name in ("mua", "mus", "g", "f", "gb", "profile"):
        assert np.array_equal(getattr(m_off, name), getattr(plain, name))
    none_red = record([(Pigment.WHITE, 0.9), (Pigment.MANGANESE, 0.6)])
    assert with_fade.materials(none_red).white == -1


def test_a_stone_takes_white_opal_or_a_fade_not_both(jasper) -> None:
    r, _, _ = jasper
    with pytest.raises(ValueError, match="not both"):
        OpticsTable(fade_iron=0.5, white="plumes", white_transport=8.0)
    with pytest.raises(ValueError, match="must lie in"):
        OpticsTable(fade_iron=1.5)
    both = r.model_copy(update={"white": "plumes", "white_level": 0.5})  # unvalidated
    with pytest.raises(ValueError, match="not both"):
        optics_for(both)


def test_optics_ask_for_the_fade_on_fading_stones_alone(jasper) -> None:
    r, _, _ = jasper
    o = optics_for(r)
    assert o.fade_iron == r.stone_type.iron
    assert o.fades
    assert not optics_for(r, OpticsTable(band_fade=False)).fades  # the switch carries
    assert optics_for(r.model_copy(update={"band_fade": None})).fade_iron is None  # control
    assert optics_for(agate()).fade_iron is None  # control
    filled = r.model_copy(update={"centre": "quartz-filled"})  # unvalidated: the fade
    assert optics_for(filled).crystal_texture is False  # keeps the place row (ADR 0019 s.6.15)


# --- the bake and the place row ---------------------------------------------------------------


def fading_window(r: StoneRecipe, specimen, layers) -> tgrid.Window:
    """HALF mm each side of a place on the cut where the fade starts (w near 0.02), so
    the window holds nodes without a fade too."""
    plane = specimen.plane(r.cut)
    g = np.linspace(-12.0, 12.0, 97)
    ss, tt = np.meshgrid(g, g)
    pts = plane.points(ss, tt).reshape(-1, 3)
    inside = specimen.volume.solid.contains(pts)
    w = np.where(inside, layers.band_fade(pts), -1.0)
    k = int(np.argmin(np.abs(w - 0.02)))
    s, t = float(ss.ravel()[k]), float(tt.ravel()[k])
    return (s - HALF, s + HALF), (t - HALF, t + HALF)


@pytest.fixture(scope="module")
def grids(jasper):
    """The window's grid with the fade on and off."""
    r, specimen, layers = jasper
    plane, win = specimen.plane(r.cut), fading_window(r, specimen, layers)
    on, off = optics_for(r), optics_for(r, OpticsTable(band_fade=False))
    fill = tgrid.GrowthGrid.fill
    return fill(specimen, plane, H, DEPTH, win, on), fill(specimen, plane, H, DEPTH, win, off)


def test_the_bake_keeps_each_nodes_fade_and_leaves_the_absorption(jasper, grids) -> None:
    """Each node the fade reaches keeps the mean of its sub-points' share, touched by the
    layers or not; the absorption baked is bit for bit the same with the fade on and off.
    Control: off, no share is kept."""
    _r, specimen, layers = jasper
    on, off = grids
    assert off.fade is None
    assert on.fade is not None
    assert on.absorb is not None
    assert off.absorb is not None
    assert np.array_equal(on.absorb, off.absorb)
    assert np.array_equal(on.values, off.values, equal_nan=True)
    f = on.fade
    assert f.min() >= 0.0
    assert f.max() <= 1.0
    assert (f > 0).any()
    assert (f == 0).any()
    # the share at nodes, against the sub-points' mean worked out here
    from nodule.render.layerbake import SUB, fade_share

    rng = np.random.default_rng(2)
    shape = on.values.shape
    k, j, i = (rng.integers(0, n, 300) for n in shape)
    p = tgrid.to_world(on.plane, on.s[i], on.t[j], on.w[k])
    raw, inside = specimen.restored_fields(p)
    step = specimen.per_step(raw)
    reached = inside & (step.phase == Phase.CHALCEDONY) & (layers.band_fade(p, step.band) > 0)
    offs = (np.arange(SUB) + 0.5) / SUB - 0.5
    want = np.zeros(len(p))
    for a in offs:
        for b in offs:
            for c in offs:
                sub = p + np.array([a, b, c]) * H
                fr, ib = specimen.restored_fields(sub)
                want += fade_share(layers, sub, specimen.per_step(fr), ib)
    want = np.where(reached, want / SUB**3, 0.0)
    assert reached.any()
    assert (~reached).any()
    assert np.allclose(f[k, j, i], want, atol=1e-6)


def test_the_place_row_switches_with_the_fade(jasper, grids) -> None:
    """On: the share is the grid's fade on the stone, the optics keep the fade and the
    camera takes the row for its scattering alone. Off (the control): no share, no row,
    no flag, the optics as given."""
    r, _, _ = jasper
    on, off = grids
    assert on.bands is not None
    o = optics_for(r)
    share, used, flag = place_row(o, on, on.bands)
    assert share is not None
    assert flag == Flag.PLACE_ROW_SCATTER_ONLY
    assert used.fades
    want = np.where(np.isfinite(on.values), on.fade * o.fade_strength, 0.0)
    assert np.array_equal(share, want.astype(np.float32))
    assert o.fade_strength == 0.85  # the owner's pick, 2026-12-07
    m = used.materials(on.bands)
    assert m.white == len(m.mua) - 1
    o_off = optics_for(r, OpticsTable(band_fade=False))
    share, used, flag = place_row(o_off, off, on.bands)
    assert share is None
    assert flag == 0
    assert used == o_off
    assert used.materials(on.bands).white == -1
    # a fade asked for on a grid without one (filled without the fade): no row either
    share, used, flag = place_row(o, off, on.bands)
    assert share is None
    assert flag == 0
    assert used.fade_iron is None


def test_a_stone_without_a_fade_builds_as_before() -> None:
    """Control: an agate's grid keeps no fade and its place row is none."""
    r = agate()
    specimen, _ = build(r)
    o = optics_for(r)
    plane = specimen.plane(r.cut)
    g = tgrid.GrowthGrid.fill(specimen, plane, H, DEPTH, ((-HALF, HALF), (-HALF, HALF)), o)
    assert g.fade is None
    assert g.bands is not None
    share, used, flag = place_row(o, g, g.bands)
    assert share is None
    assert flag == 0
    assert used == o


def test_the_majorant_covers_a_sample_with_the_place_rows_scattering() -> None:
    """With the scatter-only row a sample pairs any stone row's absorption with the row's
    scattering: the majorant covers the darkest row's absorption plus the row's kept mu_s,
    which no single row reaches. Control: without the flag the majorant is as before."""
    rows = [([1.0] * 3, [15.0] * 3), ([1.0] * 3, [10.0] * 3), ([4.0, 3.0, 2.0], [1.0] * 3),
            ([0.13] * 3, [30.0, 25.0, 20.0])]  # fmt: skip
    m = Materials.of([r[0] for r in rows], [r[1] for r in rows], [0.5] * 4, white=3)
    kept = m.kept()[0].astype(np.float32)
    plain = majorant(m, kept, None)
    assert plain == pytest.approx(30.13, rel=1e-6)
    assert majorant(m, kept, None, scatter_only=True) == pytest.approx(34.0, rel=1e-4)
    rows[2] = ([0.1] * 3, [1.0] * 3)  # control: a pale band, no pairing past the rows
    m2 = Materials.of([r[0] for r in rows], [r[1] for r in rows], [0.5] * 4, white=3)
    assert majorant(m2, kept, None, scatter_only=True) == majorant(m2, kept, None)


def test_the_share_follows_each_bands_stagger_as_the_colour_does(jasper) -> None:
    """With the stone's own bands (stagger, ADR 0023 2026-12-07), the renderer's share and
    the colour's fade are one rule: a red step evens out by the share, another turns red
    where it is 1. Control: without the bands the share differs (the stagger matters)."""
    r, specimen, layers = jasper
    assert r.band_fade is not None
    assert r.band_fade.stagger > 0
    p = stone_points(specimen, 20000)
    raw, inside = specimen.restored_fields(p)
    step = specimen.per_step(raw)
    chal = inside & (step.phase == Phase.CHALCEDONY)
    assert step.band is not None
    q, band = p[chal], step.band[chal]
    for pigment, start in ((Pigment.HEMATITE, 0.9), (Pigment.MANGANESE, 0.2)):
        pig = np.full(len(q), pigment, np.uint8)
        share = layers.fade_share(q, pig, band)
        imp, out = np.full(len(q), start, np.float32), pig.copy()
        layers.faded(q, np.ones(len(q), bool), imp, out, band)
        if pigment == Pigment.HEMATITE:
            iron = r.stone_type.iron
            assert np.allclose((imp - start) / (iron - start), share, atol=1e-5)
        else:
            assert np.array_equal(out == Pigment.HEMATITE, share == 1)
        assert not np.array_equal(share, layers.fade_share(q, pig))


def test_strength_zero_is_the_colour_only_fade(jasper, grids) -> None:
    """Control: at strength 0 the camera gets no share, no flag and no faded row, the
    same material table as the fade switched off (colour only)."""
    r, _, _ = jasper
    on, _ = grids
    assert on.bands is not None
    zero = optics_for(r, OpticsTable(fade_strength=0.0))
    share, used, flag = place_row(zero, on, on.bands)
    assert share is None
    assert flag == 0
    a = used.materials(on.bands)
    b = optics_for(r, OpticsTable(band_fade=False)).materials(on.bands)
    assert a.white == b.white == -1
    assert np.array_equal(np.asarray(a.mua), np.asarray(b.mua))
    assert np.array_equal(np.asarray(a.mus), np.asarray(b.mus))
    with pytest.raises(ValueError, match="strength"):
        OpticsTable(fade_strength=1.5)
