"""Ties in nodule._scipy.nearest_within: among equally near points the lowest
index wins, whatever order the search tree keeps them in (ADR 0024 s.9.1)."""

from __future__ import annotations

from itertools import permutations, product

import numpy as np
import pytest
from numpy.typing import NDArray

from nodule._scipy import nearest, nearest_within


def _first_nearest(points: np.ndarray, queries: np.ndarray, bound: float) -> NDArray[np.intp]:
    """Brute force: the lowest index among the nearest, or len(points) if none
    lies within `bound`. Integer coordinates keep the distances exact."""
    d2 = ((queries[:, None, :] - points[None, :, :]) ** 2).sum(axis=2)
    pick = np.argmin(d2, axis=1)
    far = d2[np.arange(len(queries)), pick] >= bound**2
    return np.asarray(np.where(far, len(points), pick), dtype=np.intp)


def _lattice() -> tuple[np.ndarray, np.ndarray]:
    """Points at cell centres and queries at cell corners: every query inside
    has 8 points at exactly the same distance."""
    rng = np.random.default_rng(7)
    pts = np.array(list(product(range(6), repeat=3)), dtype=np.float64) * 2 + 1
    pts = pts[rng.permutation(len(pts))]
    q = np.array(list(product(range(0, 13), repeat=3)), dtype=np.float64)
    return pts, q


@pytest.mark.parametrize("reverse", [False, True])
def test_ties_go_to_the_lowest_index(reverse: bool) -> None:
    pts, q = _lattice()
    if reverse:
        pts = pts[::-1].copy()
    dist, index = nearest_within(pts, q, 2.5)
    want = _first_nearest(pts, q, 2.5)
    assert np.array_equal(index, want)
    near = index < len(pts)
    assert np.allclose(dist[near], np.linalg.norm(q[near] - pts[index[near]], axis=1))
    assert np.all(np.isinf(dist[~near]))


def test_plain_tree_search_does_not_break_ties_by_index() -> None:
    """Negative control: the tree's own choice among tied points is not the
    lowest index (in one point order or the other), so the rule is needed.
    `nearest` is the plain tree search, as `nearest_within` was before; every
    lattice query has a point within the bound."""
    pts, q = _lattice()
    missed = 0
    for p in (pts, pts[::-1].copy()):
        missed += int(np.count_nonzero(np.not_equal(nearest(p, q), _first_nearest(p, q, 2.5))))
    assert missed > 0


def test_more_than_eight_tied_widens_the_search() -> None:
    """48 points all at distance sqrt(14) from the origin: more than the first
    8 the search asks for."""
    pts = np.array(
        sorted(
            {
                tuple(s * v for s, v in zip(sg, perm, strict=True))
                for perm in permutations((1, 2, 3))
                for sg in product((-1, 1), repeat=3)
            }
        ),
        dtype=np.float64,
    )
    assert len(pts) == 48
    for order in (np.arange(48), np.arange(48)[::-1], np.random.default_rng(3).permutation(48)):
        p = pts[order]
        dist, index = nearest_within(p, np.zeros((1, 3)), 10.0)
        assert index[0] == 0
        assert dist[0] == pytest.approx(np.sqrt(14))


def test_queries_with_nothing_in_range() -> None:
    pts = np.array([[0.0, 0.0, 0.0], [1.0, 0.0, 0.0]])
    dist, index = nearest_within(pts, np.array([[50.0, 0.0, 0.0], [0.5, 0.0, 0.0]]), 2.0)
    assert np.isinf(dist[0])
    assert index[0] == len(pts)
    assert index[1] == 0
    assert dist[1] == 0.5
    assert index.max() <= len(pts)  # no wrapped placeholder where indices are 32-bit
