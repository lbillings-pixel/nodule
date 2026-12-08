"""The phone library (owner, 2026-12-07; ADR 0024 s.10): stones drawn ahead of time, so
a phone shows one at once instead of running the stone maker (25-30 s to start on a
phone-speed CPU, 1-6 min for most agates).

Each stone is the app's own `app_stone.make` run natively with the browser's settings
(AGATESIM_GPU=0, AGATESIM_NUMBA=0, one-thread searches): the same recipe and the same
pixels as the browser draws for that stone number (ADR 0024 s.9: 29 stones checked to
the pixel). Addresses come from a fixed generator per family, in the app's own range
(sheets 10 000 to 9 999 999, any of 12 stones), so a library stone can also be made on
a desktop from its number.

Writes OUT/<family>/<id>.webp (the cut-out with its sheen, quality 90), OUT/<family>/<id>.json
(everything make() returns but the pictures and the recipe text, which the app never reads
and which made up most of the library: owner, 2026-12-08, ADR 0024; a desktop draws the
recipe again from the stone's number) and OUT/<family>.json (the ids, in order).
Resumes: stones already written are kept. usage:
  build_library.py OUT [--per-family N] [--procs P] [--families atf]
"""

from __future__ import annotations

import argparse
import base64
import io
import json
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

HERE = Path(__file__).resolve().parent
FAMILY_SEED = {"a": 20261207, "t": 20261208, "f": 20261209}  # fixed: the library's addresses
SHEET_LO, SHEET_HI = 10_000, 9_999_999  # web/src/data/stones.ts randomAddress


def addresses(family: str, n: int) -> list[tuple[int, int]]:
    """n distinct (sheet, index) of a family, from its fixed generator."""
    import numpy as np

    rng = np.random.default_rng(FAMILY_SEED[family])
    out: list[tuple[int, int]] = []
    seen: set[tuple[int, int]] = set()
    while len(out) < n:
        a = (int(rng.integers(SHEET_LO, SHEET_HI + 1)), int(rng.integers(0, 12)))
        if a not in seen:
            seen.add(a)
            out.append(a)
    return out


def _init() -> None:
    os.environ["AGATESIM_GPU"] = "0"
    os.environ["AGATESIM_NUMBA"] = "0"
    for v in ("OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS"):
        os.environ[v] = "1"
    sys.path.insert(0, str(HERE.parent / "src" / "maker"))
    import agatesim._scipy as sc

    class _OneThread(sc.KDTree):  # one thread per search, as in the browser
        def query(self, *a, **k):  # type: ignore[no-untyped-def]
            k["workers"] = 1
            return super().query(*a, **k)

    sc.KDTree = _OneThread  # type: ignore[misc]


def draw(family: str, sheet: int, index: int, out: str) -> tuple[str, float, str | None]:
    import app_stone  # type: ignore[import-not-found]
    from PIL import Image

    t = time.perf_counter()
    sid = f"{family}{sheet}-{index + 1:02d}"
    try:
        r = json.loads(app_stone.make(family, sheet, index, lambda *a: None))
    except Exception as e:  # a stone that fails is left out and logged
        return sid, time.perf_counter() - t, repr(e)
    d = Path(out) / family
    im = Image.open(io.BytesIO(base64.b64decode(r.pop("cutout"))))
    r.pop("png", None)
    r.pop("polish", None)
    r.pop("recipe_json", None)
    (d / f"{sid}.json").write_text(json.dumps(r), "utf-8")
    # the picture last, through a temporary name: a resumed run skips a stone only when
    # its picture is whole, and its json is then there too
    im.save(d / f"{sid}.tmp.webp", "WEBP", quality=90, method=6)
    (d / f"{sid}.tmp.webp").replace(d / f"{sid}.webp")
    return sid, time.perf_counter() - t, None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--per-family", type=int, default=1000)
    ap.add_argument("--procs", type=int, default=10)
    ap.add_argument("--families", default="atf")
    a = ap.parse_args()
    out = Path(a.out)
    jobs = []
    for f in a.families:
        (out / f).mkdir(parents=True, exist_ok=True)
        addr = addresses(f, a.per_family)
        ids = [f"{f}{s}-{i + 1:02d}" for s, i in addr]
        jobs += [(f, s, i) for (s, i), sid in zip(addr, ids, strict=True)
                 if not (out / f / f"{sid}.webp").exists()]  # fmt: skip
    print(f"{len(jobs)} stones to draw with {a.procs} processes", flush=True)
    t0, done, failed = time.perf_counter(), 0, []
    with ProcessPoolExecutor(a.procs, initializer=_init) as ex:
        futs = [ex.submit(draw, f, s, i, str(out)) for f, s, i in jobs]
        for fut in as_completed(futs):
            sid, sec, err = fut.result()
            done += 1
            if err:
                failed.append((sid, err))
            print(f"{done}/{len(jobs)} {sid} {sec:.0f} s{' FAILED ' + err if err else ''}"
                  f" ({time.perf_counter() - t0:.0f} s)", flush=True)  # fmt: skip
    for f in a.families:  # the index: the stones that exist, in the generator's order
        ids = [f"{f}{s}-{i + 1:02d}" for s, i in addresses(f, a.per_family)]
        ok = [i for i in ids if (out / f / f"{i}.webp").exists()]
        (out / f"{f}.json").write_text(json.dumps(ok), "utf-8")
        print(f"{f}: {len(ok)} of {len(ids)} stones", flush=True)
    if failed:
        print("failed:", failed, flush=True)


if __name__ == "__main__":
    main()
