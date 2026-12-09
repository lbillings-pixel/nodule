"""Stones formed in beds or conglomerates are rounded (owner, 2026-12-10; ADR 0024
s.14): jasper, brecciated jasper and puddingstone never take lobes. Negative control:
banded jasper keeps the nodule outlines, so its irregular stones keep their lumps."""

from collections.abc import Iterable, Sequence

from nodule.stonetype import FRAGMENT_KINDS, KINDS, Kind
from nodule.variety.types import (
    ROUNDED_KINDS,
    _type_plan,  # pyright: ignore[reportPrivateUsage]  # the cheap plan: no stone drawn
    draw_type_stone,
)


def _first(
    kinds: Sequence[Kind], want_kind: str, want_outline: str, seeds: Iterable[int] = range(40)
) -> tuple[int, int]:
    for seed in seeds:
        _, types, outlines = _type_plan(seed, 12, kinds)
        for i, (k, o) in enumerate(zip(types, outlines, strict=True)):
            if k == want_kind and o == want_outline:
                return seed, i
    raise AssertionError(f"no {want_kind} {want_outline} in the seeds tried")


def test_rounded_kinds_take_no_lobes():
    for kinds, kind in [(KINDS, "jasper"), (FRAGMENT_KINDS, "puddingstone")]:
        assert kind in ROUNDED_KINDS
        for outline in ("irregular", "vesicle"):
            seed, i = _first(kinds, kind, outline)
            r = draw_type_stone(seed, i, kinds=kinds)
            assert r.outline == "vesicle"
            assert r.solid.preset == "vesicle-round"


def test_banded_jasper_keeps_its_lumps():
    """(control) an irregular banded jasper is still drawn lumpy and recorded so."""
    assert "banded-jasper" not in ROUNDED_KINDS
    seed, i = _first(KINDS, "banded-jasper", "irregular")
    r = draw_type_stone(seed, i)
    assert r.outline == "irregular"
    assert r.solid.preset != "vesicle-round"
