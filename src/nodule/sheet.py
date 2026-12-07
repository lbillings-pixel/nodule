"""A preview sheet of stand-in cuts, one per stone of a drawn sheet (ADR 0018 s.1, s.7).

Screening only, for the owner's eye before any render: chalcedony takes agatesim's
stand-in colour (`chalcedony_colour`, as `nodule.descriptors.stand_in_rgb`), quartz
a glassy grey shaded per grain (tinted for amethyst or smoky centres), open space
near black, plumes by their tint (`nodule.plumes`) or as white opal, white plumes or
white rims round plumes and moss (ADR 0019 s.13), white early crystals as milky
chalcedony (`nodule.crystals`), Mn dendrites black (`nodule.dendrites`), and the host
a flat colour by setting. Sheets add the host rind and host specks (`nodule.rind`,
ADR 0018 s.16) round the cut (`framed_rgb`); renders draw neither yet. No glow or
sub-banding: a render differs. Appearance only (ADR 0002); every colour here is
`effective`.

Run: `uv run --no-sync python -m nodule.sheet --seed 1 --out runs/variety-sheet`.
Reports time and peak traced memory per stone (CLAUDE.md).
"""

from __future__ import annotations

import json
import math
import textwrap
import time
import tracemalloc
from dataclasses import replace
from pathlib import Path

import numpy as np
from agatesim import progress
from agatesim.fields import Phase, Pigment
from agatesim.grid import FloatArray
from agatesim.render import QUARTZ_CLEAR, QUARTZ_MILKY, chalcedony_colour
from numpy.typing import NDArray
from PIL import Image, ImageDraw

from nodule._scipy import distance_inside
from nodule.dust import dust_excess
from nodule.plumes import inclusion_rgb
from nodule.render.record import plume_points
from nodule.render.whiteopal import RIM_MM
from nodule.rind import VOLCANIC, draw_rind_rgb, host_specks
from nodule.specimen import Specimen, SpecimenCut, window_cut
from nodule.stonetype import CEMENT_GREY_MN, OPAQUE_JASPER
from nodule.variety import (
    MAX_SLOPE,
    Roughness,
    StoneRecipe,
    build,
    cut_of,
    draw_sheet,
    rim_point,
)

HOST_RGB = {  # effective: basalt grey, rhyolite pink-brown, sediment tan
    "volcanic": (68, 66, 66),
    "thunder-egg": (150, 112, 98),
    "sedimentary": (148, 128, 104),
}
VOID_RGB = (16, 16, 20)
# White opal (ADR 0019 s.13): white plumes from faint (a pale bluish grey: level 0 is the
# middle strength since the owner raised the floor) to solid white by the recipe's level;
# white rims solid, RIM_MM wide round plumes and moss. By eye.
WHITE_FAINT_RGB = np.array([221.0, 224.0, 225.0])
WHITE_SOLID_RGB = np.array([242.0, 242.0, 238.0])
LABEL_H = 64  # label rows under each stone: summary on up to 3 lines, scale bar
LABEL_CHARS = 64  # characters per label line in a 400 px tile
# Grey cement (ADR 0023 step 3): agatesim's stand-in shows its little manganese oxide as
# white, so the preview paints it the light grey the renderer gives it (runs/fragment-probe/
# grey, cement median colour, 2026-12-05).
CEMENT_GREY_RGB = np.array([189.0, 190.0, 192.0])
TINT = {"amethyst": np.array([1.0, 0.82, 1.08]), "smoky": np.array([0.72, 0.68, 0.64])}
# Brown and green opaque jasper (ADR 0023): at jasper loadings the renderer shows agatesim's
# plain IRON pigment dark brown and CELADONITE (jasper's own, `nodule.stonetype`) mid
# green, where the stand-in shows red and dark green. The look render sets its exposure per
# stone (`render.cutface.look_exposure`), so a colour depends on the whole face: a whole
# stone is painted as it rendered, and a fragment stone's pieces at PIECE_EXPOSURE, a red
# puddingstone's (fragment sheet 0 stone 9, where both pigments implied 3.8; fragment
# renders span 2.2-4.4). A green stone's own green pieces take the whole-stone colours: a
# green breccia renders nearer a whole green stone's exposure (3.0 against 3.4-4.0) than 3.8
# (runs/green-probe, option B: about 5 levels against 12). Other stones' green pieces come
# within 2-14 levels at 3.8: each stone's own exposure is not modelled. Anchors per
# pigment: (stone iron, rendered sRGB, look exposure), four plain jaspers,
# runs/preview-colour (2026-12-05; green re-rendered with option B, 2026-12-06); between
# them linear light is interpolated over impurity, clamped. Painted at impurity >=
# JASPER_PAINT_FROM only: white cement is IRON at impurity 0, pieces carry 0.6 and more.
# Grey-black puddingstone pieces (MANGANESE,
# 0.35-0.6) render dark blue-grey where the stand-in shows brownish grey: anchors from
# two pieces of fragment sheet 0 stone 7 (look exposure 2.88; their impurity read from
# the stand-in's colours, runs/green-probe, 2026-12-06), painted within MN_PAINT_RANGE:
# above grey cement's 0.05, below dendrites' 0.9. Red (HEMATITE) pieces render more orange
# than the stand-in: anchors from two pieces of the same brown puddingstone (exposure 2.9;
# impurity read from the stand-in's colours, 2026-12-06), painted on fragment stones only,
# so whole red jasper keeps the stand-in's red. Yellow-brown (GOETHITE, ochre since ADR 0023
# step 4) renders darker and browner than the stand-in's yellow: anchors from two plain
# yellow jaspers (type sheet 30 stone 9 and sheet 58 stone 5; sheet 48 stone 9 renders the
# same as 30/9; held out, sheet 15 stone 6 falls within 1 level), runs/yellow-preview,
# 2026-12-06. A yellow fragment stone's own yellow pieces render darker still: both
# measured (fragment sheet 0 stones 1 and 8) imply an exposure of about 2.6 against the
# whole stones' material (OWN_YELLOW_PIECE_EXPOSURE). Other stones carry no yellow pieces
# (`nodule.stonetype`). All `effective`.
JASPER_RENDERED: dict[int, tuple[tuple[float, tuple[int, int, int], float], ...]] = {
    Pigment.IRON: ((0.725, (118, 82, 48), 5.84), (0.920, (117, 77, 46), 7.97)),
    Pigment.CELADONITE: ((0.710, (77, 111, 72), 3.38), (0.944, (72, 105, 67), 4.01)),
    Pigment.MANGANESE: ((0.362, (74, 80, 84), 2.88), (0.585, (56, 61, 62), 2.88)),
    Pigment.HEMATITE: ((0.755, (142, 49, 27), 2.9), (0.934, (130, 43, 23), 2.9)),
    Pigment.GOETHITE: ((0.708, (139, 104, 57), 2.93), (0.949, (132, 97, 52), 3.37)),
}
PIECE_EXPOSURE = 3.8
OWN_YELLOW_PIECE_EXPOSURE = 2.6
JASPER_PAINT_FROM = 0.5
MN_PAINT_RANGE = (0.3, 0.7)


def _linear(rgb: NDArray[np.float64]) -> NDArray[np.float64]:
    c = np.asarray(rgb, np.float64) / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _encoded(x: NDArray[np.float64]) -> NDArray[np.float64]:
    y = np.clip(x, 0.0, 1.0)
    return 255.0 * np.where(y <= 0.0031308, 12.92 * y, 1.055 * y ** (1 / 2.4) - 0.055)


def jasper_rgb(
    pigment: int, impurity: NDArray[np.float64], pieces: bool, exposure: float = PIECE_EXPOSURE
) -> NDArray[np.float64]:
    """The render's colour of opaque jasper's pigments (JASPER_RENDERED), as a whole
    stone or as pieces of a fragment stone (at `exposure`), per pixel of `impurity`."""
    (x0, c0, e0), (x1, c1, e1) = JASPER_RENDERED[pigment]
    a, b = _linear(np.array(c0, float)), _linear(np.array(c1, float))
    if pieces:
        a, b = a * (exposure / e0), b * (exposure / e1)
    t = np.clip((impurity - x0) / (x1 - x0), 0.0, 1.0)[:, None]
    return _encoded(a + t * (b - a))


def preview_rgb(cut: SpecimenCut, recipe: StoneRecipe) -> NDArray[np.uint8]:
    """The stand-in picture of a cut, rows top to bottom (+v up)."""
    f = cut.fields
    trans = np.nan_to_num(f.translucency, nan=0.0).astype(np.float64)
    iron = np.nan_to_num(f.impurity, nan=0.0).astype(np.float64)
    rgb = chalcedony_colour(trans, iron, f.pigment)
    quartz = cut.inside & (f.phase == Phase.QUARTZ)
    if quartz.any():
        shade = ((f.grain[quartz].astype(np.int64) * 7919 + 13) % 1000) / 1000.0
        q = (0.45 + 0.35 * shade[:, None]) * QUARTZ_CLEAR + (
            0.55 - 0.35 * shade[:, None]
        ) * QUARTZ_MILKY
        rgb[quartz] = q * TINT.get(recipe.tint, 1.0)
    rgb[cut.inside & (f.phase == Phase.VOID)] = VOID_RGB
    if recipe.fragments is not None and recipe.fragments.cement == "grey" and f.pigment is not None:
        cement = cut.inside & (f.pigment == Pigment.MANGANESE) & (iron < 1.5 * CEMENT_GREY_MN)
        rgb[cement] = CEMENT_GREY_RGB
    kind = recipe.stone_type.kind if recipe.stone_type is not None else None
    if kind in OPAQUE_JASPER and f.pigment is not None:
        chal = cut.inside & (f.phase == Phase.CHALCEDONY)
        shade = recipe.stone_type.shade if recipe.stone_type is not None else None
        for pigment in JASPER_RENDERED:
            m = chal & (f.pigment == pigment)
            if pigment == Pigment.MANGANESE:  # pieces only, not dendrites (0.9)
                frag = recipe.fragments
                dark = frag is not None and (
                    frag.cement == "dark" or {"grey-black", "flint-grey"} & set(frag.others)
                )
                if not dark:  # grey-black pieces or cement, and flint's grey pebbles
                    continue
                m &= (iron >= MN_PAINT_RANGE[0]) & (iron < MN_PAINT_RANGE[1])
            elif pigment == Pigment.HEMATITE and recipe.fragments is None:
                continue  # red pieces only (whole red jasper not matched)
            else:
                m &= iron >= JASPER_PAINT_FROM
            own_green = shade == "green" and pigment == Pigment.CELADONITE
            own_yellow = shade == "yellow-brown" and pigment == Pigment.GOETHITE
            pieces = recipe.fragments is not None and not own_green
            exposure = OWN_YELLOW_PIECE_EXPOSURE if own_yellow else PIECE_EXPOSURE
            rgb[m] = jasper_rgb(pigment, iron[m], pieces=pieces, exposure=exposure)
    # Plumes (and tubes) by their tint through nodule's ramp (`nodule.plumes`).
    inclusion = cut.inside & (f.phase == Phase.INCLUSION)
    rgb[inclusion] = inclusion_rgb(f.impurity[inclusion])
    strands = plume_points(f, cut.inside)  # plumes and moss, not tubes
    if recipe.white == "plumes":
        rgb[strands] = WHITE_FAINT_RGB + recipe.white_level * (WHITE_SOLID_RGB - WHITE_FAINT_RGB)
    elif recipe.white == "rims" and strands.any():
        near = distance_inside(~strands) * float(cut.s[1] - cut.s[0]) <= RIM_MM
        rgb[near & cut.inside & ~inclusion & (f.phase != Phase.VOID)] = WHITE_SOLID_RGB
    rgb[~cut.inside] = HOST_RGB[host_kind(recipe)]
    return np.clip(np.rint(rgb), 0, 255).astype(np.uint8)[::-1]


def host_kind(recipe: StoneRecipe) -> str:
    if recipe.outline == "thunder-egg":
        return "thunder-egg"
    return "volcanic" if recipe.outline in VOLCANIC else "sedimentary"


def framed_rgb(specimen: Specimen, cut: SpecimenCut, recipe: StoneRecipe) -> NDArray[np.uint8]:
    """The stand-in picture with host specks and the stone's rind (ADR 0018 s.16),
    rows top to bottom. The cut already covers the stone's bounding box, so pixels
    added round it (as wide as the rind can reach) are host by construction: the
    picture is padded, not re-evaluated, and the cut's own agate pixels keep their
    colour except where a rind pixel's share covers them."""
    rind = recipe.rind
    h = cut.spacing_mm
    k = math.ceil((rind.reach_mm() + h) / h) if rind is not None else 0
    s = np.concatenate(
        [cut.s[0] + h * np.arange(-k, 0), cut.s, cut.s[-1] + h * np.arange(1, k + 1)]
    )
    t = np.concatenate(
        [cut.t[0] + h * np.arange(-k, 0), cut.t, cut.t[-1] + h * np.arange(1, k + 1)]
    )
    rgb = np.empty((len(t), len(s), 3))
    inside = np.zeros((len(t), len(s)), bool)
    core = (slice(k, k + len(cut.t)), slice(k, k + len(cut.s)))
    rgb[core] = preview_rgb(cut, recipe)[::-1]
    inside[core] = cut.inside
    ss, tt = np.meshgrid(s, t)
    dress(rgb.reshape(-1, 3), cut.plane.points(ss, tt).reshape(-1, 3), inside.reshape(-1), h,
          specimen, recipe)  # fmt: skip
    return np.clip(np.rint(rgb), 0, 255).astype(np.uint8)[::-1]


def dress(
    flat: NDArray[np.float64],
    pts: FloatArray,
    ins: NDArray[np.bool_],
    h: float,
    specimen: Specimen,
    recipe: StoneRecipe,
) -> NDArray[np.float64]:
    """Host, host specks and the stone's rind on rgb (n, 3) float (sheet colours,
    0-255) in place: host pixels (~ins) are overwritten; agate pixels keep theirs
    except for a rind pixel's share. Returns each pixel's non-agate share (1 on host
    pixels, the rind's share on agate pixels)."""
    rind = recipe.rind
    if rind is not None and specimen.max_slip_mm > 0:
        # the rind follows the unslipped solid's level, the cut the slipped stone
        raise ValueError("a rind on a stone with slipping fractures is not drawn")
    host = host_kind(recipe)
    out = np.flatnonzero(~ins)
    flat[out] = HOST_RGB[host]
    host_part = flat[out]
    host_specks(host_part, pts[out], host, recipe.seed)
    flat[out] = host_part
    share = (~ins).astype(np.float64)
    if rind is not None:
        solid = specimen.volume.solid
        window_at = None
        if rind.window is not None:
            window_at = solid.centre() + rim_point(solid, np.asarray(rind.window))
        sel, _, cov = draw_rind_rgb(
            flat, pts, ins, h, solid, rind, rind.colour(recipe.colour), flat.copy(),
            recipe.seed, window_at,
        )  # fmt: skip
        on = ins[sel]
        share[sel[on]] = cov[on]
    return share


def dressed_look(
    specimen: Specimen, cut: SpecimenCut, recipe: StoneRecipe, look: NDArray[np.uint8]
) -> NDArray[np.uint8]:
    """A look render (8-bit sRGB, the cut's row order) with its host redrawn in the
    sheet's colours, specks and rind (owner's pick B, 2026-11-17; ADR 0019 s.6.8). The
    renderer has one tan host material for every stone; here each host kind takes its
    sheet colour (one gain for all stones: the sheet's values as displayed) times the
    render's own grain there (pixel / the host's median), and the rind's share of each
    edge pixel is blended in linear light. Agate pixels clear of the rind are kept as
    rendered. Never for a backlit slice: the host there is opaque (owner)."""
    ss, tt = np.meshgrid(cut.s, cut.t)
    ins = cut.inside.reshape(-1)
    layer = np.zeros((ins.size, 3))
    share = dress(layer, cut.plane.points(ss, tt).reshape(-1, 3), ins, cut.spacing_mm,
                  specimen, recipe)[:, None]  # fmt: skip
    col = np.where(share > 0, layer / np.maximum(share, 1e-12), 0.0)  # un-premultiplied
    lin = srgb_to_linear(look.reshape(-1, 3))
    host = lin[~ins]
    grain = np.ones_like(lin)
    if len(host):
        grain[~ins] = host / np.maximum(np.median(host, axis=0), 1e-6)
    mixed = share * srgb_to_linear(col) * grain + (1 - share) * lin
    return linear_to_srgb(mixed).reshape(look.shape)


def srgb_to_linear(c: NDArray[np.generic]) -> NDArray[np.float64]:
    x = np.asarray(c, np.float64) / 255
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(x: NDArray[np.float64]) -> NDArray[np.uint8]:
    y = np.clip(x, 0.0, 1.0)
    y = np.where(y <= 0.0031308, 12.92 * y, 1.055 * y ** (1 / 2.4) - 0.055)
    return (y * 255 + 0.5).astype(np.uint8)


def plume_recipes(
    seed: int, n: int, moss: bool = False, kind: str | None = None
) -> list[StoneRecipe]:
    """The first n plume, moss or early-crystal stones (`kind`; `moss` is the older
    switch) of the sheets from `seed` on (ADR 0018 s.13-s.15), for a look sheet of that
    feature alone."""
    kind = kind or ("moss" if moss else "plumes")
    found: list[StoneRecipe] = []
    while len(found) < n:
        found += [r for r in draw_sheet(seed) if getattr(r, kind) is not None]
        seed += 1
    return found[:n]


def make_sheet(
    seed: int,
    n: int,
    px: int,
    out: Path,
    tile: int = 400,
    max_slope: float = MAX_SLOPE,
    recipes: list[StoneRecipe] | None = None,
    name: str | None = None,
) -> Path:
    recipes = draw_sheet(seed, n) if recipes is None else recipes
    n = len(recipes)
    out.mkdir(parents=True, exist_ok=True)
    cols = min(4, n)
    rows = math.ceil(n / cols)
    sheet = Image.new("RGB", (cols * tile, rows * (tile + LABEL_H)), (235, 235, 235))
    log: list[dict[str, object]] = []
    for i, rec in enumerate(recipes):
        progress.report(i / n, f"stone {i + 1} of {n}")
        tracemalloc.start()
        t0 = time.perf_counter()
        specimen, _ = build(rec, max_slope)
        t1 = time.perf_counter()
        lo, hi = specimen.volume.solid.bounds()
        spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / px
        cut = cut_of(specimen, rec, spacing)
        img = Image.fromarray(framed_rgb(specimen, cut, rec))
        t2 = time.perf_counter()
        peak = tracemalloc.get_traced_memory()[1] / 1e6
        tracemalloc.stop()
        img.save(out / f"stone-{i + 1:02d}.png")
        full_width = img.width
        img.thumbnail((tile, tile))
        x, y = (i % cols) * tile, (i // cols) * (tile + LABEL_H)
        sheet.paste(img, (x + (tile - img.width) // 2, y + (tile - img.height) // 2))
        draw = ImageDraw.Draw(sheet)
        bar = round(10.0 / spacing * img.width / full_width)  # 10 mm scale bar
        right = x + 8 + bar
        draw.rectangle((x + 8, y + tile + 50, right, y + tile + 54), fill=(0, 0, 0))
        draw.text((right + 4, y + tile + 46), "10 mm", fill=(0, 0, 0))
        words = rec.summary().split(", ")
        draw.text((x + 6, y + tile + 2), f"{i + 1}. " + ", ".join(words[:3]), fill=(0, 0, 0))
        rest = textwrap.wrap(", ".join(words[3:]), LABEL_CHARS)[:2]
        for k, line in enumerate(rest):
            draw.text((x + 6, y + tile + 16 + 14 * k), line, fill=(60, 60, 60))
        size_mm = float(np.max(np.asarray(hi) - np.asarray(lo)))
        print(
            f"stone {i + 1}: build {t1 - t0:.1f} s, cut+colour {t2 - t1:.1f} s, "
            f"peak {peak:.0f} MB, {size_mm:.0f} mm; {rec.summary()}"
        )
        log.append(
            {
                "recipe": rec.model_dump(mode="json"),
                "build_s": round(t1 - t0, 2),
                "cut_s": round(t2 - t1, 2),
                "peak_mb": round(peak),
            }
        )
    progress.report(1.0, "sheet done")
    tag = "" if max_slope == MAX_SLOPE else f"-cap{max_slope:g}"
    path = out / (name or f"sheet-seed{seed}{tag}.png")
    sheet.save(path)
    path.with_suffix(".json").write_text(json.dumps(log, indent=1), "utf-8")
    return path


def close_up(cut: SpecimenCut, rgb: NDArray[np.uint8], window_mm: float) -> Image.Image:
    """A square window of the picture, centred halfway from the stone's centre to
    its right-hand rim on the centre row: where wall bands sit in most stones."""
    inside = cut.inside[::-1]
    rows, cols = np.nonzero(inside)
    r0 = int(np.median(rows))
    c_mid = int(np.median(cols))
    right = int(cols[rows == r0].max())
    c0 = (c_mid + right) // 2
    half = round(window_mm / 2 / cut.spacing_mm)
    box = (c0 - half, r0 - half, c0 + half, r0 + half)
    return Image.fromarray(rgb).crop(box)


Variant = tuple[str, float, "Roughness | None"]  # label, no-fold cap, band roughness
# The owner's roughness trial (ADR 0018 s.8) chose smooth roughness, weaker than
# the 0.4 mm tried (s.9): plain, then the faint and marked ends of the new range.
ROUGHNESS_VARIANTS: list[Variant] = [
    ("plain (cap 0.5)", MAX_SLOPE, None),
    ("faint roughness", MAX_SLOPE, Roughness(amplitude_mm=0.08, scale_mm=2.0, ridged=False)),
    ("marked roughness", MAX_SLOPE, Roughness(amplitude_mm=0.2, scale_mm=2.0, ridged=False)),
]


def variant_sheet(
    recipes: list[StoneRecipe], variants: list[Variant], px: int, path: Path, tile: int = 330
) -> Path:
    """Each stone in each variant side by side: whole stone and a 15 mm close-up
    per variant (ADR 0018 s.8)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    head, cols = 24, 2 * len(variants)
    sheet = Image.new("RGB", (cols * tile, head + len(recipes) * (tile + 22)), (235, 235, 235))
    draw = ImageDraw.Draw(sheet)
    for k, (label, _, _) in enumerate(variants):
        draw.text((2 * k * tile + 6, 6), f"{label}: whole | 15 mm close-up", fill=(0, 0, 0))
    for row, rec in enumerate(recipes):
        y = head + row * (tile + 22)
        for k, (_, cap, roughness) in enumerate(variants):
            stone = rec.model_copy(update={"roughness": roughness})
            specimen, _ = build(stone, cap)
            lo, hi = specimen.volume.solid.bounds()
            spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / px
            cut = cut_of(specimen, stone, spacing)
            rgb = preview_rgb(cut, stone)
            whole = Image.fromarray(rgb)
            whole.thumbnail((tile, tile))
            near = close_up(cut, rgb, 15.0).resize((tile, tile), Image.Resampling.NEAREST)
            x = 2 * k * tile
            sheet.paste(whole, (x + (tile - whole.width) // 2, y + (tile - whole.height) // 2))
            sheet.paste(near, (x + tile, y))
        draw.text((6, y + tile + 4), f"stone {rec.index + 1}. {rec.summary()}", fill=(0, 0, 0))
        print(f"stone {rec.index + 1} done")
    sheet.save(path)
    return path


def dustiest(cut: SpecimenCut, size_mm: float) -> tuple[float, float]:
    """Centre (s, t) of the window of a cut that holds the most dust: the place to
    show the owner, not a typical one."""
    f = cut.fields
    banded = cut.inside & (f.phase == Phase.CHALCEDONY) & (f.band >= 0)
    ex = dust_excess(f.impurity, f.band, banded)
    k = max(1, round(size_mm / cut.spacing_mm))
    c = np.cumsum(np.cumsum(np.pad(ex, ((1, 0), (1, 0))), 0), 1)
    box = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
    j, i = np.unravel_index(int(np.argmax(box)), box.shape)
    return float(cut.s[i + k // 2]), float(cut.t[j + k // 2])


def dust_sheet(seed: int, px: int, out: Path, tile: int = 300) -> Path:
    """Each dusty stone of a sheet in a row (ADR 0018 s.11): whole stone with dust;
    a 12 mm window without and with dust (0.03 mm pixels); a 4 mm window with dust
    (0.01 mm pixels). Windows sit where the stone's dust is densest."""
    recipes = [r for r in draw_sheet(seed) if r.dust is not None]
    out.mkdir(parents=True, exist_ok=True)
    head = 24
    sheet = Image.new("RGB", (4 * tile, head + len(recipes) * (tile + 22)), (235, 235, 235))
    draw = ImageDraw.Draw(sheet)
    labels = ["whole stone", "12 mm, no dust", "12 mm, dust", "4 mm, dust"]
    for k, label in enumerate(labels):
        draw.text((k * tile + 6, 6), label, fill=(0, 0, 0))
    for row, rec in enumerate(recipes):
        t0 = time.perf_counter()
        specimen, layers = build(rec)
        lo, hi = specimen.volume.solid.bounds()
        spacing = float(np.max(np.asarray(hi) - np.asarray(lo))) / px
        cut = cut_of(specimen, rec, spacing)
        plain = replace(specimen, layers=replace(layers, dust=None))
        wide = dustiest(cut, 12.0)
        whole = Image.fromarray(preview_rgb(cut, rec))
        whole.thumbnail((tile, tile))
        wide_cut = window_cut(specimen, cut, wide, 12.0, 0.03)
        near = dustiest(wide_cut, 4.0)
        tiles = [
            whole,
            Image.fromarray(preview_rgb(window_cut(plain, cut, wide, 12.0, 0.03), rec)),
            Image.fromarray(preview_rgb(wide_cut, rec)),
            Image.fromarray(preview_rgb(window_cut(specimen, cut, near, 4.0, 0.01), rec)),
        ]
        y = head + row * (tile + 22)
        for k, im in enumerate(tiles):
            if k:
                im = im.resize((tile, tile), Image.Resampling.LANCZOS)
            sheet.paste(im, (k * tile + (tile - im.width) // 2, y + (tile - im.height) // 2))
        draw.text((6, y + tile + 4), f"stone {rec.index + 1}. {rec.summary()}", fill=(0, 0, 0))
        print(f"stone {rec.index + 1}: {time.perf_counter() - t0:.1f} s; {rec.summary()}")
    path = out / f"dust-sheet-seed{seed}.png"
    sheet.save(path)
    return path


def slope_pairs(seed: int, caps: tuple[float, float], px: int, out: Path) -> Path:
    """Every warped stone of a sheet at two no-fold caps (mild-warp stones are
    under both clamps, so they do not change)."""
    recipes = [r for r in draw_sheet(seed) if r.warp != "mild"]
    variants: list[Variant] = [(f"cap {c:g}", c, None) for c in caps]
    return variant_sheet(recipes, variants, px, out / f"slope-pairs-seed{seed}.png", tile=360)


def roughness_trial(seeds: list[int], px: int, out: Path) -> Path:
    """The crenulated stones of the given seeds, plain and with band roughness."""
    recipes = [r for s in seeds for r in draw_sheet(s) if r.warp == "crenulated"]
    name = "roughness-trial-seeds" + "-".join(str(s) for s in seeds) + ".png"
    return variant_sheet(recipes, ROUGHNESS_VARIANTS, px, out / name)


def main(argv: list[str] | None = None) -> None:
    """Draw a sheet of stones, cut each, and save a stand-in preview sheet."""
    import argparse

    parser = argparse.ArgumentParser(description=main.__doc__)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--n", type=int, default=12)
    parser.add_argument("--px", type=int, default=600, help="pixels across a stone's box")
    parser.add_argument("--out", type=Path, default=Path("runs/variety-sheet"))
    parser.add_argument("--max-slope", type=float, default=MAX_SLOPE, help="no-fold cap")
    parser.add_argument(
        "--roughness-trial",
        type=int,
        nargs="+",
        metavar="SEED",
        help="instead of a sheet, the crenulated stones of these seeds with and without roughness",
    )
    parser.add_argument("--dust", action="store_true", help="instead, the dust look sheet")
    parser.add_argument(
        "--types", action="store_true", help="instead, a sheet of the new stone types (ADR 0023)"
    )
    parser.add_argument(
        "--fragments",
        action="store_true",
        help="instead, a sheet of brecciated jasper and puddingstone (ADR 0023 step 3)",
    )
    parser.add_argument(
        "--plumes", action="store_true", help="instead, n plume stones from sheets seed on"
    )
    parser.add_argument(
        "--moss", action="store_true", help="instead, n moss stones from sheets seed on"
    )
    parser.add_argument(
        "--crystals",
        action="store_true",
        help="instead, n early-crystal stones from sheets seed on",
    )
    parser.add_argument(
        "--pairs",
        type=float,
        nargs=2,
        metavar=("CAP_A", "CAP_B"),
        help="instead of a sheet, show the warped stones at two caps side by side",
    )
    args = parser.parse_args(argv)
    t0 = time.perf_counter()
    if args.roughness_trial:
        path = roughness_trial(args.roughness_trial, args.px, args.out)
    elif args.plumes or args.moss or args.crystals:
        kind = "crystals" if args.crystals else ("moss" if args.moss else "plumes")
        recipes = plume_recipes(args.seed, args.n, kind=kind)
        name = f"sheet-{kind}-seed{args.seed}.png"
        path = make_sheet(args.seed, args.n, args.px, args.out, recipes=recipes, name=name)
    elif args.types or args.fragments:
        from nodule.stonetype import FRAGMENT_KINDS, KINDS
        from nodule.variety.types import draw_type_sheet

        kinds = FRAGMENT_KINDS if args.fragments else KINDS
        recipes = draw_type_sheet(args.seed, args.n, kinds)
        what = "fragments" if args.fragments else "types"
        name = f"sheet-{what}-seed{args.seed}.png"
        path = make_sheet(args.seed, args.n, args.px, args.out, recipes=recipes, name=name)
    elif args.dust:
        path = dust_sheet(args.seed, args.px, args.out)
    elif args.pairs:
        path = slope_pairs(args.seed, tuple(args.pairs), args.px, args.out)
    else:
        path = make_sheet(args.seed, args.n, args.px, args.out, max_slope=args.max_slope)
    print(f"saved {path} in {time.perf_counter() - t0:.0f} s")


if __name__ == "__main__":
    main()
