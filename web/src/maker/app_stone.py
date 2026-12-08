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


def make(
    kind: str, seed: int, index: int, send: Callable[[float | None, str, float | None], None]
) -> str:
    """One stone: its picture (exactly the harness's, no sheen), a cut-out with
    transparency round the stone and the polished face's sheen (owner, 2026-12-07;
    `nodule.polish`, laid over the cut-out's own frame), its masks, size, colours,
    summary and recipe, as JSON."""
    from nodule.polish import add_sheen, mask_png, stone_masks
    from nodule.sheet import preview_rgb
    from nodule.variety import build
    from nodule.variety.layers import cut_of

    tracker = _Callback(send)
    times: dict[str, float] = {}
    edges = progress.shares([w for _, w in STAGES])
    with progress.using(tracker):
        t = time.perf_counter()
        with progress.span(*edges[0], "Drawing the recipe"):
            rec = recipe_of(kind, seed, index)
        times["recipe_s"] = time.perf_counter() - t
        t = time.perf_counter()
        with progress.span(*edges[1], "Growing the stone"):
            spec, _ = build(rec)
        times["build_s"] = time.perf_counter() - t
        t = time.perf_counter()
        with progress.span(*edges[2], "Sawing and polishing the face"):
            lo, hi = spec.volume.solid.bounds()
            size_mm = float(np.max(np.asarray(hi) - np.asarray(lo)))
            cut = cut_of(spec, rec, size_mm / 512)
            rgb = preview_rgb(cut, rec)
            polished, matte = (m[::-1] for m in stone_masks(spec, cut))
        times["face_s"] = time.perf_counter() - t
    inside = np.asarray(cut.inside)[::-1]  # rows top to bottom, as the picture
    alpha = soft_edge(inside)
    rgba = np.dstack([rgb, alpha])
    ys, xs = np.nonzero(alpha)
    mm_per_px = size_mm / 512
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
    return json.dumps(
        {
            "id": f"{kind}{seed}-{index + 1:02d}",
            "summary": rec.summary(),
            "type": rec.stone_type.summary() if rec.stone_type is not None else None,
            "recipe_json": rec.model_dump_json(),
            "png": _png(rgb),
            "cutout": _png(rgba),
            "polish": _png(mask_png(polished, matte)),
            "box": box,
            "size_mm": size_mm,
            "mm_per_px": mm_per_px,
            "w_mm": (box[2] - box[0]) * mm_per_px if box else 0.0,
            "h_mm": (box[3] - box[1]) * mm_per_px if box else 0.0,
            "palette": palette(rgb, inside),
            "times": {k: round(v, 2) for k, v in times.items()},
        }
    )
