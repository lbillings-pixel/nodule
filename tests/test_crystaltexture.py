"""A filled centre's crystal texture (a probe, ADR 0019 s.6.15): the milk is redistributed
(the stone's level kept on average), milkier at the crystals' bases and different per
crystal; the tint stronger inward, the same on average; off by default."""

from __future__ import annotations

import numpy as np
import pytest
from agatesim.fields import Phase

from nodule.render import crystaltexture as ct
from nodule.render.materials import OpticsTable
from nodule.render.record import STEPS, BandRecord


def _centre(n: int = 40_000) -> tuple[np.ndarray, np.ndarray, np.ndarray, BandRecord, int]:
    """A synthetic grid: quartz from step `first` to the last step, 300 crystals."""
    rng = np.random.default_rng(3)
    first = STEPS // 2
    t = rng.uniform(0.0, 1.0, n).astype(np.float32)
    grain = np.where(t >= first / STEPS, rng.integers(0, 300, n), -1).astype(np.int32)
    t[rng.random(n) < 0.05] = np.nan  # outside the stone
    rec = BandRecord.empty()
    rec.seen[:] = True
    rec.phase[first:] = Phase.QUARTZ
    return t, grain, rng.random(n), rec, first


def test_milk_is_redistributed_milkier_at_the_base_and_per_crystal() -> None:
    t, grain, _, rec, first = _centre()
    centre, u = ct.centre_depth(t, grain, rec, first)
    assert centre.sum() > 15_000
    assert not centre[~np.isfinite(t)].any()
    share = ct.milk_share(centre, u, grain)
    assert (share[~centre] == 0).all()
    assert share[centre].mean() == pytest.approx(1 / ct.CRYSTAL_MILK_PEAK, rel=1e-3)
    assert share[centre].max() <= 1.0
    base, tip = share[centre & (u < 0.2)].mean(), share[centre & (u > 0.8)].mean()
    assert base > 2.5 * tip
    # one crystal at one depth band: the same share's spread is the crystal's, not noise
    band = centre & (u > 0.4) & (u < 0.45)
    per = [share[band & (grain == g)].mean() for g in np.unique(grain[band])[:60]]
    assert np.std(per) > 0.05 * np.mean(per)
    # Negative control: milk added rather than redistributed (the base's share kept,
    # the tip's not lowered) fails the mean.
    added = np.maximum(share, 1 / ct.CRYSTAL_MILK_PEAK)
    assert added[centre].mean() != pytest.approx(1 / ct.CRYSTAL_MILK_PEAK, rel=1e-3)


def test_tint_is_stronger_inward_and_the_same_on_average() -> None:
    t, grain, _, rec, first = _centre()
    centre, u = ct.centre_depth(t, grain, rec, first)
    gain = ct.tint_gain(centre, u, grain, (0.3, 0.6, 0.1))
    assert (gain[:, ~centre] == 0).all()
    for c, mua in enumerate((0.3, 0.6, 0.1)):
        assert gain[c][centre].mean() == pytest.approx(0.0, abs=1e-4)
        assert (gain[c][centre] >= -mua).all()  # total absorption stays >= 0
    assert gain[1][centre & (u > 0.8)].mean() > 0 > gain[1][centre & (u < 0.2)].mean()
    # an untinted centre gains nothing
    assert not ct.tint_gain(centre, u, grain, (0.0, 0.0, 0.0)).any()


def test_a_direct_table_is_off_and_the_switch_moves_the_centre_milk_to_the_place_row() -> None:
    rec = BandRecord.empty()
    rec.seen[:] = True
    rec.phase[:] = Phase.CHALCEDONY
    rec.phase[STEPS // 2 :] = Phase.QUARTZ
    plain = OpticsTable(milk_mus=0.4, milk_from=STEPS // 2)
    assert not plain.crystal_texture
    assert plain.crystal_optics() is None
    on = OpticsTable(milk_mus=0.4, milk_from=STEPS // 2, crystal_texture=True)
    a, b = plain.materials(rec), on.materials(rec)
    assert a.white == -1
    assert b.white >= 0  # the crystal row, last
    quartz = np.asarray(OpticsTable().quartz_mus, float)
    mus_a, mus_b = np.asarray(a.mus, float), np.asarray(b.mus, float)
    assert np.allclose(mus_b[b.white], quartz + ct.CRYSTAL_MILK_PEAK * 0.4, rtol=1e-5)
    # plain: the centre's quartz rows carry the milk; on: no step row does
    assert np.isclose(mus_a[2:], quartz + 0.4, rtol=1e-5).all(axis=-1).any()
    assert not np.isclose(mus_b[2 : b.white], quartz + 0.4, rtol=1e-5).all(axis=-1).any()
    with pytest.raises(ValueError, match="place row"):
        OpticsTable(crystal_texture=True, white="rims", white_transport=1.0)
