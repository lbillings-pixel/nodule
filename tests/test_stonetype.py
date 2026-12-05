"""Stone types (ADR 0023; `nodule.stonetype`, `nodule.variety.types`)."""

from __future__ import annotations

import numpy as np
import pytest
from agatesim.fields import Phase
from agatesim.volume.config import SliceConfig, SolidConfig

from nodule.render.record import BandRecord
from nodule.sheet import preview_rgb
from nodule.specimen import SpecimenCut
from nodule.stonetype import (
    CARNELIAN_PHI,
    CRACK_HALO_MM,
    FAINT_BAND_MM,
    JASPER_PHI,
    KINDS,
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
