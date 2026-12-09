"""Crystals in a quartz-filled centre's look (owner, 2026-12-08: "try D, the combo
approach"; ADR 0019 s.6.15). On by default for quartz-filled centres since the
owner's go-ahead, 2026-12-08 evening (`OpticsTable.crystal_texture`, set by `optics_for`).

agatesim already grows the centre's quartz as crystals (agatesim ADR 0037: blue-noise
sites on the last band, prisms with axes about the wall's normal, the first to arrive
owning each point), so they stand off the wall, widen inward and meet in a seam. Each
grid node knows its crystal (`Fields.grain`, kept by `GrowthGrid.fill`) and its growth
time. The renderer otherwise gives every centre node one material; here:

- milk (B + C): each node takes milky quartz's scattering (`OpticsTable.crystal_optics`,
  CRYSTAL_MILK_PEAK times the stone's milk) with a share that falls from a crystal's
  base to its tip (BASE_MILK to TIP_MILK) and differs per crystal (+-GRAIN_SPREAD). The
  shares are scaled so their mean over the centre's nodes is 1 / CRYSTAL_MILK_PEAK: the
  stone's milk level (the owner's, per stone) is redistributed, not added to.
- colour (D): a tinted centre's colour-centre absorption, as a gain on each node, from
  TINT_BASE at the crystals' bases to TINT_TIP at the middle, +-TINT_GRAIN per crystal,
  scaled to mean 1 over the centre: stronger inward, the same on average.

Every number here is `effective` and an ASSUMPTION: no source gives crystal texture on a
hand-sized agate's cut face (runs/overnight-2026-12-08/REPORT.md s.3; *speculative*).
Appearance only, no claim about how the quartz grew (ADR 0002)."""

from __future__ import annotations

import numpy as np
from agatesim.fields import Phase
from numpy.typing import NDArray

from nodule.render.record import STEPS, BandRecord

F32 = NDArray[np.float32]

BASE_MILK, TIP_MILK = 1.6, 0.4  # a crystal's milk at its base and its tip, x the mean
GRAIN_SPREAD = 0.35  # per crystal, x(1 +- this)
CRYSTAL_MILK_PEAK = 2.4  # the place row's milk, x the stone's: no node's share past 1
TINT_BASE, TINT_TIP = 0.5, 1.5  # the colour centres at a crystal's base and the middle
TINT_GRAIN = 0.25  # per crystal, x(1 +- this)


def _unit_hash(grain: NDArray[np.int64], salt: int) -> NDArray[np.float64]:
    """A fixed number in [0, 1) per crystal id (the same in every cut and run)."""
    x = (grain.astype(np.uint64) * np.uint64(2654435761) + np.uint64(salt)) % np.uint64(1 << 32)
    x = (x ^ (x >> np.uint64(15))) * np.uint64(2246822519) % np.uint64(1 << 32)
    return (x ^ (x >> np.uint64(13))).astype(np.float64) / 2**32


def centre_depth(
    values: F32, grain: NDArray[np.int32], bands: BandRecord, first: int
) -> tuple[NDArray[np.bool_], NDArray[np.float64]]:
    """The centre's nodes (a crystal id, laid at or after step `first`) and each one's
    place from the crystals' base (0) to the last quartz step seen (1), by growth time."""
    t = values.astype(np.float64)
    ok = np.isfinite(t) & (grain >= 0)
    k = np.floor(np.where(ok, t, 0.0) * STEPS)
    centre = ok & (k >= first)
    quartz = np.flatnonzero(bands.seen & (bands.phase == Phase.QUARTZ))
    quartz = quartz[quartz >= first]
    u = np.zeros(values.shape)
    if not centre.any() or not quartz.size:
        return np.zeros(values.shape, bool), u
    t0, t1 = first / STEPS, (int(quartz.max()) + 1) / STEPS
    u[centre] = np.clip((t[centre] - t0) / max(t1 - t0, 1e-9), 0.0, 1.0)
    return centre, u


def milk_share(centre: NDArray[np.bool_], u: NDArray[np.float64], grain: NDArray[np.int32]) -> F32:
    """Each node's share of the milky place row (0 off the centre); mean over the centre
    1 / CRYSTAL_MILK_PEAK."""
    out = np.zeros(centre.shape, np.float32)
    if not centre.any():
        return out
    g = _unit_hash(grain[centre].astype(np.int64), 1)
    f = (BASE_MILK + (TIP_MILK - BASE_MILK) * u[centre]) * (1 + GRAIN_SPREAD * (2 * g - 1))
    f *= 1.0 / float(f.mean())
    out[centre] = np.clip(f / CRYSTAL_MILK_PEAK, 0.0, 1.0)
    return out


def tint_gain(
    centre: NDArray[np.bool_],
    u: NDArray[np.float64],
    grain: NDArray[np.int32],
    tint_mua: tuple[float, float, float],
) -> NDArray[np.float32]:
    """The colour centres' added absorption (3, ...) at each node: (r - 1) x tint_mua,
    r falling from TINT_TIP inward to TINT_BASE at the base, mean 1 over the centre."""
    out = np.zeros((3, *centre.shape), np.float32)
    if not centre.any() or not any(v > 0 for v in tint_mua):
        return out
    g = _unit_hash(grain[centre].astype(np.int64), 2)
    r = (TINT_BASE + (TINT_TIP - TINT_BASE) * u[centre]) * (1 + TINT_GRAIN * (2 * g - 1))
    r *= 1.0 / float(r.mean())
    for c in range(3):
        out[c][centre] = ((r - 1.0) * tint_mua[c]).astype(np.float32)
    return out
