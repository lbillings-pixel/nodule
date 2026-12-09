"""Sheets of the new stone types (ADR 0023; looks in `nodule.stonetype`).

`draw_type_sheet` draws from its own stream, a child of the sheet's seed under spawn key
TYPE_KEY that no stream of `draw_sheet` takes, so sheets 0-11 and every named stone keep
their draws. How often a type stone turns up among ordinary agates is not settled (for
the feature-freeze record); a type sheet shares its stones evenly among the kinds asked.
"""

from __future__ import annotations

from collections.abc import Sequence

import numpy as np

from nodule.stonetype import (
    BANDED_BAND_MM,
    BANDS_ACROSS,
    CRACK_APERTURE_SCALE,
    CRACK_HALO_MM,
    FAINT_BAND_MM,
    FLAT_BAND_MM,
    FLAT_FLOOR,
    FLINT_SHARE,
    FOLDED_SHARE,
    FRAGMENT_KINDS,
    JASPER_CRACK_CHANCE,
    JASPER_MOTTLE_CHANCE,
    KINDS,
    Kind,
    draw_band_fade,
    draw_flint,
    draw_fold,
    draw_fragments,
    draw_type,
)
from nodule.variety.draw import draw_stone, with_dendrites
from nodule.variety.recipe import FractureLayer, StoneRecipe, quota

TYPE_KEY = 1000  # spawn key of the type stream: past every child `draw_sheet` spawns
# Jasper reuses these nodule outlines (owner, ADR 0023 choice 2); carnelian and plain
# chalcedony take them too (no thunder eggs: a star belongs to an agate's history).
OUTLINES = ("vesicle", "prolate", "irregular", "pebble")
# Carnelian and plain chalcedony 1.0-5.5 cm [@volkert2023, p. 9] (`physical` range, one
# deposit): pebbles keep their 12-20 mm, the others are drawn over 25-55 mm.
SMALL_SIZE_MM = (25.0, 55.0)
# Formed in beds or as conglomerates, not as nodules: rounded, no lobes (owner,
# 2026-12-10; ADR 0024 s.14). Banded jasper keeps the nodule outlines. An irregular
# stone of these kinds is drawn round and recorded as a vesicle.
ROUNDED_KINDS: tuple[str, ...] = ("jasper", "brecciated-jasper", "puddingstone")


def thin_crack(f: FractureLayer) -> FractureLayer:
    """A crack drawn thin for jasper: its stain does not pool (near-opaque jasper reads as
    porous everywhere, so pooled stain swelled every crack into a band), a narrow halo
    and a narrower aperture (effective, by eye)."""
    return f.model_copy(
        update={
            "aperture_mm": f.aperture_mm * CRACK_APERTURE_SCALE,
            "halo_mm": min(f.halo_mm, CRACK_HALO_MM),
            "pool_mm": 0.0,
        }
    )


def type_stone(index: int, seq: np.random.SeedSequence, kind: Kind, outline: str) -> StoneRecipe:
    """One type stone: an ordinary solid, mild-warped stone drawn as `draw_stone`
    draws it, with its type look laid over (`nodule.stonetype`). Agate-only parts
    (quartz centres, floors, plumes, moss, crystals, eyes, tubes, rind) stay off.
    Half the flat-banded stones are folded (`draw_fold`, from a fifth stream, so the
    first four children, and every other draw, stay as they were before folds).
    Brecciated jasper and puddingstone draw their pieces (`draw_fragments`) from a sixth;
    they take no mottle, cracks or dendrites (the pieces should read clearly). A
    puddingstone is flint (`draw_flint`) or jasper by a child of the sixth stream, so a
    jasper puddingstone keeps its pieces; banded jasper's fading patches
    (`draw_band_fade`) come from a seventh (owner's options (a) and (c), 2026-12-06)."""
    streams = seq.spawn(7)  # the first six as `spawn(6)` gave them
    stone_seq, type_seq, dendrite_seq, size_seq, fold_seq, fragment_seq, fade_seq = streams
    trng = np.random.default_rng(type_seq)
    look = draw_type(trng, kind, flat_ok=outline != "pebble")
    jasper = kind == "jasper"
    mottled = jasper and trng.uniform() < JASPER_MOTTLE_CHANCE
    cracked = jasper and outline != "pebble" and trng.uniform() < JASPER_CRACK_CHANCE
    base = draw_stone(
        index,
        np.random.default_rng(stone_seq),
        outline,
        "solid",
        "neutral",  # unused: the type's palette rules (`palette_of`)
        "mild",
        floor=False,
        cracked=cracked,
        mottled=mottled,
        rounded=kind in ROUNDED_KINDS,
    )
    update: dict[str, object] = {"stone_type": look.model_dump()}
    if kind in ROUNDED_KINDS and outline == "irregular":
        update["outline"] = "vesicle"
    if look.bands == "faint":
        update["band_mm"] = float(np.random.default_rng(size_seq).uniform(*FAINT_BAND_MM))
    elif look.bands == "flat":  # settled layers come out thicker than the walls' bands
        update["band_mm"] = float(np.random.default_rng(size_seq).uniform(*FLAT_BAND_MM))
    elif kind == "banded-jasper":
        drawn = float(np.random.default_rng(size_seq).uniform(*BANDED_BAND_MM))
        update["band_mm"] = min(drawn, base.solid.size_mm / BANDS_ACROSS)
    if look.bands == "flat":
        update |= {"floor": FLAT_FLOOR, "floor_supply": 1.0}
        frng = np.random.default_rng(fold_seq)
        if frng.uniform() < FOLDED_SHARE:  # one warp a stone: folds replace roughness
            fold = draw_fold(frng, base.cut.azimuth_deg)
            update |= {"fold": fold.model_dump(), "roughness": None}
    if kind in ("carnelian", "chalcedony") and outline != "pebble":
        size = float(np.random.default_rng(size_seq).spawn(1)[0].uniform(*SMALL_SIZE_MM))
        k = size / base.solid.size_mm  # scale the stone and its cut together
        update |= {
            "solid": base.solid.model_dump() | {"size_mm": size},
            "cut": base.cut.model_dump() | {"offset_mm": base.cut.offset_mm * k},
        }
    if kind == "banded-jasper":
        update["band_fade"] = draw_band_fade(np.random.default_rng(fade_seq)).model_dump()
    if kind in FRAGMENT_KINDS:
        flint_rng = np.random.default_rng(fragment_seq.spawn(1)[0])
        if kind == "puddingstone" and flint_rng.uniform() < FLINT_SHARE:
            update["fragments"] = draw_flint(flint_rng, base.solid.size_mm).model_dump()
            update["stone_type"] = look.model_dump() | {"shade": "flint"}
        else:
            update["fragments"] = draw_fragments(
                np.random.default_rng(fragment_seq), kind, look.shade, base.solid.size_mm
            ).model_dump()
    if base.fractures:  # thin cracks on jasper (owner, 2026-12-05): no pooled stain
        update["fractures"] = tuple(thin_crack(f) for f in base.fractures)
    rec = StoneRecipe.model_validate(base.model_dump() | update)
    if jasper:  # keeps dendrites at their usual rate (ADR 0023 table)
        rec = with_dendrites(rec, np.random.default_rng(dendrite_seq))
    return rec


def _type_plan(
    seed: int, n: int, kinds: Sequence[Kind]
) -> tuple[list[np.random.SeedSequence], list[str], list[str]]:
    """A type sheet's streams, kinds and outlines (cheap: no stone is drawn)."""
    root = np.random.SeedSequence(seed, spawn_key=(TYPE_KEY,))
    plan_seq, *seqs = root.spawn(n + 1)
    plan = np.random.default_rng(plan_seq)
    types = quota(plan, dict.fromkeys(kinds, 1.0), n)
    outlines = quota(plan, dict.fromkeys(OUTLINES, 1.0), n)
    return seqs, types, outlines


def draw_type_sheet(seed: int, n: int = 12, kinds: Sequence[Kind] = KINDS) -> list[StoneRecipe]:
    """n type stones from one seed, shared evenly among `kinds` and the outlines."""
    seqs, types, outlines = _type_plan(seed, n, kinds)
    return [type_stone(i, seqs[i], types[i], outlines[i]) for i in range(n)]  # type: ignore[arg-type]


def draw_type_stone(
    seed: int, index: int, n: int = 12, kinds: Sequence[Kind] = KINDS
) -> StoneRecipe:
    """Stone `index` (from 0) of `draw_type_sheet(seed, n, kinds)`, the same recipe,
    drawing no other stone (ADR 0024 s.9: the app makes one stone at a time)."""
    if not 0 <= index < n:
        raise ValueError(f"stone index {index} outside a sheet of {n}")
    seqs, types, outlines = _type_plan(seed, n, kinds)
    return type_stone(index, seqs[index], types[index], outlines[index])  # type: ignore[arg-type]
