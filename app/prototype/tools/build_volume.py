"""One drawn stone as a colour volume for the prototype's 3D cut view.

A stack of stand-in preview slices (`nodule.sheet.preview_rgb`), parallel to the
recipe's own cut, so the viewer's default cut is the face the renders show. Writes
  <out>/<id>.rgba.gz  uint8 (nz, ny, nx, 4), gzip: stand-in sRGB; alpha a softened
                      inside mask (0.5 on the surface)
  <out>/<id>.t.gz     uint8 (nz, ny, nx), gzip: translucency x 255 (0 outside)
  <out>/<id>.json  dims, voxel size (mm), recipe summary
cropped to the stone plus a two-voxel margin; y runs up, z along the cut's normal.
The colours are the stand-in's, not the Monte Carlo render's (ADR 0018, ADR 0019).

With a render folder, the stone's Monte Carlo look and backlit faces are copied beside it
(<id>-face-look.webp, <id>-face-lit.webp) with the map from the volume's face to theirs,
so the viewer can show the real render at the recipe's own cut.

usage (SEED STONE N OUT [agates|types|fragments] [RENDER_DIR]):
    uv run --no-sync python app/prototype/tools/build_volume.py 102 5 192 app/prototype/assets/vol
"""

from __future__ import annotations

import json
import sys
import time
from dataclasses import replace
from pathlib import Path

import numpy as np

from nodule.sheet import preview_rgb
from nodule.variety import build, draw_sheet


def recipe_of(seed: int, stone: int, sheet: str):
    if sheet == "agates":
        return draw_sheet(seed, 12)[stone - 1]
    from nodule.stonetype import FRAGMENT_KINDS, KINDS
    from nodule.variety.types import draw_type_sheet

    return draw_type_sheet(seed, 12, FRAGMENT_KINDS if sheet == "fragments" else KINDS)[stone - 1]


def smooth_alpha(vol: np.ndarray) -> None:
    """Alpha as a softened inside mask (0.5 on the surface), so the viewer's surface and
    its normals are smooth rather than voxel steps. In place."""
    from scipy.ndimage import distance_transform_edt, gaussian_filter

    inside = vol[..., 3] > 127
    # outside voxels take the nearest inside colour, so filtering at the rim adds no black
    idx = distance_transform_edt(~inside, return_distances=False, return_indices=True)
    vol[..., :3] = vol[idx[0], idx[1], idx[2], :3]
    a = gaussian_filter(inside.astype(np.float32), 1.1)
    vol[..., 3] = np.clip(np.rint(a * 255), 0, 255).astype(np.uint8)


def render_axes(spec, rec) -> tuple[np.ndarray, np.ndarray]:
    """The plane axes (mm) of the render's whole face: `nodule.varietyrender.render_stone`'s
    window, WHOLE_PX across the stone's box, padded for the rind."""
    from nodule.varietyrender import WHOLE_PX

    lo, hi = spec.volume.solid.bounds()
    hr = float(np.max(np.asarray(hi) - np.asarray(lo))) / WHOLE_PX
    pad = rec.rind.reach_mm() if rec.rind is not None else 0.0
    return spec.window(spec.plane(rec.cut), hr, pad)


def face_map(spec, rec, s0: float, t0: float, h: float, nx: int, ny: int) -> list[float]:
    """Texture coordinates of the volume (x, y in [0, 1]) to those of the render's face
    image (u right, v up): u = a_s x + b_s, v = a_t y + b_t. The render's window is
    `nodule.varietyrender.render_stone`'s: WHOLE_PX across the stone's box, padded for
    the rind."""
    sr, tr = render_axes(spec, rec)
    hr = float(sr[1] - sr[0])
    out: list[float] = []
    for v0, n, r in ((s0, nx, sr), (t0, ny, tr)):
        span = len(r) * hr
        out += [n * h / span, (v0 - 0.5 * h - r[0] + 0.5 * hr) / span]
    return out


def main() -> None:
    seed, stone, n = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
    out = Path(sys.argv[4])
    sheet = sys.argv[5] if len(sys.argv) > 5 else "agates"
    render_dir = Path(sys.argv[6]) if len(sys.argv) > 6 else None
    rec = recipe_of(seed, stone, sheet)
    if rec.outline == "thunder-egg":  # the volume would hold the agate star, not its rock egg
        raise SystemExit("thunder eggs are not built in 3D (no host egg in the volume)")
    t0 = time.perf_counter()
    spec, _ = build(rec)
    plane = spec.plane(rec.cut)
    lo, hi = (np.asarray(a, float) for a in spec.volume.solid.bounds())
    corners = np.array(
        [[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    )
    along = (corners - plane.origin) @ plane.normal
    size = float(np.max(hi - lo))
    h = size / n
    ks = np.arange(np.floor(along.min() / h) - 1, np.ceil(along.max() / h) + 2)
    rgba, trans = [], []
    s_ax = t_ax = np.zeros(0)
    for k in ks:
        cut = spec.cut(replace(plane, origin=plane.origin + k * h * plane.normal), h)
        rgb = preview_rgb(cut, rec)[::-1]  # rows bottom to top: y up
        s_ax, t_ax = cut.s, cut.t
        inside = cut.inside
        rgba.append(np.dstack([rgb, (inside * 255).astype(np.uint8)]))
        tr = np.nan_to_num(cut.fields.translucency, nan=0.0)
        trans.append((np.clip(tr, 0, 1) * 255 * inside).astype(np.uint8))
    vol = np.stack(rgba)
    tv = np.stack(trans)
    occ = vol[..., 3] > 0
    idx = [np.nonzero(occ.any(axis=tuple(a for a in range(3) if a != ax)))[0] for ax in range(3)]
    sl = tuple(slice(max(0, i.min() - 2), i.max() + 3) for i in idx)
    vol, tv = np.ascontiguousarray(vol[sl]), np.ascontiguousarray(tv[sl])
    vol[vol[..., 3] == 0, :3] = 0
    smooth_alpha(vol)
    out.mkdir(parents=True, exist_ok=True)
    sid = f"{sheet[0]}{seed}-{stone:02d}"
    import gzip

    (out / f"{sid}.rgba.gz").write_bytes(gzip.compress(vol.tobytes(), 6))
    (out / f"{sid}.t.gz").write_bytes(gzip.compress(tv.tobytes(), 6))
    nz, ny, nx = tv.shape
    # where the recipe's own cut (k = 0) sits in the cropped stack
    k0 = int(-ks[0]) - sl[0].start
    meta = {
        "smooth": True,
        "filled": True,
        "id": sid,
        "dims": [int(nx), int(ny), int(nz)],
        "voxel_mm": float(h),
        "cut_index": int(k0),
        "summary": rec.summary(),
        "seconds": round(time.perf_counter() - t0, 1),
    }
    if render_dir is not None:
        meta["face_map"] = face_map(spec, rec, s_ax[sl[2].start], t_ax[sl[1].start], h, nx, ny)
        n_img = f"stone-{stone:02d}"
        from PIL import Image

        sr, tr = render_axes(spec, rec)
        # the look without the sheen (the 3D view moves its own over the face), and the
        # polished face's masks for it; renders before 2026-12-07 have a plain -look.png
        plain = render_dir / f"{n_img}-look-plain.png"
        look = "look-plain" if plain.exists() else "look"
        for tag, src in (("look", look), ("lit", "backlit"), ("polish", "polish")):
            if tag == "polish" and not (render_dir / f"{n_img}-polish.png").exists():
                continue
            im = Image.open(render_dir / f"{n_img}-{src}.png")
            im = im.convert("L") if tag == "polish" else im.convert("RGB")
            # the render must be of this recipe's own window (a guard against recipe drift)
            if im.size != (len(sr), len(tr)):
                want = (len(sr), len(tr))
                raise SystemExit(f"{sid}: render {im.size} is not this recipe's window {want}")
            if tag == "polish":  # exact levels: 255 polished, 128 matte, 0 neither
                im.save(out / f"{sid}-face-{tag}.webp", "WEBP", lossless=True, method=6)
            else:
                im.save(out / f"{sid}-face-{tag}.webp", "WEBP", quality=92, method=6)
    (out / f"{sid}.json").write_text(json.dumps(meta, indent=1), "utf-8")
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
