"""The polished face's sheen (nodule.polish; owner's pick B, 2026-12-07)."""

from types import SimpleNamespace
from typing import cast

import numpy as np
from agatesim.fields import Phase

from nodule import polish
from nodule.specimen import SpecimenCut


def _picture(h: int = 90, w: int = 120) -> np.ndarray:
    rng = np.random.default_rng(7)
    return rng.integers(20, 200, (h, w, 3)).astype(np.uint8)


def test_sheen_brightens_polished_parts_only_and_most_under_the_softbox() -> None:
    rgb = _picture()
    h, w = rgb.shape[:2]
    polished = np.zeros((h, w), bool)
    polished[:, : w // 2] = True  # the left half, where the softbox lies (upper left)
    out = polish.add_sheen(rgb, polished, np.zeros_like(polished))
    gain = out.astype(int) - rgb.astype(int)
    assert (gain >= 0).all()
    # the right half, past the softened edge, is untouched
    assert (gain[:, w // 2 + 3 :] == 0).all()
    # brighter near the softbox's middle than at the bottom of the polished half
    cy, cx = int(polish.CENTRE[1] * h), int(polish.CENTRE[0] * w)
    assert gain[cy, cx].mean() > gain[h - 2, 2].mean() + 5


def test_no_masks_leave_the_picture_unchanged() -> None:
    """Negative control: with nothing polished or matte, every pixel is as it was (and
    the sRGB round trip is exact)."""
    rgb = _picture()
    none = np.zeros(rgb.shape[:2], bool)
    assert np.array_equal(polish.add_sheen(rgb, none, none), rgb)


def test_matte_parts_take_a_faint_even_glow_not_the_patch() -> None:
    rgb = np.full((90, 120, 3), 60, np.uint8)
    full = np.ones((90, 120), bool)
    none = np.zeros_like(full)
    shiny = polish.sheen_light(full, none)
    rough = polish.sheen_light(none, full)
    assert rough.min() >= polish.ROUGH_LIFT * 0.9
    assert rough.max() < 0.5 * shiny.max()
    assert rough.max() - rough.min() < 0.5 * (shiny.max() - shiny.min())
    assert polish.add_sheen(rgb, none, full).mean() > rgb.mean()


def test_masks_survive_their_png() -> None:
    a = np.zeros((4, 5), bool)
    b = np.zeros_like(a)
    a[0, :2] = True
    b[3, 3:] = True
    pa, pb = polish.masks_of(polish.mask_png(a, b))
    assert np.array_equal(pa, a)
    assert np.array_equal(pb, b)


def test_polish_mask_takes_stone_and_inclusions_minus_cement_never_host_or_void() -> None:
    phase = np.array([[Phase.HOST, Phase.CHALCEDONY, Phase.QUARTZ, Phase.VOID, Phase.CHALCEDONY,
                       Phase.INCLUSION]], np.uint8)  # fmt: skip
    inside = np.array([[False, True, True, True, True, True]])
    cut = cast(SpecimenCut, SimpleNamespace(fields=SimpleNamespace(phase=phase), inside=inside))
    pol, mat = polish.polish_mask(cut)
    assert pol.tolist() == [[False, True, True, False, True, True]]
    assert not mat.any()
    cement = np.array([[True, False, False, False, True, False]])
    pol, mat = polish.polish_mask(cut, cement)
    assert pol.tolist() == [[False, True, True, False, False, True]]
    # cement outside the stone is not matte stone
    assert mat.tolist() == [[False, False, False, False, True, False]]


def test_stone_masks_find_a_flint_stones_sand_and_none_on_a_banded_jasper() -> None:
    """The cement comes from the fragment layer (sand can be as dark as a pebble's
    rim); negative control: a stone without fragments has no matte part."""
    from nodule.stonetype import FRAGMENT_KINDS, KINDS
    from nodule.variety import build, cut_of
    from nodule.variety.types import draw_type_sheet

    for kinds, index, sandy in ((FRAGMENT_KINDS, 4, True), (KINDS, 4, False)):
        r = draw_type_sheet(0, 12, kinds)[index]
        specimen, _ = build(r)
        lo, hi = specimen.volume.solid.bounds()
        cut = cut_of(specimen, r, float(np.max(np.asarray(hi) - np.asarray(lo))) / 64)
        pol, mat = polish.stone_masks(specimen, cut)
        assert not (pol & mat).any()
        assert pol.mean() > 0.2
        assert bool(mat.any()) is sandy
        if sandy:
            assert 0.05 < mat.sum() / cut.inside.sum() < 0.6
