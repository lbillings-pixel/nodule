"""Stone types (ADR 0023; `nodule.stonetype`, `nodule.variety.types`)."""

from __future__ import annotations

from dataclasses import replace

import numpy as np
import pytest
from agatesim.fields import Phase, Pigment
from agatesim.volume.config import SliceConfig, SolidConfig

import nodule.sheet
from nodule.render.materials import SHAPE, OpticsTable
from nodule.render.record import BandRecord
from nodule.sheet import JASPER_RENDERED, jasper_rgb, preview_rgb
from nodule.specimen import SpecimenCut
from nodule.stonetype import (
    BROWN,
    CARNELIAN_PHI,
    CRACK_HALO_MM,
    FAINT_BAND_MM,
    JASPER_CELADONITE_MUA,
    JASPER_CELADONITE_SHAPE,
    JASPER_GOETHITE_K650,
    JASPER_PALETTES,
    JASPER_PHI,
    JASPER_TRANSLUCENCY,
    KINDS,
    OPAQUE_JASPER,
    UNBANDED_CONTRAST,
    StoneType,
    draw_type,
)
from nodule.variety import StoneRecipe, build, cut_of, draw_sheet
from nodule.variety.layers import palette_of, volume_config
from nodule.variety.types import SMALL_SIZE_MM, draw_type_sheet
from nodule.varietyrender import optics_for

SPACING = 0.1


def plain(**update: object) -> StoneRecipe:
    base = StoneRecipe(
        index=0,
        seed=7,
        outline="vesicle",
        solid=SolidConfig(preset="vesicle-round", size_mm=26),
        centre="solid",
        centre_width=0.0,
        lining=0.5,
        floor=0.0,
        colour="neutral",
        band_mm=0.15,
        warp="mild",
        wobble_mm=0.1,
        wobble_scale_mm=4.0,
        white_fade=0.3,
        rim_stain=0.0,
        cut=SliceConfig(tilt_deg=90, azimuth_deg=30, offset_mm=0.0),
    )
    return base.model_copy(update=update)


def carnelian(contrast: float, bands: str = "none") -> StoneType:
    faint = bands == "faint"
    return StoneType(
        kind="carnelian",
        shade="red",
        palette={"iron": 0.0, "hematite": 1.0},
        iron=0.6,
        bands=bands,  # type: ignore[arg-type]
        contrast=contrast,
        alternation=0.3 if faint else 0.0,
        contrast_variability=0.0,
        iron_variability=0.03 if faint else 0.0,
        translucency=1.0,
        loading=CARNELIAN_PHI,
    )


@pytest.fixture(scope="module")
def type_sheets() -> list[StoneRecipe]:
    return [r for seed in range(3) for r in draw_type_sheet(seed)]


def test_type_sheet_is_reproducible_and_apart_from_sheets() -> None:
    a = draw_type_sheet(5, 4)
    assert a == draw_type_sheet(5, 4)
    assert [r.seed for r in a] != [r.seed for r in draw_sheet(5, 4)]


def test_type_sheet_recipes(type_sheets: list[StoneRecipe]) -> None:
    kinds = {r.stone_type.kind for r in type_sheets if r.stone_type is not None}
    assert kinds == set(KINDS)
    for r in type_sheets:
        t = r.stone_type
        assert t is not None
        assert r.centre == "solid"
        assert r.outline != "thunder-egg"
        assert r.plumes is None
        assert r.moss is None
        assert r.crystals is None
        assert r.eyes is None
        assert r.channel is None
        assert r.rind is None
        if t.kind in ("carnelian", "chalcedony") and r.outline != "pebble":
            assert SMALL_SIZE_MM[0] <= r.solid.size_mm <= SMALL_SIZE_MM[1]
        if t.bands == "faint":
            assert FAINT_BAND_MM[0] <= r.band_mm <= FAINT_BAND_MM[1]
        if t.bands == "none":
            assert UNBANDED_CONTRAST[0] <= t.contrast <= UNBANDED_CONTRAST[1]
        assert (r.floor > 0) == (t.bands == "flat")
        if t.kind == "carnelian":  # the brown iron pigment for sard alone (owner, 2026-12-05)
            assert (t.palette.get("iron", 0.0) > 0) == (t.shade == "sard")
        for f in r.fractures:  # thin jasper cracks (owner, 2026-12-05)
            assert f.pool_mm == 0
            assert f.halo_mm <= CRACK_HALO_MM
        volume_config(r)  # a valid agatesim run


def test_type_rules_palette_bands_and_loading() -> None:
    r = plain(outline="pebble", stone_type=carnelian(0.03))
    cfg, _ = volume_config(r)
    assert cfg.model.model_dump()["opacity_contrast"] == pytest.approx(0.03)  # not the pebble's
    assert palette_of(r) == ({"iron": 0.0, "hematite": 1.0}, 0.6)
    assert optics_for(r).phi_iron_oxide == CARNELIAN_PHI
    jasper = draw_type(np.random.default_rng(0), "jasper", flat_ok=True)
    assert optics_for(plain(stone_type=jasper)).phi_iron_oxide == JASPER_PHI


def test_green_jasper_celadonite_on_opaque_jasper_only() -> None:
    """Opaque jasper takes its own celadonite (owner's option B, 2026-12-06): three times
    the strength, a greener shape. Negative controls: an agate, a carnelian and banded
    jasper keep the source's celadonite, and jasper's other shape pigment (violet) and
    manganese do not move."""
    x = 0.8
    source = OpticsTable().pigment_mua(Pigment.CELADONITE, x)
    np.testing.assert_allclose(source, x * 3.0 * np.array(SHAPE[Pigment.CELADONITE]))
    for kind in OPAQUE_JASPER:
        t = draw_type(np.random.default_rng(0), kind, flat_ok=True)
        o = optics_for(plain(stone_type=t))
        np.testing.assert_allclose(
            o.pigment_mua(Pigment.CELADONITE, x),
            x * JASPER_CELADONITE_MUA * np.array(JASPER_CELADONITE_SHAPE),
        )
        for p in (Pigment.VIOLET, Pigment.MANGANESE):
            np.testing.assert_array_equal(o.pigment_mua(p, x), OpticsTable().pigment_mua(p, x))
    banded = draw_type(np.random.default_rng(0), "banded-jasper", flat_ok=True)
    for r in (plain(), plain(stone_type=carnelian(0.03)), plain(stone_type=banded)):
        np.testing.assert_array_equal(optics_for(r).pigment_mua(Pigment.CELADONITE, x), source)
    green = optics_for(
        plain(stone_type=draw_type(np.random.default_rng(0), "jasper", flat_ok=True))
    )
    mua = green.pigment_mua(Pigment.CELADONITE, x)
    assert mua[0] > mua[2] > mua[1]  # greener: blue absorbed most, green least


def test_yellow_jasper_goethite_on_opaque_jasper_only() -> None:
    """Opaque jasper's goethite absorbs less red (owner, 2026-12-06; olive before): green
    absorbed well over the red, as hematite's is. Negative controls: an agate, a
    carnelian and banded jasper keep the source's goethite, and the IRON mixture (brown
    jasper, agates) and hematite do not move on jasper."""
    x = 0.8
    base = OpticsTable()
    source = base.pigment_mua(Pigment.GOETHITE, x)
    assert source[1] / source[2] < 1.3  # the fault: green and red absorbed almost alike
    for kind in OPAQUE_JASPER:
        t = draw_type(np.random.default_rng(0), kind, flat_ok=True)
        o = optics_for(plain(stone_type=t))
        assert o.goethite_k650 == JASPER_GOETHITE_K650
        mua = o.pigment_mua(Pigment.GOETHITE, x)
        np.testing.assert_array_equal(
            mua[:2],
            replace(base, phi_iron_oxide=o.phi_iron_oxide).pigment_mua(Pigment.GOETHITE, x)[:2],
        )
        assert mua[1] / mua[2] > 2.0
        ref = replace(o, goethite_k650=None)
        for p in (Pigment.IRON, Pigment.HEMATITE):
            np.testing.assert_array_equal(o.pigment_mua(p, x), ref.pigment_mua(p, x))
    banded = draw_type(np.random.default_rng(0), "banded-jasper", flat_ok=True)
    for r in (plain(), plain(stone_type=carnelian(0.03)), plain(stone_type=banded)):
        assert optics_for(r).goethite_k650 is None


def test_translucency_scale_is_exact_on_chalcedony_only() -> None:
    """Exact-mixture control: the type's scale multiplies the chalcedony's
    translucency and nothing else (same type, scale 1 against 0.5)."""
    t = carnelian(0.03)
    lined = {"centre": "quartz-lined", "centre_width": 0.45, "lining": 0.4}
    base = plain(**lined)  # pyright: ignore[reportArgumentType]
    cut0 = cut_for(base)
    cut1 = cut_for(base.model_copy(update={"stone_type": t}))
    half = t.model_copy(update={"translucency": 0.5})
    cut2 = cut_for(base.model_copy(update={"stone_type": half}))
    f0, f1, f2 = cut0.fields, cut1.fields, cut2.fields
    chal = cut0.inside & (f0.phase == Phase.CHALCEDONY)
    quartz = cut0.inside & (f0.phase == Phase.QUARTZ)
    assert chal.any()
    assert quartz.any()
    np.testing.assert_array_equal(f0.phase, f2.phase)
    np.testing.assert_array_equal(f1.impurity, f2.impurity)
    np.testing.assert_allclose(f2.translucency[chal], 0.5 * f1.translucency[chal], rtol=1e-6)
    np.testing.assert_array_equal(f2.translucency[quartz], f1.translucency[quartz])
    # the renders' record reads the same scaled field
    r1, r2 = BandRecord.of(f1, cut1.inside), BandRecord.of(f2, cut2.inside)
    steps = r1.seen & r2.seen & (r1.phase == Phase.CHALCEDONY)
    assert steps.any()
    np.testing.assert_allclose(r2.translucency[steps], 0.5 * r1.translucency[steps], rtol=1e-6)


_CUTS: dict[str, SpecimenCut] = {}


def cut_for(r: StoneRecipe) -> SpecimenCut:
    key = r.model_dump_json()
    if key not in _CUTS:
        specimen, _ = build(r)
        _CUTS[key] = cut_of(specimen, r, SPACING)
    return _CUTS[key]


def ring_strength(r: StoneRecipe) -> float:
    """Spread of the brightness step between neighbouring chalcedony pixels of the
    stand-in (grey levels): rings make steps, a smooth stone hardly any."""
    cut = cut_for(r)
    lum = preview_rgb(cut, r)[::-1].astype(np.float64).mean(axis=2)
    chal = cut.inside & (cut.fields.phase == Phase.CHALCEDONY)
    both = chal[:, 1:] & chal[:, :-1]
    return float(np.std(np.diff(lum, axis=1)[both]))


def test_unbanded_carnelian_shows_no_rings() -> None:
    """At zero contrast the stand-in shows no rings; the negative control, a faint
    banded carnelian, must show them."""
    flat = ring_strength(plain(stone_type=carnelian(0.0)))
    faint = ring_strength(plain(stone_type=carnelian(0.14, "faint")))
    assert flat < 0.5  # under half a grey level
    assert faint > 4 * max(flat, 0.25)


def jasper(shade: str, kind: str = "jasper") -> StoneType:
    return StoneType(
        kind=kind,  # type: ignore[arg-type]
        shade=shade,
        palette=BROWN if kind == "carnelian" else JASPER_PALETTES[shade],
        iron=0.8,
        bands="none",
        contrast=0.0,
        alternation=0.0,
        contrast_variability=0.0,
        iron_variability=0.0,
        translucency=1.0 if kind == "carnelian" else JASPER_TRANSLUCENCY,
        loading=CARNELIAN_PHI if kind == "carnelian" else JASPER_PHI,
    )


def test_jasper_render_colours_hit_their_anchors() -> None:
    for pigment, anchors in JASPER_RENDERED.items():
        for x, rgb, _ in anchors:
            got = jasper_rgb(pigment, np.array([x]), pieces=False)[0]
            np.testing.assert_allclose(got, rgb, atol=0.5)
    # pieces at the puddingstone's exposure: brown darker than whole stones; green (option
    # B) renders at about the pieces' exposure whole, so its pieces stay close
    x = np.array([0.8])
    assert (jasper_rgb(Pigment.IRON, x, True) < jasper_rgb(Pigment.IRON, x, False)).all()
    green = jasper_rgb(Pigment.CELADONITE, x, True) - jasper_rgb(Pigment.CELADONITE, x, False)
    assert np.abs(green).max() < 6


def test_brown_and_green_jasper_preview_as_rendered(monkeypatch: pytest.MonkeyPatch) -> None:
    """Brown, green and yellow-brown opaque jasper preview in the render's colour;
    negative controls, red jasper and sard (the same plain iron pigment, at carnelian
    loading), keep the stand-in's."""
    shades = {"brown": Pigment.IRON, "green": Pigment.CELADONITE, "yellow-brown": Pigment.GOETHITE}
    stones = {
        "brown": plain(stone_type=jasper("brown")),
        "green": plain(stone_type=jasper("green")),
        "yellow-brown": plain(stone_type=jasper("yellow-brown")),
        "red": plain(stone_type=jasper("red")),
        "sard": plain(stone_type=jasper("sard", "carnelian")),
    }
    painted = {k: preview_rgb(cut_for(r), r) for k, r in stones.items()}
    x = np.array([0.8])
    wants = {s: np.rint(jasper_rgb(p, x, pieces=False)[0]) for s, p in shades.items()}
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = {k: preview_rgb(cut_for(r), r) for k, r in stones.items()}
    np.testing.assert_array_equal(painted["red"], stand_in["red"])
    np.testing.assert_array_equal(painted["sard"], stand_in["sard"])
    for shade, want in wants.items():
        cut = cut_for(stones[shade])
        chal = (cut.inside & (cut.fields.phase == Phase.CHALCEDONY))[::-1]
        assert chal.sum() > 1000
        np.testing.assert_array_equal(np.median(painted[shade][chal], axis=0), want)
        # it did change (the stand-in's dark green is now within about 6 levels of the
        # render; the stand-in's yellow is about 30 levels brighter than the render's ochre)
        least = 3 if shade == "green" else 30
        assert np.abs(stand_in[shade][chal].astype(int) - want).max() >= least
