"""Nodule's app: make one quick-preview stone in the browser (ADR 0024 s.9).

Runs inside Pyodide in a Web Worker. The same calls as the measuring harness
(runs/browser-stones/stone.py), so a seed gives the same recipe and the same pixels
here as natively. Progress goes through agatesim.progress to a callback; the app
cancels by ending the worker, so nothing here waits on a flag.
"""

from __future__ import annotations

import base64
import io
import json
import os
import time
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

os.environ.setdefault("AGATESIM_GPU", "0")
os.environ.setdefault("AGATESIM_NUMBA", "0")

import numpy as np
from agatesim import progress
from PIL import Image

# numpy's lazy parts that start-up does not need. scipy's array-API shim copies every
# public name of numpy (`from numpy import *`, then each name in dir(numpy)), which
# imports them all: about 2 s of each start on the phone stand-in
# (runs/phone-perf-2026-12-07). They are hidden only while the shim loads; numpy still
# imports any of them on first use (numpy.ma is, while a stone is made).
_UNUSED = frozenset({"char", "ctypeslib", "f2py", "ma", "polynomial", "rec", "strings", "testing"})


def _load_scipy_shim_lean() -> None:
    import importlib

    d = vars(np)
    old_dir, old_all = d.get("__dir__"), d.get("__all__")
    names = old_dir() if callable(old_dir) else list(d)
    d["__dir__"] = lambda: [n for n in names if n not in _UNUSED]
    if old_all is not None:
        d["__all__"] = [n for n in old_all if n not in _UNUSED]
    try:  # a private path: if a later scipy moves it, only the saving is lost
        importlib.import_module("scipy._lib._array_api")
    except ImportError:
        pass
    finally:
        for k, v in (("__dir__", old_dir), ("__all__", old_all)):
            if v is None:
                d.pop(k, None)
            else:
                d[k] = v


_load_scipy_shim_lean()

SHEETS = {"a": "agates", "t": "types", "f": "fragments"}
# rough shares of the time (ADR 0024 s.9 timings; agate recipes take up to ~15 s)
STAGES = (("recipe", 0.12), ("build", 0.68), ("face", 0.2))


class _Callback(progress.Tracker):
    """A tracker that hands each change to the app (throttled by agatesim), with
    agatesim's estimate of the time left."""

    def __init__(self, send: Callable[[float | None, str, float | None], None]) -> None:
        super().__init__()
        self._send = send

    def set(self, fraction: float | None, label: str | None = None) -> None:
        super().set(fraction, label)
        eta = self.snapshot()["eta_s"]
        self._send(self.fraction, self.label, eta if isinstance(eta, float) else None)


def recipe_of(kind: str, seed: int, index: int):
    """Stone `index` (from 0) of sheet `seed` of a kind: a = agates, t = other stones,
    f = brecciated jasper and puddingstone (their own sheets)."""
    if kind == "a":
        from nodule.variety import draw_sheet_stone

        return draw_sheet_stone(seed, index)
    from nodule.variety.types import draw_type_stone

    if kind == "f":
        from nodule.stonetype import FRAGMENT_KINDS

        return draw_type_stone(seed, index, kinds=FRAGMENT_KINDS)
    return draw_type_stone(seed, index)


# The 3D volume of a drawn stone (ADR 0026 s.2), in two steps so the app can show a
# forecast, and ask, before the long part: begin draws the recipe, grows the stone and
# cuts the first few slices (spread over the stone); finish cuts the rest. Held here
# between the two (one volume at a time; the app cancels by ending the worker).
TRIAL_SLICES = 4  # slices cut before the forecast (effective)
ASSEMBLE_S = 2.0  # cropping, smoothing: about 1-2 s in the browser (measured; effective)


@dataclass
class _Begun:
    """A volume between its two steps."""

    sid: str
    rec: Any
    spec: Any
    plan: Any
    order: list[int]
    got: list[Any]
    done: int  # slices cut so far
    spent_s: float  # seconds spent cutting them


_begun: list[_Begun] = []  # at most one


@dataclass
class _Held:
    """The last stone grown, kept while the worker lives: a face at the saw's position
    (ADR 0026 s.3) and its 3D volume are cut from it without growing it again."""

    sid: str
    rec: Any
    spec: Any
    ball: Any = None  # a thunder egg's host ball (ADR 0027), made at first need


_held: list[_Held] = []  # at most one (dropped before the next stone is grown)

PREVIEW_PX = 512  # a quick preview's pixels across the stone's longest side (an egg: its ball)


def _ball(held: _Held) -> Any:
    """The held stone's host ball if it is a thunder egg drawn with one, else None."""
    if held.rec.outline != "thunder-egg" or held.rec.ball is None:
        return None
    if held.ball is None:
        from nodule.eggball import Ball

        held.ball = Ball(held.spec.volume.solid, held.rec.ball, held.spec.max_slip_mm)
    return held.ball


def _scale_mm(held: _Held) -> float:
    """The length the quick preview's PREVIEW_PX pixels span: the stone's longest side,
    or an egg's ball (its diameter)."""
    ball = _ball(held)
    return 2.0 * float(ball.R) if ball is not None else _size_mm(held.spec)


class NotThisStoneError(ValueError):
    """The number now draws another recipe than the stone kept (an earlier generator)."""


def _sid(kind: str, seed: int, index: int) -> str:
    return f"{kind}{seed}-{index + 1:02d}"


def _size_mm(spec: Any) -> float:
    lo, hi = spec.volume.solid.bounds()
    return float(np.max(np.asarray(hi) - np.asarray(lo)))


def _grown(
    kind: str,
    seed: int,
    index: int,
    expect: str | None,
    spans: tuple[tuple[float, float], tuple[float, float]] | None,
    times: dict[str, float],
    trust: bool = False,
) -> _Held:
    """The stone, grown: the held one if it is this stone (and `expect`'s recipe), else
    drawn and grown anew (inside a tracker; `spans`: the recipe's and the growth's shares
    of the progress) and held. `expect`: the kept stone's recipe JSON; a number that now
    draws another recipe stops here (NotThisStoneError). `trust`: take the recipe from
    `expect` in place of drawing it (the caller vouches it was drawn by this generator;
    one that does not read back as the same JSON is drawn after all)."""
    from nodule.variety import build

    sid = _sid(kind, seed, index)
    if _held and _held[0].sid == sid:
        if expect is not None and _held[0].rec.model_dump_json() != expect:
            raise NotThisStoneError("NOT_THIS_STONE")
        return _held[0]
    _held.clear()  # before growing the next: never two stones in memory
    _begun.clear()
    (r0, r1), (b0, b1) = spans or ((0.0, 0.15), (0.15, 1.0))
    t = time.perf_counter()
    with progress.span(r0, r1, "Drawing the recipe"):
        rec = None
        if trust and expect is not None:
            from nodule.variety.recipe import StoneRecipe

            try:
                rec = StoneRecipe.model_validate_json(expect)
                if rec.model_dump_json() != expect:
                    rec = None
            except ValueError:  # pydantic's ValidationError is one
                rec = None
        if rec is None:  # not trusted, or the kept recipe does not read back: drawn as ever
            rec = recipe_of(kind, seed, index)
    if expect is not None and rec.model_dump_json() != expect:
        raise NotThisStoneError("NOT_THIS_STONE")
    times["recipe_s"] = time.perf_counter() - t
    t = time.perf_counter()
    with progress.span(b0, b1, "Growing the stone"):
        spec, _ = build(rec)
    times["build_s"] = time.perf_counter() - t
    h = _Held(sid, rec, spec)
    _held.append(h)
    return h


def _once_s(spec: Any) -> float:
    """The seconds this grown stone has spent so far on what it grows once, at first need
    (its Mn dendrites: `DendriteLayer.grow_s`). A forecast that multiplies a face's or a
    slice's time must leave this out (ADR 0026 s.3a)."""
    d = getattr(getattr(spec, "layers", None), "dendrites", None)
    return float(d.grow_s) if d is not None else 0.0


def volume_begin(
    kind: str,
    seed: int,
    index: int,
    send: Callable[[float | None, str, float | None], None],
    expect: str | None = None,
) -> str:
    """Draw and grow the stone, cut TRIAL_SLICES slices; JSON with the slice count, the
    seconds per slice so far and the forecast of the rest (seconds). `expect`: the kept
    stone's recipe JSON; a different recipe stops here (NotThisStoneError)."""
    from nodule.volume3d import cut_slice, plan, spread_order

    _begun.clear()
    with progress.using(_Callback(send)):
        held = _grown(kind, seed, index, expect, None, {})
    rec, spec = held.rec, held.spec
    if rec.outline == "thunder-egg" and rec.ball is None:  # unreachable for drawn stones
        raise ValueError("This thunder egg was drawn before its rock ball: draw it again.")
    p = plan(spec, rec, ball=_ball(held))
    b = _Begun(held.sid, rec, spec, p, spread_order(p.n), [None] * p.n, 0, 0.0)
    t, once = time.perf_counter(), _once_s(spec)
    for i in b.order[: min(TRIAL_SLICES, p.n)]:
        b.got[i] = cut_slice(spec, rec, p, i)
        b.done += 1
    # the slices' own time: dendrites grown inside these few are grown once, not per slice
    b.spent_s = time.perf_counter() - t - (_once_s(spec) - once)
    _begun.append(b)
    per = b.spent_s / b.done
    return json.dumps(
        {"slices": p.n, "per_slice_s": per, "forecast_s": per * (p.n - b.done) + ASSEMBLE_S}
    )


def volume_finish(
    send: Callable[[float | None, str, float | None], None],
) -> tuple[str, np.ndarray, np.ndarray]:
    """Cut the rest and assemble: (meta JSON, rgba uint8 (nz, ny, nx, 4), t uint8
    (nz, ny, nx)). Progress is the share of slices cut; the time left is the seconds per
    slice so far (the slices are spread over the stone) times the slices left."""
    from nodule.volume3d import assemble, cut_slice, window_map

    if not _begun:
        raise RuntimeError("No volume begun.")
    b = _begun[0]
    n = len(b.order)
    for i in b.order[b.done :]:
        t, once = time.perf_counter(), _once_s(b.spec)
        b.got[i] = cut_slice(b.spec, b.rec, b.plan, i)
        b.spent_s += time.perf_counter() - t - (_once_s(b.spec) - once)
        b.done += 1
        send(
            b.done / (n + 1),
            "Cutting it into slices",
            b.spent_s / b.done * (n - b.done) + ASSEMBLE_S,
        )
    send(n / (n + 1), "Smoothing its outside", ASSEMBLE_S)
    st = assemble(b.plan, b.got)
    _begun.clear()
    nx, ny, _ = st.dims
    # where a quick-preview face (the stone's own, or one at the saw) lies on the volume
    # (an egg's face spans its ball, with the plan's pad: see _face and _scale_mm)
    ball = b.plan.ball
    scale = 2.0 * float(ball.R) if ball is not None else _size_mm(b.spec)
    window = b.spec.window(b.plan.plane, scale / PREVIEW_PX, b.plan.pad)
    meta = {
        "id": b.sid,
        "dims": st.dims,
        "voxel_mm": st.voxel_mm,
        "cut_index": st.cut_index,
        "summary": b.rec.summary(),
        "face_map": window_map(st.s0, st.t0, st.voxel_mm, nx, ny, *window),
    }
    return json.dumps(meta), st.rgba, st.t


def _note_once(times: dict[str, float], spec: Any, before: float) -> None:
    """Record in `times` the part of the face's time ("face_s") that went into what the
    stone grows once ("once_s"; absent where nothing was grown): the page's forecasts
    count it once, not once per slice."""
    once = _once_s(spec) - before
    if once > 0:
        times["once_s"] = once


def _png(a: np.ndarray) -> str:
    buf = io.BytesIO()
    Image.fromarray(a).save(buf, "PNG")
    return base64.b64encode(buf.getvalue()).decode()


def palette(rgb: np.ndarray, inside: np.ndarray, n: int = 7) -> list[str]:
    """The face's main colours, dark to light (median cut of the stone's pixels)."""
    px = rgb[inside]
    if not len(px):
        return []
    step = max(1, len(px) // 40000)
    strip = Image.fromarray(px[::step][None, :, :].astype(np.uint8))
    q = strip.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = np.asarray((q.getpalette() or [])[: 3 * n], dtype=np.int64).reshape(-1, 3)
    used = sorted(set(np.asarray(q).ravel().tolist()))
    cols = sorted((tuple(int(v) for v in pal[i]) for i in used), key=lambda c: sum(c))
    return ["#{:02x}{:02x}{:02x}".format(*c) for c in cols]


def soft_edge(inside: np.ndarray) -> np.ndarray:
    """The cut-out's alpha: the stone's mask with its edge softened over about a pixel
    (a 3 x 3 mean, a little boosted), so the outline isn't stepped. Only the cut-out
    is softened; the picture itself stays exact."""
    m = np.pad(inside.astype(np.float64), 1, mode="edge")
    h, w = inside.shape
    mean = sum(m[dy : dy + h, dx : dx + w] for dy in range(3) for dx in range(3)) / 9.0
    return np.clip(np.rint(mean * 1.25 * 255), 0, 255).astype(np.uint8)


def _face(held: _Held, offset_mm: float = 0.0) -> tuple[Any, Any, Any, Any, Any]:
    """A grown stone's quick-preview face, PREVIEW_PX pixels across the stone's longest
    side, on the recipe's cut moved `offset_mm` along its normal (0: the recipe's own
    cut): the cut, its picture (exactly the harness's, no sheen; rows top to bottom), its
    polished and matte masks and its cut-out's alpha. One function for the stone's own
    face and for a face at the saw (ADR 0026 s.3), so both are drawn alike. The window is
    the same at every offset (the stone's box seen along the normal).
    A thunder egg with its ball (ADR 0027): the window widened to the ball, the stone
    evaluated only near the star, the ball dressed on (specks, shell, skin); the alpha is
    the ball's cover and the cut shell is matte (owner, 2026-12-10)."""
    from nodule.polish import stone_masks
    from nodule.sheet import preview_rgb
    from nodule.volume3d import saw_plane

    spec, rec = held.spec, held.rec
    plane = saw_plane(spec, rec, offset_mm)
    h = _scale_mm(held) / PREVIEW_PX
    ball = _ball(held)
    if ball is None:
        cut = spec.cut(plane, h)
        rgb = preview_rgb(cut, rec)
        polished, matte = (m[::-1] for m in stone_masks(spec, cut))
        return cut, rgb, polished, matte, soft_edge(np.asarray(cut.inside)[::-1])
    cut = spec.cut(plane, h, pad_mm=ball.pad_mm(spec.volume.solid, plane), only=ball.near_star)
    rgb, cover = ball.dress(cut, preview_rgb(cut, rec), rec.seed)
    polished, matte = (m[::-1] for m in stone_masks(spec, cut))
    inside = np.asarray(cut.inside)[::-1]
    matte = matte | ((cover >= 128) & ~inside)
    return cut, rgb, polished, matte, cover


def _cut_out(
    rgb: np.ndarray,
    alpha: np.ndarray,
    polished: np.ndarray,
    matte: np.ndarray,
    times: dict[str, float],
) -> tuple[np.ndarray, np.ndarray, list[int] | None]:
    """A face's cut-out: transparency round the stone (`alpha`), cropped to it with a few
    pixels round it, and the polished face's sheen (owner, 2026-12-07; `nodule.polish`,
    laid over the cut-out's own frame). Returns the cut-out (h, w, 4), its masks as one
    picture (`mask_png`) and the stone's box in the whole picture (None: the saw misses
    the stone)."""
    from nodule.polish import add_sheen, mask_png

    rgba = np.dstack([rgb, alpha])
    ys, xs = np.nonzero(alpha)
    box = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if len(xs) else None
    if box is not None:  # the cut-out is cropped to the stone, with a few pixels round it
        pad = 4
        y0, x0 = max(0, box[1] - pad), max(0, box[0] - pad)
        rgba = rgba[y0 : box[3] + pad, x0 : box[2] + pad]
        polished = polished[y0 : box[3] + pad, x0 : box[2] + pad]
        matte = matte[y0 : box[3] + pad, x0 : box[2] + pad]
    t = time.perf_counter()
    rgba[..., :3] = add_sheen(np.ascontiguousarray(rgba[..., :3]), polished, matte)
    times["sheen_s"] = time.perf_counter() - t
    return rgba, mask_png(polished, matte), box


def make(
    kind: str, seed: int, index: int, send: Callable[[float | None, str, float | None], None]
) -> str:
    """One stone: its picture (exactly the harness's, no sheen), a cut-out with
    transparency round the stone and the polished face's sheen, its masks, size, colours,
    summary and recipe, as JSON. The grown stone stays held (`_held`)."""
    tracker = _Callback(send)
    times: dict[str, float] = {}
    edges = progress.shares([w for _, w in STAGES])
    _held.clear()  # always drawn and grown anew: the page's estimates use its times
    with progress.using(tracker):
        held = _grown(kind, seed, index, None, (edges[0], edges[1]), times)
        rec, spec = held.rec, held.spec
        t, once = time.perf_counter(), _once_s(spec)
        with progress.span(*edges[2], "Sawing and polishing the face"):
            cut, rgb, polished, matte, alpha = _face(held)
        times["face_s"] = time.perf_counter() - t
        _note_once(times, spec, once)
    size_mm = _scale_mm(held)
    mm_per_px = size_mm / PREVIEW_PX
    rgba, masks, box = _cut_out(rgb, alpha, polished, matte, times)
    return json.dumps(
        {
            "id": held.sid,
            "summary": rec.summary(),
            "type": rec.stone_type.summary() if rec.stone_type is not None else None,
            "recipe_json": rec.model_dump_json(),
            "png": _png(rgb),
            "cutout": _png(rgba),
            "polish": _png(masks),
            "box": box,
            "size_mm": size_mm,
            "mm_per_px": mm_per_px,
            "w_mm": (box[2] - box[0]) * mm_per_px if box else 0.0,
            "h_mm": (box[3] - box[1]) * mm_per_px if box else 0.0,
            "palette": palette(rgb, np.asarray(cut.inside)[::-1]),
            "times": {k: round(v, 2) for k, v in times.items()},
        }
    )


def face_at(
    kind: str,
    seed: int,
    index: int,
    offset_mm: float,
    send: Callable[[float | None, str, float | None], None],
    expect: str | None = None,
    trust: bool = False,
) -> str:
    """A full quick preview at the saw (ADR 0026 s.3): the stone's face on the recipe's
    cut moved `offset_mm` along its normal, drawn as the stone's own face is. Cut from the
    held stone if it is this one, else the stone is drawn and grown first (`expect`,
    `trust`: see `_grown`; "held" in the JSON says which). JSON: the whole picture without
    sheen ("png") and its masks ("masks", `mask_png`, the same frame: the 3D view lays its
    own sheen), the cut-out with the sheen ("cutout"), the stone's box in the picture
    (null: the saw misses the stone there), the scale and the times."""
    from nodule.polish import mask_png

    tracker = _Callback(send)
    times: dict[str, float] = {}
    edges = progress.shares([w for _, w in STAGES])
    was_held = bool(_held) and _held[0].sid == _sid(kind, seed, index)
    with progress.using(tracker):
        held = _grown(kind, seed, index, expect, (edges[0], edges[1]), times, trust)
        t, once = time.perf_counter(), _once_s(held.spec)
        span = (0.0, 1.0) if was_held else edges[2]
        with progress.span(*span, "Sawing and polishing the face"):
            _, rgb, polished, matte, alpha = _face(held, float(offset_mm))
        times["face_s"] = time.perf_counter() - t
        _note_once(times, held.spec, once)
    mm_per_px = _scale_mm(held) / PREVIEW_PX
    whole = mask_png(polished, matte)
    rgba, _, box = _cut_out(rgb, alpha, polished, matte, times)
    return json.dumps(
        {
            "id": held.sid,
            "offset_mm": float(offset_mm),
            "held": was_held,
            "png": _png(rgb),
            "masks": _png(whole),
            "cutout": _png(rgba) if box is not None else None,
            "box": box,
            "mm_per_px": mm_per_px,
            "w_mm": (box[2] - box[0]) * mm_per_px if box else 0.0,
            "h_mm": (box[3] - box[1]) * mm_per_px if box else 0.0,
            "times": {k: round(v, 2) for k, v in times.items()},
        }
    )
