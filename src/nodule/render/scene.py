"""Pack a specimen and its growth-time grid into the GPU `struct Scene` (scene.cuh).

`pack` is pure numpy (runs in CI); `upload` needs CuPy. The kernel handles only
what the n2-slice specimen uses, and `pack` refuses anything else rather than
render it wrong: a sphere-union solid, BELL fracture profiles, at most
MAX_FRACTURES fractures.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any

import numpy as np
from agatesim.volume.fractures import BELL
from agatesim.volume.solids import SphereUnion
from numpy.typing import NDArray

from nodule.render.tgrid import GrowthGrid
from nodule.specimen import Specimen

MAX_FRACTURES = 4
F32 = NDArray[np.float32]

SCENE_DTYPE = np.dtype(
    [("o", "<f4", 3), ("u", "<f4", 3), ("v", "<f4", 3), ("n", "<f4", 3),
     ("s0", "<f4"), ("t0", "<f4"), ("w0", "<f4"), ("h", "<f4"),
     ("ns", "<i4"), ("nt", "<i4"), ("nw", "<i4"),
     ("nsph", "<i4"), ("ntube", "<i4"), ("nfrac", "<i4"),
     ("sph", "<u8"), ("tube", "<u8"), ("frac", "<u8"), ("grid", "<u8"),
     ("level", "<u8"), ("absorb", "<u8"), ("voidf", "<u8"), ("white", "<u8")]
)  # fmt: skip
assert SCENE_DTYPE.itemsize == 152  # the CUDA struct's size, pointers 8-aligned


@dataclass(frozen=True)
class SceneArrays:
    """Host-side contents of `struct Scene`; `grid` is the NaN-filled t grid."""

    header: NDArray[np.void]  # 0-d SCENE_DTYPE; pointer fields set by `upload`
    spheres: F32  # (nsph, 4) centre, radius
    tubes: F32  # (ntube, 7) ends a, b, radius
    fractures: F32  # (nfrac, 17) centre, frame rows, slip, radii, drag, steps
    grid: F32  # (nw, nt, ns)
    # deepest slab (mm) the grid serves: its nodes reach this depth plus the fracture-slip
    # pad (`tgrid.grid_axes`); inf for the homogeneous scene, which never reads the grid
    covers_mm: float = math.inf
    # The solid's level on the grid's nodes, for outlines other than sphere unions (no
    # spheres then); None: the spheres are tested exactly (ADR 0019)
    level: F32 | None = None
    # The layers' added absorption per channel (3, nw, nt, ns), mm^-1, on the grid's nodes
    # (`layerbake`); None: no layers. absorb_max: its largest value per channel (>= 0)
    absorb: F32 | None = None
    absorb_max: float = 0.0
    # A milky lining's stand-in hollow (ADR 0019 s.6.12): 1 at void nodes, else 0, on the
    # grid's nodes; where its trilinear value passes 1/2 the camera takes the material
    # profile's last entry (the lining without the milk). None: no such switch.
    voidf: F32 | None = None
    # White opal by place (ADR 0019 s.13): each node's share (0..1) of white opal, on the
    # grid's nodes; the camera takes the material table's white row (`Materials.white`)
    # with the share's trilinear value as probability. None: no white anywhere. The same
    # place row carries a banded jasper's faded share instead (ADR 0023, `layerbake`), its
    # row then taking scattering alone (camera `Flag.PLACE_ROW_SCATTER_ONLY`).
    white: F32 | None = None


def pack(
    specimen: Specimen,
    grid: GrowthGrid,
    filled: F32 | None = None,
    absorb: F32 | None = None,
    void_mua: float = 0.0,
    air: NDArray[np.bool_] | None = None,
    voidf: F32 | None = None,
    white: F32 | None = None,
) -> SceneArrays:
    """void_mua: the absorption (mm^-1, every channel) added at the grid's void nodes,
    the open cavity's stand-in material (ADR 0019 A1); 0 leaves the void as its lining.
    air: void nodes left without it (`with_void`). voidf, white: `SceneArrays`'s."""
    if white is not None:
        if white.shape != grid.values.shape:
            raise ValueError("the white share must lie on the grid's nodes")
        if not (np.isfinite(white).all() and white.min() >= 0.0 and white.max() <= 1.0):
            raise ValueError("the white share must lie within 0..1 at every node")
    solid = specimen.volume.solid
    exact = isinstance(solid, SphereUnion)
    if not exact and grid.level is None:
        raise ValueError(f"a {type(solid).__name__} solid needs the grid's level (GrowthGrid.fill)")
    rows: list[list[float]] = []
    for f in specimen.fractures:
        if f.along is not BELL or f.across is not BELL:
            raise ValueError("the GPU scene assumes BELL fracture profiles")
        rows.append([*f.centre, *f.frame.ravel(), f.slip_mm, f.radius_along_mm,
                     f.radius_across_mm, f.drag_mm, f.step_count])  # fmt: skip
    if len(rows) > MAX_FRACTURES:
        raise ValueError(f"at most {MAX_FRACTURES} fractures")
    plane = grid.plane
    h = np.zeros((), SCENE_DTYPE)
    h["o"], h["u"], h["v"], h["n"] = plane.origin, plane.u, plane.v, plane.normal
    h["s0"], h["t0"], h["w0"], h["h"] = grid.s[0], grid.t[0], grid.w[0], grid.spacing_mm
    h["ns"], h["nt"], h["nw"] = len(grid.s), len(grid.t), len(grid.w)
    spheres = (
        np.c_[solid.centres, solid.radii].astype(np.float32)
        if isinstance(solid, SphereUnion)
        else np.zeros((0, 4), np.float32)
    )
    tubes = np.asarray(specimen.volume.setting.tubes, np.float32).reshape(-1, 7)
    fractures = np.asarray(rows, np.float32).reshape(-1, 17)
    h["nsph"], h["ntube"], h["nfrac"] = len(spheres), len(tubes), len(fractures)
    absorb = with_void(absorb, grid, void_mua, air)
    return SceneArrays(
        header=h,
        spheres=spheres,
        tubes=tubes,
        fractures=fractures,
        grid=grid.filled() if filled is None else filled,
        covers_mm=min(
            float(grid.w[-1]) - (specimen.max_slip_mm + grid.spacing_mm), grid.full_depth_mm
        ),
        level=None if exact else grid.level,
        absorb=absorb,
        absorb_max=0.0 if absorb is None else max(float(absorb.max()), 0.0),
        voidf=voidf,
        white=None if white is None else np.ascontiguousarray(white, np.float32),
    )


def with_void(
    absorb: F32 | None,
    grid: GrowthGrid,
    void_mua: float,
    air: NDArray[np.bool_] | None = None,
) -> F32 | None:
    """The layers' absorption (3, nw, nt, ns) with void_mua added at the void nodes
    (a new array; trilinear on the GPU, so the cavity's wall is placed within a cell).
    air: nodes the camera draws as air or as their lining (the crystal hollow and its
    slivers, ADR 0019 s.6.12 step 4), which take no stand-in."""
    if void_mua < 0.0:
        raise ValueError("void_mua must be >= 0")
    if grid.void is None or void_mua == 0.0:
        return absorb
    dark = grid.void if air is None else grid.void & ~air
    if not dark.any():
        return absorb
    shape = (3, *grid.void.shape)
    out = np.zeros(shape, np.float32) if absorb is None else absorb.astype(np.float32, copy=True)
    out[:, dark] += np.float32(void_mua)
    return out


def homogeneous() -> SceneArrays:
    """An empty scene with the face at z = 0, normal +z: for flag 4 (homogeneous
    material 0), the analytic checks."""
    h = np.zeros((), SCENE_DTYPE)
    h["u"], h["v"], h["n"] = (1, 0, 0), (0, 1, 0), (0, 0, 1)
    h["h"], h["ns"], h["nt"], h["nw"] = 1.0, 2, 2, 2
    z = np.zeros
    return SceneArrays(h, z((0, 4), np.float32), z((0, 7), np.float32),
                       z((0, 17), np.float32), z((2, 2, 2), np.float32))  # fmt: skip


@dataclass
class DeviceScene:
    """The packed scene on the GPU; keeps its device arrays alive."""

    struct: Any  # cupy uint8 array holding the struct bytes
    arrays: dict[str, Any]
    covers_mm: float = math.inf  # SceneArrays.covers_mm
    absorb_max: float = 0.0  # SceneArrays.absorb_max, for the majorant
    fractures: int = 0  # how many slipping fractures the scene holds


def upload(scene: SceneArrays) -> DeviceScene:
    from nodule.render import _gpu

    cp = _gpu.cupy()
    arrays: dict[str, Any] = {}
    for key in ("spheres", "tubes", "fractures", "grid", "level", "absorb", "voidf", "white"):
        a: F32 | None = getattr(scene, key)
        if a is None:
            continue
        arrays[key] = cp.asarray(
            np.ascontiguousarray(a if a.size else np.zeros(1, np.float32)), cp.float32
        )
    h = scene.header.copy()
    for field, key in (("sph", "spheres"), ("tube", "tubes"), ("frac", "fractures"),
                       ("grid", "grid"), ("level", "level"), ("absorb", "absorb"),
                       ("voidf", "voidf"), ("white", "white")):  # fmt: skip
        h[field] = arrays[key].data.ptr if key in arrays else 0
    struct = cp.asarray(np.frombuffer(h.tobytes(), np.uint8))
    return DeviceScene(
        struct=struct,
        arrays=arrays,
        covers_mm=scene.covers_mm,
        absorb_max=scene.absorb_max,
        fractures=len(scene.fractures),
    )
