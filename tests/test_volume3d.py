"""nodule.volume3d: the drawn stone's 3D volume (ADR 0026 s.2)."""

from __future__ import annotations

import numpy as np
import pytest
from numpy.typing import NDArray

from nodule.variety import build, draw_sheet_stone
from nodule.variety.types import draw_type_stone
from nodule.volume3d import build_stack, plan, saw_plane, spread_order, window_map


@pytest.mark.parametrize("n", [1, 2, 3, 7, 64, 244, 304])
def test_spread_order_names_every_slice_once(n: int) -> None:
    order = spread_order(n)
    assert sorted(order) == list(range(n))


def test_spread_order_samples_the_whole_stack_early() -> None:
    # the first eight slices reach both ends' quarters (a forecast from them is fair)
    order = spread_order(240)[:8]
    assert min(order) < 60
    assert max(order) >= 180
    # negative control: plain order does not
    plain = list(range(240))[:8]
    assert max(plain) < 180


def test_the_volume_does_not_depend_on_the_order() -> None:
    rec = draw_sheet_stone(102, 0)  # a102-01, a quick pebble
    spec, _ = build(rec)
    n = 40  # coarse, for speed
    m = plan(spec, rec, n).n
    a = build_stack(spec, rec, n)
    b = build_stack(spec, rec, n, order=list(range(m))[::-1])
    assert np.array_equal(a.rgba, b.rgba)
    assert np.array_equal(a.t, b.t)
    assert (a.cut_index, a.s0, a.t0, a.dims) == (b.cut_index, b.s0, b.t0, b.dims)
    # the stone is in it, with the softened rim (alpha between 0 and 255 somewhere)
    alpha = a.rgba[..., 3]
    assert alpha.max() == 255
    assert ((alpha > 0) & (alpha < 255)).any()


def _agreement(
    st_alpha: NDArray[np.uint8],
    inside: NDArray[np.bool_],
    fmap: list[float],
    flip_v: bool = False,
) -> float:
    """The share of a volume slice's voxels (alpha > 127, rows bottom to top) that agree
    with a face's inside mask (rows bottom to top), each voxel looked up in the face
    through the map."""
    ny, nx = st_alpha.shape
    h, w = inside.shape
    u: NDArray[np.float64] = fmap[0] * (np.arange(nx, dtype=np.float64) + 0.5) / nx + fmap[1]
    v: NDArray[np.float64] = fmap[2] * (np.arange(ny, dtype=np.float64) + 0.5) / ny + fmap[3]
    if flip_v:
        v = 1.0 - v
    col = np.clip(np.floor(u * w).astype(np.int64), 0, w - 1)
    row = np.clip(np.floor(v * h).astype(np.int64), 0, h - 1)
    looked: NDArray[np.bool_] = inside[row][:, col]
    agree: NDArray[np.bool_] = (st_alpha > 127) == looked
    return float(agree.mean())


def test_a_face_at_the_saw_lies_on_its_slice_of_the_volume() -> None:
    # ADR 0026 s.3: the saw's offset (mm from the recipe's cut, along its normal) and the
    # face picture's place on the volume (window_map). t0-05: an irregular outline (a
    # pebble's oval reads the same upside down, so it could not catch a flipped picture)
    rec = draw_type_stone(0, 4)
    spec, _ = build(rec)
    st = build_stack(spec, rec, 40)
    nx, ny, nz = st.dims
    size = st.voxel_mm * 40
    window = spec.window(saw_plane(spec, rec), size / 160)
    fmap = window_map(st.s0, st.t0, st.voxel_mm, nx, ny, *window)
    # a slice well off the recipe's cut, where the stone is clearly narrower than at the
    # mirrored slice on the other side (the stone is not symmetric about its cut)
    areas = (st.rgba[..., 3] > 127).sum(axis=(1, 2))
    pairs = [
        (i, 2 * st.cut_index - i)
        for i in range(2, nz - 2)
        if i != st.cut_index and 2 <= 2 * st.cut_index - i < nz - 2
    ]
    i, mirror = max(pairs, key=lambda p: abs(int(areas[p[0]]) - int(areas[p[1]])))
    assert abs(int(areas[i]) - int(areas[mirror])) > 0.1 * areas.max()

    def face(k: int) -> NDArray[np.bool_]:
        plane = saw_plane(spec, rec, (k - st.cut_index) * st.voxel_mm)
        cut = spec.cut(plane, size / 160)
        # the window is the same at every offset
        assert np.array_equal(cut.s, window[0])
        assert np.array_equal(cut.t, window[1])
        return np.asarray(cut.inside, dtype=np.bool_)

    here = face(i)
    good = _agreement(st.rgba[i, ..., 3], here, fmap)
    wrong_sign = _agreement(st.rgba[i, ..., 3], face(mirror), fmap)
    upside_down = _agreement(st.rgba[i, ..., 3], here, fmap, flip_v=True)
    print(f"agreement {good:.3f}, mirrored offset {wrong_sign:.3f}, flipped {upside_down:.3f}")
    assert good > 0.97
    # negative controls: the mirrored offset (a wrong sign), and the picture upside down
    assert wrong_sign < 0.95
    assert upside_down < 0.95
    # offset 0 is the recipe's own plane, untouched
    assert np.array_equal(saw_plane(spec, rec).origin, spec.plane(rec.cut).origin)


def test_an_order_missing_a_slice_is_refused() -> None:
    rec = draw_sheet_stone(102, 0)
    spec, _ = build(rec)
    m = plan(spec, rec, 24).n
    with pytest.raises(ValueError, match="every slice"):
        build_stack(spec, rec, 24, order=list(range(m - 1)))
