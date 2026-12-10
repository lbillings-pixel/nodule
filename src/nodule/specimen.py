"""One simple nodule, complete in 3D and cut anywhere: the N2 vertical slice (ADR 0005).

The specimen is an evaluator, world points (mm) to fields (ADR 0005 section 1).
agatesim prepares the unfractured nodule: a lobed exterior (`Solid`), bands
from its grid-free growth model with a slope-capped wobble (agatesim ADR 0076),
and filaments (tubes) as the one inclusion type. Fractures are applied
backward, youngest first: a point is stepped back to where it sat before the
fractures, and the unfractured model is read there (ADR 0005 section 2;
agatesim `volume.fractures`). So bands, tubes and the rim all move with the rock.

A cut is a plane sampled on pixel centres fixed in plane coordinates: pixel
(i, j) of spacing h sits at (i h, j h) from the plane's origin. A preview at
spacing 2h therefore lands exactly on every other pixel of a cut at h, and the
two must agree there (CLAUDE.md, resolution independence; ADR 0005 section 4).

Every parameter here is effective (ADR 0002) unless calibrated: the solid's
size and shape, the growth model's settings and the fractures' slip, tip
radii and drag. Couplings: fractures act on everything after the growth (an
assumption, ADR 0005 section 2: band noise lives in pre-fracture coordinates,
after [@wellmann2018]); a fracture has no aperture (assumption, same section).
"""

from __future__ import annotations

import math
import tomllib
from collections.abc import Callable
from dataclasses import dataclass, fields, replace
from functools import cached_property
from importlib import resources
from typing import Any, Literal, Protocol, cast

import numpy as np
from agatesim import progress
from agatesim.fields import Fields
from agatesim.grid import FloatArray
from agatesim.models.growth import ProceduralGrowth
from agatesim.volume.config import SliceConfig, VolumeConfig
from agatesim.volume.fractures import BELL, FLAT, Fracture, evaluate_fractured
from agatesim.volume.simulate import VolumeSimulation, prepare_volume
from agatesim.volume.slicing import Plane, reshape_fields
from agatesim.volume.solids import BoolArray
from numpy.typing import NDArray
from pydantic import BaseModel, ConfigDict, Field

CHUNK_POINTS = 250_000  # points per evaluation call; bounds peak memory
PROFILES = {"bell": BELL, "flat": FLAT}


class FractureConfig(BaseModel):
    """One flat fracture with slip (agatesim `Fracture`). Lengths in mm; all
    values are effective until calibrated against offsets on real stones."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    centre_mm: tuple[float, float, float] = Field(
        default=(0.0, 0.0, 0.0), description="Centre, from the solid's centre."
    )
    normal: tuple[float, float, float] = Field(description="Points to the side that moves.")
    slip_direction: tuple[float, float, float] = Field(description="Projected onto the plane.")
    slip_mm: float = Field(ge=0, description="Largest slip (v_max), effective.")
    radius_along_mm: float = Field(gt=0, description="Tip ellipse along the slip, effective.")
    radius_across_mm: float = Field(gt=0, description="Tip ellipse across the slip, effective.")
    drag_mm: float | None = Field(
        default=None, gt=0, description="Width over which slip fades from the plane; none = block."
    )
    along: Literal["bell", "flat"] = "bell"  # flat never reaches 0 at the tip: a negative control
    across: Literal["bell", "flat"] = "bell"
    steps: int | None = Field(default=None, ge=1, description="Backward steps; none = automatic.")

    def build(self, solid_centre: FloatArray) -> Fracture:
        centre = np.asarray(solid_centre, dtype=np.float64) + np.asarray(self.centre_mm)
        return Fracture(
            centre=(float(centre[0]), float(centre[1]), float(centre[2])),
            normal=self.normal,
            slip_direction=self.slip_direction,
            slip_mm=self.slip_mm,
            radius_along_mm=self.radius_along_mm,
            radius_across_mm=self.radius_across_mm,
            drag_mm=math.inf if self.drag_mm is None else self.drag_mm,
            along=PROFILES[self.along],
            across=PROFILES[self.across],
            steps=self.steps,
        )


class SpecimenConfig(BaseModel):
    """The nodule (an agatesim 3D run) and its fractures, oldest first."""

    model_config = ConfigDict(extra="forbid", frozen=True)

    volume: VolumeConfig
    fractures: list[FractureConfig] = Field(default_factory=list[FractureConfig])


def load_preset(name: str) -> SpecimenConfig:
    text = resources.files("nodule.presets").joinpath(f"{name}.toml").read_text("utf-8")
    return SpecimenConfig.model_validate(tomllib.loads(text))


def look_preset() -> SpecimenConfig:
    """n2-slice without its fracture, the stone for look work (the owner's choice,
    ADR 0008 section 5a): the flat sheet's blades gave it away, so it stays out until
    fractures have a real form. n2-slice itself keeps it, as the slice's definition."""
    return load_preset("n2-slice").model_copy(update={"fractures": []})


@dataclass(frozen=True, eq=False)
class SpecimenCut:
    """A planar cut: fields on pixel centres (j, i) at plane coordinates (s[i], t[j])."""

    plane: Plane
    spacing_mm: float
    s: FloatArray  # (nx,) mm along plane.u
    t: FloatArray  # (ny,) mm along plane.v
    fields: Fields  # arrays shaped (ny, nx)
    inside: BoolArray  # (ny, nx): in the (fractured) stone
    fracture_mm: FloatArray  # (ny, nx): distance to the nearest fracture sheet; inf if none


class Layers(Protocol):
    """Changes to the fields after growth, at world points (mm): quick feature layers
    that start in Nodule (ADR 0018 section 3). Present coordinates: a layer does not
    move with fracture slip, so layered specimens keep their fractures slip-free.
    pixel_mm is the side of the pixel each point stands for (0: a point sample); a
    layer that draws features thinner than a pixel draws them by area coverage.

    Two parts, so a renderer can tell them apart (ADR 0019): `per_step` changes what
    depends on growth time and phase alone (each growth step's own material, which
    the renderer keeps in its record); the call adds what varies from place to place
    (which the renderer bakes on its grid). `Specimen.evaluate` applies both."""

    def per_step(self, fields: Fields) -> Fields: ...

    def __call__(
        self, points: FloatArray, fields: Fields, inside: BoolArray, pixel_mm: float = 0.0
    ) -> Fields: ...


class Warp(Protocol):
    """Where to read the growth model for each world point (mm): band roughness
    that starts in Nodule (ADR 0018 s.8). Given the points and a function giving
    growth time at any points, it returns the points to read instead. The stone's
    outline is not warped: whether a point lies in the stone is decided where it is."""

    def __call__(
        self, points: FloatArray, growth_time: Callable[[FloatArray], FloatArray]
    ) -> FloatArray: ...


@dataclass(frozen=True, eq=False)
class Specimen:
    volume: VolumeSimulation
    fractures: tuple[Fracture, ...]
    layers: Layers | None = None
    warp: Warp | None = None

    @classmethod
    def build(cls, config: SpecimenConfig) -> Specimen:
        volume = prepare_volume(config.volume)
        centre = volume.solid.centre()
        return cls(volume=volume, fractures=tuple(f.build(centre) for f in config.fractures))

    @cached_property
    def max_slip_mm(self) -> float:
        return sum(f.slip_mm for f in self.fractures)

    def evaluate(self, points: FloatArray, pixel_mm: float = 0.0) -> tuple[Fields, BoolArray]:
        """Fields at world points (n, 3), and which points lie in the stone; pixel_mm
        as for `Layers`."""
        fields, inside = self._read(points)
        return self.placed(points, fields, inside, pixel_mm), inside

    def _read(self, points: FloatArray) -> tuple[Fields, BoolArray]:
        """The growth model's own fields, read through any warp or fracture map."""
        if self.warp is not None:
            if self.fractures:
                raise ValueError("a warped specimen takes no slipping fractures")
            inside = self.volume.solid.contains(points)
            return self.volume.evaluate(self.warp(points, self.growth_time), inside), inside
        return evaluate_fractured(
            self.volume.evaluate, self.volume.solid.contains, points, self.fractures
        )

    @cached_property
    def varies_along_bands(self) -> bool:
        """agatesim varies materials along the bands (lenses or drift, agatesim ADR
        0078; its `_material_variation`), which the renderer works out itself (ADR 0016)."""
        model = self.volume.config.model
        return isinstance(model, ProceduralGrowth) and (
            model.lens_strength > 0 or model.translucency_drift > 0
        )

    def per_step(self, fields: Fields) -> Fields:
        """The growth model's fields as one material per growth step: plume halos
        (agatesim ADR 0079) lifted back to their steps' own values, since a halo depends
        on place, and the layers' `per_step` part. Halos are place-to-place, like the
        layers' other part, and are baked with it (`nodule.render.layerbake`). Where
        agatesim varies materials along the bands the step values stay with it, as the
        renderer reads them (`BandRecord.of`)."""
        if fields.band_impurity is not None and not self.varies_along_bands:
            assert fields.band_translucency is not None
            fields = replace(
                fields,
                impurity=fields.band_impurity,
                translucency=fields.band_translucency,
                band_impurity=None,
                band_translucency=None,
            )
        return fields if self.layers is None else self.layers.per_step(fields)

    def placed(
        self, points: FloatArray, fields: Fields, inside: BoolArray, pixel_mm: float = 0.0
    ) -> Fields:
        """The growth model's fields as they lie at each point: halos kept, and the
        layers' both parts (pixel_mm as for `Layers`)."""
        if self.layers is None:
            return fields
        return self.layers(points, self.layers.per_step(fields), inside, pixel_mm)

    def step_fields(self, points: FloatArray) -> tuple[Fields, BoolArray]:
        """Fields without the place-to-place part (halos, the layers' mottle, cracks
        and dust): the growth model (read through any warp) as `per_step` gives it, so
        each growth step keeps one material (what a renderer's record holds)."""
        fields, inside = self._read(points)
        return self.per_step(fields), inside

    def restored_fields(self, points: FloatArray) -> tuple[Fields, BoolArray]:
        """The growth model's own fields at RESTORED (pre-fracture) points, read
        through any warp; no fracture map, no layers. `per_step` and `placed` turn
        them into what a renderer's grid holds and what lies there."""
        inside = self.volume.solid.contains(points)
        read = points if self.warp is None else self.warp(points, self.growth_time)
        return self.volume.evaluate(read, inside), inside

    def restored_step_fields(self, points: FloatArray) -> tuple[Fields, BoolArray]:
        """As `step_fields`, at RESTORED (pre-fracture) points: no fracture map.
        What a renderer's growth-time grid holds (`nodule.render.tgrid`)."""
        fields, inside = self.restored_fields(points)
        return self.per_step(fields), inside

    def growth_time(self, points: FloatArray) -> FloatArray:
        """The unwarped growth time at world points: smooth where the model gives
        it, NaN where nothing grew."""
        f = self.volume.evaluate(points, self.volume.solid.contains(points))
        t = f.t_smooth if f.t_smooth is not None else f.t_dep
        return np.asarray(t, dtype=np.float64)

    def fracture_distance(self, points: FloatArray) -> FloatArray:
        """Distance (mm) to the nearest fracture sheet, in present coordinates.

        Each sheet is placed where it formed; a younger fracture's slip moves an
        older sheet, which this ignores (one fracture in the slice)."""
        out = np.full(len(points), np.inf)
        for f in self.fractures:
            out = np.minimum(out, f.sheet_distance(points))
        return out

    def plane(self, cut: SliceConfig) -> Plane:
        return Plane.of(cut, self.volume.solid.centre())

    def window(
        self, plane: Plane, spacing_mm: float, pad_mm: float = 0.0
    ) -> tuple[FloatArray, FloatArray]:
        """Pixel centres (s, t) covering the stone's bounding box in the plane,
        padded by the total slip and `pad_mm` (room for a rind), at integer multiples
        of the spacing."""
        lo, hi = self.volume.solid.bounds()
        corners = np.array([[x, y, z] for x in (lo[0], hi[0]) for y in (lo[1], hi[1])
                            for z in (lo[2], hi[2])])  # fmt: skip
        rel = corners - plane.origin
        pad = self.max_slip_mm + spacing_mm + pad_mm
        axes: list[FloatArray] = []
        for d in (plane.u, plane.v):
            c = rel @ d
            k0 = math.floor((float(c.min()) - pad) / spacing_mm)
            k1 = math.ceil((float(c.max()) + pad) / spacing_mm)
            axes.append(np.arange(k0, k1 + 1) * spacing_mm)
        return axes[0], axes[1]

    def cut(
        self,
        plane: Plane,
        spacing_mm: float,
        pad_mm: float = 0.0,
        only: Callable[[FloatArray], BoolArray] | None = None,
    ) -> SpecimenCut:
        """The plane sampled over the stone's window. `only` (ADR 0027 s.5, the trim):
        given the window's points, says which to evaluate; every other point is reported
        outside the stone with the fields of the first of them, which must lie outside
        (raises if not). Exact where the caller's mask covers the stone and the fields
        outside it are uniform; tests/test_specimen.py checks that on a stone."""
        if not spacing_mm > 0:
            raise ValueError("spacing_mm must be positive")
        s, t = self.window(plane, spacing_mm, pad_mm)
        ss, tt = np.meshgrid(s, t)
        points = plane.points(ss, tt)
        n = len(points)
        need = far = None
        take = points
        if only is not None:
            mask = np.asarray(only(points), dtype=bool)
            need, far = np.flatnonzero(mask), np.flatnonzero(~mask)
            take = points[np.concatenate([need, far[:1]])]
        parts: list[tuple[Fields, BoolArray]] = []
        m = len(take)
        for start in range(0, m, CHUNK_POINTS):
            progress.report(start / m, "cutting")
            parts.append(self.evaluate(take[start : start + CHUNK_POINTS], spacing_mm))
        progress.report(1.0, "cutting")
        fields = _concat([p[0] for p in parts])
        inside = np.concatenate([p[1] for p in parts])
        if need is not None and far is not None and len(far):
            if inside[-1]:
                raise ValueError("a point left out by `only` lies in the stone")
            fields, inside = _spread(fields, inside, need, n)
        return SpecimenCut(
            plane=plane,
            spacing_mm=spacing_mm,
            s=s,
            t=t,
            fields=reshape_fields(fields, ss.shape),
            inside=inside.reshape(ss.shape),
            fracture_mm=self.fracture_distance(points).reshape(ss.shape),
        )


def window_cut(
    specimen: Specimen,
    cut: SpecimenCut,
    centre: tuple[float, float],
    size_mm: float,
    spacing_mm: float,
) -> SpecimenCut:
    """A square window of a cut's plane at its own spacing, pixel centres on integer
    multiples of it (as `Specimen.cut`), so dust thinner than a whole-stone pixel shows."""
    axes: list[NDArray[np.float64]] = []
    for c in centre:
        k0 = math.floor((c - size_mm / 2) / spacing_mm)
        axes.append(
            (np.arange(k0, k0 + round(size_mm / spacing_mm)) * spacing_mm).astype(np.float64)
        )
    s, t = axes
    ss, tt = np.meshgrid(s, t)
    fields, inside = specimen.evaluate(cut.plane.points(ss, tt), spacing_mm)
    return SpecimenCut(
        plane=cut.plane,
        spacing_mm=spacing_mm,
        s=s,
        t=t,
        fields=reshape_fields(fields, ss.shape),
        inside=inside.reshape(ss.shape),
        fracture_mm=np.full(ss.shape, np.inf),
    )


def diagnostic_image(cut: SpecimenCut) -> NDArray[np.uint8]:
    """A false-colour picture for checking geometry, not a rendering: alternate
    bands light and dark, shaded by growth time; tube cores green; the stone's
    surroundings brown; fracture sheets red. Rows run top to bottom (+v up)."""
    f = cut.fields
    t = np.nan_to_num(f.t_dep, nan=0.0)
    grey = 0.3 + 0.45 * (f.band % 2) + 0.25 * t
    rgb = np.repeat(grey[..., None], 3, axis=2)
    rgb[cut.inside & np.isnan(f.t_dep)] = (0.25, 0.55, 0.25)
    rgb[~cut.inside] = (0.25, 0.2, 0.15)
    rgb[cut.fracture_mm < 0.75 * cut.spacing_mm] = (0.85, 0.1, 0.1)
    return (np.clip(rgb, 0, 1) * 255).astype(np.uint8)[::-1]


def main(argv: list[str] | None = None) -> None:
    """Cut a preset, report time and peak memory, save a diagnostic picture."""
    import argparse
    import time
    import tracemalloc
    from pathlib import Path

    from PIL import Image

    parser = argparse.ArgumentParser(description=main.__doc__)
    parser.add_argument("--preset", default="n2-slice")
    parser.add_argument("--spacing", type=float, default=0.1, help="pixel spacing, mm")
    parser.add_argument("--tilt", type=float, default=90.0, help="normal's tilt from vertical")
    parser.add_argument("--azimuth", type=float, default=270.0, help="normal's direction")
    parser.add_argument("--offset", type=float, default=0.0, help="mm from the centre")
    parser.add_argument("--out", type=Path, default=Path("runs/specimen"))
    args = parser.parse_args(argv)

    tracemalloc.start()
    t0 = time.perf_counter()
    specimen = Specimen.build(load_preset(args.preset))
    t1 = time.perf_counter()
    cut_config = SliceConfig(tilt_deg=args.tilt, azimuth_deg=args.azimuth, offset_mm=args.offset)
    cut = specimen.cut(specimen.plane(cut_config), args.spacing)
    t2 = time.perf_counter()
    peak = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    n_in = int(cut.inside.sum())
    print(f"prepare {t1 - t0:.2f} s; cut {cut.inside.shape[1]} x {cut.inside.shape[0]} px "
          f"at {args.spacing} mm, {n_in} in the stone: {t2 - t1:.2f} s "
          f"({(t2 - t1) / max(n_in, 1) * 1e6:.1f} s per 10^6 stone points); "
          f"peak traced memory {peak / 1e6:.0f} MB")  # fmt: skip
    args.out.mkdir(parents=True, exist_ok=True)
    name = f"{args.preset}-t{args.tilt:g}-a{args.azimuth:g}-o{args.offset:g}-{args.spacing:g}mm.png"
    Image.fromarray(diagnostic_image(cut)).save(args.out / name)
    print(f"saved {args.out / name}")


def _concat(parts: list[Fields]) -> Fields:
    if len(parts) == 1:
        return parts[0]
    first = parts[0]
    update: dict[str, object] = {}
    for f in fields(first):
        values = [getattr(p, f.name) for p in parts]
        if all(v is None for v in values):
            update[f.name] = None
            continue
        if any(v is None for v in values):
            # A step's own values (band_*, agatesim ADR 0078) come only where some
            # point differs from them (e.g. a plume's halo); elsewhere they equal
            # the point's own values.
            if not f.name.startswith("band_"):
                raise ValueError(f"field {f.name} is missing from some chunks")
            own = f.name.removeprefix("band_")
            pairs = zip(parts, values, strict=True)
            values = [getattr(p, own) if v is None else v for p, v in pairs]
        update[f.name] = np.concatenate(values)
    return replace(first, **update)


def _spread(
    sub: Fields, inside: BoolArray, need: NDArray[np.intp], n: int
) -> tuple[Fields, BoolArray]:
    """Fields read at points `need` (in order) plus one outside template point (last),
    spread to all n points: `need` keep theirs, the rest take the template's."""
    k = len(need)
    update: dict[str, object] = {}
    for f in fields(sub):
        v: object = getattr(sub, f.name)
        if not isinstance(v, np.ndarray):
            continue
        v = cast(NDArray[Any], v)
        if v.ndim >= 1 and len(v) == k + 1:
            out = np.repeat(v[-1:], n, axis=0)
            out[need] = v[:k]
            update[f.name] = out
    full = np.zeros(n, bool)
    full[need] = inside[:k]
    return replace(sub, **update), full


if __name__ == "__main__":
    main()
