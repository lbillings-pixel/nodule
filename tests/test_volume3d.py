"""nodule.volume3d: the drawn stone's 3D volume (ADR 0026 s.2)."""

from __future__ import annotations

import numpy as np
import pytest

from nodule.variety import build, draw_sheet_stone
from nodule.volume3d import build_stack, plan, spread_order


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


def test_an_order_missing_a_slice_is_refused() -> None:
    rec = draw_sheet_stone(102, 0)
    spec, _ = build(rec)
    m = plan(spec, rec, 24).n
    with pytest.raises(ValueError, match="every slice"):
        build_stack(spec, rec, 24, order=list(range(m - 1)))
