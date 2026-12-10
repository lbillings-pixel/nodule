"""The thunder egg's host ball (ADR 0027): the draws, the shell and knob checks, the
ball's box, the trims' exactness and world-fixed faces, each with a negative control."""

from __future__ import annotations

from collections import Counter
from dataclasses import replace

import numpy as np
import pytest

from nodule.eggball import (
    HOST_TINT,
    SHELL_SHARES,
    SKIN_CHANCE,
    Ball,
    EggBall,
    draw_ball,
    knob_relief,
    shell_thinnest,
)
from nodule.sheet import HOST_RGB, preview_rgb
from nodule.specimen import Specimen
from nodule.variety import StoneRecipe, build
from nodule.variety.draw import draw_sheet_stone


@pytest.fixture(scope="module")
def egg() -> tuple[StoneRecipe, Specimen, Ball]:
    """Cabinet egg a102-07 (a sinuous star, about 10 s to grow)."""
    rec = draw_sheet_stone(102, 6)
    assert rec.outline == "thunder-egg"
    assert rec.ball is not None
    spec, _ = build(rec)
    return rec, spec, Ball(spec.volume.solid, rec.ball, spec.max_slip_mm)


def test_draws_follow_the_owners_shares() -> None:
    balls = [draw_ball(s) for s in range(4000)]
    counts = Counter(b.shell for b in balls)
    for name, share in SHELL_SHARES.items():
        assert counts[name] / 4000 == pytest.approx(share, abs=0.025)
    assert np.mean([b.skin_mm > 0 for b in balls]) == pytest.approx(SKIN_CHANCE, abs=0.03)
    assert draw_ball(7) == draw_ball(7)
    assert HOST_TINT.tolist() == list(HOST_RGB["thunder-egg"])


def test_only_eggs_carry_a_ball(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    rec = egg[0]
    assert "shell " in rec.summary()
    other = draw_sheet_stone(102, 0)
    assert other.outline != "thunder-egg"
    assert other.ball is None
    # kept stones' recipe JSON must still match: no "ball" key where there is no ball
    # (negative control: the egg's JSON has one); an egg's JSON reads back the same
    assert '"ball"' not in other.model_dump_json()
    assert '"ball"' in rec.model_dump_json()
    again = StoneRecipe.model_validate_json(rec.model_dump_json())
    assert again == rec
    assert again.model_dump_json() == rec.model_dump_json()
    with pytest.raises(ValueError, match="only a thunder egg"):
        StoneRecipe.model_validate(other.model_dump() | {"ball": draw_ball(1).model_dump()})


def test_shell_wraps_every_arm(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """3D sampling over the whole star: the shell is at least the tip thickness. Negative
    control: a bare spheroid just holding the star's box leaves arm ends bare."""
    rec, spec, ball = egg
    assert isinstance(rec.ball, EggBall)
    assert shell_thinnest(ball) >= 0.95 * rec.ball.tip_mm
    bare = Ball(spec.volume.solid, rec.ball)
    lo, hi = (np.asarray(a) for a in spec.volume.solid.bounds())
    bare.R, bare.tip = 0.5 * float(np.max(hi - lo)), 0.0
    bare._union = lambda sphere, star: sphere  # type: ignore[method-assign]  # pyright: ignore[reportPrivateUsage]
    assert shell_thinnest(bare) < 0.5 * rec.ball.tip_mm


def test_knobs_give_relief(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """Negative control: the same ball without its knobs has none."""
    ball = egg[2]
    assert knob_relief(ball) > 0.005 * ball.R
    assert not knob_relief(ball, knobs=False) > 0.005 * ball.R


def test_box_holds_the_ball(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """Every sampled point inside the ball lies in `bounds` (a proven bound, about 0.1 R
    loose). Negative control: the bare spheroid's own box (c +- R) misses the knobs and
    arm bumps."""
    ball = egg[2]
    lo, hi = ball.bounds()
    pad = 0.3 * ball.R
    pts = np.random.default_rng(3).uniform(lo - pad, hi + pad, (400_000, 3))
    inside = pts[ball.level(pts) > 0]
    assert len(inside) > 1000
    assert np.all((inside >= lo) & (inside <= hi))
    assert not np.all(np.abs(inside - ball.c) <= ball.R)


def _dress(
    rec: StoneRecipe, spec: Specimen, ball: Ball, h: float, trim: bool, offset: float = 0.0
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    base = spec.plane(rec.cut)
    plane = replace(base, origin=base.origin + offset * base.normal)
    pad = ball.pad_mm(spec.volume.solid, plane)
    cut = spec.cut(plane, h, pad_mm=pad, only=ball.near_star if trim else None)
    pic, cover = ball.dress(cut, preview_rgb(cut, rec), rec.seed)
    return pic, cover, cut.s, cut.t, np.asarray(cut.inside)[::-1]


def test_trims_change_no_pixel(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """The cut evaluated only near the star and the knobs read only where they can
    show give the same face as the full cut and `level` (ADR 0027 s.5). Negative
    control: a zero knob bound (knobs dropped where they show) changes pixels."""
    rec, spec, ball = egg
    h = 2.2 * ball.R / 160
    pic, cover, *_ = _dress(rec, spec, ball, h, trim=True)
    ball.face_level = ball.level  # type: ignore[method-assign]
    try:
        ref, ref_cover, *_ = _dress(rec, spec, ball, h, trim=False)
    finally:
        del ball.face_level
    assert np.array_equal(pic, ref)
    assert np.array_equal(cover, ref_cover)
    assert cover[0].max() == 0
    assert cover[-1].max() == 0
    assert cover[:, 0].max() == 0
    assert cover[:, -1].max() == 0
    orig = ball.face_level
    ball.face_level = lambda p: orig(p, 0.0)  # type: ignore[method-assign]
    try:
        loose, loose_cover, *_ = _dress(rec, spec, ball, h, trim=True)
    finally:
        del ball.face_level
    assert not (np.array_equal(loose, ref) and np.array_equal(loose_cover, ref_cover))
    # (control) a cut mask that reaches 1 mm short of the star leaves pixels out: the cut
    # refuses it (a left-out point lies in the stone) or the face differs
    near = ball.near_star
    ball.near_star = lambda p: near(p, reach_mm=-1.0)  # type: ignore[method-assign]
    try:
        short, short_cover, *_ = _dress(rec, spec, ball, h, trim=True)
    except ValueError:
        pass
    else:
        assert not (np.array_equal(short, ref) and np.array_equal(short_cover, ref_cover))
    finally:
        del ball.near_star


def test_the_3d_stack_holds_the_whole_ball(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """An egg's stack spans its ball (n voxels across its diameter), the ball's volume
    filled and clear of the stack's crop, the translucency on the star alone. Negative
    control: the star's own plan (no ball) is too short to hold the ball."""
    from nodule.volume3d import build_stack, plan

    rec, spec, ball = egg
    n = 40
    p = plan(spec, rec, n, ball=ball)
    assert p.h == pytest.approx(2 * ball.R / n)
    st = build_stack(spec, rec, n)  # the plan makes its own ball from the recipe
    occ = st.rgba[..., 3] > 127
    a, c = ball.R, ball.R * ball.flat
    want = 4 / 3 * np.pi * a * a * c / st.voxel_mm**3
    assert 0.85 * want < occ.sum() < 1.25 * want
    for ax in range(3):
        ends = np.take(occ, [0, -1], axis=ax)
        assert not ends.any()
    assert np.all(st.t[~occ] == 0)
    assert st.t.any()
    lo, hi = (np.asarray(x) for x in spec.volume.solid.bounds())
    bare = plan(spec, rec.model_copy(update={"ball": None}), n)
    assert bare.n * bare.h < 2 * ball.R * ball.flat < p.n * p.h
    assert float(np.max(hi - lo)) < 2 * ball.R


def test_face_is_fixed_in_world_coordinates(egg: tuple[StoneRecipe, Specimen, Ball]) -> None:
    """A face at twice the spacing equals the finer face at their shared pixel centres
    on the ball's own pixels (grains, noise and edge in world mm; the agate's own
    agreement is ADR 0005's, tests/test_specimen.py). Negative control: a plane moved
    a quarter of a coarse pixel along its normal differs there."""
    rec, spec, ball = egg
    h = 2.2 * ball.R / 120

    def shared(a: tuple[np.ndarray, ...], b: tuple[np.ndarray, ...]) -> bool:
        pa, ca, sa, ta, ia = a
        pb, cb, sb, tb, ib = b
        js = np.flatnonzero(np.isin(np.rint(sb / h * 2), np.rint(sa / h * 2)))
        ks = np.flatnonzero(np.isin(np.rint(tb / h * 2), np.rint(ta / h * 2)))
        ja = np.searchsorted(np.rint(sa / h * 2), np.rint(sb[js] / h * 2))
        ka = np.searchsorted(np.rint(ta / h * 2), np.rint(tb[ks] / h * 2))
        rows_a, rows_b = len(ta) - 1 - ka, len(tb) - 1 - ks  # pictures run top to bottom
        host = ~ia[np.ix_(rows_a, ja)] & ~ib[np.ix_(rows_b, js)]
        assert host.sum() > 1000
        same_pic = np.array_equal(pa[np.ix_(rows_a, ja)][host], pb[np.ix_(rows_b, js)][host])
        same_cover = np.array_equal(ca[np.ix_(rows_a, ja)][host], cb[np.ix_(rows_b, js)][host])
        return same_pic and same_cover

    coarse = _dress(rec, spec, ball, h, trim=True)
    fine = _dress(rec, spec, ball, h / 2, trim=True)
    assert shared(coarse, fine)
    moved = _dress(rec, spec, ball, h / 2, trim=True, offset=h / 4)
    assert not shared(coarse, moved)
