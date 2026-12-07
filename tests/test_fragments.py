"""Brecciated jasper and puddingstone (ADR 0023 "Fragment layer"; nodule.variety.fragments)."""

from __future__ import annotations

from collections.abc import Callable

import numpy as np
import pytest
from agatesim.fields import Phase, Pigment
from pydantic import ValidationError

import nodule.sheet
from nodule.sheet import (
    CEMENT_GREY_RGB,
    JASPER_PAINT_FROM,
    OWN_YELLOW_PIECE_EXPOSURE,
    cut_of,
    jasper_rgb,
    preview_rgb,
)
from nodule.specimen import SpecimenCut
from nodule.stonetype import FRAGMENT_KINDS, JASPER_PALETTES, KINDS
from nodule.variety import StoneRecipe, build
from nodule.variety.fragments import LEAST_STONE_MM, fragment_face, is_fragmented
from nodule.variety.recipe import FractureLayer
from nodule.variety.types import draw_type_sheet

PX = 300  # pixels across a stone's box: the measure's thresholds were set at this


def face_cut(r: StoneRecipe, turn_deg: float = 0.0) -> SpecimenCut:
    r = r.model_copy(
        update={
            "cut": r.cut.model_copy(update={"azimuth_deg": (r.cut.azimuth_deg + turn_deg) % 360})
        }
    )
    specimen, _ = build(r)
    lo, hi = specimen.volume.solid.bounds()
    return cut_of(specimen, r, float(np.max(np.asarray(hi) - np.asarray(lo))) / PX)


def first(pred: Callable[[StoneRecipe], bool]) -> StoneRecipe:
    for seed in range(6):  # sheet 0 first, as before the flint puddingstone
        for r in draw_type_sheet(seed, 12, FRAGMENT_KINDS):
            if pred(r):
                return r
    raise AssertionError("no such stone on fragment sheets 0-5")


def big(r: StoneRecipe) -> bool:
    """A stone the measure was set on: not a pebble, and with a light cement (white or
    grey; dark and sandy cements are measured by their partition, test_paper_types)."""
    light = r.fragments is None or r.fragments.cement in ("white", "grey")
    return r.outline != "pebble" and r.solid.size_mm >= LEAST_STONE_MM and light


@pytest.fixture(scope="module")
def breccia() -> StoneRecipe:
    return first(
        lambda r: big(r) and r.stone_type is not None and r.stone_type.kind == "brecciated-jasper"
    )


@pytest.fixture(scope="module")
def rounded() -> StoneRecipe:
    return first(lambda r: big(r) and r.fragments is not None and r.fragments.style == "rounded")


def plain(r: StoneRecipe) -> StoneRecipe:
    """The same stone as an unbroken opaque jasper."""
    assert r.stone_type is not None
    kind = r.stone_type.model_copy(update={"kind": "jasper"})
    return r.model_copy(update={"stone_type": kind, "fragments": None})


def crack_net(r: StoneRecipe, n: int, seed: int) -> StoneRecipe:
    """The probe's jigsaw stand-in (runs/stone-types-probe): n flat clear-filled cracks
    right through an unbroken jasper; straight traces that the measure must reject."""
    rng = np.random.default_rng(seed)
    span = float(r.solid.size_mm)
    cracks: list[FractureLayer] = []
    for _ in range(n):
        v = rng.normal(size=3)
        cracks.append(
            FractureLayer(
                centre_mm=tuple((rng.uniform(-0.35, 0.35, 3) * span).tolist()),  # type: ignore[arg-type]
                normal=tuple((v / np.linalg.norm(v)).tolist()),  # type: ignore[arg-type]
                radius_mm=span,
                aperture_mm=float(np.exp(rng.uniform(np.log(0.3), np.log(1.0)))),
                fill="clear",
                stain=0.0,
                halo_mm=0.0,
                pool_mm=0.0,
            )
        )
    return plain(r).model_copy(update={"fractures": tuple(cracks)})


def test_kinds_draw_their_fragments_and_leave_the_type_sheets() -> None:
    assert not set(FRAGMENT_KINDS) & set(KINDS)  # judged type sheets keep their stones
    for r in draw_type_sheet(1, 12, FRAGMENT_KINDS):
        assert r.stone_type is not None
        assert r.stone_type.kind in FRAGMENT_KINDS
        assert r.fragments is not None
        assert not r.fractures
        assert r.mottle is None
        assert r.dendrites is None
    for r in draw_type_sheet(1):
        assert r.fragments is None
    # the sixth stream leaves the first five as they were
    seq = np.random.SeedSequence(7)
    five = [s.generate_state(2).tolist() for s in np.random.SeedSequence(7).spawn(5)]
    assert [s.generate_state(2).tolist() for s in seq.spawn(6)[:5]] == five


def test_fragments_belong_to_their_kinds(breccia: StoneRecipe) -> None:
    assert breccia.fragments is not None
    with pytest.raises(ValidationError):  # an unbroken jasper takes no fragments
        StoneRecipe.model_validate(
            plain(breccia).model_dump() | {"fragments": breccia.fragments.model_dump()}
        )
    with pytest.raises(ValidationError):  # and a fragment kind needs them
        StoneRecipe.model_validate(breccia.model_dump() | {"fragments": None})


def test_pieces_read_alike_however_points_are_grouped(breccia: StoneRecipe) -> None:
    _, layers = build(breccia)
    assert layers.fragments is not None
    pts = np.random.default_rng(3).uniform(-20, 20, (4000, 3))
    cell, piece = layers.fragments.pieces(pts)
    c2, p2 = layers.fragments.pieces(pts[1000:2000])
    assert np.array_equal(cell[1000:2000], c2)
    assert np.array_equal(piece[1000:2000], p2)
    assert 0.0 < piece.mean() < 1.0


def test_fragment_measure_and_its_negative_controls(
    breccia: StoneRecipe, rounded: StoneRecipe
) -> None:
    for r in (breccia, rounded):
        face = fragment_face(face_cut(r))
        assert is_fragmented(face), (r.summary(), face)
    # negative controls: the stone unbroken, and the probe's crack net through it
    assert not is_fragmented(fragment_face(face_cut(plain(breccia))))
    net = fragment_face(face_cut(crack_net(breccia, 10, 10)))
    assert net.pieces >= 8  # the net does cut the face into pieces...
    assert not is_fragmented(net)  # ...but along straight traces


def test_grey_cement_shows_grey_in_the_preview(breccia: StoneRecipe) -> None:
    assert breccia.fragments is not None
    looks = {}
    for shade in ("white", "grey"):
        r = breccia.model_copy(
            update={"fragments": breccia.fragments.model_copy(update={"cement": shade})}
        )
        cut = face_cut(r)
        rgb = preview_rgb(cut, r)
        looks[shade] = np.all(rgb == np.rint(CEMENT_GREY_RGB).astype(np.uint8), axis=-1).mean()
        if shade == "grey":
            assert cut.fields.pigment is not None
            assert (cut.inside & (cut.fields.pigment == Pigment.MANGANESE)).any()
    assert looks["white"] == 0.0
    assert looks["grey"] > 0.05


def test_brown_pieces_painted_and_white_cement_kept(
    breccia: StoneRecipe, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A brown breccia's pieces take the render's brown; its white cement, the same
    plain iron pigment at impurity 0, keeps the stand-in's white (the negative control)."""
    assert breccia.stone_type is not None
    assert breccia.fragments is not None
    t = breccia.stone_type.model_copy(
        update={"shade": "brown", "palette": JASPER_PALETTES["brown"]}
    )
    r = breccia.model_copy(
        update={
            "stone_type": t,
            "fragments": breccia.fragments.model_copy(update={"cement": "white"}),
        }
    )
    cut = face_cut(r)
    painted = preview_rgb(cut, r)
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = preview_rgb(cut, r)
    f = cut.fields
    assert f.pigment is not None
    imp = np.nan_to_num(f.impurity, nan=0.0)
    iron = (cut.inside & (f.phase == Phase.CHALCEDONY) & (f.pigment == Pigment.IRON))[::-1]
    pieces = iron & (imp >= JASPER_PAINT_FROM)[::-1]
    cement = iron & ~pieces
    assert pieces.sum() > 1000
    assert cement.sum() > 100
    changed = np.any(painted != stand_in, axis=-1)
    np.testing.assert_array_equal(changed, pieces)
    rgb = painted[pieces].astype(int)
    assert (rgb[:, 0] < 110).all()
    assert (rgb[:, 0] > rgb[:, 1]).all()


def test_grey_black_pieces_take_render_blue_grey(monkeypatch: pytest.MonkeyPatch) -> None:
    """Grey-black puddingstone pieces (manganese) paint as the render's dark blue-grey
    (runs/green-probe), not the stand-in's brownish grey; grey cement keeps its grey.
    Negative control: the same cut without grey-black among the recipe's other colours
    (as on a stone whose manganese is a dendrite's) keeps the stand-in's colours."""
    r = first(lambda r: big(r) and r.fragments is not None and "grey-black" in r.fragments.others)
    assert r.fragments is not None
    cut = face_cut(r)
    f = cut.fields
    assert f.pigment is not None
    imp = np.nan_to_num(f.impurity, nan=0.0).astype(np.float64)
    mn = cut.inside & (f.phase == Phase.CHALCEDONY) & (f.pigment == Pigment.MANGANESE)
    pieces = mn & (imp >= 0.3)
    assert pieces.sum() > 500
    painted = preview_rgb(cut, r)[::-1]  # rows back to the cut's order
    np.testing.assert_allclose(
        painted[pieces], np.rint(jasper_rgb(Pigment.MANGANESE, imp[pieces], pieces=True)), atol=0.5
    )
    got = painted[pieces].astype(int)
    assert (got[:, 2] > got[:, 0]).all()  # blue-grey
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = preview_rgb(cut, r)[::-1].astype(int)
    assert (stand_in[pieces][:, 0] > stand_in[pieces][:, 2]).all()  # brownish in the stand-in
    if r.fragments.cement == "grey":
        np.testing.assert_array_equal(painted[mn & ~pieces], stand_in[mn & ~pieces])
    monkeypatch.undo()
    plain_others = r.model_copy(
        update={"fragments": r.fragments.model_copy(update={"others": ("red",)})}
    )
    np.testing.assert_array_equal(preview_rgb(cut, plain_others)[::-1][pieces], stand_in[pieces])


def test_red_pieces_take_render_red(monkeypatch: pytest.MonkeyPatch) -> None:
    """Red (hematite) pieces of a fragment stone paint as the render's more orange red
    (runs/green-probe); negative control: the stand-in's red differs, and is redder."""
    r = first(
        lambda r: (
            big(r)
            and r.stone_type is not None
            and (r.stone_type.kind, r.stone_type.shade) == ("puddingstone", "red")
        )
    )
    cut = face_cut(r)
    f = cut.fields
    assert f.pigment is not None
    imp = np.nan_to_num(f.impurity, nan=0.0).astype(np.float64)
    m = cut.inside & (f.phase == Phase.CHALCEDONY) & (f.pigment == Pigment.HEMATITE)
    m &= imp >= JASPER_PAINT_FROM
    assert m.sum() > 500
    got = preview_rgb(cut, r)[::-1][m].astype(float)
    want = np.rint(jasper_rgb(Pigment.HEMATITE, imp[m], pieces=True))
    assert np.abs(got - want).max() <= 0.5
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = preview_rgb(cut, r)[::-1][m].astype(float)
    assert (stand_in[:, 1] < got[:, 1]).all()  # the render's red carries more green: orange


def test_green_stone_pieces_take_whole_stone_green(
    breccia: StoneRecipe, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A green breccia renders nearer a whole green stone's exposure than the pieces'
    3.8 (runs/green-probe, option B), so its own green pieces take the whole-stone
    colours. Negative controls: the pieces' colours differ, and so does the stand-in's."""
    assert breccia.stone_type is not None
    t = breccia.stone_type.model_copy(
        update={"shade": "green", "palette": JASPER_PALETTES["green"]}
    )
    r = breccia.model_copy(update={"stone_type": t})
    cut = face_cut(r)
    f = cut.fields
    assert f.pigment is not None
    imp = np.nan_to_num(f.impurity, nan=0.0).astype(np.float64)
    m = cut.inside & (f.phase == Phase.CHALCEDONY) & (f.pigment == Pigment.CELADONITE)
    m &= imp >= JASPER_PAINT_FROM
    assert m.sum() > 1000
    got = preview_rgb(cut, r)[::-1][m].astype(float)  # rows back to the cut's order
    whole = np.rint(jasper_rgb(Pigment.CELADONITE, imp[m], pieces=False))
    pieces = np.rint(jasper_rgb(Pigment.CELADONITE, imp[m], pieces=True))
    assert np.abs(got - whole).max() <= 0.5
    assert np.abs(got - pieces).max() >= 2
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = preview_rgb(cut, r)[::-1][m].astype(float)
    assert np.abs(stand_in - whole).max() >= 3  # the stand-in's green is close, not equal


def test_yellow_stone_pieces_at_their_own_exposure(
    breccia: StoneRecipe, monkeypatch: pytest.MonkeyPatch
) -> None:
    """A yellow fragment stone's own yellow pieces render darker than whole yellow jasper
    (both measured stones imply an exposure of about 2.6, runs/yellow-preview), so they
    are painted at OWN_YELLOW_PIECE_EXPOSURE. Negative controls: whole-stone colours and
    the general pieces' 3.8 differ, and so does the stand-in."""
    assert breccia.stone_type is not None
    t = breccia.stone_type.model_copy(
        update={"shade": "yellow-brown", "palette": JASPER_PALETTES["yellow-brown"]}
    )
    r = breccia.model_copy(update={"stone_type": t})
    cut = face_cut(r)
    f = cut.fields
    assert f.pigment is not None
    imp = np.nan_to_num(f.impurity, nan=0.0).astype(np.float64)
    m = cut.inside & (f.phase == Phase.CHALCEDONY) & (f.pigment == Pigment.GOETHITE)
    m &= imp >= JASPER_PAINT_FROM
    assert m.sum() > 1000
    got = preview_rgb(cut, r)[::-1][m].astype(float)
    want = np.rint(
        jasper_rgb(Pigment.GOETHITE, imp[m], pieces=True, exposure=OWN_YELLOW_PIECE_EXPOSURE)
    )
    assert np.abs(got - want).max() <= 0.5
    whole = np.rint(jasper_rgb(Pigment.GOETHITE, imp[m], pieces=False))
    general = np.rint(jasper_rgb(Pigment.GOETHITE, imp[m], pieces=True))
    assert np.abs(got - whole).max() >= 4
    assert np.abs(got - general).max() >= 10
    monkeypatch.setattr(nodule.sheet, "JASPER_RENDERED", {})
    stand_in = preview_rgb(cut, r)[::-1][m].astype(float)
    assert np.abs(stand_in - got).max() >= 20
