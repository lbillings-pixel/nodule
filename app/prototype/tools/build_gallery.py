"""The prototype cabinet's assets from existing renders (Nodule's own drawn stones only;
never library, friend's or private photos).

For each render folder: the look and backlit faces cut out from the host (mask from the
stand-in preview, grown by the stone's rind), saved as WebP on transparency; a colour
column (median-cut palette of the look face); the stone's size in mm (from its build);
plain-language names from the recipe summary. Writes <out>/stones.json and <out>/img/.

usage: uv run --no-sync python app/prototype/tools/build_gallery.py OUT
"""

from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter

from nodule.polish import add_sheen, masks_of

ROOT = Path(__file__).resolve().parents[3]
AGATE_SETS = [  # (folder, sheet seed): renders of draw_sheet(seed) with the current look
    # seeds 100 and 101 predate the owner's look fixes (f4b5b0b, c21e84d): left out
    ("runs/photo-id-measure/part2-renders/seed102", 102),  # ADR 0021 third pilot, 2026-12-04
    ("runs/app-gallery/seed103", 103),  # rendered for the prototype, 2026-12-07
]
TYPE_DIR = "runs/app-gallery/types"
MAX_SIDE = 900
WHOLE_PX = 600  # nodule.varietyrender: pixels across the stone's box

SHAPE = {
    "vesicle": "rounded",
    "prolate": "almond-shaped",
    "pebble": "pebble-shaped",
    "irregular": "lobed",
    "thunder-egg (sinuous)": "thunder egg, winding star",
    "thunder-egg (jagged)": "thunder egg, jagged star",
}
COLOUR = {
    "neutral": "Grey-banded",
    "iron": "Rust-banded",
    "onyx": "Onyx",
    "carnelian": "Carnelian",
    "stained": "Stained",
}
# a drawn stone's name: its most telling feature first, as collectors name them (a name
# for a look, not a claim about origin)
LEAD = [
    (r"^thunder-egg", "Thunder egg"),
    (r"moss", "Moss agate"),
    (r"plumes", "Plume agate"),
    (r"^eyes", "Eye agate"),
    (r"^floor", "Waterline agate"),
    (r"^amethyst", "Amethyst-hearted agate"),
    (r"^smoky", "Smoky-hearted agate"),
    (r"^quartz-lined", "Agate geode"),
    (r"^quartz-filled", "Quartz-hearted agate"),
    (r"^tube", "Tube agate"),
]
TRAITS = [
    (r"^quartz-lined", "crystal-lined hollow"),
    (r"^quartz-filled", "quartz heart"),
    (r"^amethyst", "amethyst"),
    (r"^smoky", "smoky quartz"),
    (r"^floor", "level floor (waterline)"),
    (r"moss", "moss"),
    (r"plumes", "plumes"),
    (r"^eyes", "eyes"),
    (r"^tube", "escape tube"),
    (r"cracks", "crack traces"),
    (r"^mottle", "mottle"),
    (r"needles|blades", "early crystals"),
    (r"^white rims", "white rims"),
    (r"^graded", "graded centre"),
    (r"^crenulated", "crenulated bands"),
    (r"^lobed", "lobed bands"),
    (r"dust", "dust"),
    # the paper features (ADR 0023, 2026-12-07): words only the new stones use (the
    # app's web/src/data/stones.ts names them alike)
    (r"^bands fading", "bands fading out"),
    (r"^flint pebbles", "flint pebbles"),
    (r"grey-black cement", "grey-black cement"),
]
GROUPS = {
    "fortification": lambda s, t: t is None and "floor" not in s and "thunder-egg" not in s,
    "waterline": lambda s, t: "floor" in s,
    "thunder egg": lambda s, t: "thunder-egg" in s,
    "crystal heart": lambda s, t: "quartz-" in s,
    "moss & plumes": lambda s, t: "moss" in s or "plumes" in s,
    "carnelian & sard": lambda s, t: t is not None and "carnelian" in t,
    "jasper": lambda s, t: t is not None and "jasper" in t,
    "puddingstone": lambda s, t: t is not None and "puddingstone" in t,
    "chalcedony": lambda s, t: t is not None and "chalcedony" in t,
}


def plain(summary: str, type_summary: str | None) -> tuple[str, list[str]]:
    words = summary.split(", ")
    traits: list[str] = []
    for pat, name in TRAITS:
        if any(re.search(pat, w) for w in words) and name not in traits:
            traits.append(name)
    if type_summary is not None:
        name = type_summary.split(",")[0]
        name = {"sard carnelian": "sard", "grey plain chalcedony": "grey chalcedony"}.get(
            name, name
        )
        name = name[0].upper() + name[1:]
        return name, traits[:4]
    lead = next((n for pat, n in LEAD if any(re.search(pat, w) for w in words)), None)
    colour = next((COLOUR[w] for w in words if w in COLOUR), "")
    if lead is None:
        name = f"{colour} agate".strip()
    elif colour and colour not in ("Grey-banded", "Stained"):
        name = f"{colour} {lead[0].lower()}{lead[1:]}"
    else:
        name = lead
    shape = SHAPE.get(words[0])
    traits = ([shape] if shape else []) + [
        t for t in traits if t.split()[0][:4] not in name.lower()
    ]
    return name[0].upper() + name[1:], traits[:4]


def rind_mm(summary: str) -> float:
    m = re.search(r"rind(?: shell)? ([0-9.]+) mm", summary)
    return float(m.group(1)) if m else 0.0


def palette(rgb: np.ndarray, mask: np.ndarray, n: int = 7) -> list[str]:
    px = rgb[mask]
    if len(px) > 40000:
        px = px[np.random.default_rng(0).choice(len(px), 40000, replace=False)]
    img = Image.fromarray(px.reshape(-1, 1, 3).astype(np.uint8))
    q = img.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = np.array(q.getpalette()[: 3 * n]).reshape(-1, 3)
    counts = np.bincount(np.asarray(q).ravel(), minlength=n)
    keep = [pal[i] for i in np.argsort(-counts) if counts[i] > 0]
    keep.sort(key=lambda c: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2])
    return ["#{:02x}{:02x}{:02x}".format(*tuple(int(v) for v in c)) for c in keep]


def size_of(seed: int, stone: int, kind: str) -> float:
    from nodule.variety import build, draw_sheet

    if kind == "a":
        rec = draw_sheet(seed, 12)[stone - 1]
    else:
        from nodule.stonetype import FRAGMENT_KINDS, KINDS
        from nodule.variety.types import draw_type_sheet

        rec = draw_type_sheet(seed, 12, FRAGMENT_KINDS if kind == "f" else KINDS)[stone - 1]
    spec, _ = build(rec)
    lo, hi = spec.volume.solid.bounds()
    return float(np.max(np.asarray(hi) - np.asarray(lo)))


def cutout(
    folder: Path, n: str, rind: float, size_mm: float, out: Path, sid: str
) -> tuple[list[str], dict]:
    # the look without the sheen: renders since 2026-12-07 keep it as -look-plain.png
    # (their -look.png has it); older renders' -look.png is plain
    plain_p = folder / f"stone-{n}-look-plain.png"
    look_p = plain_p if plain_p.exists() else folder / f"stone-{n}-look.png"
    look = np.asarray(Image.open(look_p).convert("RGB"))
    polish_p = folder / f"stone-{n}-polish.png"
    if not polish_p.exists():
        raise SystemExit(f"{sid}: no {polish_p.name} (run polish_masks.py on {folder})")
    polished, matte = masks_of(np.asarray(Image.open(polish_p).convert("L")))
    lit = np.asarray(Image.open(folder / f"stone-{n}-backlit.png").convert("RGB"))
    prev = np.asarray(Image.open(folder / f"stone-{n}-preview.png").convert("RGB")).astype(int)
    host = prev[1, 1]
    stone = np.abs(prev - host).max(-1) > 6
    px_per_mm = WHOLE_PX / size_mm
    grow = max(1, round((rind + 0.15) * px_per_mm))
    mask = binary_dilation(stone, iterations=grow)
    alpha = np.clip(gaussian_filter(mask.astype(float), 0.9) * 1.15, 0, 1)
    ys, xs = np.nonzero(mask)
    pad = 6
    box = (
        max(0, xs.min() - pad),
        max(0, ys.min() - pad),
        min(look.shape[1], xs.max() + pad + 1),
        min(look.shape[0], ys.max() + pad + 1),
    )
    a8 = (alpha * 255).astype(np.uint8)
    files = {}
    # the polished face's sheen (owner, 2026-12-07) over the cut-out's own frame, as the
    # app lays it over a stone made in the browser (app_stone.make)
    x0, y0, x1, y1 = box
    shone = look.copy()
    shone[y0:y1, x0:x1] = add_sheen(look[y0:y1, x0:x1], polished[y0:y1, x0:x1],
                                    matte[y0:y1, x0:x1])  # fmt: skip
    for tag, rgb in (("look", shone), ("lit", lit)):
        im = Image.fromarray(np.dstack([rgb, a8])).crop(box)
        scale = min(1.0, MAX_SIDE / max(im.size))
        if scale < 1:
            im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
        p = out / "img" / f"{sid}-{tag}.webp"
        im.save(p, "WEBP", quality=90, method=6)
        files[tag] = f"img/{p.name}"
    w_mm = (box[2] - box[0]) / px_per_mm
    h_mm = (box[3] - box[1]) / px_per_mm
    return palette(look, stone), {**files, "w_mm": round(w_mm, 1), "h_mm": round(h_mm, 1)}


def main() -> None:
    out = Path(sys.argv[1])
    (out / "img").mkdir(parents=True, exist_ok=True)
    cache_p = out / "sizes.json"
    sizes: dict[str, float] = json.loads(cache_p.read_text()) if cache_p.exists() else {}
    entries = []
    jobs: list[tuple[Path, str, str, int, int, str, str | None]] = []
    for folder, seed in AGATE_SETS:
        log = ROOT / folder / "log.jsonl"
        if not log.exists():
            continue
        for line in log.read_text("utf-8").splitlines():
            row = json.loads(line)
            k = int(row["stone"])
            jobs.append(
                (ROOT / folder, f"{k:02d}", f"a{seed}-{k:02d}", seed, k, row["summary"], None)
            )
    tdir = ROOT / TYPE_DIR
    if tdir.exists():
        for d in sorted(tdir.iterdir()):
            rj = d / "row.json"
            if not rj.exists():
                continue
            row = json.loads(rj.read_text("utf-8"))
            seed, k = map(int, d.name[1:].split("-"))
            jobs.append(
                (d, f"{k:02d}", f"{d.name[0]}{seed}-{k:02d}", seed, k, row["summary"], row["type"])
            )
    for folder, n, sid, seed, k, summary, tsum in jobs:
        t = time.time()
        if sid not in sizes:
            sizes[sid] = size_of(seed, k, sid[0])
            cache_p.write_text(json.dumps(sizes, indent=1))
        pal, files = cutout(folder, n, rind_mm(summary), sizes[sid], out, sid)
        name, traits = plain(summary, tsum)
        groups = [g for g, f in GROUPS.items() if f(summary, tsum)]
        entries.append(
            {
                "id": sid,
                "name": name,
                "traits": traits,
                "summary": summary,
                "type": tsum,
                "size_mm": round(sizes[sid], 1),
                "palette": pal,
                "groups": groups,
                **files,
            }
        )
        print(sid, name, f"{sizes[sid]:.0f} mm", f"{time.time() - t:.1f} s", flush=True)
    (out / "stones.json").write_text(json.dumps(entries, indent=1), "utf-8")


if __name__ == "__main__":
    main()
