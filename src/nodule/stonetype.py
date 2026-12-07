"""Stone types beside banded agate (ADR 0023): carnelian (sard included), plain
chalcedony, opaque jasper and banded jasper.

A type is a look laid over an ordinary recipe: its own palette and iron supply, its own
band contrast, a translucency scale on the chalcedony (jasper is near-opaque) and the
iron-oxide loading its renders take. Every value is drawn once, by `draw_type`, and
stored in the recipe, so a preview and a render read the same numbers.

Every number is `effective` (chosen by eye on the probe's look sheets, 2026-12-05)
unless marked otherwise. Rates among a type's own looks are assumptions resting on the
owner's observation (ADR 0023, "The owner's choices") and are for the owner to judge.
Folded flat bands (`Fold`, step 2) bend a flat-banded stone's settled layers. Brecciated
jasper and puddingstone (step 3) are opaque jasper broken into pieces with a light cement
or matrix between them (`Fragments`, `nodule.variety.fragments`).
"""

from __future__ import annotations

from typing import Literal

import numpy as np
from pydantic import BaseModel, ConfigDict, Field

Kind = Literal[
    "carnelian", "chalcedony", "jasper", "banded-jasper", "brecciated-jasper", "puddingstone"
]
# Default type-sheet kinds. The fragment kinds draw on sheets of their own, so the type
# sheets already judged keep their stones (`draw_type_sheet` shares stones among kinds).
KINDS: tuple[Kind, ...] = ("carnelian", "chalcedony", "jasper", "banded-jasper")
FRAGMENT_KINDS: tuple[Kind, ...] = ("brecciated-jasper", "puddingstone")

Bands = Literal["none", "faint", "agate", "wall", "flat"]

# Renderer iron-oxide loadings, absolute `phi_iron_oxide` (ADR 0023, "Opaque jasper in the
# renderer"): carnelian as today (base 4e-4 x CARNELIAN_LOADING 0.5); plain chalcedony
# at the agates' base; jasper brick red at 6e-3 (owner approved red and green, 2026-12-05).
CARNELIAN_PHI = 2e-4
CHALCEDONY_PHI = 4e-4
JASPER_PHI = 6e-3
# Green opaque jasper's celadonite (owner's option B, 2026-12-06, runs/green-probe): at the
# agates' strength (mua550_shape 3.0) and Bishop's shape 1.5/1.0/1.8 it rendered pale teal,
# "too light, not green enough". Opaque jasper takes three times the strength and a greener
# shape, more blue absorption (2.5 where the source has 1.5), set BY EYE: `effective`,
# *speculative* (no source here measures green jasper's pigment). Agate tints, plumes and
# moss keep the source's (`render.materials.SHAPE`).
JASPER_CELADONITE_MUA = 9.0
JASPER_CELADONITE_SHAPE = (2.5, 1.0, 1.8)
# Yellow-brown opaque jasper's goethite (owner's choice, 2026-12-06, runs/goethite-probe):
# with the source's k(650) 0.08 it renders olive (hue 106 deg). k(650) 0.04 renders ochre,
# hue 76 deg, inside goethite-coloured Xunke agates' measured 41-86 deg [@zhou2022]
# (agate, not jasper). `effective`, within that range, by the owner's eye; opaque jasper
# only (agates, carnelian and the IRON mixture keep the source's).
JASPER_GOETHITE_K650 = 0.04
OPAQUE_JASPER: tuple[Kind, ...] = ("jasper", "brecciated-jasper", "puddingstone")

# Carnelian banding (owner's observation, ADR 0023 choice 4): usually none, sometimes
# faint and tight, rarely agate-like. The shares are an assumption.
CARNELIAN_BANDS: dict[Bands, float] = {"none": 0.70, "faint": 0.25, "agate": 0.05}
CHALCEDONY_BANDS: dict[Bands, float] = {"none": 0.75, "faint": 0.25}
UNBANDED_CONTRAST = (0.0, 0.06)  # drawn per stone: none to low (owner)
FAINT_CONTRAST = (0.10, 0.18)
FAINT_BAND_MM = (0.12, 0.20)  # tight bands (probe stones 7-9)
AGATE_CONTRAST = (0.35, 0.6)
CARNELIAN_IRON = (0.28, 0.92)  # pale grey-yellow to sard (probe sheet)
SARD_FROM = 0.8  # iron supply above which a carnelian reads as sard (informal name)
CHALCEDONY_IRON = (0.02, 0.08)

# Opaque jasper colours: shares are an assumption. Yellow-brown (goethite) renders ochre
# with JASPER_GOETHITE_K650 (ADR 0023 step 4; olive before).
JASPER_COLOURS: dict[str, float] = {"red": 0.4, "yellow-brown": 0.25, "brown": 0.2, "green": 0.15}
JASPER_PALETTES: dict[str, dict[str, float]] = {
    "red": {"iron": 0.0, "hematite": 1.0},
    "yellow-brown": {"iron": 0.0, "goethite": 1.0},
    "brown": {"iron": 1.0},
    "green": {"iron": 0.0, "celadonite": 1.0},
}
JASPER_IRON = (0.7, 0.95)
JASPER_TRANSLUCENCY = 0.08  # share of the chalcedony's translucency kept (probe, by eye)
JASPER_MOTTLE_CHANCE = 0.25  # owner, 2026-12-05: about 1 in 4
# Owner, 2026-12-05: cracks rare, at most 15 % of opaque jasper. Drawn on non-pebbles only
# (3 outlines in 4), so about 7.5 %, plus the hairlines that carry dendrites (about 5 %;
# 0.15 here gave 17 % in all over 90 jasper stones).
JASPER_CRACK_CHANCE = 0.10
CRACK_APERTURE_SCALE = 0.5  # jasper cracks thinner (owner), by eye
CRACK_HALO_MM = 0.1

# Banded jasper (probe stones 11-12): red, white and grey-black bands at half translucency.
BANDED_PALETTE = {"iron": 0.0, "hematite": 1.0, "white": 0.6, "manganese": 0.15}
BANDED_IRON = 0.6
BANDED_TRANSLUCENCY = 0.5
# Wall bands up to 5 mm (owner's option (a), 2026-12-06): laminae seen by eye are 1-5 mm
# [@grenne2003, pp. 629-630]; until then 1.0-2.5 mm.
BANDED_BAND_MM = (1.0, 5.0)
BANDS_ACROSS = 10.0  # ... but never wider than the stone's size over this (a pebble keeps bands)
# Flat (settled) layers: more and thinner (owner, 2026-12-05); a settled layer is several
# times thicker than the band its growth step lays on the wall, hence the small width.
FLAT_BAND_MM = (0.15, 0.4)
BANDED_FLAT_SHARE = 0.5  # flat (settled) against wall-following
FLAT_FLOOR = 0.95  # a floor near 1 on a solid stone lays flat bands across it (probe)

# Folded flat bands (ADR 0023 "Folded bands"; `nodule.variety.folds`). Shares are
# assumptions for the owner to judge: half the flat stones folded, gentle and tight
# alike. Wave and amplitude centre on the probe's two looks (gentle 30 / 2.5 mm, tight
# 12 / 2 mm), drawn +-20 %. The wave runs within 45 degrees of across the cut face: the
# cutter picks a face that shows the pattern (assumption; along the fold axis the bands
# would look flat).
FOLDED_SHARE = 0.5
FOLD_STYLES: dict[str, tuple[tuple[float, float], tuple[float, float]]] = {
    "gentle": ((24.0, 36.0), (2.0, 3.0)),  # (wave_mm range, amp_mm range)
    "tight": ((10.0, 14.0), (1.5, 2.5)),
}
FOLD_ACROSS_DEG = 45.0
FOLD_AMP_LIMIT_MM = 3.0
# Fading bands (owner's option (a), 2026-12-06): banded jasper's laminae pinch and swell
# and 'generally cannot be traced for more than 3-5 cm' [@grenne2003, pp. 629-630]. Each
# banded jasper fades its bands out over patches a few centimetres across: smooth noise
# in world coordinates (`BandFade`, `nodule.variety.layers`) at a scale of FADE_SCALE_MM
# marks a FADE_SHARE of the stone where the white and grey-black bands give way to the
# red, their ends ragged at FADE_EDGE_MM, and the red bands' own shades even out. Scales
# and shares are assumptions chosen by eye (Claude, overnight 2026-12-07, for the owner
# to judge); all `effective`.
FADE_SCALE_MM = (18.0, 30.0)
FADE_SHARE = (0.2, 0.45)
FADE_EDGE_MM = 2.5
FADE_SOFT = 0.3  # soft edge of a patch, in standard deviations of its noise
FADE_RAGGED = 0.35  # how far the fine noise moves the threshold where a band ends
# Each band fades on its own (owner, 2026-12-07: one smooth edge for every band looked
# artificial, though such uniform fades do occur): a stone draws a stagger in [0, 1],
# 0 on FADE_UNIFORM_SHARE of stones; each band then moves its onset by up to
# stagger x FADE_ONSET_MAX standard deviations of the patch noise and scales its soft
# edge by up to stagger x FADE_GRADIENT_MAX times either way (each band's two numbers
# uniform in [-1, 1], hashed from the fade's seed and the band, so every cut agrees).
# Hard bounds, chosen by eye from a look sheet; all `effective`.
FADE_UNIFORM_SHARE = 0.25
FADE_ONSET_MAX = 0.6
FADE_GRADIENT_MAX = 2.5


class Fold(BaseModel):
    """Folds of a flat-banded stone: its settled layers read from points shifted
    vertically by a smooth wave in world coordinates (`nodule.variety.folds`). Drawn
    once and stored whole, so every cut of the stone shows the same folds. All
    `effective`; a form chosen for the look, not a folding mechanism (ADR 0002)."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    style: Literal["gentle", "tight"]
    wave_mm: float = Field(gt=0, description="Wavelength of the main wave.")
    amp_mm: float = Field(gt=0, le=FOLD_AMP_LIMIT_MM, description="Its amplitude, mid-stone.")
    azimuth_deg: float = Field(description="World direction the wave runs along, from +x.")
    phase: tuple[float, float] = Field(description="Phases (radians) of the two waves.")

    def summary(self) -> str:
        return f"{self.style} folds {self.wave_mm:.0f} mm"


class BandFade(BaseModel):
    """Where a banded jasper's bands fade out (FADE_SCALE_MM): drawn once and stored
    whole; `seed` re-creates its noise in world coordinates, so every cut and every
    resolution shows the same patches. A form chosen for the look (ADR 0002)."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    seed: int = Field(ge=0)
    scale_mm: float = Field(gt=0, description="Size of the fading patches' noise.")
    share: float = Field(gt=0, lt=1, description="Share of the stone where bands fade out.")
    stagger: float = Field(
        0.0, ge=0, le=1, description="How much each band's fade differs from the others'."
    )

    def summary(self) -> str:
        return f"bands fading ({self.share:.0%})"


def draw_band_fade(rng: np.random.Generator) -> BandFade:
    """A banded jasper's fading patches (FADE_SCALE_MM, FADE_SHARE)."""
    return BandFade(
        seed=int(rng.integers(2**31)),
        scale_mm=float(rng.uniform(*FADE_SCALE_MM)),
        share=float(rng.uniform(*FADE_SHARE)),
        # drawn last, so the fade's other numbers stay as they were
        stagger=0.0 if rng.random() < FADE_UNIFORM_SHARE else float(rng.uniform(0.0, 1.0)),
    )


def draw_fold(rng: np.random.Generator, cut_azimuth_deg: float) -> Fold:
    """A fold for a stone whose cut normal points at `cut_azimuth_deg` (agatesim's
    `SliceConfig.azimuth_deg`): the wave runs across the face, give or take
    FOLD_ACROSS_DEG."""
    style = pick(rng, {"gentle": 1.0, "tight": 1.0})
    wave, amp = FOLD_STYLES[style]
    across = cut_azimuth_deg + 90.0 + float(rng.uniform(-FOLD_ACROSS_DEG, FOLD_ACROSS_DEG))
    return Fold(
        style=style,  # type: ignore[arg-type]
        wave_mm=float(rng.uniform(*wave)),
        amp_mm=float(rng.uniform(*amp)),
        azimuth_deg=across % 360.0,
        phase=(float(rng.uniform(0, 2 * np.pi)), float(rng.uniform(0, 2 * np.pi))),
    )


# Fragment layer (ADR 0023 "Fragment layer", step 3). Pieces are cells of a 3D partition
# whose seeds lie SPACING apart on average; a plane cut through it shows pieces about
# FACE_PER_SPACING times as wide, as the square root of the face's area per piece (the
# probe's 2D size; median 0.74 on 18 built stones, runs/fragment-probe/facesize.py).
# Starting values from the owner's probe picks (2026-12-05): a typical breccia (pieces
# about 7 mm, thin cement about 0.5 mm, near white) and a
# puddingstone (pieces about 5 mm, wider matrix, about a third of pieces another colour).
# Ranges round them, the cement and matrix shades and the puddingstone styles' shares
# are assumptions for the owner to judge. All `effective`.
FACE_PER_SPACING = 0.72
PIECES_ACROSS = 3.5  # on a small stone pieces shrink so a face shows several across
BRECCIA_FACE_MM = (5.0, 9.0)
BRECCIA_CEMENT_MM = (0.3, 0.6)  # median width; each piece draws its own about it
BRECCIA_SHADE = (0.03, 0.08)
PUDDING_FACE_MM = (3.5, 6.5)
PUDDING_MATRIX_MM = (1.0, 2.0)
PUDDING_SHADE = (0.05, 0.12)
PUDDING_STYLES: dict[str, float] = {"rounded": 1.0, "angular": 1.0, "mixed": 1.0}
MIXED_ROUNDED_SHARE = 0.5
CORNER = (0.1, 0.2)  # a rounded piece's corner radius, as a share of the spacing
# Rounding opens matrix where corners meet, so rounded pieces sit in narrower strips.
ROUNDED_MATRIX = 0.5
OTHER_SHARE = (0.25, 0.45)  # puddingstone pieces of another colour
# Other pieces' colours: jasper's own minus yellow-brown (rendered olive then, ADR 0023), plus
# grey-black (manganese oxide; an assumption standing for dark chert pieces).
OTHER_COLOURS = ("red", "brown", "green", "grey-black")
CEMENT_SHADES: dict[str, float] = {"white": 0.6, "grey": 0.4}
# Breccia cement adds a dark grey-black matrix (owner's option (b), 2026-12-06): angular
# fragments 'in a dark grey to black matrix', or in later breccias in white quartz
# [@grenne2003, p. 629]; no fraction is given, so the shares are assumptions.
BRECCIA_CEMENTS: dict[str, float] = {"white": 0.45, "grey": 0.25, "dark": 0.3}
CEMENT_DARK_MN = 0.45  # manganese oxide: the grey-black of puddingstone's dark pieces
# The flint puddingstone (owner's option (c), 2026-12-06), beside the jasper one: 'pebbles
# and cobbles are all flint', well rounded, clast-supported in quartz sand cemented by
# quartz; many pebbles have rims 'darker or paler than the core', some a red or orange
# coating; pebbles grey to grey-brown; matrix white, unstained or yellowish to orange
# (goethite) [@huggett2016, pp. 1, 3-5]. Pebbles mostly 8-20 mm (a helper's read-off of
# its Fig. 3; plausible only). Half of all puddingstones are flint (assumption); its
# colours, rims, shares and the sand's grain are chosen by eye, all `effective`.
FLINT_SHARE = 0.5
FLINT_FACE_MM = (8.0, 20.0)
FLINT_MATRIX_MM = (0.4, 0.9)  # median strip; rounding opens more where pebbles meet
FLINT_CORNER = (0.14, 0.24)  # well rounded, yet packed (clast-supported)
FLINT_SHADE = (0.06, 0.14)
# pebble colours, drawn evenly from this list (brown listed twice: most pebbles)
FLINT_COLOURS = ("flint-brown", "flint-brown", "flint-grey", "flint-honey")
FLINT_RIM_SHARE = (0.5, 0.8)  # pebbles with a rim
FLINT_RIM_MM = (0.6, 1.6)
FLINT_RIM_KINDS: dict[str, float] = {"darker": 0.45, "paler": 0.4, "coated": 0.15}
SAND_WHITE_SHARE = 0.4  # unstained sand; the rest yellowish to orange
SAND_TINT = (0.12, 0.35)  # the yellowish sand's goethite
SAND_GRAIN_MM = 0.3
# Grey cement takes a little manganese oxide: impurity 0.05 renders light grey on a
# jasper-scattering cement (runs/fragment-probe/grey, 2026-12-05); 0.01 stays white.
CEMENT_GREY_MN = 0.05


class Fragments(BaseModel):
    """A stone broken into pieces with cement or matrix between them, drawn once and
    stored whole: `seed` re-creates the partition in world coordinates, so every cut,
    preview and render shows the same pieces. A form chosen for the look (ADR 0002);
    Jebrak's hydraulic breccia is the analogue for the angular jigsaw fit [@jebrak1997]."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    style: Literal["angular", "rounded", "mixed"]
    seed: int = Field(ge=0)
    spacing_mm: float = Field(gt=0, description="Mean seed spacing of the 3D partition.")
    cement_mm: float = Field(gt=0, description="Median cement width between pieces.")
    cement: Literal["white", "grey", "dark", "sand"]
    shade: float = Field(ge=0, lt=0.5, description="Each piece's impurity x 1 +- shade.")
    corner: float = Field(ge=0, lt=0.5, description="Rounded pieces' corner radius / spacing.")
    rounded_share: float = Field(ge=0, le=1)
    other_share: float = Field(ge=0, le=1)
    others: tuple[str, ...] = ()
    # The flint puddingstone's (FLINT_*): its sand's goethite (0: white), and the share
    # of pebbles with a rim and the rims' width. Defaults leave other stones as they were.
    sand_tint: float = Field(default=0.0, ge=0, le=1)
    rim_share: float = Field(default=0.0, ge=0, le=1)
    rim_mm: float = Field(default=0.0, ge=0)

    def summary(self) -> str:
        face = self.spacing_mm * FACE_PER_SPACING
        if self.cement == "sand":
            sand = "white" if self.sand_tint == 0 else "yellowish"
            return f"flint pebbles {face:.0f} mm, {sand} sandy matrix"
        what = {"angular": "angular", "rounded": "rounded", "mixed": "rounded and angular"}
        cement = {"dark": "grey-black"}.get(self.cement, self.cement)
        return f"{what[self.style]} pieces {face:.0f} mm, {cement} cement"


def draw_flint(rng: np.random.Generator, size_mm: float) -> Fragments:
    """A flint puddingstone's pebbles and sand `size_mm` across (FLINT_*)."""
    drawn = float(rng.uniform(*FLINT_FACE_MM))
    face = min(drawn, size_mm / PIECES_ACROSS)
    matrix = float(rng.uniform(*FLINT_MATRIX_MM)) * face / drawn * ROUNDED_MATRIX
    white = rng.uniform() < SAND_WHITE_SHARE
    return Fragments(
        style="rounded",
        seed=int(rng.integers(2**31)),
        spacing_mm=face / FACE_PER_SPACING,
        cement_mm=matrix,
        cement="sand",
        shade=float(rng.uniform(*FLINT_SHADE)),
        corner=float(rng.uniform(*FLINT_CORNER)),
        rounded_share=1.0,
        other_share=1.0,  # every pebble is flint
        others=FLINT_COLOURS,
        sand_tint=0.0 if white else float(rng.uniform(*SAND_TINT)),
        rim_share=float(rng.uniform(*FLINT_RIM_SHARE)),
        rim_mm=float(rng.uniform(*FLINT_RIM_MM)),
    )


def draw_fragments(rng: np.random.Generator, kind: Kind, shade: str, size_mm: float) -> Fragments:
    """The fragment look of a brecciated jasper or puddingstone `size_mm` across."""
    breccia = kind == "brecciated-jasper"
    drawn = float(rng.uniform(*(BRECCIA_FACE_MM if breccia else PUDDING_FACE_MM)))
    face = min(drawn, size_mm / PIECES_ACROSS)
    style = "angular" if breccia else pick(rng, PUDDING_STYLES)
    rounded = {"angular": 0.0, "rounded": 1.0, "mixed": MIXED_ROUNDED_SHARE}[style]
    cement = float(rng.uniform(*(BRECCIA_CEMENT_MM if breccia else PUDDING_MATRIX_MM)))
    # cement shrinks with the pieces (a small stone keeps its look), and round pieces
    # take narrower strips
    cement *= face / drawn * (1.0 - (1.0 - ROUNDED_MATRIX) * rounded)
    return Fragments(
        style=style,  # type: ignore[arg-type]
        seed=int(rng.integers(2**31)),
        spacing_mm=face / FACE_PER_SPACING,
        cement_mm=cement,
        cement=pick(rng, BRECCIA_CEMENTS if breccia else CEMENT_SHADES),  # type: ignore[arg-type]
        shade=float(rng.uniform(*(BRECCIA_SHADE if breccia else PUDDING_SHADE))),
        corner=0.0 if style == "angular" else float(rng.uniform(*CORNER)),
        rounded_share=rounded,
        other_share=0.0 if breccia else float(rng.uniform(*OTHER_SHARE)),
        others=() if breccia else tuple(c for c in OTHER_COLOURS if c != shade),
    )


class StoneType(BaseModel):
    """One stone's type and its drawn look (module docstring). Band numbers feed
    agatesim's procedural-growth model; `translucency` scales the chalcedony's own;
    `loading` is the renders' absolute iron-oxide volume fraction."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Kind
    shade: str = Field(description="The colour in words, for labels.")
    palette: dict[str, float]
    iron: float = Field(ge=0, le=1)
    bands: Bands
    contrast: float = Field(ge=0, le=1, description="agatesim's opacity_contrast.")
    alternation: float = Field(ge=0, le=1)
    contrast_variability: float = Field(ge=0, le=1)
    iron_variability: float = Field(ge=0, le=1)
    translucency: float = Field(gt=0, le=1)
    loading: float = Field(gt=0, lt=0.05)

    def model_params(self) -> dict[str, object]:
        return {
            "opacity_contrast": self.contrast,
            "alternation": self.alternation,
            "contrast_variability": self.contrast_variability,
            "iron_variability": self.iron_variability,
        }

    def summary(self) -> str:
        name = {
            "banded-jasper": "banded jasper",
            "chalcedony": "plain chalcedony",
            "brecciated-jasper": "brecciated jasper",
        }.get(self.kind, self.kind)
        bands = {
            "none": f"unbanded {self.contrast:.2f}",
            "faint": "faint bands",
            "agate": "agate-like bands",
            "wall": "wall bands",
            "flat": "flat bands",
        }[self.bands]
        return f"{self.shade} {name}, {bands}"


def pick[K: str](rng: np.random.Generator, shares: dict[K, float]) -> K:
    keys = list(shares)
    p = np.array([shares[k] for k in keys], float)
    return keys[int(rng.choice(len(keys), p=p / p.sum()))]


HEMATITE = {"iron": 0.0, "hematite": 1.0}
GOETHITE = {"iron": 0.0, "goethite": 1.0}
BROWN = {"iron": 1.0}  # agatesim's plain iron pigment: renders brown, kept for sard


def carnelian_palette(rng: np.random.Generator, iron: float) -> tuple[str, dict[str, float]]:
    """Pale stones yellowish (goethite) or orange, middling ones red or orange-red, dark
    ones mostly brown-red sard; by eye. Orange and red take hematite: the plain iron
    pigment renders khaki-brown on the face (backlit check, 2026-12-05), so the owner
    kept it for sard alone. The draws are as before, so every stone keeps its shade."""
    if iron < 0.45:
        return ("pale yellow", GOETHITE) if rng.uniform() < 0.5 else ("orange", HEMATITE)
    if iron < SARD_FROM:
        return ("red", HEMATITE) if rng.uniform() < 2 / 3 else ("orange-red", HEMATITE)
    return ("sard", BROWN) if rng.uniform() < 2 / 3 else ("deep red", HEMATITE)


def quiet(bands: Bands, rng: np.random.Generator) -> dict[str, float]:
    """Band numbers for an unbanded or faint stone."""
    if bands == "none":
        return {
            "contrast": float(rng.uniform(*UNBANDED_CONTRAST)),
            "alternation": 0.0,
            "contrast_variability": 0.0,
            "iron_variability": 0.0,
        }
    return {
        "contrast": float(rng.uniform(*FAINT_CONTRAST)),
        "alternation": 0.3,
        "contrast_variability": 0.0,
        "iron_variability": 0.03,
    }


def draw_type(rng: np.random.Generator, kind: Kind, *, flat_ok: bool) -> StoneType:
    """A stone's type look from its own stream. `flat_ok`: the outline takes a floor
    (flat bands need one: not on a pebble or thunder egg)."""
    match kind:
        case "carnelian":
            bands = pick(rng, CARNELIAN_BANDS)
            iron = float(rng.uniform(*CARNELIAN_IRON))
            shade, palette = carnelian_palette(rng, iron)
            if bands == "agate":
                palette = palette | {"white": 0.4}
                look = {
                    "contrast": float(rng.uniform(*AGATE_CONTRAST)),
                    "alternation": 0.7,
                    "contrast_variability": 0.5,
                    "iron_variability": 0.3,
                }
            else:
                look = quiet(bands, rng)  # type: ignore[arg-type]
            return StoneType(
                kind=kind,
                shade=shade,
                palette=palette,
                iron=iron,
                bands=bands,  # type: ignore[arg-type]
                translucency=1.0,
                loading=CARNELIAN_PHI,
                **look,
            )
        case "chalcedony":
            bands = pick(rng, CHALCEDONY_BANDS)
            return StoneType(
                kind=kind,
                shade="grey",
                palette={"iron": 1.0, "white": 0.2},
                iron=float(rng.uniform(*CHALCEDONY_IRON)),
                bands=bands,  # type: ignore[arg-type]
                translucency=1.0,
                loading=CHALCEDONY_PHI,
                **quiet(bands, rng),  # type: ignore[arg-type]
            )
        case "jasper" | "brecciated-jasper" | "puddingstone":
            shade = pick(rng, JASPER_COLOURS)
            return StoneType(
                kind=kind,
                shade=shade,
                palette=JASPER_PALETTES[shade],
                iron=float(rng.uniform(*JASPER_IRON)),
                bands="none",
                translucency=JASPER_TRANSLUCENCY,
                loading=JASPER_PHI,
                **quiet("none", rng),
            )
        case "banded-jasper":
            flat = flat_ok and rng.uniform() < BANDED_FLAT_SHARE
            return StoneType(
                kind=kind,
                shade="red-white-grey",
                palette=BANDED_PALETTE,
                iron=BANDED_IRON,
                bands="flat" if flat else "wall",
                contrast=0.9,
                alternation=0.9,
                contrast_variability=0.5,
                iron_variability=0.5,
                translucency=BANDED_TRANSLUCENCY,
                loading=JASPER_PHI,
            )
