"""Recipe to specimen: growth, the volume configuration, the quick feature layers
(`VarietyLayers`), band roughness and `build` (ADR 0018).

Appearance only: never evidence for a formation mechanism (ADR 0002).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass, field, replace
from statistics import NormalDist

import numpy as np
from agatesim.fields import Fields, Phase, Pigment
from agatesim.grid import FloatArray
from agatesim.models.growth import TIME_STEPS, ProceduralGrowth
from agatesim.volume.config import VolumeConfig
from agatesim.volume.models import SmoothNoise3
from agatesim.volume.solids import BoolArray, Solid
from numpy.typing import NDArray

from nodule.crystals import WHITE_STEP_TRANSLUCENCY, early_points, white_translucency
from nodule.dust import (
    BLOB_STRENGTH,
    PIGMENT_AT,
    SPECK_STRENGTH,
    DustLayer,
)
from nodule.plumes import CENTRE_SHARE as PLUME_CENTRE_SHARE
from nodule.plumes import STAGE as PLUME_STAGE
from nodule.plumes import reach_mm as plume_reach_mm
from nodule.specimen import Specimen, SpecimenConfig, SpecimenCut
from nodule.stonetype import (
    FADE_EDGE_MM,
    FADE_GRADIENT_MAX,
    FADE_ONSET_MAX,
    FADE_RAGGED,
    FADE_SOFT,
)
from nodule.variety.cracks import IRON_TRACE
from nodule.variety.dendrites import MN_IMPURITY, DendriteLayer
from nodule.variety.folds import FoldWarp
from nodule.variety.fragments import FragmentLayer
from nodule.variety.mottle import (
    DARK_RIM_SHARE,
    LIGHT_RIM,
    SOFT_PEAK,
    mottle_edge_noise,
    mottle_fields,
)
from nodule.variety.recipe import (
    GRADE_CLEAR,
    GRADE_MAX_SHARE,
    MAX_SLOPE,
    QUARTZ_GRAIN_MM,
    QUARTZ_IRON_RATIO,
    QUARTZ_SUPPLY,
    QUARTZ_THRESHOLD,
    WOBBLE_PER_SCALE_PER_CAP,
    Roughness,
    StoneRecipe,
    cavity_depth,
    unit_vector,
)

# Six-faced quartz crystals (owner-approved, ADR 0019 s.6.12; agatesim ADR 0092): a
# hexagonal prism under a hexagonal pyramid, `physical` for quartz.
QUARTZ_TIP_FACES = 6

# How far early crystals move the bands inward, per mm of crystal length, on average
# over the wall: the centre (quartz or open) shrinks by about this much without the
# compensation in `growth_for`. Measured per habit on sheet 0 stone 0 (quartz-filled,
# 0.06 mm cut; equivalent radius 9.05 mm without crystals, less 1.68, 0.90 and 3.39 mm
# with them; ADR 0018 s.15). Near the crystals' reach, length plus tip radius
# (1 + 1 / elongation): the bands' front runs along the crystal tips. `effective`.
CENTRE_SHIFT: dict[str, float] = {"small blades": 1.12, "fine needles": 1.0, "large blades": 1.13}
# A floor settling after the crystal stage keeps its drawn volume: agatesim sizes it by
# the wall's surface alone (agatesim ADR 0087), not the crystals' too, so the earlier
# per-habit FLOOR_VOLUME factor is gone (ADR 0018 s.15).
# Above a floor, the floor's top bounds much of the cavity and carries no crystals, so
# the bands there are not shifted: a floor stone takes this share of the shift.
FLOOR_SHIFT_SHARE = 0.5
# A thick clear floor layer is drawn less clear (owner 2026-12-03, ADR 0019 s.6.12; from
# ADR 0021's part 2 pilot). A cavity's narrow bottom fills fastest, so a floor's first
# layers are its thickest (sheet 100 stone 7: 6.0 mm in a 0.54 mm stone), and one drawn
# clear shows the look's whole depth: it drew as dark as the backdrop and read as a gap.
# Where floor chalcedony clearer than FLOOR_CLEAR_FROM runs for FLOOR_CLEAR_MM or more of
# the floor's height, its translucency is capped at FLOOR_CLEAR_CAP (the owner's "B",
# half as clear), whatever its pigment (owner, 2026-12-04: a first version passed by
# layers with impurity of 0.2 or more, and a 5.7 mm layer at 0.23 still drew as a gap).
# Thin clear bands keep their depth (item 16's look). All `effective`. The cap is the
# owner's pick; the two limits are assumptions set on a few renders (ADR 0019's table):
# 6.0 mm drew as a gap, 2.6 mm as a dark band. Measured on the stone alone
# (`clear_floor_ranges`), never on a cut.
FLOOR_CLEAR_FROM = 0.6
FLOOR_CLEAR_MM = 3.0
FLOOR_CLEAR_CAP = 0.45
FLOOR_COLUMN_MM = 0.02  # the measuring column's step


@dataclass(frozen=True)
class Growth:
    """The growth run that gives the recipe's centre: total growth and the time
    (share of the run) at which silica drops to quartz supply."""

    growth_mm: float
    quartz_at: float | None
    start: float = 0.0  # growth time at which the walls start (after a floor)
    plumes_end: float = 0.0  # growth time at which the plume stage ends (none: 0)
    eyes_end: float = 0.0  # growth time at which the eye stage ends (none: 0)

    @property
    def chalcedony_end(self) -> float:
        """Growth time at which the last chalcedony band lies down."""
        return self.quartz_at if self.quartz_at is not None else 1.0

    def after_floor(self, floor_mm: float, supply: float) -> Growth:
        """This run (the walls) with a floor first. The floor grows floor_mm at
        `supply` over time W (g' supply W = floor_mm); the walls do not grow while
        it settles (agatesim fills the open space from its lowest point), then grow
        as this run does (g' (1 - W) = g). The caller sizes this run to the cavity
        left above the floor (ADR 0018 s.10), so the floor keeps its centre."""
        pre = floor_mm / supply
        g = pre + self.growth_mm
        w = pre / g
        quartz_at = None if self.quartz_at is None else w + (1 - w) * self.quartz_at
        return Growth(g, quartz_at, w)

    def with_plumes(self, span: float) -> Growth:
        """This run with a plume stage of `span` first: no band grows during it
        (agatesim's dendrite stage lays no silica), so the run lengthens by the same
        share and its times shift, leaving floor and walls as they were."""
        if self.plumes_end:
            raise ValueError("a run takes one plume stage")
        g = self.growth_mm / (1 - span)
        quartz_at = None if self.quartz_at is None else span + (1 - span) * self.quartz_at
        return Growth(g, quartz_at, span + (1 - span) * self.start, span)

    def with_eyes(self, radius_mm: float, advance_mm: float) -> Growth:
        """This run with an eye stage where the walls start (after any floor): domes of
        radius_mm (that much of the run) that move the later bands inward by advance_mm
        on average (`Eyes.advance_mm`). The floor keeps its growth and the walls then
        grow what is left of theirs, so floor and centre keep their size. Not on a run
        with a plume stage (eyes are not drawn with one)."""
        if self.plumes_end:
            raise ValueError("eyes go on a run with no plume stage")
        floor = self.start * self.growth_mm
        g = self.growth_mm + radius_mm - advance_mm
        quartz_at = None
        if self.quartz_at is not None:
            quartz_at = (self.quartz_at * self.growth_mm + radius_mm - advance_mm) / g
        return Growth(g, quartz_at, floor / g, eyes_end=(floor + radius_mm) / g)


def growth_for(recipe: StoneRecipe, r: float, shift_mm: float = 0.0) -> Growth:
    """Chalcedony to (1 - w) r, then quartz (assumes the agatesim growth rate
    scales with supply, as its quartz-geode preset does). `shift_mm` is how far
    early crystals move the bands inward (`centre_shift_mm`): the chalcedony grows
    that much less, so the centre keeps its width (at most half the chalcedony)."""
    w = recipe.centre_width
    chalcedony = (1 - w) * r - min(shift_mm, 0.5 * (1 - w) * r)
    match recipe.centre:
        case "solid":
            # 1.3 r fills any cavity whose inradius is at most r; the last band
            # lies down at about 1/1.3 of the run.
            return Growth(1.3 * r, None)
        case "quartz-filled":
            g = 3.0 * r  # quartz at 0.3 supply then outgrows the centre for w <= 0.6
            return Growth(g, chalcedony / g)
        case "quartz-lined":
            # The run ends as the lining reaches its thickness, leaving the rest
            # open (agatesim allows no stage after quartz, so supply cannot stop).
            quartz = recipe.lining * w * r
            g = chalcedony + quartz / QUARTZ_SUPPLY
            return Growth(g, chalcedony / g)


def centre_shift_mm(recipe: StoneRecipe) -> float:
    """How far a stone's early crystals move its bands inward, on average over the
    wall (measured per habit, `CENTRE_SHIFT`); 0 without crystals."""
    c = recipe.crystals
    if c is None:
        return 0.0
    share = FLOOR_SHIFT_SHARE if recipe.floor else 1.0
    return share * CENTRE_SHIFT[c.habit] * c.length_mm


def floor_growth_mm(share: float, r: float) -> float:
    """Growth (mm) whose volume settles into a floor at `share` of the height of a
    sphere of radius r: agatesim's settling conserves volume, so the floor's cap
    (pi h^2 (3r - h) / 3, h = 2 r share) equals the shell of that growth. Exact for
    a sphere; for other outlines an approximation (ADR 0018 s.10). At 0.5 it gives
    0.206 r, as the old one-probe scaling did (6.6 / 16 per unit share)."""
    return r * (1.0 - (1.0 - share**2 * (3.0 - 2.0 * share)) ** (1 / 3))


def volume_config(recipe: StoneRecipe, max_slope: float = MAX_SLOPE) -> tuple[VolumeConfig, Growth]:
    solid = recipe.solid.build()
    r = cavity_depth(solid)
    shift = centre_shift_mm(recipe)
    growth = growth_for(recipe, r, shift)
    if recipe.floor:
        # The walls are sized to the cavity left above the floor: in a sphere of
        # radius r, a floor at a share f of the height leaves room for a sphere of
        # radius r (1 - f) exactly; for other outlines an approximation.
        left = r * max(1.0 - recipe.floor, 0.1)
        growth = growth_for(recipe, left, shift).after_floor(
            floor_growth_mm(recipe.floor, r), recipe.floor_supply
        )
    inclusions = recipe.inclusions  # plumes or moss: one dendrite stage
    early = (inclusions is not None) + (recipe.crystals is not None)
    if early:
        # The early stages (crystals, then plumes or moss) each over PLUME_STAGE of the
        # run; no silica lies down in them. Crystals come first, so a dendrite stage
        # seeds on the wall and the crystals both (ADR 0018 s.15).
        growth = growth.with_plumes(early * PLUME_STAGE)
    if recipe.eyes is not None:  # never with an early stage (the recipe's check)
        eyes = recipe.eyes
        push = eyes.advance_mm(recipe.outline, recipe.floor)
        growth = growth.with_eyes(eyes.radius_mm, push)
    g = growth.growth_mm
    model: dict[str, object] = {
        "kind": "procedural-growth",
        "growth_mm": g,
        "band_period": min(recipe.band_mm / g, 0.5),
        "period_variability": 0.7,  # ADR 0011, kept from the look preset
        "alternation": 0.7,
        # Clamped under the no-fold cap, so at 0.5 crenulation is gentler than the
        # figures show (ADR 0018 s.8).
        "wobble_mm": min(
            recipe.wobble_mm, WOBBLE_PER_SCALE_PER_CAP * max_slope * recipe.wobble_scale_mm
        ),
        "wobble_scale_mm": recipe.wobble_scale_mm,
        "wobble_max_slope": max_slope,
    }
    silica: list[dict[str, object]] = []
    if growth.quartz_at is not None:
        model |= {
            "quartz_threshold": QUARTZ_THRESHOLD,
            "quartz_grain_mm": QUARTZ_GRAIN_MM,
            "quartz_elongation": 4.0,
            "quartz_axis_scatter_deg": 40.0,
            "quartz_tip_faces": QUARTZ_TIP_FACES,
        }
        silica.append({"type": "step", "at": growth.quartz_at, "value": QUARTZ_SUPPLY})
    schedules: dict[str, object] = {"silica": {"base": 1.0, "events": silica}}
    if recipe.floor:
        # A settling pulse first: floor first [@moxon2020, p. 16]. Settling takes
        # precedence over quartz in agatesim, so supply may drop below the quartz
        # threshold here; low supply gives thin floor bands (THICK_FLOOR_CHANCE).
        end = growth.plumes_end  # the floor settles after any plume stage
        pulse: dict[str, object] = {"type": "pulse", "at": end, "width": growth.start - end}
        schedules["settling"] = {"base": 0.0, "events": [pulse | {"value": 1.0}]}
        if recipe.floor_supply < 1:
            silica.append(pulse | {"value": recipe.floor_supply})
    if inclusions is not None:
        # The dendrite stage over the last PLUME_STAGE of the early stages (it
        # overrides every mode but sticks there); the bands that follow wrap the plumes
        # or moss (A3).
        model |= inclusions.model_params()
        # Plumes stop short of the centre: wall growth to where quartz starts or, in a
        # solid stone, to where the last band lies down (about 1/1.3 of the walls' run,
        # as `VarietyLayers` takes it).
        if growth.quartz_at is None:
            centre_mm = g * (1.0 - growth.start) / 1.3
        else:
            centre_mm = g * (growth.quartz_at - growth.start)
        wobble = float(model["wobble_mm"])  # type: ignore[arg-type]
        share = PLUME_CENTRE_SHARE if recipe.moss is None else recipe.moss.centre_share
        model["dendrite_reach_mm"] = plume_reach_mm(
            centre_mm, inclusions.wrap_rate, wobble, growth.quartz_at is None, share
        )
        stage = {"type": "step", "at": growth.plumes_end, "value": 0.0}
        schedules["dendrite"] = {"base": 1.0, "events": [stage]}
    if recipe.crystals is not None:
        # agatesim's stick stage over the first PLUME_STAGE (sticks override dendrites,
        # so on a stone with both the dendrite stage follows); bands wrap the crystals
        # at the wall's full rate (agatesim's fixed rate, kept by the owner, 2026-11-16).
        model |= recipe.crystals.model_params()
        stage = {"type": "step", "at": PLUME_STAGE, "value": 0.0}
        schedules["sticks"] = {"base": 1.0, "events": [stage]}
    if recipe.channel is not None:
        # An escape tube: agatesim's wall channel, placed from its own feature stream, so
        # no other part of the stone moves (agatesim ADR 0077; ADR 0018 s.18).
        model |= recipe.channel.model_params()
    if recipe.eyes is not None:
        # Eyes: agatesim's spherulitic stage where the walls start, its sites on the wall
        # (and on a floor's top) from their own stream (agatesim ADR 0023; ADR 0018
        # s.18); the bands that follow drape over the domes. Settling overrides the
        # spherulitic mode, so a floor settles first.
        model |= recipe.eyes.model_params()
        stage = {"type": "step", "at": growth.eyes_end, "value": 0.0}
        schedules["spherulitic"] = {"base": 1.0, "events": [stage]}
    palette, iron = palette_of(recipe)
    schedules["iron"] = {"base": iron}
    model["palette"] = palette
    model["schedules"] = schedules
    if recipe.colour == "carnelian":
        model |= {"alternation": 0.3, "opacity_contrast": 0.15}
    if recipe.outline == "pebble":  # the small unbanded pebble (s.7)
        model |= {"opacity_contrast": 0.05, "contrast_variability": 0.0, "iron_variability": 0.0}
    if recipe.stone_type is not None:  # its drawn bands, a pebble's included (ADR 0023)
        model |= recipe.stone_type.model_params()
    config = VolumeConfig.model_validate(
        {
            "name": f"variety-{recipe.index}",
            "seed": recipe.seed,
            "solid": recipe.solid.model_dump(),
            "model": model,
        }
    )
    return config, growth


def palette_of(recipe: StoneRecipe) -> tuple[dict[str, float], float]:
    """Palette and iron supply per stone, not from host [@mrozik2023, p. 23;
    @moxon2020, p. 18]. Onyx black is carbon in fibrous bands [@goetze2012];
    agatesim's manganese black stands in for it here (an assumption). A type stone
    (ADR 0023) takes its drawn palette and iron."""
    if recipe.stone_type is not None:
        return dict(recipe.stone_type.palette), recipe.stone_type.iron
    rng = np.random.default_rng(recipe.seed)
    match recipe.colour:
        case "neutral" | "stained":
            return {"iron": 1.0, "white": float(rng.uniform(0, 0.4))}, float(
                rng.uniform(0.03, 0.12)
            )
        case "iron":
            options = [
                {"hematite": 1.0, "white": 0.3},
                {"goethite": 1.0, "iron": 0.5},
                {"iron": 1.0},
            ]
            return options[int(rng.integers(0, 3))], float(rng.uniform(0.25, 0.45))
        case "onyx":
            return {"iron": 0.0, "manganese": 0.5, "white": 0.5}, 0.4
        case "carnelian":
            # Unbanded carnelian holds about 1.1 wt% Fe2O3 [@volkert2023, p. 12]: the
            # strongest iron of the sheet (the `physical` anchor; the value is effective).
            return {"iron": 0.0, "hematite": 1.0}, 0.6


@dataclass(frozen=True, eq=False)
class VarietyLayers:
    """The quick layers of one stone (`nodule.specimen.Layers`).

    Couplings, each an assumption unless cited:
    - quartz takes little iron [@mrozik2023, Table 5; @goetze2009] (`physical` ratio);
    - white bands fewer inward [@mrozik2023, pp. 13, 22]: translucency rises with
      growth time (the form is an assumption);
    - mottle patches tint only chalcedony, red, with darker rims (from figures);
    - a rim stain crosses bands, strongest at the wall [@goetze2020, p. 37]; patchy
      by world noise (assumption);
    - fracture stain spreads along the trace and pools where the crack meets the
      cavity or a porous (milky) band (from figures; which bands are porous is an
      assumption); no offset (none seen in any figure);
    - a banded jasper's bands fade out in patches a few centimetres across, by world
      noise (`BandFade`; [@grenne2003, pp. 629-630] for laminae that cannot be traced
      far; the form is an assumption).
    """

    recipe: StoneRecipe
    solid_centre: FloatArray
    chalcedony_end: float
    start: float
    mottle_noise: SmoothNoise3 | None
    stain_noise: SmoothNoise3 | None
    rim_noise: SmoothNoise3 | None = None
    edge_noise: SmoothNoise3 | None = None
    dust: DustLayer | None = None
    dendrites: DendriteLayer | None = None
    fragments: FragmentLayer | None = None
    # a banded jasper's fading patches and the ragged noise at their ends (`BandFade`)
    fade_noise: tuple[SmoothNoise3, SmoothNoise3] | None = None
    # growth time over which the last chalcedony clears toward the quartz (0: sharp)
    grade_t: float = 0.0
    # growth-time ranges of thick clear floor layers, capped at FLOOR_CLEAR_CAP
    # (`clear_floor_ranges`; set by `build`)
    floor_caps: tuple[tuple[float, float], ...] = ()

    @classmethod
    def of(cls, recipe: StoneRecipe, solid: Solid, growth: Growth) -> VarietyLayers:
        seqs = np.random.SeedSequence(recipe.seed).spawn(2)
        mottle = rim = edge = None
        if recipe.mottle is not None:
            mottle, rim = mottle_fields(recipe, solid)
            if recipe.mottle.edge == "mixed":
                edge = mottle_edge_noise(recipe, solid)
        stain = None
        if recipe.rim_stain > 0:
            stain = SmoothNoise3(solid, 8.0, np.random.default_rng(seqs[1]))
        end = growth.chalcedony_end
        if recipe.centre == "solid":  # the last band lies down at about 1/1.3 of the walls' run
            end = growth.start + (end - growth.start) / 1.3
        grade = 0.0
        if recipe.grade_mm and growth.quartz_at is not None:
            # At full supply (the silica base, until quartz) the walls grow growth_mm
            # per unit time, so grade_mm takes grade_mm / growth_mm of it.
            first = max(growth.start, growth.plumes_end, growth.eyes_end)
            grade = min(recipe.grade_mm / growth.growth_mm, GRADE_MAX_SHARE * (end - first))
        fade = None
        if recipe.band_fade is not None:
            coarse, fine = np.random.SeedSequence(recipe.band_fade.seed).spawn(2)
            fade = (
                SmoothNoise3(solid, recipe.band_fade.scale_mm, np.random.default_rng(coarse)),
                SmoothNoise3(solid, FADE_EDGE_MM, np.random.default_rng(fine)),
            )
        return cls(
            recipe,
            np.asarray(solid.centre(), dtype=np.float64),
            end,
            growth.start,
            mottle,
            stain,
            rim,
            edge,
            grade_t=grade,
            fade_noise=fade,
        )

    def band_fade(self, points: FloatArray, band: NDArray[np.int32] | None = None) -> FloatArray:
        """How far a banded jasper's bands have faded at each point: 0 (as drawn) to
        1 (gone), over a soft edge FADE_SOFT standard deviations of the patch noise
        wide, so that FADE_SHARE of the stone lies past the middle of the edge. With
        each point's band, each band moves its onset and scales its edge by its own
        draw, within the stone's stagger (FADE_ONSET_MAX, FADE_GRADIENT_MAX)."""
        fade = self.recipe.band_fade
        if self.fade_noise is None or fade is None:
            return np.zeros(len(points))
        level = NormalDist().inv_cdf(1.0 - fade.share)
        soft: FloatArray | float = FADE_SOFT
        if band is not None and fade.stagger > 0:
            u = band_uniforms(fade.seed, band)
            on = np.where(band >= 0, u[:, 0], 0.0)
            gr = np.where(band >= 0, u[:, 1], 0.0)
            level = level + fade.stagger * FADE_ONSET_MAX * on
            soft = FADE_SOFT * FADE_GRADIENT_MAX ** (fade.stagger * gr)
        return np.clip((self.fade_noise[0](points) - level) / soft + 0.5, 0.0, 1.0)

    @property
    def fades(self) -> bool:
        """Whether this stone's bands fade out (a banded jasper with a `BandFade`)."""
        return self.fade_noise is not None and self.recipe.stone_type is not None

    def fade_parts(
        self,
        points: FloatArray,
        pigment: NDArray[np.uint8],
        band: NDArray[np.int32] | None = None,
    ) -> tuple[FloatArray, NDArray[np.bool_], NDArray[np.bool_]]:
        """(w, red, gone) at chalcedony points of the given pigment: w the fade
        (`band_fade`), red the HEMATITE points (which even out by w), gone the others the
        fade has passed their ragged threshold (the fine noise) at, which turn red. One
        rule for `faded` and the renderer's faded-jasper share (`fade_share`), so the two
        cannot drift apart. `band`: each point's band, for the stagger (`band_fade`)."""
        if self.fade_noise is None:
            raise ValueError("this stone's bands do not fade")
        w = self.band_fade(points, band)
        red = pigment == Pigment.HEMATITE
        ragged = 0.5 + FADE_RAGGED * np.clip(self.fade_noise[1](points), -1.0, 1.0)
        return w, red, ~red & (w > ragged)

    def fade_share(
        self,
        points: FloatArray,
        pigment: NDArray[np.uint8],
        band: NDArray[np.int32] | None = None,
    ) -> FloatArray:
        """How faded each chalcedony point is, 0..1 (`fade_parts`): w for a red (HEMATITE)
        point, 1 for another where the fade has passed its ragged threshold, else 0. The
        renderer gives each node this share of the faded jasper's scattering
        (`nodule.render.layerbake`, ADR 0023). `pigment`: each point's step pigment
        (`per_step`); `faded` reads the pigment after the mottle and white early crystals,
        which a banded jasper never takes (`nodule.variety.types.type_stone`), so the two
        agree."""
        w, red, gone = self.fade_parts(points, pigment, band)
        return np.where(red, w, gone.astype(np.float64))

    def faded(
        self,
        points: FloatArray,
        chal: NDArray[np.bool_],
        imp: NDArray[np.float32],
        pig: NDArray[np.uint8],
        band: NDArray[np.int32] | None = None,
    ) -> None:
        """Fade a banded jasper's bands in place (`BandFade`): red bands even out to
        the stone's own iron, and white and grey-black bands give way to red where the
        fade passes a ragged threshold (the fine noise), so they end in pinched,
        uneven tips rather than along a smooth line (`fade_parts`)."""
        kind = self.recipe.stone_type
        if self.fade_noise is None or kind is None or not chal.any():
            return
        i, g = imp[chal].astype(np.float64), pig[chal]
        w, red, gone = self.fade_parts(points[chal], g, None if band is None else band[chal])
        i[red] += w[red] * (kind.iron - i[red])
        i[gone] = kind.iron
        g[gone] = Pigment.HEMATITE
        imp[chal] = i.astype(np.float32)
        pig[chal] = g

    def mottle_softness(self, points: FloatArray) -> FloatArray:
        """1 where mottle patches are soft, 0 where hard; on a mixed stone about
        half its patches are soft."""
        m = self.recipe.mottle
        if m is None or m.edge == "hard":
            return np.zeros(len(points))
        if m.edge == "soft" or self.edge_noise is None:
            return np.ones(len(points))
        return np.clip(0.5 + self.edge_noise(points) / 0.3, 0.0, 1.0)

    def mottle_amount(self, points: FloatArray) -> FloatArray:
        """Mottle stain before the band's porosity: hard patches step up at the
        edge to a rim, then fall to 0.6 x strength inside; soft ones rise
        smoothly across the edge (centred on it, so the patch keeps its size), with
        no rim."""
        m = self.recipe.mottle
        if m is None or self.mottle_noise is None:
            return np.zeros(len(points))
        n = self.mottle_noise(points)
        thr = NormalDist().inv_cdf(1 - m.cover)
        band = m.rim_mm * 1.22 / m.scale_mm  # rim width in noise units (|grad n| ~ 1.22/scale)
        # Rims: dark (as first drawn) on about DARK_RIM_SHARE of patches,
        # lighter (LIGHT_RIM of the darkening) on the rest.
        rim = 0.6 + 0.4 * (LIGHT_RIM + (1 - LIGHT_RIM) * self.rim_darkness(points))
        inner = np.where(n > thr, rim * m.strength, 0.0)
        hard: FloatArray = np.where(n > thr + band, 0.6 * m.strength, inner)
        ramp = np.clip((n - thr) / m.soft_width + 0.5, 0.0, 1.0)
        soft: FloatArray = SOFT_PEAK * m.strength * ramp
        b = self.mottle_softness(points)
        return (1 - b) * hard + b * soft

    def rim_darkness(self, points: FloatArray) -> FloatArray:
        """Mottle rim darkness, 1 dark to 0 light: dark on about DARK_RIM_SHARE of
        the stone (all dark without a rim noise, as first drawn)."""
        if self.rim_noise is None:
            return np.ones(len(points))
        q = NormalDist().inv_cdf(1 - DARK_RIM_SHARE)
        return np.clip((self.rim_noise(points) - q) / 0.3, 0.0, 1.0)

    def crack_distance(self, i: int, points: FloatArray) -> FloatArray:
        """Distance (mm) from points to crack i, bent as drawn."""
        return self.recipe.fractures[i].distance(points, self.solid_centre)

    def fracture_distance(self, points: FloatArray) -> FloatArray:
        out = np.full(len(points), np.inf)
        for i in range(len(self.recipe.fractures)):
            out = np.minimum(out, self.crack_distance(i, points))
        return out

    def depth(self, t: FloatArray) -> FloatArray:
        """0 at the wall (and on the floor), 1 where the last chalcedony lies down."""
        return np.clip((t - self.start) / (self.chalcedony_end - self.start), 0, 1)

    def per_step(self, fields: Fields) -> Fields:
        """What depends on the growth step alone: quartz low in iron, white bands
        thinning inward. Applied to the step's own values too (`band_*`), so they
        stay one per step."""
        # the step's own time (t_dep, its centre), so each step keeps one translucency
        depth = self.depth(np.nan_to_num(fields.t_dep, nan=0.0).astype(np.float64))
        quartz = fields.phase == Phase.QUARTZ
        chal = fields.phase == Phase.CHALCEDONY
        fade = self.recipe.white_fade * depth
        # A type's translucency scale (jasper near-opaque, ADR 0023) on the chalcedony,
        # here so that previews and renders read the same field.
        kind = self.recipe.stone_type
        keep = np.float32(1.0 if kind is None else kind.translucency)

        def iron(imp: NDArray[np.float32]) -> NDArray[np.float32]:
            out = np.nan_to_num(imp, nan=0.0).astype(np.float32)
            out[quartz] *= QUARTZ_IRON_RATIO
            return out

        def white(trans: NDArray[np.float32]) -> NDArray[np.float32]:
            out = trans.copy()
            out[chal] += (fade[chal] * (1 - out[chal])).astype(np.float32)
            if keep != 1:
                out[chal] *= keep
            return out

        bi, bt = fields.band_impurity, fields.band_translucency
        out = replace(
            fields,
            impurity=iron(fields.impurity),
            translucency=white(fields.translucency),
            band_impurity=None if bi is None else iron(bi),
            band_translucency=None if bt is None else white(bt),
        )
        if self.grade_t > 0:
            out = self.graded(out)
        if self.floor_caps:
            out = self.floor_capped(out)
        crystals = self.recipe.crystals
        if crystals is None or crystals.fill != "white":
            return out
        # White remnants as milky chalcedony at one shade, so a renderer's record (which
        # bakes no scattering from place to place) shows them; `__call__` spreads the
        # shade per crystal. Before this the render drew them as clear quartz, unseen.
        early = early_points(fields)
        if not early.any():
            return out

        def at(a: NDArray[np.float32] | None, v: float) -> NDArray[np.float32] | None:
            if a is None:
                return None
            a = a.copy()
            a[early] = v
            return a

        phase = out.phase.copy()
        phase[early] = Phase.CHALCEDONY
        pig = None if out.pigment is None else out.pigment.copy()
        if pig is not None:
            pig[early] = Pigment.IRON
        return replace(
            out,
            phase=phase,
            pigment=pig,
            impurity=at(out.impurity, 0.0),
            translucency=at(out.translucency, WHITE_STEP_TRANSLUCENCY),
            band_impurity=at(out.band_impurity, 0.0),
            band_translucency=at(out.band_translucency, WHITE_STEP_TRANSLUCENCY),
        )

    def floor_capped(self, fields: Fields) -> Fields:
        """Thick clear floor layers at most FLOOR_CLEAR_CAP clear (its comment): chalcedony
        whose step lies in one of `floor_caps`' ranges. Per step, as `per_step`."""
        t = np.nan_to_num(fields.t_dep, nan=-1.0).astype(np.float64)
        half = 0.5 / TIME_STEPS
        hit = np.zeros(t.shape, bool)
        for a, b in self.floor_caps:
            hit |= (t >= a - half) & (t <= b + half)
        hit &= fields.phase == Phase.CHALCEDONY

        def cap(a: NDArray[np.float32] | None) -> NDArray[np.float32] | None:
            if a is None:
                return None
            out = a.copy()
            out[hit] = np.minimum(out[hit], np.float32(FLOOR_CLEAR_CAP))
            return out

        trans = cap(fields.translucency)
        assert trans is not None
        return replace(fields, translucency=trans, band_translucency=cap(fields.band_translucency))

    def grade(self, t: FloatArray) -> FloatArray:
        """0 before the graded zone, rising linearly to 1 where the last chalcedony lies
        down (`grade_t` of growth time before it)."""
        g = self.grade_t
        return np.clip((t - (self.chalcedony_end - g)) / g, 0.0, 1.0)

    def graded(self, fields: Fields) -> Fields:
        """The graded transition (ADR 0018 s.24): chalcedony in the zone clears toward
        the quartz, translucency up to GRADE_CLEAR of the way to clear and iron down
        toward the quartz's (QUARTZ_IRON_RATIO), so its layering stays faintly visible.
        Per step, as `per_step` (the step's own time)."""
        t = np.nan_to_num(fields.t_dep, nan=0.0).astype(np.float64)
        k = self.grade(t) * (fields.phase == Phase.CHALCEDONY)

        def clear(a: NDArray[np.float32] | None) -> NDArray[np.float32] | None:
            return None if a is None else (a + GRADE_CLEAR * k * (1 - a)).astype(np.float32)

        def iron(a: NDArray[np.float32] | None) -> NDArray[np.float32] | None:
            return None if a is None else (a * (1 - k * (1 - QUARTZ_IRON_RATIO))).astype(np.float32)

        return replace(
            fields,
            translucency=clear(fields.translucency),
            band_translucency=clear(fields.band_translucency),
            impurity=iron(fields.impurity),
            band_impurity=iron(fields.band_impurity),
        )

    def __call__(
        self, points: FloatArray, fields: Fields, inside: BoolArray, pixel_mm: float = 0.0
    ) -> Fields:
        """The place-to-place part (after `per_step`): mottle, rim stain, cracks, dust."""
        rec = self.recipe
        phase = fields.phase.copy()
        imp = np.nan_to_num(fields.impurity, nan=0.0).astype(np.float32)
        trans = fields.translucency.copy()
        pig = (
            np.full(len(points), Pigment.IRON, dtype=np.uint8)
            if fields.pigment is None
            else fields.pigment.copy()
        )
        t_src = fields.t_smooth if fields.t_smooth is not None else fields.t_dep
        t = np.nan_to_num(t_src, nan=0.0).astype(np.float64)
        early = np.zeros(len(points), dtype=bool)
        if rec.crystals is not None and rec.crystals.fill == "white":
            # White remnants: milky, unstained, a little varied per crystal (the white
            # is an assumption, set by the owner's eye; ADR 0018 s.15). They take no
            # later stain below, but a crack may still cross them.
            early = inside & early_points(fields)  # chalcedony since `per_step`
            phase[early] = Phase.CHALCEDONY
            trans[early] = white_translucency(fields.grain[early])
            imp[early] = 0.0
            pig[early] = Pigment.IRON
        chal = inside & (phase == Phase.CHALCEDONY) & ~early
        quartz = inside & ((phase == Phase.QUARTZ) | early)

        depth = self.depth(t)

        def stain(mask: NDArray[np.bool_], amount: NDArray[np.float64], pigment: Pigment) -> None:
            a = np.clip(amount, 0, 1)
            imp[mask] += (a[mask] * (1 - imp[mask])).astype(np.float32)
            pig[mask & (a > 0.05)] = pigment

        if self.mottle_noise is not None and rec.mottle is not None:
            amount = self.mottle_amount(points)
            # Milky (porous) bands take more than clear ones, so bands show through
            # a patch (assumption).
            stain(chal, amount * (0.4 + 0.6 * (1 - trans)), Pigment.HEMATITE)

        if self.fade_noise is not None:  # banded jasper's bands fade out (BandFade)
            self.faded(points, chal, imp, pig, fields.band)

        if self.fragments is not None:  # pieces and cement (ADR 0023 step 3)
            self.fragments.apply(points, chal, imp, pig)

        if self.stain_noise is not None:
            patch = np.clip(0.7 + 0.5 * self.stain_noise(points), 0, 1)
            stain(chal, rec.rim_stain * np.exp(-depth / 0.25) * patch, Pigment.IRON)

        for i, f in enumerate(rec.fractures):
            d = self.crack_distance(i, points)
            near = inside & (d < f.halo_mm + 4 * f.pool_mm + f.aperture_mm)
            if not near.any():
                continue
            milky = np.clip(1 - trans / 0.35, 0, 1)
            cavity = np.clip((depth - 0.9) / 0.1, 0, 1)
            porous = np.maximum(milky, cavity)
            reach = f.halo_mm + (f.pool_mm - f.halo_mm) * porous + 1e-3
            stain(
                near & chal,
                f.stain * np.exp(-np.maximum(d - f.aperture_mm / 2, 0) / reach),
                Pigment.IRON,
            )
            trace = near & (d < f.aperture_mm / 2) & (chal | quartz)
            match f.fill:
                case "open":
                    phase[trace] = Phase.VOID
                case "clear":
                    trans[trace] = 1.0
                    imp[trace] = 0.0
                case "iron":
                    imp[trace] = min(f.stain + IRON_TRACE, 0.8)
                    pig[trace] = Pigment.IRON
                    phase[trace] = Phase.CHALCEDONY

        if self.dust is not None:
            # Dust lies down with its band, before any later stain; drawn last here
            # only because each layer adds to what lies at the point. Not in quartz,
            # nor where a crack's trace replaced the chalcedony (an assumption).
            line, speck, blob = self.dust.amount(
                points, t, chal & (phase == Phase.CHALCEDONY), pixel_mm
            )
            d = self.dust.dust
            dust = np.maximum.reduce(
                [line * d.strength, speck * SPECK_STRENGTH, blob * BLOB_STRENGTH]
            )
            imp += (dust * (1 - imp)).astype(np.float32)
            pig[dust > PIGMENT_AT] = self.dust.pigment

        if self.dendrites is not None:
            # Mn dendrites, drawn last: they lie over the bands, stains, crack traces
            # and dust (an assumption; they formed late), in chalcedony only.
            host = inside & (phase == Phase.CHALCEDONY)
            idx = np.flatnonzero(host)
            if len(idx):
                cov = self.dendrites.coverage(points[idx], pixel_mm)
                hit = cov > 0
                k = idx[hit]
                c = cov[hit].astype(np.float32)
                before = imp[k].copy()
                added = c * np.maximum(MN_IMPURITY - before, 0.0)
                imp[k] = before + added
                # the pixel's colour is Mn's once Mn outweighs what was there, so a part-
                # covered edge on a pale band reads grey, not rust (no halo, ADR s.17)
                pig[k[added >= before]] = Pigment.MANGANESE

        return replace(fields, phase=phase, impurity=imp, translucency=trans, pigment=pig)


RIDGE_MEAN = math.sqrt(2 / math.pi)  # mean of |n| for unit normal noise


FRAME_LATTICE_MM = 0.5  # spacing of the cached frame lattice; world-fixed


FRAME_TURN = 0.2  # largest change of the gradient within a cell, as a share of it


_CORNERS = np.array([(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)])


@dataclass(eq=False)
class FrameLattice:
    """Growth time and its gradient (`BandRoughness.raw`) kept on a world-fixed
    lattice (nodes at whole multiples of FRAME_LATTICE_MM, so a preview and a full
    run read the same values), filled only where points ask and read trilinearly.
    Both vary slowly beside the roughness itself, and the gradient is already a
    difference over 0.5 mm; reading them here costs one look-up where the direct way
    reads the growth model seven times a point (measured 2026-11-15: 8.6 x the time
    of an unwarped read). Points whose cell has a node without a value (outside the
    stone, in quartz or a void, or beyond the lattice) are read the direct way."""

    lo: NDArray[np.int64]  # lattice index of the first node, per axis
    shape: tuple[int, int, int]
    values: NDArray[np.float32]  # (nodes, 4): growth time, gradient
    filled: NDArray[np.bool_]
    owner: object = None  # whose growth time the values are

    @classmethod
    def over(cls, solid: Solid) -> FrameLattice:
        lo, hi = (np.asarray(b, dtype=np.float64) for b in solid.bounds())
        first = np.floor(lo / FRAME_LATTICE_MM).astype(np.int64) - 1
        last = np.ceil(hi / FRAME_LATTICE_MM).astype(np.int64) + 1
        shape = tuple(int(n) for n in last - first + 1)
        n = math.prod(shape)
        return cls(first, (shape[0], shape[1], shape[2]),
                   np.full((n, 4), np.nan, np.float32), np.zeros(n, bool))  # fmt: skip

    def read(
        self, points: FloatArray, raw: Callable[[FloatArray], tuple[FloatArray, FloatArray]]
    ) -> tuple[FloatArray, FloatArray]:
        """(growth time, gradient) at points; `raw` gives them the direct way."""
        u = points / FRAME_LATTICE_MM
        base = np.floor(u)
        frac = u - base
        cell = base.astype(np.int64) - self.lo
        within = ((cell >= 0) & (cell < np.asarray(self.shape) - 1)).all(axis=1)
        c = cell[within][:, None, :] + _CORNERS[None, :, :]  # (m, 8, 3)
        flat = (c[..., 0] * self.shape[1] + c[..., 1]) * self.shape[2] + c[..., 2]
        new = np.unique(flat)
        new = new[~self.filled[new]]
        if len(new):
            ijk = np.stack(np.unravel_index(new, self.shape), axis=1) + self.lo
            t, grad = raw(ijk * FRAME_LATTICE_MM)
            self.values[new, 0] = t
            self.values[new, 1:] = grad
            self.filled[new] = True
        f = frac[within][:, None, :]
        w = np.where(_CORNERS[None, :, :] == 1, f, 1 - f).prod(axis=2)  # (m, 8)
        out = np.full((len(points), 4), np.nan)
        corners = self.values[flat].astype(np.float64)
        mean = (corners * w[..., None]).sum(axis=1)
        # where the gradient turns within the cell (beside a plume, at a centre line)
        # the lattice is too coarse: those points are read the direct way
        turn = np.linalg.norm(corners[..., 1:] - mean[:, None, 1:], axis=2).max(axis=1)
        steady = turn <= FRAME_TURN * np.linalg.norm(mean[:, 1:], axis=1)
        out[within] = np.where(steady[:, None], mean, np.nan)
        direct = ~np.isfinite(out).all(axis=1)
        if direct.any():
            t, grad = raw(points[direct])
            out[direct, 0] = t
            out[direct, 1:] = grad
        return out[:, 0], out[:, 1:]


@dataclass(frozen=True, eq=False)
class BandRoughness:
    """Reads the growth model at points shifted along the local band normal
    (`nodule.specimen.Warp`), so band edges roughen while the outline stays.

    The shift is A(d) R(n(w + d (s/r) e)), where d is the depth from the wall
    (growth time times growth_mm), w = p - d g the point's foot on the wall (g the
    unit inward normal, from growth time by central differences), n smooth world
    noise of scale s, r the renew depth and e a fixed unit vector, so the pattern
    holds along each normal and drifts into a new one over r. A(d) = A (1 - exp(-d/f))
    grows inward; R is the noise itself, or |n| - its mean for sharp creases. The
    shift varies slowly along the normal, so bands do not fold (`fold_share` checks
    it); along a band it may change fast, which gives the chevrons. Near the
    centre line, where bands from opposite walls meet and g flips, the shift fades
    out: there growth time rises more slowly than one growth_mm per mm over the
    0.5 mm difference step (and on floors, which grow faster than the walls). A form
    chosen for the look, not a growth mechanism (ADR 0002): an assumption. It also
    fades out over the last bands before a quartz centre, keeping that contact sharp."""

    roughness: Roughness
    growth_mm: float
    noise: SmoothNoise3
    drift: FloatArray
    quartz_at: float | None = None  # growth time at which quartz starts, if it does
    start: float = 0.0  # growth time at which the walls start; the floor stays flat
    step_mm: float = 0.5
    # The frame's cache (`FrameLattice`); None reads the growth model at every point
    lattice: FrameLattice | None = field(default=None, repr=False)

    @classmethod
    def of(cls, roughness: Roughness, solid: Solid, growth: Growth, seed: int) -> BandRoughness:
        rng = np.random.default_rng(np.random.SeedSequence(seed).spawn(3)[2])
        noise = SmoothNoise3(solid, roughness.scale_mm, rng)
        return cls(roughness, growth.growth_mm, noise, unit_vector(rng), growth.quartz_at,
                   growth.start, lattice=FrameLattice.over(solid))  # fmt: skip

    def __call__(
        self, points: FloatArray, growth_time: Callable[[FloatArray], FloatArray]
    ) -> FloatArray:
        r = self.roughness
        g, depth, weight = self.frame(points, growth_time)
        foot = points - depth[:, None] * g
        n = self.noise(foot + (depth * r.scale_mm / r.renew_mm)[:, None] * self.drift)
        shape = np.abs(n) - RIDGE_MEAN if r.ridged else n
        shift = r.amplitude_mm * (1 - np.exp(-depth / r.fade_mm)) * shape * weight
        return points + shift[:, None] * g

    def frame(
        self, points: FloatArray, growth_time: Callable[[FloatArray], FloatArray]
    ) -> tuple[FloatArray, FloatArray, FloatArray]:
        """Unit inward normal g, depth from the wall (mm) and the shift's weight
        (0 where growth time is undefined or near the centre line, else up to 1).
        Growth time and its gradient come from the lattice when there is one."""
        lattice = self.lattice
        if lattice is None:
            t, grad = self.raw(points, growth_time)
        else:
            owner = getattr(growth_time, "__self__", growth_time)
            if lattice.owner is not owner:  # another stone's growth time: start again
                lattice.values[:] = np.nan
                lattice.filled[:] = False
                lattice.owner = owner
            t, grad = lattice.read(points, lambda q: self.raw(q, growth_time))
        return self.finish(t, grad)

    def raw(
        self, points: FloatArray, growth_time: Callable[[FloatArray], FloatArray]
    ) -> tuple[FloatArray, FloatArray]:
        """Growth time and its gradient by differences over step_mm, one-sided where
        one side has no growth time (quartz, voids); NaN where there is none."""
        h = self.step_mm
        t = growth_time(points)
        grad = np.full_like(points, np.nan)
        for k in range(3):
            e = np.zeros(3)
            e[k] = h
            up, down = growth_time(points + e), growth_time(points - e)
            both = np.isfinite(up) & np.isfinite(down)
            grad[:, k] = np.where(
                both, (up - down) / (2 * h), np.where(np.isfinite(up), up - t, t - down) / h
            )
        return t, grad

    def finish(self, t: FloatArray, grad: FloatArray) -> tuple[FloatArray, FloatArray, FloatArray]:
        size = np.linalg.norm(grad, axis=1)
        ok = np.isfinite(t) & np.isfinite(size) & (size > 0)
        g = np.where(ok[:, None], grad / np.where(ok, size, 1.0)[:, None], 0.0)
        depth = np.where(ok, np.maximum(t - self.start, 0.0) * self.growth_mm, 0.0)
        rate = np.where(ok, size * self.growth_mm, 0.0)  # about 1 in wall bands
        weight = np.clip((rate - 0.5) / 0.4, 0.0, 1.0)
        if self.quartz_at is not None:
            # Fade out over the last bands before quartz, so the contact stays
            # sharp: reading across it would scatter quartz and chalcedony.
            left = (self.quartz_at - np.where(ok, t, 0.0)) * self.growth_mm
            span = max(1.5 * self.roughness.amplitude_mm, 0.1)
            weight *= np.clip((left - 0.05) / span, 0.0, 1.0)
        return g, depth, weight


def build(recipe: StoneRecipe, max_slope: float = MAX_SLOPE) -> tuple[Specimen, VarietyLayers]:
    if not 0 < max_slope < 1:
        raise ValueError("max_slope must lie in (0, 1): at 1 or above, bands can fold")
    config, growth = volume_config(recipe, max_slope)
    specimen = Specimen.build(SpecimenConfig(volume=config))
    layers = VarietyLayers.of(recipe, specimen.volume.solid, growth)
    if recipe.floor:
        gravity = np.asarray(config.gravity.vector(), dtype=np.float64)
        caps = clear_floor_ranges(replace(specimen, layers=layers), growth, gravity)
        layers = replace(layers, floor_caps=caps)
    if recipe.dust is not None:
        tau = (np.arange(TIME_STEPS) + 0.5) / TIME_STEPS
        assert isinstance(config.model, ProceduralGrowth)
        supply = np.clip(config.model.schedules.silica.sample(tau), 0.0, 1.0)
        dust = DustLayer.of(
            recipe.dust,
            specimen.volume,
            growth.growth_mm * supply / TIME_STEPS,
            layers.start,
            layers.chalcedony_end,
            recipe.seed,
        )
        layers = replace(layers, dust=dust)
    if recipe.dendrites is not None:
        dendrites = DendriteLayer.of(
            recipe.dendrites,
            recipe.fractures,
            specimen.volume.solid,
            chalcedony_depth(specimen, layers),
        )
        layers = replace(layers, dendrites=dendrites)
    if recipe.fragments is not None:
        lo, hi = specimen.volume.solid.bounds()
        layers = replace(
            layers, fragments=FragmentLayer.of(recipe.fragments, np.asarray(lo), np.asarray(hi))
        )
    warp: BandRoughness | FoldWarp | None = None
    if recipe.roughness is not None:
        warp = BandRoughness.of(recipe.roughness, specimen.volume.solid, growth, recipe.seed)
    elif recipe.fold is not None:  # one warp a stone: a folded stone has no roughness
        gravity = np.asarray(config.gravity.vector(), dtype=np.float64)
        warp = FoldWarp.of(recipe.fold, specimen.volume.solid, gravity)
    return replace(specimen, layers=layers, warp=warp), layers


def lowest_point(solid: Solid, gravity: FloatArray) -> FloatArray:
    """A point of the cavity as far along gravity as a lattice finds, to within
    FLOOR_COLUMN_MM / 4: 17 points a side over the bounds, then again over the box of
    every point within one lattice step (along gravity) of the lowest, a step wider each
    way. Keeping all of those, not the first, matters: on a broad bottom many lattice
    points tie, and the lowest point may lie under any of them."""
    lo, hi = (np.asarray(v, dtype=np.float64) for v in solid.bounds())
    pad = (hi - lo) * 0.01
    lo, hi = lo - pad, hi + pad
    steps = np.linspace(0.0, 1.0, 17)
    a, b, c = np.meshgrid(steps, steps, steps, indexing="ij")
    unit: FloatArray = np.stack([a.ravel(), b.ravel(), c.ravel()], axis=1)
    best: FloatArray = (lo + hi) / 2
    for _ in range(40):
        cell: FloatArray = (hi - lo) / 16
        p: FloatArray = lo + unit * (hi - lo)
        p = p[solid.contains(p)]
        if not len(p):
            break
        depth = p @ gravity
        best = p[np.argmax(depth)]
        reach = float(np.abs(gravity) @ cell)  # one lattice step along gravity
        if reach < FLOOR_COLUMN_MM / 4:
            break
        near = p[depth >= depth.max() - reach]
        lo, hi = near.min(axis=0) - cell, near.max(axis=0) + cell
    return best


def clear_floor_stretches(
    specimen: Specimen, growth: Growth, gravity: FloatArray
) -> list[tuple[float, float, float]]:
    """(first growth time, last growth time, mm) of every stretch of clear floor
    chalcedony (FLOOR_CLEAR_FROM, whatever its pigment) on a column up from the
    cavity's lowest point, FLOOR_COLUMN_MM a step: floor layers lie level (agatesim
    fills the open space from its lowest point), so the column crosses each at its full
    height. A stretch runs while the floor's own points stay clear; what else the column
    meets on the way (an early crystal, a bulge of the wall) does not end it, since the
    layer goes on round it. Read from the stone's per-step fields (`specimen` with its
    layers and no warp), so it does not depend on any cut or pixel size."""
    solid = specimen.volume.solid
    low = lowest_point(solid, gravity)
    n = int((solid.support(gravity) + solid.support(-gravity)) / FLOOR_COLUMN_MM)
    up = ((np.arange(n) + 0.5) * FLOOR_COLUMN_MM)[:, None]
    f, inside = specimen.step_fields(low[None, :] - gravity[None, :] * up)
    t = np.nan_to_num(f.t_dep, nan=-1.0).astype(np.float64)
    floor = inside & (f.phase == Phase.CHALCEDONY) & (t >= growth.plumes_end) & (t < growth.start)
    at = np.flatnonzero(floor)  # the floor's points on the column, bottom first
    clear = f.translucency[at] > FLOOR_CLEAR_FROM
    edges = np.flatnonzero(np.diff(np.concatenate(([False], clear, [False])).astype(np.int8)))
    return [
        (
            float(t[at[a:b]].min()),
            float(t[at[a:b]].max()),
            float((at[b - 1] - at[a] + 1) * FLOOR_COLUMN_MM),
        )
        for a, b in zip(edges[::2], edges[1::2], strict=True)
    ]


def clear_floor_ranges(
    specimen: Specimen, growth: Growth, gravity: FloatArray
) -> tuple[tuple[float, float], ...]:
    """The growth-time ranges of a floor's thick clear layers: `clear_floor_stretches` of
    FLOOR_CLEAR_MM or more (`VarietyLayers.floor_caps`)."""
    return tuple(
        (a, b) for a, b, mm in clear_floor_stretches(specimen, growth, gravity)
        if mm >= FLOOR_CLEAR_MM
    )  # fmt: skip


def chalcedony_depth(
    specimen: Specimen, layers: VarietyLayers
) -> Callable[[FloatArray], FloatArray]:
    """Depth at world points (`VarietyLayers.depth` of the unwarped growth time): 0 at
    the wall, 1 where the last chalcedony lies down, and 1 where nothing grew."""

    def depth(points: FloatArray) -> FloatArray:
        return layers.depth(np.nan_to_num(specimen.growth_time(points), nan=np.inf))

    return depth


def cut_of(
    specimen: Specimen, recipe: StoneRecipe, spacing_mm: float, pad_mm: float = 0.0
) -> SpecimenCut:
    return specimen.cut(specimen.plane(recipe.cut), spacing_mm, pad_mm)


def band_uniforms(seed: int, band: NDArray[np.int32]) -> FloatArray:
    """Two numbers uniform in [-1, 1] per band (n, 2): a splitmix64 hash of the fade's
    seed and the band's index, so a band draws the same at any point, cut or resolution."""
    with np.errstate(over="ignore"):
        b = band.astype(np.int64).astype(np.uint64)
        x = (np.uint64(seed) * np.uint64(0x9E3779B97F4A7C15)) ^ b
        out = np.empty((len(band), 2))
        for k in range(2):
            x = x + np.uint64(0x9E3779B97F4A7C15)
            z = x
            z = (z ^ (z >> np.uint64(30))) * np.uint64(0xBF58476D1CE4E5B9)
            z = (z ^ (z >> np.uint64(27))) * np.uint64(0x94D049BB133111EB)
            z = z ^ (z >> np.uint64(31))
            out[:, k] = (z >> np.uint64(11)).astype(np.float64) / 2.0**53 * 2.0 - 1.0
    return out
