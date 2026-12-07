"""The polished face's masks (`nodule.polish.mask_png`) for renders made before the sheen
(2026-12-07): each stone rebuilt and cut at its render's own frame (as
`nodule.varietyrender.render_stone` cuts it), saved as stone-NN-polish.png beside its
look. Skips folders that have them. usage: polish_masks.py FOLDER... (render folders
holding stone-NN-look.png and log.jsonl or row.json)"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image

from nodule.polish import mask_png, stone_masks
from nodule.stonetype import FRAGMENT_KINDS, KINDS
from nodule.variety import build, cut_of, draw_sheet
from nodule.variety.recipe import StoneRecipe
from nodule.variety.types import draw_type_sheet
from nodule.varietyrender import WHOLE_PX


def recipes(folder: Path) -> list[tuple[str, StoneRecipe]]:
    """(stone number "NN", recipe) for each render in a folder: an agate sheet's folder
    (log.jsonl; its seed in the name, "seedN") or a type folder ("t0-5", "f0-2")."""
    if (folder / "row.json").exists():
        kind, rest = folder.name[0], folder.name[1:]
        seed, n = map(int, rest.split("-"))
        kinds = FRAGMENT_KINDS if kind == "f" else KINDS
        return [(f"{n:02d}", draw_type_sheet(seed, 12, kinds)[n - 1])]
    seed = int(folder.name.removeprefix("seed"))
    sheet = draw_sheet(seed, 12)
    out: list[tuple[str, StoneRecipe]] = []
    for line in (folder / "log.jsonl").read_text("utf-8").splitlines():
        k = int(json.loads(line)["stone"])
        out.append((f"{k:02d}", sheet[k - 1]))
    return out


def main() -> None:
    for folder in map(Path, sys.argv[1:]):
        for n, r in recipes(folder):
            dst = folder / f"stone-{n}-polish.png"
            look = folder / f"stone-{n}-look.png"
            if dst.exists() or not look.exists():
                continue
            t = time.perf_counter()
            specimen, _ = build(r)
            lo, hi = specimen.volume.solid.bounds()
            spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / WHOLE_PX
            pad = r.rind.reach_mm() if r.rind is not None else 0.0
            cut = cut_of(specimen, r, spacing, pad)
            polished, matte = (m[::-1] for m in stone_masks(specimen, cut))
            size = Image.open(look).size
            if polished.shape != (size[1], size[0]):
                raise SystemExit(f"{folder.name} {n}: masks {polished.shape} vs look {size}")
            Image.fromarray(mask_png(polished, matte)).save(dst)
            print(folder.name, n, f"{time.perf_counter() - t:.0f} s", flush=True)


if __name__ == "__main__":
    main()
